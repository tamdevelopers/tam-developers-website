import { Router } from "express";
import { pool } from "../config/db.js";

// Accepts only Google Maps links over https (google.com, google.co.in, maps.app.goo.gl, goo.gl)
const isGoogleMapLink = (url) => {
  if (!url) return true;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    if (u.hostname === "maps.app.goo.gl" || u.hostname === "goo.gl") return true;
    return /(^|\.)google\.[a-z.]+$/i.test(u.hostname);
  } catch {
    return false;
  }
};

// PUBLIC: the saved location link for one property
export const publicMapRouter = Router();

publicMapRouter.get("/property-map/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  const [rows] = await pool.query(
    "SELECT map_url AS mapUrl FROM properties WHERE id = ? AND deleted_at IS NULL",
    [id],
  );
  res.json({ mapUrl: rows[0]?.mapUrl || "" });
});

// ADMIN: read and save the location link (mounted in app.js with requireAuth)
const adminMapRouter = Router();

adminMapRouter.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [rows] = await pool.query("SELECT map_url AS mapUrl FROM properties WHERE id = ?", [id]);
  if (rows.length === 0) return res.status(404).json({ message: "Property not found." });
  res.json({ mapUrl: rows[0].mapUrl || "" });
});

adminMapRouter.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const mapUrl = typeof req.body.mapUrl === "string" ? req.body.mapUrl.trim().slice(0, 500) : "";

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }
  if (!isGoogleMapLink(mapUrl)) {
    return res.status(400).json({ message: "Please paste a Google Maps link starting with https://" });
  }

  const [result] = await pool.query("UPDATE properties SET map_url = ? WHERE id = ?", [
    mapUrl || null,
    id,
  ]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ message: "Property not found." });
  }

  res.json({ message: mapUrl ? "Location link saved." : "Location link removed." });
});

export default adminMapRouter;