const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns an error message string, or null if the form is valid.
export function validateLogin({ email, password }) {
  if (!email?.trim()) return "Email is required.";
  if (!EMAIL_RE.test(email.trim())) return "Enter a valid email address.";
  if (!password?.trim()) return "Password is required.";
  return null;
}

export function validateSignup({ name, email, password }) {
  if (!name?.trim()) return "Name is required.";
  if (!email?.trim()) return "Email is required.";
  if (!EMAIL_RE.test(email.trim())) return "Enter a valid email address.";
  if (!password?.trim()) return "Password is required.";
  if (password.length < 6) return "Password must be at least 6 characters.";
  return null;
}

export function validateProfile({ name }) {
  if (!name?.trim()) return "Name is required.";
  return null;
}

export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  if (!currentPassword?.trim()) return "Enter your current password.";
  if (!newPassword?.trim()) return "Enter a new password.";
  if (newPassword.length < 6) return "New password must be at least 6 characters.";
  if (newPassword === currentPassword) return "New password must be different from the current password.";
  if (confirmPassword !== undefined && newPassword !== confirmPassword) return "New passwords don't match.";
  return null;
}
