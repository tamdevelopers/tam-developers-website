import { Router } from "express";
import { pool } from "../config/db.js";

// PUBLIC: the More info rows for one property
export const publicPropertyInfoRouter = Router();

publicPropertyInfoRouter.get("/property-info/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  const [rows] = await pool.query(
    "SELECT label, value FROM property_info WHERE property_id = ? ORDER BY sort_order ASC, id ASC",
    [id],
  );
  res.json({ info: rows });
});

// ADMIN: replace all More info rows for a property (mounted in app.js with requireAuth)
const adminPropertyInfoRouter = Router();

adminPropertyInfoRouter.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  const incoming = Array.isArray(req.body.info) ? req.body.info : [];
  const clean = incoming
    .map((row) => ({
      label: String(row?.label ?? "").trim().slice(0, 100),
      value: String(row?.value ?? "").trim().slice(0, 300),
    }))
    .filter((row) => row.label)
    .slice(0, 200);

  await pool.query("DELETE FROM property_info WHERE property_id = ?", [id]);

  if (clean.length > 0) {
    await pool.query(
      "INSERT INTO property_info (property_id, label, value, sort_order) VALUES ?",
      [clean.map((row, i) => [id, row.label, row.value || null, i + 1])],
    );
  }

  res.json({ message: "More info saved." });
});

export default adminPropertyInfoRouter;