import { writeAudit } from "../services/auditService.js";

const SECRET_KEYS = ["password", "token", "password_hash"];
const VERBS = { POST: "create", PUT: "update", PATCH: "update", DELETE: "delete" };

// Removes passwords and shortens long text before saving the request body
const cleanBody = (body) => {
  if (!body || typeof body !== "object") return null;

  const copy = {};
  for (const [key, value] of Object.entries(body)) {
    if (SECRET_KEYS.includes(key)) continue;
    copy[key] = typeof value === "string" && value.length > 200 ? value.slice(0, 200) + "..." : value;
  }
  return Object.keys(copy).length ? copy : null;
};

export function auditLog(req, res, next) {
  // Only record changes: skip reads, and skip login (it writes its own entries)
  const isChange = req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS";
  const isAdminArea = req.originalUrl.startsWith("/api/admin/") || req.originalUrl.startsWith("/api/enquiries/admin");

  if (!isChange || !isAdminArea) return next();

  res.on("finish", () => {
    // Every admin, including the super admin, is recorded. Failed requests are not.
    if (!req.admin || res.statusCode >= 400) return;

    const path = req.originalUrl.split("?")[0].replace(/^\/api\//, "");
    const parts = path.split("/").filter(Boolean);
    const numbers = parts.filter((p) => /^\d+$/.test(p));
    const words = parts.filter((p) => !/^\d+$/.test(p) && p !== "admin");

    const entity = words[0] || "unknown";
    const suffix = words.slice(1).join("_");
    const verb = VERBS[req.method] || req.method.toLowerCase();
    const action = [verb, suffix].filter(Boolean).join("_");

    writeAudit({
      adminId: req.admin.id,
      action,
      entity,
      entityId: numbers[0] ? Number(numbers[0]) : null,
      details: cleanBody(req.body),
      ip: req.ip,
    });
  });

  next();
}