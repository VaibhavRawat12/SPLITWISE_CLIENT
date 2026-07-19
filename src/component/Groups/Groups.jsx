import React, { useState, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";
import { fmt, initials } from "../../lib/format.js";
// Lazy-loaded: this modal's code is only downloaded once the user actually
// clicks "Create Group" or "Edit", not as part of the Groups page's own initial chunk.
const NewGroupModal = lazy(() => import("./NewGroupModal.jsx"));

// Groups page = shows all your groups as cards.
// You can click a group to filter the dashboard to that group.
// You can also create, edit, and delete groups here.

export default function Groups() {
  const {
    groups, expenses, activeGroupId, setActiveGroupId, deleteGroup,
    dataLoading, dataError, refreshData,
  } = useApp();
  const navigate = useNavigate();

  const [showModal,     setShowModal]     = useState(false); // create/edit modal open?
  const [editingGroup,  setEditingGroup]  = useState(null);  // group being edited, or null = create mode

  const [confirmDelete, setConfirmDelete] = useState(null);  // group pending delete confirmation
  const [deletingId,    setDeletingId]    = useState(null);  // group id currently being deleted
  const [deleteError,   setDeleteError]   = useState("");    // error shown inside the confirm dialog

  const [actionError,   setActionError]   = useState("");    // banner: edit failed
  const [actionSuccess, setActionSuccess] = useState("");    // banner: edit/delete succeeded

  // When a group card is clicked:
  // 1. Set it as the active group (so dashboard filters to it)
  // 2. Navigate to the dashboard
  function openGroup(id) {
    setActiveGroupId(id);
    navigate("/");
  }

  function openCreateModal() {
    setActionError("");
    setActionSuccess("");
    setEditingGroup(null);
    setShowModal(true);
  }

  function openEditModal(g) {
    setActionError("");
    setActionSuccess("");
    setEditingGroup(g);
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingGroup(null);
  }

  function askDeleteConfirmation(g) {
    setDeleteError("");
    setConfirmDelete(g);
  }

  async function confirmAndDelete() {
    if (!confirmDelete) return;
    const groupId   = confirmDelete.id;
    const groupName = confirmDelete.name;

    setDeleteError("");
    setDeletingId(groupId);
    try {
      await deleteGroup(groupId);
      setConfirmDelete(null);
      setActionSuccess(`"${groupName}" was deleted.`);
    } catch (err) {
      setDeleteError(err.message || "Couldn't delete this group. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* ── Page header ── */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Your Groups</h1>
          <p className="text-muted text-sm" style={{ marginTop: 4 }}>
            Every shared pot of money, in one place
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={15} /> Create Group
        </button>
      </div>

      {/* ── Loading state (first fetch after login/session-restore) ── */}
      {dataLoading && (
        <div className="card" style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
          Loading your groups…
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
      {/* Success / error banners for edit + delete actions */}
      {actionSuccess && <p className="success-text">{actionSuccess}</p>}
      {actionError && <p className="error-text">{actionError}</p>}

      {/* ── Group cards grid ── */}
      <div className="grid-3">
        {groups.map((g) => {
          // Get all expenses for this specific group
          const groupExpenses = expenses.filter((e) => e.groupId === g.id);
          const totalSpent    = groupExpenses.reduce((sum, e) => sum + e.amount, 0);
          const isSelected    = activeGroupId === g.id;
          const isDeleting    = deletingId === g.id;

          return (
            <div
              key={g.id}
              role="button"
              tabIndex={0}
              onClick={() => !isDeleting && openGroup(g.id)}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !isDeleting) {
                  e.preventDefault();
                  openGroup(g.id);
                }
              }}
              className={"group-card" + (isSelected ? " active" : "")}
              style={{ position: "relative", opacity: isDeleting ? 0.6 : 1 }}
            >
              {/* Edit / Delete actions — stopPropagation so clicking these
                  doesn't also trigger openGroup() on the card underneath */}
              <div
                style={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 4 }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 5 }}
                  title="Edit group"
                  onClick={() => openEditModal(g)}
                  disabled={isDeleting}
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 5, color: "var(--danger)" }}
                  title="Delete group"
                  onClick={() => askDeleteConfirmation(g)}
                  disabled={isDeleting}
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {/* Group emoji icon */}
              <div style={{
                fontSize: 24, marginBottom: 12,
                width: 44, height: 44, borderRadius: 12,
                background: "var(--bg)", border: "1px solid var(--border)",
                display: "flex", alignItems: "center", justifyContent: "center"
              }}>
                {g.emoji}
              </div>

              {/* Group name + stats */}
              <div style={{ fontWeight: 700, fontSize: 15 }}>{g.name}</div>
              <div className="text-muted text-sm" style={{ marginTop: 2 }}>
                {g.members.length} members · {groupExpenses.length} expenses
              </div>

              {/* Total amount spent */}
              <div style={{ fontWeight: 700, fontSize: 20, marginTop: 12 }} className="tabular">
                {fmt(totalSpent)}
              </div>

              {/* Member avatar row */}
              <div style={{ display: "flex", marginTop: 12 }}>
                {g.members.slice(0, 5).map((m) => (
                  <div
                    key={m}
                    className="avatar"
                    style={{ marginLeft: -6, fontSize: 10, border: "2px solid var(--surface)" }}
                    title={m}
                  >
                    {initials(m)}
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Dashed "create new group" card */}
        <button className="group-card-add" onClick={openCreateModal}>
          <Plus size={22} />
          <span>Create a group</span>
        </button>
      </div>
      </>
      )}

      {/* Create/Edit Group Modal — code-split and loaded on demand */}
      {showModal && (
        <Suspense fallback={null}>
          <NewGroupModal
            group={editingGroup}
            onClose={closeModal}
            onCreated={(g) => openGroup(g.id)}
            onUpdated={(g) => setActionSuccess(`"${g.name}" was updated.`)}
          />
        </Suspense>
      )}

      {/* Delete confirmation dialog */}
      {confirmDelete && (
        <div
          className="modal-backdrop"
          onClick={() => { if (!deletingId) setConfirmDelete(null); }}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380 }}>
            <h2 className="modal-title">Delete "{confirmDelete.name}"?</h2>
            <p className="modal-subtitle">
              This permanently deletes this group along with all of its expenses and settlements.
              This can't be undone.
            </p>

            {deleteError && <p className="error-text">{deleteError}</p>}

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmDelete(null)}
                disabled={deletingId === confirmDelete.id}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: "var(--danger)" }}
                onClick={confirmAndDelete}
                disabled={deletingId === confirmDelete.id}
              >
                {deletingId === confirmDelete.id ? "Deleting…" : "Delete Group"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
