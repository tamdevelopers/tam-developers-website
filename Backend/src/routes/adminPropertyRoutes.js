import { Router } from "express";
import {
  listAdminProperties,
  getAdminProperty,
  updateAdminProperty,
  createAdminProperty,
  changeAdminPropertyStatus,
  removeAdminProperty,
  uploadAdminPropertyImages,
  uploadAdminPropertyVideos,
  addAdminPropertyVideoLink,
  getAdminMedia,
  removeAdminImage,
  removeAdminVideo,
  changeAdminPropertyOrder,
    changeAdminFeatured,
    changeAdminTags,
} from "../controllers/adminPropertyController.js";
import { uploadImages, uploadVideos } from "../middleware/upload.js";

const router = Router();

router.get("/", listAdminProperties);
router.get("/:id", getAdminProperty);
router.put("/:id", updateAdminProperty);
router.post("/", createAdminProperty);
router.patch("/:id/status", changeAdminPropertyStatus);
router.delete("/:id", removeAdminProperty);

// Media list with IDs, for the Edit page
router.get("/:id/media", getAdminMedia);

// Photos
router.post("/:id/images", uploadImages, uploadAdminPropertyImages);
router.delete("/:id/images/:imageId", removeAdminImage);

// Videos
router.post("/:id/videos", uploadVideos, uploadAdminPropertyVideos);
router.post("/:id/video-links", addAdminPropertyVideoLink);
router.delete("/:id/videos/:videoId", removeAdminVideo);
router.patch("/:id/order", changeAdminPropertyOrder);
router.patch("/:id/featured", changeAdminFeatured);
router.put("/:id/tags", changeAdminTags);

export default router;