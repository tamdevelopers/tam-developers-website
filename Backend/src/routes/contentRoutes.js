import { Router } from "express";
import { pool } from "../config/db.js";
import { getPageContent, savePageContent, listHeroSlides } from "../services/contentService.js";

const router = Router();

// PUBLIC: text for the Home, About and Contact pages
router.get("/content", async (req, res) => {
  res.json({ content: await getPageContent() });
});

// PUBLIC: hero slides. Pinned-property slides are skipped if the property is hidden or not approved.
router.get("/hero", async (req, res) => {
  const slides = await listHeroSlides({ activeOnly: true });
  const usable = slides.filter((s) => {
    if (s.slideType !== "property") return true;
    return s.propertyId && !s.propertyDeletedAt && s.propertyStatus === "approved";
  });
  res.json({ slides: usable });
});

// PUBLIC: site settings for Contact page (same data the footer uses)
router.get("/contact", async (req, res) => {
  const [rows] = await pool.query("SELECT setting_key, setting_value FROM site_settings");
  const settings = {};
  for (const row of rows) settings[row.setting_key] = row.setting_value;
  res.json({ settings });
});

export default router;