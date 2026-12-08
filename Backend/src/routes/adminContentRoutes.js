import { Router } from "express";
import {
  getPageContent,
  savePageContent,
  listHeroSlides,
  addHeroSlide,
  updateHeroSlide,
  setHeroOrder,
  deleteHeroSlide,
} from "../services/contentService.js";
import { removeFileIfExists } from "../services/fileService.js";
import { uploadMedia } from "../middleware/upload.js";
import { cleanRichText } from "../utils/sanitize.js";

const router = Router();

router.get("/content", async (req, res) => {
  res.json({ content: await getPageContent() });
});

// Every text value is cleaned. Plain text passes through unchanged.
router.put("/content", async (req, res) => {
  const values = req.body.content || {};
  const cleaned = {};
  for (const [key, value] of Object.entries(values)) {
    cleaned[key] = cleanRichText(value);
  }
  await savePageContent(cleaned);
  res.json({ message: "Page text saved." });
});

router.get("/hero", async (req, res) => {
  res.json({ slides: await listHeroSlides() });
});

router.post("/hero", uploadMedia, async (req, res) => {
  const slideType = req.body.slideType;
  const caption = typeof req.body.caption === "string" ? req.body.caption.trim().slice(0, 200) : "";

  if (slideType === "property") {
    const propertyId = Number(req.body.propertyId);
    if (!Number.isInteger(propertyId) || propertyId <= 0) {
      return res.status(400).json({ message: "Choose a property." });
    }
    const id = await addHeroSlide({ slideType, propertyId, caption });
    return res.status(201).json({ message: "Slide added.", id });
  }

  if ((slideType === "image" || slideType === "video") && req.file) {
    const mediaPath = `/uploads/properties/${req.file.filename}`;
    const id = await addHeroSlide({ slideType, mediaPath, caption });
    return res.status(201).json({ message: "Slide added.", id });
  }

  res.status(400).json({ message: "Choose a property, or upload an image or video." });
});

router.patch("/hero/:id", async (req, res) => {
  const id = Number(req.params.id);
  const updated = await updateHeroSlide(id, {
    isActive: req.body.isActive,
    caption: typeof req.body.caption === "string" ? req.body.caption.trim().slice(0, 200) : undefined,
  });
  if (!updated) return res.status(404).json({ message: "Slide not found." });
  res.json({ message: "Slide updated." });
});

router.put("/hero-order", async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number) : [];
  await setHeroOrder(ids);
  res.json({ message: "Order saved." });
});

router.delete("/hero/:id", async (req, res) => {
  const removed = await deleteHeroSlide(Number(req.params.id));
  if (!removed) return res.status(404).json({ message: "Slide not found." });
  if (removed.media_path) removeFileIfExists(removed.media_path);
  res.json({ message: "Slide removed." });
});

export default router;