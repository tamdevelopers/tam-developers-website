import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";
import { requireSuperAdmin } from "../middleware/permissions.js";

const router = Router();
const ALLOWED = ["properties_add", "properties_edit", "properties_delete", "approvals", "enquiries_manage", "enquiries_delete", "settings"];
// Reads permissions whether MySQL returns them as an array or as text
const parsePermissions = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return JSON.parse(value || "[]");
  return [];
};

// List all admins (super admin only)
router.get("/", requireSuperAdmin, async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, name, email, role, permissions, is_active, last_login_at FROM admins ORDER BY id",
  );
  res.json({
    admins: rows.map((a) => ({
      ...a,
      permissions: parsePermissions(a.permissions),
      is_active: !!a.is_active,
    })),
  });
});

// Create an admin with a temporary password set by the super admin.
// No email is sent. The admin can change it later with Forgot password.
router.post("/", requireSuperAdmin, async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const permissions = Array.isArray(req.body.permissions) ? req.body.permissions : [];

  if (!name || !email) {
    return res.status(400).json({ message: "Name and email are required." });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "The temporary password must be at least 8 characters." });
  }

  const chosen = permissions.filter((p) => ALLOWED.includes(p));
  const hash = await bcrypt.hash(password, 10);

  try {
    await pool.query(
      `INSERT INTO admins (name, email, password_hash, role, permissions, is_active)
       VALUES (?, ?, ?, 'admin', ?, 1)`,
      [name, email, hash, JSON.stringify(chosen)],
    );
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "An admin with this email already exists." });
    }
    throw err;
  }

  res.status(201).json({ message: `Admin created. Share the temporary password with ${email} privately.` });
});

// Set a new password for an admin (super admin only). Signs out their current sessions.
router.patch("/:id/password", requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid admin ID." });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "The password must be at least 8 characters." });
  }

  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    "UPDATE admins SET password_hash = ?, password_changed_at = NOW() WHERE id = ? AND role = 'admin'",
    [hash, id],
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({ message: "Admin not found, or it is the super admin." });
  }
  res.json({ message: "Password set. Share it with the admin privately." });
});

// Change an admin's permissions (super admin only)
router.patch("/:id/permissions", requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const chosen = (req.body.permissions || []).filter((p) => ALLOWED.includes(p));

  const [result] = await pool.query(
    "UPDATE admins SET permissions = ? WHERE id = ? AND role = 'admin'",
    [JSON.stringify(chosen), id],
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({ message: "Admin not found, or it is the super admin." });
  }
  res.json({ message: "Permissions updated." });
});

// Turn an admin on or off (super admin only)
router.patch("/:id/active", requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const active = req.body.active ? 1 : 0;

  const [result] = await pool.query(
    "UPDATE admins SET is_active = ? WHERE id = ? AND role = 'admin'",
    [active, id],
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({ message: "Admin not found, or it is the super admin." });
  }
  res.json({ message: active ? "Admin activated." : "Admin deactivated." });
});

// Delete an admin (super admin only). The super admin account cannot be deleted.
router.delete("/:id", requireSuperAdmin, async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid admin ID." });
  }

  const [result] = await pool.query("DELETE FROM admins WHERE id = ? AND role = 'admin'", [id]);

  if (result.affectedRows === 0) {
    return res.status(404).json({ message: "Admin not found, or it is the super admin." });
  }
  res.json({ message: "Admin deleted." });
});

export default router;