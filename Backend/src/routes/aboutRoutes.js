import { Router } from "express";
import { uploadMedia } from "../middleware/upload.js";
import { removeFileIfExists } from "../services/fileService.js";
import {
  listAboutBlocks,
  getAboutBlock,
  addAboutBlock,
  updateAboutBlock,
  setAboutBlockImage,
  deleteAboutBlock,
  listAboutImages,
  addAboutImage,
  updateAboutImage,
  deleteAboutImage,
  setAboutOrder,
} from "../services/aboutService.js";
import { cleanRichText } from "../utils/sanitize.js";


// Trims text and limits its length. Returns undefined if the field was not sent.
const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : undefined);
const position = (value) => (value === "right" ? "right" : "left");

// Rejects non-image uploads and deletes them from disk
function rejectNonImage(file) {
  if (file && !file.mimetype.startsWith("image/")) {
    removeFileIfExists(`/uploads/properties/${file.filename}`);
    return true;
  }
  return false;
}

// PUBLIC: active blocks and images for the About page
export const publicAboutRouter = Router();

publicAboutRouter.get("/about", async (req, res) => {
  const [blocks, images] = await Promise.all([
    listAboutBlocks({ activeOnly: true }),
    listAboutImages({ activeOnly: true }),
  ]);
  res.json({ blocks, images });
});

// ADMIN: super admin only (mounted in app.js)
const adminAboutRouter = Router();

adminAboutRouter.get("/", async (req, res) => {
  res.json({ blocks: await listAboutBlocks(), images: await listAboutImages() });
});

// Add a block. Sent as form data, so the picture is optional.
adminAboutRouter.post("/blocks", uploadMedia, async (req, res) => {
  const body = req.body || {};

  if (rejectNonImage(req.file)) {
    return res.status(400).json({ message: "Only image files can be used as a block picture." });
  }

  const id = await addAboutBlock({
    heading: body.heading === undefined ? undefined : cleanRichText(body.heading),
    intro: text(body.intro, 2000) ?? "",
        body: cleanRichText(body.body),
    imagePath: req.file ? `/uploads/properties/${req.file.filename}` : null,
    imagePosition: position(body.imagePosition),
  });

  res.status(201).json({ message: "Block added.", id });
});

// Edit a block. Accepts form data (text, optional new picture) or JSON (show/hide).
adminAboutRouter.patch("/blocks/:id", uploadMedia, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};

  const current = await getAboutBlock(id);
  if (!current) {
    if (req.file) removeFileIfExists(`/uploads/properties/${req.file.filename}`);
    return res.status(404).json({ message: "Block not found." });
  }

  if (rejectNonImage(req.file)) {
    return res.status(400).json({ message: "Only image files can be used as a block picture." });
  }

  const isActive =
    body.isActive === undefined ? undefined : body.isActive === true || body.isActive === "true";

  await updateAboutBlock(id, {
    heading: body.heading === undefined ? undefined : cleanRichText(body.heading),
    intro: text(body.intro, 2000),
      body: body.body === undefined ? undefined : cleanRichText(body.body),
    isActive,
  });

  if (req.file) {
    await setAboutBlockImage(id, {
      path: `/uploads/properties/${req.file.filename}`,
      position: position(body.imagePosition),
    });
    if (current.imagePath) removeFileIfExists(current.imagePath);
  } else if (body.removeImage === "true") {
    await setAboutBlockImage(id, { path: null, position: position(body.imagePosition) });
    if (current.imagePath) removeFileIfExists(current.imagePath);
  } else if (body.imagePosition !== undefined) {
    await setAboutBlockImage(id, { position: position(body.imagePosition) });
  }

  res.json({ message: "Block updated." });
});

adminAboutRouter.delete("/blocks/:id", async (req, res) => {
  const id = Number(req.params.id);
  const current = await getAboutBlock(id);
  if (!current) return res.status(404).json({ message: "Block not found." });

  await deleteAboutBlock(id);
  if (current.imagePath) removeFileIfExists(current.imagePath);
  res.json({ message: "Block deleted." });
});

adminAboutRouter.post("/images", uploadMedia, async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Choose an image." });
  if (rejectNonImage(req.file)) {
    return res.status(400).json({ message: "Only image files can be added here." });
  }

  const id = await addAboutImage({
    imagePath: `/uploads/properties/${req.file.filename}`,
    caption: text(req.body.caption, 200) ?? "",
  });
  res.status(201).json({ message: "Image added.", id });
});

adminAboutRouter.patch("/images/:id", async (req, res) => {
  const updated = await updateAboutImage(Number(req.params.id), {
    caption: text(req.body.caption, 200),
    isActive: req.body.isActive,
  });
  if (!updated) return res.status(404).json({ message: "Image not found." });
  res.json({ message: "Image updated." });
});

adminAboutRouter.delete("/images/:id", async (req, res) => {
  const filePath = await deleteAboutImage(Number(req.params.id));
  if (!filePath) return res.status(404).json({ message: "Image not found." });
  removeFileIfExists(filePath);
  res.json({ message: "Image removed." });
});

adminAboutRouter.put("/order", async (req, res) => {
  const table = req.body.table === "images" ? "images" : "blocks";
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number) : [];
  await setAboutOrder(table, ids);
  res.json({ message: "Order saved." });
});

export default adminAboutRouter;