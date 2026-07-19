import React, { useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";
import { fmt } from "../../lib/format.js";
import { categoryIcon, categoryLabel, CATEGORIES } from "../../lib/constants.js";

// History page = a searchable, filterable list of all expenses.
// You can filter by category and search by description.
// You can also delete any expense — this now calls the real backend.

export default function History() {
  const { groups, expenses, activeGroup, deleteExpense, dataLoading, dataError, refreshData } = useApp();

  // searchText = what the user types in the search box
  const [searchText, setSearchText] = useState("");
  // catFilter = selected category from the dropdown ("all" means no filter)
  const [catFilter, setCatFilter] = useState("all");

  // Tracks which expense (by id) is currently being deleted, so we can
  // disable just that row's button while the request is in flight.
  const [deletingId,  setDeletingId]  = useState(null);
  // Transient error banner if a delete request fails.
  const [deleteError, setDeleteError] = useState("");

  // Start with all expenses (or just the active group's expenses)
  // Then apply category filter, then apply text search
  const filteredExpenses = (activeGroup
    ? expenses.filter((e) => e.groupId === activeGroup.id)
    : expenses
  )
    .filter((e) => catFilter === "all" || e.category === catFilter)
    .filter((e) => e.description.toLowerCase().includes(searchText.toLowerCase()))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); // newest first

  async function handleDelete(id) {
    setDeleteError("");
    setDeletingId(id);
    try {
      await deleteExpense(id);
    } catch (err) {
      setDeleteError(err.message || "Couldn't delete this expense. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* ── Page header ── */}
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Expense History</h1>
        <p className="text-muted text-sm" style={{ marginTop: 4 }}>
          {activeGroup
            ? `Every expense in ${activeGroup.name}`
            : "Every expense across all your groups"}
        </p>
      </div>

      {/* ── Loading state (first fetch after login/session-restore) ── */}
      {dataLoading && (
        <div className="card" style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
          Loading your expenses…
        </div>
      )}

      {/* ── Error state (fetch failed) ── */}
      {!dataLoading && dataError && (
        <div className="card" style={{ padding: 20 }}>
          <p className="error-text" style={{ marginBottom: 12 }}>{dataError}</p>
          <button className="btn btn-outline btn-sm" onClick={refreshData}>Try again</button>
        </div>
      )}

      {!dataLoading && !dataError && (
      <>
      {/* ── Search + filter controls ── */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {/* Search input */}
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          {/* Search icon inside the input */}
          <Search
            size={15}
            style={{
              position: "absolute", left: 10, top: "50%",
              transform: "translateY(-50%)", color: "var(--text-muted)"
            }}
          />
          <input
            className="input"
            style={{ paddingLeft: 32 }}
            placeholder="Search expenses..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>

        {/* Category filter dropdown */}
        <select
          className="select"
          style={{ width: 180 }}
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.icon} {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Delete-error banner — only shown if a delete request just failed */}
      {deleteError && <p className="error-text">{deleteError}</p>}

      {/* ── Expense list ── */}
      <div className="card" style={{ padding: 0 }}>
        {filteredExpenses.length === 0 ? (
          <div className="empty-state" style={{ padding: "48px 24px" }}>
            <span className="icon">🔍</span>
            <p>No expenses match your search.</p>
          </div>
        ) : (
          <ul className="expense-list" style={{ padding: "0 20px" }}>
            {filteredExpenses.map((exp) => {
              const expGroup = groups.find((g) => g.id === exp.groupId);
              const isDeleting = deletingId === exp.id;
              return (
                <li key={exp.id} className="expense-row">
                  {/* Left: category icon + description + who paid */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <div className="cat-icon">{categoryIcon(exp.category)}</div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 500, fontSize: 14 }} className="truncate">
                        {exp.description}
                        {!activeGroup && expGroup && (
                          <span className="badge" style={{ marginLeft: 6 }}>{expGroup.name}</span>
                        )}
                      </div>
                      <div className="text-xs text-muted truncate">
                        Paid by {exp.paidBy.join(", ")} · split among {exp.splitAmong.join(", ")}
                      </div>
                    </div>
                  </div>

                  {/* Right: amount + date + delete button */}
                  <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }} className="tabular">
                        {fmt(exp.amount)}
                      </div>
                      <div className="text-xs text-muted">
                        {new Date(exp.createdAt).toLocaleDateString("en-IN")}
                      </div>
                    </div>

                    {/* Delete button — calls deleteExpense from context (now backend-wired) */}
                    <button
                      onClick={() => handleDelete(exp.id)}
                      className="btn btn-ghost btn-sm"
                      style={{ color: "var(--danger)", padding: "5px 8px" }}
                      title="Delete expense"
                      disabled={isDeleting}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      </>
      )}
    </div>
  );
}
