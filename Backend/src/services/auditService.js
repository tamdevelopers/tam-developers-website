import { pool } from "../config/db.js";

// Saves one audit row. A failure here is logged but never breaks the main action.
export async function writeAudit({ adminId, action, entity, entityId, details, ip }) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (admin_id, action, entity, entity_id, details, ip)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        adminId ?? null,
        action,
        entity,
        entityId ?? null,
        details ? JSON.stringify(details) : null,
        ip || null,
      ],
    );
  } catch (err) {
    console.error("Audit log failed:", err.message);
  }
}

function safeParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// One page of audit logs, newest first.
// role: "super_admin" for super admin rows, "admin" for other admins (and deleted admins).
export async function listAuditLogs({ page = 1, limit = 10, entity = "", role = "" }) {
  const conditions = [];
  const params = [];

  if (entity) {
    conditions.push("a.entity = ?");
    params.push(entity);
  }

  if (role === "super_admin") {
    conditions.push("ad.role = 'super_admin'");
  } else if (role === "admin") {
    conditions.push("(ad.role = 'admin' OR ad.id IS NULL)");
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const offset = (page - 1) * limit;

  const [rows] = await pool.query(
    `SELECT a.id, a.action, a.entity, a.entity_id AS entityId, a.details, a.ip,
            a.created_at AS createdAt,
            ad.name AS adminName, ad.email AS adminEmail, ad.role AS adminRole
       FROM audit_logs a
       LEFT JOIN admins ad ON ad.id = a.admin_id
       ${where}
      ORDER BY a.id DESC
      LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)],
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
       FROM audit_logs a
       LEFT JOIN admins ad ON ad.id = a.admin_id
       ${where}`,
    params,
  );

  return {
    logs: rows.map((r) => ({
      ...r,
      details: typeof r.details === "string" ? safeParse(r.details) : r.details,
    })),
    total: Number(countRows[0]?.total || 0),
  };
}