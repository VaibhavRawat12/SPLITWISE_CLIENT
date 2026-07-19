import React, { useState, useMemo, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Receipt } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";
import { fmt, timeAgo } from "../../lib/format.js";
import { categoryIcon, categoryLabel } from "../../lib/constants.js";
// Lazy-loaded: this modal's code is only downloaded once the user actually
// clicks "Add Expense", not as part of the Dashboard's own initial chunk.
const AddExpenseModal = lazy(() => import("./AddExpenseModal.jsx"));

// Dashboard = the home page.
// Shows:
//   - 4 stat cards (total spent, your balance, active groups, settlements)
//   - Recent expenses list
//   - Spend by category (with progress bars)

export default function Dashboard() {
  const { groups, expenses, settlements, activeGroup, balances, user, dataLoading, dataError, refreshData } = useApp();
  const navigate = useNavigate();

  // showModal controls whether the "Add Expense" popup is open
  const [showModal, setShowModal] = useState(false);

  // If a group is selected (via Sidebar), only show that group's expenses.
  // Otherwise show all expenses.
  const scopedExpenses = activeGroup
    ? expenses.filter((e) => e.groupId === activeGroup.id)
    : expenses;

  // Total money spent across all scoped expenses
  const totalSpent = scopedExpenses.reduce((sum, e) => sum + e.amount, 0);

  // The current user's net balance (positive = owed money, negative = owes money)
  const myBalance = balances[user?.name || "You"] || 0;

  // Sort by newest first, take the top 5 for "Recent expenses"
  const recentExpenses = [...scopedExpenses]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  // Group expenses by category and sort by amount (highest first)
  const byCategory = useMemo(() => {
    const map = {};
    scopedExpenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [scopedExpenses]);

  // Settlements that belong to the active group (or all if no group selected)
  const scopedSettlements = activeGroup
    ? settlements.filter((s) => s.groupId === activeGroup.id)
    : settlements;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* ── Loading state (first fetch after login/session-restore) ── */}
      {dataLoading && (
        <div className="card" style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
          Loading your dashboard…
        </div>
      )}

      {/* ── Error state (fetch failed) — same "card" + "error-text" styling used elsewhere ── */}
      {!dataLoading && dataError && (
        <div className="card" style={{ padding: 20 }}>
          <p className="error-text" style={{ marginBottom: 12 }}>{dataError}</p>
          <button className="btn btn-outline btn-sm" onClick={refreshData}>Try again</button>
        </div>
      )}

      {!dataLoading && !dataError && (
      <>
      {/* ── Page header ── */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>
            {activeGroup ? `${activeGroup.emoji} ${activeGroup.name}` : "All Groups"}
          </h1>
          <p className="text-muted text-sm" style={{ marginTop: 4 }}>
            {activeGroup
              ? `${activeGroup.members.length} people · ${scopedExpenses.length} expenses`
              : "Overview of all your groups"}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={15} /> Add Expense
        </button>
      </div>

      {/* ── 4 Stat cards ── */}
      <div className="grid-stats">
        {/* Card 1: Total spent */}
        <div className="stat-card">
          <div className="stat-label">Total Spent</div>
          <div className="stat-value tabular">
            {fmt(totalSpent)}
          </div>
          <div className="stat-sub">{scopedExpenses.length} expenses logged</div>
        </div>

        {/* Card 2: Your balance */}
        <div className="stat-card">
          <div className="stat-label">Your Balance</div>
          <div className={`stat-value tabular ${myBalance >= 0 ? "stat-green" : "stat-red"}`}>
            {myBalance >= 0 ? "+" : "−"}{fmt(Math.abs(myBalance))}
          </div>
          <div className="stat-sub">
            {myBalance >= 0 ? "You are owed overall" : "You owe overall"}
          </div>
        </div>

        {/* Card 3: Active groups */}
        <div className="stat-card">
          <div className="stat-label">Active Groups</div>
          <div className="stat-value tabular">
            {activeGroup ? 1 : groups.length}
          </div>
          <div className="stat-sub">
            {activeGroup ? activeGroup.name : "across your account"}
          </div>
        </div>

        {/* Card 4: Settlements */}
        <div className="stat-card">
          <div className="stat-label">Settlements</div>
          <div className="stat-value tabular">{scopedSettlements.length}</div>
          <div className="stat-sub">recorded payments</div>
        </div>
      </div>

      {/* ── Bottom two panels ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20 }}>

        {/* Recent expenses */}
        <div className="card">
          <div className="card-title">Recent Expenses</div>
          <div className="card-subtitle">
            Latest activity {activeGroup ? "in this group" : "across all groups"}
          </div>

          {recentExpenses.length === 0 ? (
            <div className="empty-state">
              <span className="icon"><Receipt size={24} /></span>
              <p>No expenses yet. Add one to start tracking!</p>
            </div>
          ) : (
            <ul className="expense-list">
              {recentExpenses.map((exp) => {
                // Find which group this expense belongs to (for the badge label)
                const expGroup = groups.find((g) => g.id === exp.groupId);
                return (
                  <li key={exp.id} className="expense-row">
                    {/* Left: icon + description */}
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <div className="cat-icon">{categoryIcon(exp.category)}</div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 500 }} className="truncate">
                          {exp.description}
                          {/* Show group name badge only when viewing "All groups" */}
                          {!activeGroup && expGroup && (
                            <span className="badge" style={{ marginLeft: 6 }}>{expGroup.name}</span>
                          )}
                        </div>
                        <div className="text-xs text-muted">
                          Paid by {exp.paidBy.join(", ")} · split {exp.splitAmong.length} ways
                        </div>
                      </div>
                    </div>

                    {/* Right: amount + time */}
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }} className="tabular">
                        {fmt(exp.amount)}
                      </div>
                      <div className="text-xs text-muted">{timeAgo(exp.createdAt)}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {recentExpenses.length > 0 && (
            <div style={{ marginTop: 16, textAlign: "right" }}>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => navigate("/history")}
              >
                View full history →
              </button>
            </div>
          )}
        </div>

        {/* Spend by category */}
        <div className="card">
          <div className="card-title">Spend by Category</div>
          <div className="card-subtitle">Where the money is going</div>

          {byCategory.length === 0 ? (
            <div className="empty-state">
              <span className="icon">📊</span>
              <p>Categories show up once you log expenses.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {byCategory.map(([cat, amt]) => {
                // Progress bar width = this category's % of total spending
                const pct = Math.round((amt / totalSpent) * 100);
                return (
                  <div key={cat}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, marginBottom: 6 }}>
                      <span style={{ fontWeight: 500 }}>
                        {categoryIcon(cat)} {categoryLabel(cat)}
                      </span>
                      <span className="text-muted tabular">{fmt(amt)}</span>
                    </div>
                    {/* Progress bar */}
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      </>
      )}

      {/* Add Expense Modal — shown when showModal is true, code-split and
          loaded on demand (Suspense fallback is null: it's an overlay, so
          briefly showing nothing is preferable to a layout-shifting spinner) */}
      {showModal && (
        <Suspense fallback={null}>
          <AddExpenseModal onClose={() => setShowModal(false)} />
        </Suspense>
      )}
    </div>
  );
}
