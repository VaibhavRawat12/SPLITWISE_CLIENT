import React from "react";
import { useApp } from "../context/AppContext.jsx";

// Dashboard.jsx = all admin functionality, on a single page.
//
// IMPORTANT LIMITATION (by design, per explicit instruction not to modify
// the backend or add new APIs): every existing backend route
// (/api/get/groups, /api/get/expenses, /api/get/settlements) is scoped to
// `owner: req.user.id`, and there is no endpoint to list users across the
// platform — only /api/me for the currently logged-in account. So this
// page shows the logged-in admin's OWN user record (name, email, joined
// date) plus their OWN groups/expenses/settlements counts — not a table of
// every user on the platform. That's explained in the notice card below
// rather than silently faking multi-user data.
export default function Dashboard() {
  const { user, groups, expenses, settlements, dataLoading, dataError, refreshData } = useApp();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* ── Page header ── */}
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Admin Dashboard</h1>
        <p className="text-muted text-sm" style={{ marginTop: 4 }}>
          User details pulled from the existing account APIs
        </p>
      </div>

      {/* ── Loading state ── */}
      {dataLoading && (
        <div className="card" style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
          Loading user details…
        </div>
      )}

      {/* ── Error state ── */}
      {!dataLoading && dataError && (
        <div className="card" style={{ padding: 20 }}>
          <p className="error-text" style={{ marginBottom: 12 }}>{dataError}</p>
          <button className="btn btn-outline btn-sm" onClick={refreshData}>Try again</button>
        </div>
      )}

      {!dataLoading && !dataError && (
        <>
          {/* Scope notice — see file-level comment above */}
          <div className="card" style={{ padding: "14px 16px", background: "var(--bg)" }}>
            <p className="text-xs text-muted">
              The backend has no endpoint to list all users — every existing route is scoped
              to the logged-in account. This shows the currently logged-in admin's own user
              record and their own groups/expenses/settlements counts, not platform-wide data.
            </p>
          </div>

          {/* ── Empty state: no user on the session (shouldn't normally happen behind Panel's guard) ── */}
          {!user ? (
            <div className="card">
              <div className="empty-state">
                <span className="icon">👤</span>
                <p>No user details available.</p>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="card-title">User Details</div>
              <div className="card-subtitle">From GET /api/me and your account's data</div>

              <div style={{ display: "flex", flexDirection: "column", marginTop: 8 }}>
                <DetailRow label="Name" value={user.name || "—"} />
                <DetailRow label="Email" value={user.email || "—"} />
                <DetailRow
                  label="Joined"
                  value={
                    user.createdAt
                      ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                          year: "numeric", month: "long", day: "numeric",
                        })
                      : "—"
                  }
                />
                <DetailRow label="Groups"      value={groups.length} />
                <DetailRow label="Expenses"    value={expenses.length} />
                <DetailRow label="Settlements" value={settlements.length} last />
              </div>

              {groups.length === 0 && expenses.length === 0 && settlements.length === 0 && (
                <p className="text-xs text-muted" style={{ marginTop: 12 }}>
                  This account has no groups, expenses, or settlements yet.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Small label/value row, used only within this page.
function DetailRow({ label, value, last }) {
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "center",
      fontSize: 14, padding: "10px 0",
      borderBottom: last ? "none" : "1px solid var(--border)",
    }}>
      <span className="text-muted">{label}</span>
      <span style={{ fontWeight: 600 }} className="tabular">{value}</span>
    </div>
  );
}
