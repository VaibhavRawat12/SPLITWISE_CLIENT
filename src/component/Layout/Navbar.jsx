import React from "react";
import { useNavigate } from "react-router-dom";
import { Wallet, LogOut } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";
import { initials } from "../../lib/format.js";

// Navbar = the top bar shown on every logged-in page.
// Contains: logo on the left, user avatar + logout on the right.

export default function Navbar() {
  const { user, logout } = useApp();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      {/* ── Logo ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 8,
          background: "var(--primary)", color: "#fff",
          display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          <Wallet size={18} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1 }}>SplitEase</div>
          <div style={{ fontSize: 10, color: "var(--text-muted)", lineHeight: 1, marginTop: 2 }}>
            Split fairly, settle fast
          </div>
        </div>
      </div>

      {/* ── Right side: user ── */}
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>

        {/* User avatar + name + logout */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Avatar circle with user initials */}
          <div className="avatar" style={{ background: "var(--success-light)", color: "var(--primary)", fontWeight: 700 }}>
            {initials(user?.name || "You")}
          </div>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{user?.name || "You"}</span>
          <button
            onClick={handleLogout}
            className="btn btn-ghost btn-sm"
            title="Log out"
            style={{ color: "var(--danger)" }}
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </header>
  );
}
