import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";
import { writeAudit } from "../services/auditService.js";
import {
  createAdminToken,
  consumeAdminToken,
} from "../services/tokenService.js";
import { sendMail } from "../services/mailService.js";
import { ALL_PERMISSIONS } from "../middleware/permissions.js";

const router = Router();
const RESET_MINUTES = 30;
const GENERIC_REPLY = {
  message: "If this email is registered, a reset link has been sent.",
};
const appUrl = () => process.env.CLIENT_URL || "http://localhost:5173";

// Login: checks email and password, then returns a token
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (typeof email !== "string" || typeof password !== "string") {
    return res
      .status(400)
      .json({ message: "Email and password are required." });
  }

  const [rows] = await pool.query(
    "SELECT id, name, email, password_hash, role, is_active, permissions FROM admins WHERE email = ?",
    [email.trim().toLowerCase()],
  );
  const admin = rows[0];

  const passwordOk =
    admin &&
    admin.is_active &&
    admin.password_hash &&
    (await bcrypt.compare(password, admin.password_hash));

  if (!passwordOk) {
    await writeAudit({
      adminId: admin?.id ?? null,
      action: "login_failed",
      entity: "auth",
      details: { email: email.trim().toLowerCase() },
      ip: req.ip,
    });
    return res.status(401).json({ message: "Invalid email or password." });
  }

  await pool.query("UPDATE admins SET last_login_at = NOW() WHERE id = ?", [
    admin.id,
  ]);
  await writeAudit({
    adminId: admin.id,
    action: "login",
    entity: "auth",
    ip: req.ip,
  });

  const permissions =
    admin.role === "super_admin"
      ? ALL_PERMISSIONS
      : Array.isArray(admin.permissions)
        ? admin.permissions
        : JSON.parse(admin.permissions || "[]");
        
  const token = jwt.sign(
    { id: admin.id, role: admin.role, permissions },
    process.env.JWT_SECRET,
    { expiresIn: "8h" },
  );

  res.json({
    token,
    user: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      permissions,
    },
  });
});

// Forgot password: always gives the same reply, so it can't reveal which emails exist.
// A new link is created at most once every 2 minutes per admin.
router.post("/forgot-password", async (req, res) => {
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  if (!email) return res.json(GENERIC_REPLY);

  const [rows] = await pool.query(
    "SELECT id, name, is_active FROM admins WHERE email = ?",
    [email],
  );
  const admin = rows[0];

  if (admin && admin.is_active) {
    const [recent] = await pool.query(
      `SELECT id FROM admin_tokens
        WHERE admin_id = ? AND purpose = 'reset'
          AND created_at > NOW() - INTERVAL 2 MINUTE
        LIMIT 1`,
      [admin.id],
    );

    if (recent.length === 0) {
      try {
        const token = await createAdminToken(admin.id, "reset", RESET_MINUTES);
        const link = `${appUrl()}/admin/reset-password?token=${token}`;
        await sendMail({
          to: email,
          subject: "Reset your TAM admin password",
          text:
            `Hello ${admin.name},\n\n` +
            `Use this link to set a new password. It expires in ${RESET_MINUTES} minutes and works once:\n\n${link}\n\n` +
            `If you did not ask for this, you can ignore this email.`,
        });
      } catch (err) {
        console.error("Reset email failed:", err.message);
      }
    } else {
      console.log(
        `Reset request skipped for admin ${admin.id}: rate limit (2 minutes).`,
      );
    }
  }

  res.json(GENERIC_REPLY);
});

// Reset password (also used by new admins setting their first password)
router.post("/reset-password", async (req, res) => {
  const token = typeof req.body.token === "string" ? req.body.token : "";
  const password =
    typeof req.body.password === "string" ? req.body.password : "";

  if (password.length < 8) {
    return res
      .status(400)
      .json({ message: "The password must be at least 8 characters." });
  }

  const adminId =
    (await consumeAdminToken(token, "reset")) ??
    (await consumeAdminToken(token, "invite"));

  if (!adminId) {
    return res
      .status(400)
      .json({
        message:
          "This link is invalid or has expired. Please request a new one.",
      });
  }

  const hash = await bcrypt.hash(password, 10);
  // Setting password_changed_at signs out every session issued before now
  await pool.query(
    "UPDATE admins SET password_hash = ?, password_changed_at = NOW() WHERE id = ?",
    [hash, adminId],
  );

  res.json({
    message: "Password updated. You can now log in with your new password.",
  });
});

export default router;
