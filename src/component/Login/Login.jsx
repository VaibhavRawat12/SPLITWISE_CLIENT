import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Wallet } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";
import { validateLogin } from "../../lib/validation.js";
import { isAdminEmail } from "../../lib/constants.js";

// Login page = email + password form, backed by the real /api/login
// endpoint. Client-side validation runs before any network call; the
// submit button shows a loading state while the request is in flight,
// a success message is shown briefly before redirecting to the dashboard,
// and any backend error (wrong password, user not found, etc.) is
// surfaced in the same error message spot as before.

// How long the success message stays on screen before we redirect.
const SUCCESS_REDIRECT_DELAY_MS = 900;

export default function Login() {
  const navigate = useNavigate();
  const { login } = useApp();

  const [email,      setEmail]      = useState("");
  const [password,   setPassword]   = useState("");
  const [error,      setError]      = useState("");
  const [success,    setSuccess]    = useState("");
  const [loading,    setLoading]    = useState(false); // true while the request is in flight
  const [redirecting, setRedirecting] = useState(false); // true during the post-success delay

  // Tracks the pending redirect timer so we can cancel it if the
  // component unmounts before it fires (e.g. user navigates away manually).
  const redirectTimer = useRef(null);
  useEffect(() => {
    return () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault(); // stop page from reloading

    // Guard against duplicate submissions — a fast double Enter/click could
    // otherwise fire two requests before the button has re-rendered as disabled.
    if (loading || redirecting) return;

    const validationError = validateLogin({ email, password });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const loggedInUser = await login(email.trim(), password);
      setLoading(false);
      const goingToAdmin = isAdminEmail(loggedInUser?.email);
      setSuccess(
        goingToAdmin
          ? "Login successful! Taking you to the admin dashboard…"
          : "Login successful! Taking you to your dashboard…"
      );
      setRedirecting(true);
      redirectTimer.current = setTimeout(() => {
        // Admin emails go to /admin, everyone else goes to the normal dashboard.
        navigate(goingToAdmin ? "/admin" : "/");
      }, SUCCESS_REDIRECT_DELAY_MS);
    } catch (err) {
      setError(err.message || "Couldn't log in. Please try again.");
      setLoading(false);
    }
  }

  const busy = loading || redirecting;

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center",
      justifyContent: "center", background: "var(--bg)", padding: 16
    }}>
      <div style={{ width: "100%", maxWidth: 380 }}>

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12,
            background: "var(--primary)", color: "#fff",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            marginBottom: 12
          }}>
            <Wallet size={22} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Welcome back</h1>
          <p className="text-muted text-sm" style={{ marginTop: 4 }}>
            Log in to see who owes you
          </p>
        </div>

        {/* Form card */}
        <div className="card">
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            <div>
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
              />
            </div>

            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                className="input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
              />
            </div>

            {/* Error message — only shown if error is non-empty */}
            {error && <p className="error-text">{error}</p>}
            {/* Success message — only shown after a successful login, right before redirecting */}
            {success && <p className="success-text">{success}</p>}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", justifyContent: "center", marginTop: 4 }}
              disabled={busy}
            >
              {redirecting ? "Redirecting…" : loading ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="text-muted text-sm" style={{ marginTop: 20, textAlign: "center" }}>
            No account?{" "}
            <Link to="/signup" style={{ color: "var(--primary)", fontWeight: 600 }}>
              Sign up free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
