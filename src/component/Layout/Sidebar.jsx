import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, Users, History, ArrowLeftRight, Plus, Settings
} from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";

// Sidebar = the permanent left panel shown on all logged-in pages.
// It never collapses — it's always visible (not a hamburger/drawer).
//
// Contains:
//   1. Main navigation links (Dashboard, Groups, History, Settle Up)
//   2. A "Your Groups" section so you can filter expenses by group

// These are the main navigation items.
// Each has: a path (URL), a label (text), and an icon (from lucide-react).
const NAV_ITEMS = [
  { to: "/",        label: "Dashboard",  icon: LayoutDashboard },
  { to: "/groups",  label: "Groups",     icon: Users           },
  { to: "/history", label: "History",    icon: History         },
  { to: "/settle",  label: "Settle Up",  icon: ArrowLeftRight  },
  { to: "/settings",label: "Settings",   icon: Settings        },
];

export default function Sidebar() {
  const { groups, activeGroupId, setActiveGroupId } = useApp();

  // When a group pill is clicked, we set it as the active filter.
  // "all" means show all groups (no filter).
  function handleGroupClick(id) {
    setActiveGroupId(id === activeGroupId ? "all" : id);
  }

  return (
    <aside className="sidebar">

      {/* ── Main navigation ── */}
      <div className="sidebar-label">Menu</div>

      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"} // "end" prevents "/" from matching every route
          className={({ isActive }) =>
            "sidebar-link" + (isActive ? " active" : "")
          }
        >
          <Icon size={16} />
          {label}
        </NavLink>
      ))}

      {/* ── Groups filter ── */}
      {/* Clicking a group filters the dashboard to show only that group's data */}
      <div className="sidebar-label" style={{ marginTop: 16 }}>Your Groups</div>

      {/* "All groups" pill — clears the filter */}
      <button
        onClick={() => setActiveGroupId("all")}
        className={"group-pill" + (activeGroupId === "all" ? " active" : "")}
      >
        🌐 All groups
      </button>

      {/* One pill per group */}
      {groups.map((g) => (
        <button
          key={g.id}
          onClick={() => handleGroupClick(g.id)}
          className={"group-pill" + (activeGroupId === g.id ? " active" : "")}
        >
          {g.emoji} {g.name}
        </button>
      ))}

      {/* Quick shortcut to create a new group */}
      <NavLink
        to="/groups"
        style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "7px 12px", marginTop: 4,
          fontSize: 13, color: "var(--text-muted)",
          textDecoration: "none", borderRadius: 8,
          border: "1px dashed var(--border)"
        }}
      >
        <Plus size={13} /> New group
      </NavLink>
    </aside>
  );
}
