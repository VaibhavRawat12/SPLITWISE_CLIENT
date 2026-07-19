import React, { useState } from "react";
import { X } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";
import { EMOJI_CHOICES } from "../../lib/constants.js";

// NewGroupModal = popup to create OR edit a group, depending on props.
// Props:
//   group     — pass an existing group object to open in Edit mode;
//               omit (or pass null/undefined) for Create mode
//   onClose   — close the modal
//   onCreated — called with the new group object after a successful create
//   onUpdated — called with the updated group object after a successful edit

export default function NewGroupModal({ group, onClose, onCreated, onUpdated }) {
  const { createGroup, editGroup, user } = useApp();
  const isEditMode = Boolean(group);

  const [name,        setName]        = useState(group?.name || "");
  const [emoji,       setEmoji]       = useState(group?.emoji || EMOJI_CHOICES[0]);
  // Edit mode prefills every existing member (including you); create mode
  // starts blank since "you" gets added automatically on submit.
  const [membersText, setMembersText] = useState(group?.members?.join(", ") || "");
  const [error,       setError]       = useState("");
  const [submitting,  setSubmitting]  = useState(false);

  function handleSubmit(e) {
    e.preventDefault();

    if (!name.trim()) {
      setError("Give your group a name.");
      return;
    }

    let members;
    if (isEditMode) {
      // Edit mode: the field already shows the full member list, so use
      // exactly what's typed — nothing gets auto-added here.
      members = Array.from(new Set(membersText.split(",").map((s) => s.trim()).filter(Boolean)));
      if (members.length === 0) {
        setError("A group needs at least one member.");
        return;
      }
    } else {
      // Create mode: parse "Alice, Bob, Charlie" → ["Alice", "Bob", "Charlie"],
      // and make sure you're included (Set removes duplicates in case you typed your own name).
      const you   = user?.name || "You";
      const extra = membersText.split(",").map((s) => s.trim()).filter(Boolean);
      members = Array.from(new Set([you, ...extra]));
    }

    setError("");
    setSubmitting(true);

    // createGroup/editGroup come from AppContext — they call the backend and update state
    const action = isEditMode
      ? editGroup(group.id, { name: name.trim(), emoji, members })
      : createGroup({ name: name.trim(), emoji, members });

    action
      .then((savedGroup) => {
        if (isEditMode) onUpdated?.(savedGroup); // notify parent component
        else onCreated?.(savedGroup);
        onClose();
      })
      .catch((err) => {
        setError(err.message || `Couldn't ${isEditMode ? "update" : "create"} this group. Please try again.`);
        setSubmitting(false);
      });
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
          <h2 className="modal-title">{isEditMode ? "Edit Group" : "Create a Group"}</h2>
          <button className="btn btn-ghost" style={{ padding: 4 }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="modal-subtitle">
          {isEditMode ? "Update your group's details" : "Add people you split bills with"}
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Group name */}
          <div>
            <label className="label">Group name</label>
            <input
              className="input"
              placeholder='e.g. "Goa Trip 2025"'
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              disabled={submitting}
            />
          </div>

          {/* Emoji picker */}
          <div>
            <label className="label">Pick an icon</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
              {EMOJI_CHOICES.map((em) => (
                <button
                  type="button"
                  key={em}
                  onClick={() => setEmoji(em)}
                  className={"emoji-btn" + (emoji === em ? " selected" : "")}
                  disabled={submitting}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          {/* Members */}
          <div>
            <label className="label">Members</label>
            <input
              className="input"
              placeholder="Alice, Bob, Priya (comma separated)"
              value={membersText}
              onChange={(e) => setMembersText(e.target.value)}
              disabled={submitting}
            />
            {!isEditMode && (
              <p className="text-xs text-muted" style={{ marginTop: 4 }}>
                You're added automatically.
              </p>
            )}
          </div>

          {error && <p className="error-text">{error}</p>}

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? (isEditMode ? "Saving…" : "Creating…")
                : (isEditMode ? "Save Changes" : "Create Group")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
