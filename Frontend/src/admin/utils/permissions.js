// Reads the logged-in admin from the saved login
export function getUser() {
  try {
    return JSON.parse(localStorage.getItem("adminUser") || "null");
  } catch {
    return null;
  }
}

// True if the admin has ANY of the listed permissions. Super admins can do everything.
export function can(...permissions) {
  const user = getUser();
  if (!user) return false;
  if (user.role === "super_admin") return true;

  const granted = user.permissions || [];
  return permissions.some((p) => granted.includes(p));
}