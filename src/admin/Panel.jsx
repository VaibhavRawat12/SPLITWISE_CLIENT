import React from "react";
import { Navigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { isAdminEmail } from "../lib/constants.js";
import Navbar from "../component/Layout/Navbar.jsx";
import Dashboard from "./Dashboard.jsx";

// Panel.jsx = the admin layout. It:
//   1. Reuses the existing Navbar (same shared chrome as the regular app —
//      keeps the UI consistent instead of inventing a new admin header).
//   2. Renders Dashboard.jsx as the single page of admin content.
//   3. Gatekeeps access: only a configured admin email (see
//      lib/constants.js -> isAdminEmail) ever sees this layout. Anyone else
//      is bounced to "/". This keeps the whole admin feature to exactly the
//      two files requested — no separate route-guard component needed.

export default function Panel() {
  const { user, authLoading } = useApp();

  if (authLoading) {
    return (
      <div style={{
        minHeight: "100vh", display: "flex", alignItems: "center",
        justifyContent: "center", color: "var(--text-muted)", fontSize: 14
      }}>
        Loading your session…
      </div>
    );
  }

  if (!isAdminEmail(user?.email)) return <Navigate to="/" replace />;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <Navbar />
      <main style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 20px" }}>
        <Dashboard />
      </main>
    </div>
  );
}
