import React, { useState } from "react";
import { X } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";
import { CATEGORIES } from "../../lib/constants.js";

// AddExpenseModal = popup form to log a new expense.
// Props:
//   onClose — called when the user closes the modal
//
// "Who paid?" supports MULTIPLE payers (e.g. two people jointly covered a
// bill) using the same chip multi-select pattern as "Split among" below it,
// including an "Everyone" shortcut for both.

export default function AddExpenseModal({ onClose }) {
  const { groups, activeGroup, addExpense, user } = useApp();

  // Form state — one useState per field (beginner-friendly, no complex object state)
  const [description, setDescription] = useState("");
  const [amount,      setAmount]      = useState("");
  const [category,    setCategory]    = useState("food");
  const [groupId,     setGroupId]     = useState(activeGroup?.id || groups[0]?.id || "");
  const [paidBy,      setPaidBy]      = useState(user?.name ? [user.name] : []); // array of members who paid
  const [splitAmong,  setSplitAmong]  = useState([]); // array of member names who share this expense
  const [error,       setError]       = useState("");
  const [submitting,  setSubmitting]  = useState(false);

  // When the user changes the group, reset both paidBy and splitAmong —
  // the previous group's member names may not exist in the new group.
  function handleGroupChange(id) {
    setGroupId(id);
    setSplitAmong([]);
    const g = groups.find((g) => g.id === id);
    setPaidBy(g && user?.name && g.members.includes(user.name) ? [user.name] : []);
  }

  // Toggle a member in/out of the "who paid" list
  function togglePayer(m) {
    setPaidBy((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  }

  // Toggle a member in/out of the "split among" list
  function toggleMember(m) {
    setSplitAmong((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  }

  // The members of the currently selected group
  const selectedGroup = groups.find((g) => g.id === groupId);
  const members       = selectedGroup?.members || [];

  function handleSubmit(e) {
    e.preventDefault();

    // Validation — check that all required fields are filled
    if (!description.trim())        return setError("Give this expense a description.");
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0)
                                    return setError("Enter a valid amount.");
    if (!groupId)                   return setError("Select a group.");
    if (paidBy.length === 0)        return setError("Select at least one payer.");
    if (splitAmong.length === 0)    return setError("Select at least one person to split with.");

    setError("");
    setSubmitting(true);

    // addExpense comes from AppContext — it calls the backend and updates state
    addExpense({
      description:  description.trim(),
      amount:       Number(amount),
      category,
      groupId,
      paidBy,
      splitAmong,
    })
      .then(() => {
        onClose(); // close the modal after saving
      })
      .catch((err) => {
        setError(err.message || "Couldn't save this expense. Please try again.");
        setSubmitting(false);
      });
  }

  return (
    // The dark background overlay — clicking it closes the modal
    <div className="modal-backdrop" onClick={onClose}>
      {/* The white modal box — stop click from bubbling to backdrop */}
      <div className="modal" onClick={(e) => e.stopPropagation()}>

        {/* Modal header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
          <h2 className="modal-title">Add an Expense</h2>
          <button className="btn btn-ghost" style={{ padding: 4 }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="modal-subtitle">Record what was spent and who owes who</p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Description */}
          <div>
            <label className="label">What was it for?</label>
            <input
              className="input"
              placeholder='e.g. "Dinner at Punjab Grill"'
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              autoFocus
            />
          </div>

          {/* Amount + Category side by side */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="label">Amount (₹)</label>
              <input
                className="input"
                type="number"
                min="1"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{c.icon} {c.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Group selector — hidden if only one group exists */}
          {groups.length > 1 && (
            <div>
              <label className="label">Group</label>
              <select className="select" value={groupId} onChange={(e) => handleGroupChange(e.target.value)}>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.emoji} {g.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Who paid? — multi-select chips, same pattern as "Split among" below */}
          {members.length > 0 && (
            <div>
              <label className="label">Who paid?</label>
              <p className="text-xs text-muted" style={{ marginBottom: 8 }}>
                Tap everyone who contributed to this payment
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {members.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => togglePayer(m)}
                    className={"member-chip" + (paidBy.includes(m) ? " on" : "")}
                  >
                    {paidBy.includes(m) ? "✓" : "+"} {m}
                  </button>
                ))}
                {/* "Everyone" shortcut */}
                <button
                  type="button"
                  onClick={() => setPaidBy(members)}
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: 12 }}
                >
                  Everyone
                </button>
              </div>
            </div>
          )}

          {/* Split among — toggle chips for each member */}
          {members.length > 0 && (
            <div>
              <label className="label">Split among</label>
              <p className="text-xs text-muted" style={{ marginBottom: 8 }}>
                Tap each person who shares this expense
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {members.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => toggleMember(m)}
                    className={"member-chip" + (splitAmong.includes(m) ? " on" : "")}
                  >
                    {splitAmong.includes(m) ? "✓" : "+"} {m}
                  </button>
                ))}
                {/* "Everyone" shortcut */}
                <button
                  type="button"
                  onClick={() => setSplitAmong(members)}
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: 12 }}
                >
                  Everyone
                </button>
              </div>
            </div>
          )}

          {/* Error message */}
          {error && <p className="error-text">{error}</p>}

          {/* Footer buttons */}
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving…" : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
