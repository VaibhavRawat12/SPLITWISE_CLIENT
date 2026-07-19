import React, { useState } from "react";
import { useApp } from "../../context/AppContext.jsx";
import { validateProfile, validatePasswordChange } from "../../lib/validation.js";
import { initials } from "../../lib/format.js";

// Settings page = manage your account.
//   1. Profile Information — name (editable), email (read-only)
//   2. Change Password — current + new + confirm
// Each section is its own card with its own loading/success/error state,
// matching the same card/label/input/btn styling used on every other page.

export default function Settings() {
  const { user, updateProfile, changePassword } = useApp();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* ── Page header ── */}
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Settings</h1>
        <p className="text-muted text-sm" style={{ marginTop: 4 }}>
          Manage your profile and password
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 560 }}>
        <ProfileCard user={user} updateProfile={updateProfile} />
        <PasswordCard changePassword={changePassword} />
      </div>
    </div>
  );
}

// ── Profile Information ─────────────────────────────────────────────────
function ProfileCard({ user, updateProfile }) {
  const [name,      setName]      = useState(user?.name || "");
  const [error,     setError]     = useState("");
  const [success,   setSuccess]   = useState("");
  const [saving,    setSaving]    = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSuccess("");

    const validationError = validateProfile({ name });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setSaving(true);
    try {
      await updateProfile(name.trim());
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Couldn't update your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <div className="card-title">Profile Information</div>
      <div className="card-subtitle">Your name and email address</div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div className="avatar" style={{
          width: 48, height: 48, fontSize: 16,
          background: "var(--success-light)", color: "var(--primary)", fontWeight: 700
        }}>
          {initials(user?.name || "You")}
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{user?.name || "You"}</div>
          <div className="text-xs text-muted">{user?.email}</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <label className="label" htmlFor="settings-name">Name</label>
          <input
            id="settings-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={saving}
          />
        </div>

        <div>
          <label className="label" htmlFor="settings-email">Email</label>
          <input
            id="settings-email"
            className="input"
            value={user?.email || ""}
            disabled
            title="Email can't be changed"
          />
          <p className="text-xs text-muted" style={{ marginTop: 4 }}>
            Your email can't be changed.
          </p>
        </div>

        {error && <p className="error-text">{error}</p>}
        {success && <p className="success-text">{success}</p>}

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Change Password ──────────────────────────────────────────────────────
function PasswordCard({ changePassword }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error,           setError]           = useState("");
  const [success,         setSuccess]         = useState("");
  const [saving,          setSaving]          = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSuccess("");

    const validationError = validatePasswordChange({ currentPassword, newPassword, confirmPassword });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setSuccess("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Couldn't change your password. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <div className="card-title">Change Password</div>
      <div className="card-subtitle">Use a password you don't use anywhere else</div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <label className="label" htmlFor="current-password">Current password</label>
          <input
            id="current-password"
            className="input"
            type="password"
            placeholder="••••••••"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={saving}
          />
        </div>

        <div>
          <label className="label" htmlFor="new-password">New password</label>
          <input
            id="new-password"
            className="input"
            type="password"
            placeholder="••••••••"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={saving}
          />
        </div>

        <div>
          <label className="label" htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            className="input"
            type="password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={saving}
          />
        </div>

        {error && <p className="error-text">{error}</p>}
        {success && <p className="success-text">{success}</p>}

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Change Password"}
          </button>
        </div>
      </form>
    </div>
  );
}
