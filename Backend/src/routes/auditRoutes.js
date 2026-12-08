import { Router } from "express";
import { listAuditLogs } from "../services/auditService.js";

const router = Router();

// Super admin only (protected in app.js). Read-only: there is no edit or delete route.
router.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 10));
  const entity = typeof req.query.entity === "string" ? req.query.entity.trim() : "";
  const role = ["super_admin", "admin"].includes(req.query.role) ? req.query.role : "";

  const result = await listAuditLogs({ page, limit, entity, role });
  res.json({ ...result, page, limit });
});

export default router;