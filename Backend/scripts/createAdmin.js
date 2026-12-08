import "../src/config/env.js";
import bcrypt from "bcryptjs";
import { pool } from "../src/config/db.js";

const name = "Super Admin";
const email = "trilandanimationstudios@gmail.com";
const password = process.argv[2];

if (!password || password.length < 8) {
  console.log('Usage: node scripts/createAdmin.js "your-password" (minimum 8 characters)');
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 10);

await pool.query(
  `INSERT INTO admins (name, email, password_hash, role, is_active)
   VALUES (?, ?, ?, 'super_admin', 1)
   ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'super_admin'`,
  [name, email, passwordHash],
);

console.log(`Admin ready: ${email}`);
await pool.end();