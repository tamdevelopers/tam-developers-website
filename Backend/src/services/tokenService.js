import crypto from "crypto";
import { pool } from "../config/db.js";

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

// Creates a one-time link token. Any older unused token of the same kind is removed first.
export async function createAdminToken(adminId, purpose, expiresInMinutes) {
  const token = crypto.randomBytes(32).toString("hex");

  await pool.query(
    "DELETE FROM admin_tokens WHERE admin_id = ? AND purpose = ? AND used_at IS NULL",
    [adminId, purpose],
  );

  await pool.query(
    `INSERT INTO admin_tokens (admin_id, purpose, token_hash, expires_at)
     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
    [adminId, purpose, sha256(token), expiresInMinutes],
  );

  return token;
}

// Marks the token used and returns the admin ID, in one atomic step.
// If two requests race, only the first one changes the row and succeeds.
export async function consumeAdminToken(token, purpose) {
  const [result] = await pool.query(
    `UPDATE admin_tokens
        SET used_at = NOW()
      WHERE token_hash = ?
        AND purpose = ?
        AND used_at IS NULL
        AND expires_at > NOW()`,
    [sha256(token), purpose],
  );

  if (result.affectedRows === 0) return null;

  const [rows] = await pool.query(
    "SELECT admin_id FROM admin_tokens WHERE token_hash = ? AND purpose = ?",
    [sha256(token), purpose],
  );
  return rows[0]?.admin_id ?? null;
}