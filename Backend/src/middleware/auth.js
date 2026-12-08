import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";

// Checks the login token, then checks the account is still active and the
// password has not changed since the token was issued
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Please log in first." });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Your session has expired. Please log in again." });
  }

  try {
    const [rows] = await pool.query(
      "SELECT is_active, password_changed_at FROM admins WHERE id = ?",
      [decoded.id],
    );
    const row = rows[0];

    if (!row || !row.is_active) {
      return res.status(401).json({ message: "This account is not active. Please contact the super admin." });
    }

    const changedAt = row.password_changed_at
      ? Math.floor(new Date(row.password_changed_at).getTime() / 1000)
      : 0;

    if (decoded.iat < changedAt) {
      return res.status(401).json({ message: "Your password was changed. Please log in again." });
    }
  } catch (err) {
    console.error("Auth check failed:", err.message);
    return res.status(500).json({ message: "Could not verify your login." });
  }

  req.admin = decoded;
  next();
}