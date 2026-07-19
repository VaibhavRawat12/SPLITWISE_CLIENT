export const CATEGORIES = [
  { key: "food",      label: "Food & Drinks",    icon: "🍽️" },
  { key: "transport", label: "Transport",         icon: "🚌" },
  { key: "stay",      label: "Accommodation",    icon: "🏨" },
  { key: "shopping",  label: "Shopping",          icon: "🛍️" },
  { key: "fun",       label: "Entertainment",     icon: "🎉" },
  { key: "health",    label: "Health",            icon: "💊" },
  { key: "bills",     label: "Bills & Utilities", icon: "📄" },
  { key: "other",     label: "Other",             icon: "📦" },
];
export function categoryIcon(key)  { return CATEGORIES.find((c) => c.key === key)?.icon  || "📦"; }
export function categoryLabel(key) { return CATEGORIES.find((c) => c.key === key)?.label || "Other"; }
export const EMOJI_CHOICES = ["✈️","🏖️","🏠","🎉","🍕","🏔️","🚗","💼","🎮","⚽","🎸","🐶"];

// ── Admin access ──────────────────────────────────────────────────────────
// The backend has no "role" or "isAdmin" field on the User model — admin
// access here is purely a frontend check against this configured allowlist.
// Configurable via VITE_ADMIN_EMAILS (comma-separated) so it isn't hardcoded
// in source; falls back to an empty list (nobody is admin) if unset.
export const ADMIN_EMAILS = (import.meta.env.VITE_ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function isAdminEmail(email) {
  return Boolean(email) && ADMIN_EMAILS.includes(email.trim().toLowerCase());
}
