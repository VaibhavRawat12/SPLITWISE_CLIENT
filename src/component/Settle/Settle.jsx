import React, { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";
import { fmt, initials, timeAgo, simplifyDebts } from "../../lib/format.js";

// Settle Up page = shows who owes who, and the minimum number of payments
// needed to clear all balances (the "simplify debts" algorithm).
// Balances are computed from real expenses + settlements fetched from the
// backend (see AppContext), and "Mark Paid" now records a real settlement.

export default function Settle() {
  const {
    groups, activeGroup, balances, settlements, addSettlement,
    dataLoading, dataError, refreshData,
  } = useApp();

  // Tracks which suggestion (by "from-to" key) is currently being saved,
  // so we can disable just that button and show a "Saving…" state.
  const [settlingKey,     setSettlingKey]     = useState(null);
  // Transient error banner if recording a settlement fails.
  const [settleError,     setSettleError]     = useState("");
  // Transient success banner after a settlement is recorded successfully.
  const [settleSuccess,   setSettleSuccess]   = useState("");

  // Get the list of members we care about (just the active group, or everyone)
  const scopeMembers = activeGroup
    ? activeGroup.members
    : Array.from(new Set(groups.flatMap((g) => g.members)));

  // Get balances only for those members
  const scopedBalances = {};
  scopeMembers.forEach((m) => {
    scopedBalances[m] = balances[m] || 0;
  });

  // simplifyDebts() calculates the minimum transactions to clear all balances.
  // Returns array of { from, to, amount }
  const suggestions = simplifyDebts(scopedBalances);

  // Total outstanding money (sum of all debts)
  const totalOutstanding = Object.values(scopedBalances).reduce((s, v) => s + Math.abs(v), 0) / 2;

  // Settlements filtered to the active group (or all)
  const scopedSettlements = activeGroup
    ? settlements.filter((s) => s.groupId === activeGroup.id)
    : settlements;

  // When "Mark Paid" is clicked, record the settlement via the backend.
  async function markPaid(suggestion) {
    const key = `${suggestion.from}-${suggestion.to}`;

    // Find a group that has both the payer and receiver as members
    const groupId = activeGroup
      ? activeGroup.id
      : groups.find((g) =>
          g.members.includes(suggestion.from) && g.members.includes(suggestion.to)
        )?.id || groups[0]?.id;

    setSettleError("");
    setSettleSuccess("");

    // Validate before hitting the network — there must be a group both people belong to
    if (!groupId) {
      setSettleError("Couldn't find a group with both members. Create one first.");
      return;
    }

    setSettlingKey(key);
    try {
      await addSettlement({
        groupId,
        from: suggestion.from,
        to: suggestion.to,
        amount: suggestion.amount,
        note: "Marked as settled",
      });
      setSettleSuccess(`Recorded: ${suggestion.from} paid ${suggestion.to} ${fmt(suggestion.amount)}.`);
    } catch (err) {
      setSettleError(err.message || "Couldn't record this settlement. Please try again.");
    } finally {
      setSettlingKey(null);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* ── Page header ── */}
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Settle Up</h1>
        <p className="text-muted text-sm" style={{ marginTop: 4 }}>
          The fewest payments that clear every balance
        </p>
      </div>

      {/* ── Loading state (first fetch after login/session-restore) ── */}
      {dataLoading && (
        <div className="card" style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
          Loading your balances…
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
      {/* Success / error banners for the "Mark Paid" action */}
      {settleSuccess && <p className="success-text">{settleSuccess}</p>}
      {settleError && <p className="error-text">{settleError}</p>}

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20 }}>

        {/* Left column: Suggested payments + Settlement history */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Suggested settlements */}
          <div className="card">
            <div className="card-title">Suggested Settlements</div>
            <div className="card-subtitle">
              {suggestions.length === 0
                ? "Everyone is even — nothing to settle! 🎉"
                : `Make ${suggestions.length} payment${suggestions.length > 1 ? "s" : ""} to clear all debts`}
            </div>

            {suggestions.length === 0 ? (
              <div className="empty-state">
                <span className="icon"><CheckCircle2 size={28} /></span>
                <p>All settled up. Nice work!</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {suggestions.map((s, idx) => {
                  const key = `${s.from}-${s.to}`;
                  const isSettling = settlingKey === key;
                  return (
                    <div key={idx} className="settle-row">
                      {/* FROM person → TO person */}
                      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 500 }}>
                        <div className="avatar">{initials(s.from)}</div>
                        <span>{s.from}</span>
                        <ArrowRight size={14} color="var(--text-muted)" />
                        <div className="avatar">{initials(s.to)}</div>
                        <span>{s.to}</span>
                      </div>

                      {/* Amount + Mark Paid button */}
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontWeight: 700, color: "var(--primary)", fontSize: 15 }} className="tabular">
                          {fmt(s.amount)}
                        </span>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => markPaid(s)}
                          disabled={settlingKey !== null}
                        >
                          {isSettling ? "Saving…" : "Mark Paid"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Settlement history */}
          <div className="card">
            <div className="card-title">Settlement History</div>
            <div className="card-subtitle">Payments already recorded</div>

            {scopedSettlements.length === 0 ? (
              <div className="empty-state">
                <span className="icon">🧾</span>
                <p>No settlements recorded yet.</p>
              </div>
            ) : (
              <ul className="expense-list">
                {[...scopedSettlements]
                  .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                  .map((s) => {
                    const g = groups.find((g) => g.id === s.groupId);
                    return (
                      <li key={s.id} className="expense-row">
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {/* Green check icon */}
                          <div style={{
                            width: 36, height: 36, borderRadius: "50%",
                            background: "var(--success-light)", color: "var(--success)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            flexShrink: 0
                          }}>
                            <CheckCircle2 size={16} />
                          </div>
                          <div>
                            <div style={{ fontSize: 14, fontWeight: 500 }}>
                              {s.from} paid {s.to}
                              {!activeGroup && g && (
                                <span className="badge" style={{ marginLeft: 6 }}>{g.name}</span>
                              )}
                            </div>
                            <div className="text-xs text-muted">{s.note}</div>
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontWeight: 600, color: "var(--success)" }} className="tabular">
                            {fmt(s.amount)}
                          </div>
                          <div className="text-xs text-muted">{timeAgo(s.createdAt)}</div>
                        </div>
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        </div>

        {/* Right column: Individual balances */}
        <div className="card">
          <div className="card-title">Balances</div>
          <div className="card-subtitle">
            Who's owed · who owes · {fmt(totalOutstanding)} outstanding
          </div>

          <ul style={{ display: "flex", flexDirection: "column", gap: 12, listStyle: "none" }}>
            {scopeMembers.map((m) => {
              const val = scopedBalances[m] || 0;
              const isPositive = val >= 0;
              // Progress bar = this person's share of total outstanding
              const pct = totalOutstanding > 0
                ? Math.min(100, Math.round((Math.abs(val) / totalOutstanding) * 100))
                : 0;

              return (
                <li key={m} style={{
                  background: "var(--bg)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: "12px 14px"
                }}>
                  {/* Member name + balance amount */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div className="avatar">{initials(m)}</div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 500 }}>{m}</div>
                        <div className="text-xs text-muted">
                          {isPositive ? "gets back" : "owes"}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: isPositive ? "var(--success)" : "var(--danger)" }} className="tabular">
                      {isPositive ? "+" : "−"}{fmt(Math.abs(val))}
                    </div>
                  </div>

                  {/* Progress bar showing share of total outstanding */}
                  <div className="progress-track" style={{ marginTop: 10 }}>
                    <div
                      className={"progress-fill" + (isPositive ? "" : " red")}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
