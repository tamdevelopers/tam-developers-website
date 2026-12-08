import { Navigate } from "react-router-dom";

// Guards admin pages. Accepts one permission name, or a list where any one of them is enough.
function ProtectedRoute({
  children,
  superAdminOnly = false,
  permission = null,
}) {
  const token = localStorage.getItem("adminToken");

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("adminUser") || "null");
  } catch {
    user = null;
  }

  if (!token || !user) return <Navigate to="/admin/login" replace />;

  const isSuper = user.role === "super_admin";

  if (superAdminOnly && !isSuper)
    return <Navigate to="/admin/dashboard" replace />;

  if (permission && !isSuper) {
    const needed = Array.isArray(permission) ? permission : [permission];
    const granted = user.permissions || [];
    if (!needed.some((p) => granted.includes(p))) {
      return <Navigate to="/admin/dashboard" replace />;
    }
  }

  return children;
}

export default ProtectedRoute;
