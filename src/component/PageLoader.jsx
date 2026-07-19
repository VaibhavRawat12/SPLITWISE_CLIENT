import React from "react";

// Shown briefly while a lazy-loaded page's JS chunk is being fetched.
// Styled to match the loading states already used inside individual pages
// (e.g. Dashboard/Groups/History/Settle "Loading…" cards), so there's no
// visual mismatch between this route-level fallback and a page's own
// first-fetch loading state that appears right after it.
export default function PageLoader() {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "center",
      minHeight: 240, color: "var(--text-muted)", fontSize: 14
    }}>
      Loading…
    </div>
  );
}
