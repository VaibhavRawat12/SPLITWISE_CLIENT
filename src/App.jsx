import React, { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { AppProvider } from "./context/AppContext.jsx";
import Login from "./component/Login/Login.jsx";
import Signup from "./component/Signup/Signup.jsx";
import AppLayout from "./component/Layout/AppLayout.jsx";
import ProtectedRoute from "./component/ProtectedRoute.jsx";
import PageLoader from "./component/PageLoader.jsx";

// App.jsx defines the URL structure.
// "/" shows Dashboard, "/groups" shows Groups, etc.
// All logged-in pages share AppLayout (Navbar + Sidebar).
// ProtectedRoute redirects to /login if not logged in.
//
// Lazy loading: Login and Signup are loaded eagerly (static imports) since
// one of them is almost always the very first screen an unauthenticated
// visitor sees — there's nothing to gain by code-splitting the entry point.
// AppLayout and ProtectedRoute are also eager: they're structural (every
// protected route needs them to even decide what to render), not page
// content, so splitting them out would just add an extra chunk on the
// critical path for zero benefit.
//
// Everything *inside* AppLayout — Dashboard, Groups, History, Settle,
// Settings — is lazy-loaded with React.lazy(), since a user only ever
// downloads the one page they're actually navigating to, instead of all
// five bundled into the initial load. Suspense wraps the nested <Routes>
// once, so switching between lazy pages shows the same lightweight
// fallback rather than re-mounting a new Suspense boundary per route.
const Dashboard = lazy(() => import("./component/Dashboard/Dashboard.jsx"));
const Groups    = lazy(() => import("./component/Groups/Groups.jsx"));
const History   = lazy(() => import("./component/History/History.jsx"));
const Settle    = lazy(() => import("./component/Settle/Settle.jsx"));
const Settings  = lazy(() => import("./component/Settings/Settings.jsx"));
// Admin: a separate, self-contained layout (Panel.jsx) + single page
// (Dashboard.jsx) living in its own src/admin/ folder — not nested under
// AppLayout/Sidebar, since regular-user navigation doesn't apply here.
const Panel     = lazy(() => import("./admin/Panel.jsx"));

export default function App() {
  return (
    <AppProvider>
      <Routes>
        {/* Public pages — no sidebar/navbar, loaded eagerly (initial-load critical) */}
        <Route path="/login"  element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Protected pages — wrapped with Navbar + Sidebar */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <Suspense fallback={<PageLoader />}>
                <Dashboard />
              </Suspense>
            }
          />
          <Route
            path="groups"
            element={
              <Suspense fallback={<PageLoader />}>
                <Groups />
              </Suspense>
            }
          />
          <Route
            path="history"
            element={
              <Suspense fallback={<PageLoader />}>
                <History />
              </Suspense>
            }
          />
          <Route
            path="settle"
            element={
              <Suspense fallback={<PageLoader />}>
                <Settle />
              </Suspense>
            }
          />
          <Route
            path="settings"
            element={
              <Suspense fallback={<PageLoader />}>
                <Settings />
              </Suspense>
            }
          />
        </Route>

        {/* Admin — its own layout (Panel.jsx), not nested inside AppLayout/Sidebar.
            Still behind ProtectedRoute (must be logged in); Panel.jsx itself
            enforces the admin-email check and bounces non-admins to "/". */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <Suspense fallback={<PageLoader />}>
                <Panel />
              </Suspense>
            </ProtectedRoute>
          }
        />
      </Routes>
    </AppProvider>
  );
}
