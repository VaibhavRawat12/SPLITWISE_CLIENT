import React from "react";
import { Navigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";

// ProtectedRoute: while we're still verifying a stored session, show a
// brief loading state (avoids flashing the login page on refresh).
// Once that's settled, redirect to /login if there's no user, otherwise
// render whatever children were passed in.
// Usage: <ProtectedRoute><SomePage /></ProtectedRoute>

export default function ProtectedRoute({ children }) {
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

  if (!user) return <Navigate to="/login" replace />;
  return children;
}
