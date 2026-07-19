import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Wallet } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";
import { validateSignup } from "../../lib/validation.js";

// Signup page = create an account with name + email + password, backed by
// the real /api/signup endpoint. Same validate → loading → success →
// (delayed) redirect → error pattern as Login.

// How long the success message stays on screen before we redirect.
const SUCCESS_REDIRECT_DELAY_MS = 900;

export default function Signup() {
  const navigate = useNavigate();
  const { register } = useApp();

  const [name,       setName]       = useState("");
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
    e.preventDefault();

    // Guard against duplicate submissions — a fast double Enter/click could
    // otherwise fire two requests before the button has re-rendered as disabled.
    if (loading || redirecting) return;

    const validationError = validateSignup({ name, email, password });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      setLoading(false);
      setSuccess("Account created successfully! Taking you to your dashboard…");
      setRedirecting(true);
      redirectTimer.current = setTimeout(() => {
        navigate("/"); // go to dashboard, only after the success message has been shown
      }, SUCCESS_REDIRECT_DELAY_MS);
    } catch (err) {
      setError(err.message || "Couldn't create your account. Please try again.");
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
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Create your account</h1>
          <p className="text-muted text-sm" style={{ marginTop: 4 }}>
            Start splitting bills with friends
          </p>
        </div>

        {/* Form card */}
        <div className="card">
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            <div>
              <label className="label" htmlFor="name">Your name</label>
              <input
                id="name"
                className="input"
                placeholder="Alex"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                disabled={busy}
              />
            </div>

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

            {error && <p className="error-text">{error}</p>}
            {success && <p className="success-text">{success}</p>}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", justifyContent: "center", marginTop: 4 }}
              disabled={busy}
            >
              {redirecting ? "Redirecting…" : loading ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="text-muted text-sm" style={{ marginTop: 20, textAlign: "center" }}>
            Already have an account?{" "}
            <Link to="/login" style={{ color: "var(--primary)", fontWeight: 600 }}>
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
