import { Router } from "express";
import {
  submitEnquiry,
  getEnquiries,
  addManualEnquiry,
  changeEnquiryStatus,
  addNote,
  editNote,
  removeEnquiry,
} from "../controllers/enquiryController.js";
import { requireAuth } from "../middleware/auth.js";
import {
  requirePermission,
  requireAnyPermission,
} from "../middleware/permissions.js";

const router = Router();

// Public: anyone can send an enquiry from the website
router.post("/", submitEnquiry);

// Admin: must be logged in AND have the enquiries permission
router.get(
  "/admin",
  requireAuth,
  requireAnyPermission("enquiries_manage", "enquiries_delete"),
  getEnquiries,
);
router.post(
  "/admin",
  requireAuth,
  requirePermission("enquiries_manage"),
  addManualEnquiry,
);
router.patch(
  "/admin/:id/status",
  requireAuth,
  requirePermission("enquiries_manage"),
  changeEnquiryStatus,
);
router.post(
  "/admin/:id/notes",
  requireAuth,
  requirePermission("enquiries_manage"),
  addNote,
);
router.patch(
  "/admin/notes/:noteId",
  requireAuth,
  requirePermission("enquiries_manage"),
  editNote,
);
router.delete(
  "/admin/:id",
  requireAuth,
  requirePermission("enquiries_delete"),
  removeEnquiry,
);
export default router;
