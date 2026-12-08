// Every permission an admin can be given, in the order shown when creating an admin
export const ALL_PERMISSIONS = [
  "properties_add",
  "properties_edit",
  "properties_delete",
  "approvals",
  "enquiries_manage",
  "enquiries_delete",
  "settings",
];

const isSuper = (req) => req.admin?.role === "super_admin";
const granted = (req) => req.admin?.permissions || [];

// Passes if the admin has ANY of the listed permissions. Super admins always pass.
export function requireAnyPermission(...permissions) {
  return (req, res, next) => {
    if (isSuper(req) || permissions.some((p) => granted(req).includes(p))) return next();
    res.status(403).json({ message: "You do not have access to this feature." });
  };
}

// Passes only if the admin has this permission
export function requirePermission(permission) {
  return requireAnyPermission(permission);
}

// Passes only for super admins
export function requireSuperAdmin(req, res, next) {
  if (isSuper(req)) return next();
  res.status(403).json({ message: "Only the super admin can do this." });
}

// Manage Properties routes, checked by the kind of request:
// - viewing: any Manage Properties permission, or approvals
// - approve or reject (status change): approvals
// - adding a new property: Add
// - deleting a whole property: Delete
// - anything else (edit, photos, videos, location, position, featured): Edit
export function propertyAccess(req, res, next) {
  const path = req.path || "/";
  const isRoot = path === "/" || path === "";
  const isSingle = /^\/\d+\/?$/.test(path);

  if (req.method === "GET") {
    return requireAnyPermission("properties_add", "properties_edit", "properties_delete", "approvals")(req, res, next);
  }
  if (req.method === "PATCH" && path.endsWith("/status")) {
    return requireAnyPermission("approvals")(req, res, next);
  }
  if (req.method === "POST" && isRoot) {
    return requireAnyPermission("properties_add")(req, res, next);
  }
  if (req.method === "DELETE" && isSingle) {
    return requireAnyPermission("properties_delete")(req, res, next);
  }
  return requireAnyPermission("properties_edit")(req, res, next);
}