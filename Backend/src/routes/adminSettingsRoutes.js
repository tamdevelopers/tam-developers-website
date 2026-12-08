import { Router } from "express";
import { pool } from "../config/db.js";

const router = Router();

// Only these keys can be changed from the admin page
const EDITABLE_KEYS = [
  "contact_email",
  "contact_phone",
  "contact_phone_raw",
  "address",
  "location_name",
  "map_embed_url",
  "social_instagram",
  "social_facebook",
  "social_youtube",
  "social_linkedin",
];

// Read all settings (super admin only)
router.get("/", async (req, res) => {
  const [rows] = await pool.query("SELECT setting_key, setting_value FROM site_settings");

  const settings = {};
  for (const row of rows) {
    settings[row.setting_key] = row.setting_value;
  }

  res.json({ settings });
});

// Save settings (super admin only). Empty text clears a value, so a removed link hides itself.
router.put("/", async (req, res) => {
  const incoming = req.body.settings || {};
  const entries = Object.entries(incoming).filter(([key]) => EDITABLE_KEYS.includes(key));

  if (entries.length === 0) {
    return res.status(400).json({ message: "No valid settings were sent." });
  }

  for (const [key, value] of entries) {
    const clean = String(value ?? "").trim().slice(0, 255);

    await pool.query(
      `INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, clean],
    );
  }

  res.json({ message: "Settings saved." });
});

export default router;