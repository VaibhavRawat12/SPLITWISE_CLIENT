import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Sidebar from "./Sidebar.jsx";

// AppLayout = the shell that wraps every logged-in page.
// It shows:
//   - Navbar  → the top bar (logo, user menu)
//   - Sidebar → the left panel (navigation links + group filter)
//   - <Outlet> → the actual page content (Dashboard, Groups, etc.)
//
// CSS classes: .navbar, .sidebar, .main-content are all defined in index.css

export default function AppLayout() {
  return (
    <div>
      {/* Top bar — fixed, full width */}
      <Navbar />

      {/* Left sidebar — fixed, below the navbar */}
      <Sidebar />

      {/* Page content — pushed right of sidebar and below navbar */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
