import "./config/env.js";
import express from "express";
import cors from "cors";
import { pool } from "./config/db.js";
import enquiryRoutes from "./routes/enquiryRoutes.js";
import propertyRoutes from "./routes/propertyRoutes.js";
import adminPropertyRoutes from "./routes/adminPropertyRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import adminUserRoutes from "./routes/adminUserRoutes.js";
import adminSettingsRoutes from "./routes/adminSettingsRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import contentRoutes from "./routes/contentRoutes.js";
import adminContentRoutes from "./routes/adminContentRoutes.js";
import adminAboutRouter, { publicAboutRouter } from "./routes/aboutRoutes.js";
import { requireAuth } from "./middleware/auth.js";
import {
  requirePermission,
  requireSuperAdmin,
  propertyAccess,
} from "./middleware/permissions.js";
import { auditLog } from "./middleware/audit.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import adminMapRouter, { publicMapRouter } from "./routes/propertyMapRoutes.js";
import adminPropertyInfoRouter, {
  publicPropertyInfoRouter,
} from "./routes/propertyInfoRoutes.js";

const app = express();

//app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
// Allows the frontend on this computer, and on any device on the same Wi-Fi (192.168.x.x)
const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (origin === "http://localhost:5173") return true;
  return /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:5173$/.test(origin);
};

app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) callback(null, true);
      else callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);
app.use(express.json());

// Records admin changes. Must be before the admin routes.
app.use(auditLog);

// Makes uploaded images and videos reachable at http://localhost:5000/uploads/...
app.use("/uploads", express.static("uploads"));

// Quick check that the API and the database are both working
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(500).json({ status: "error", database: "not connected" });
  }
});

// Public site settings (footer contact details)
app.get("/api/settings", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT setting_key, setting_value FROM site_settings",
    );
    const settings = {};
    for (const row of rows) {
      settings[row.setting_key] = row.setting_value;
    }
    res.json(settings);
  } catch {
    res.status(500).json({ message: "Could not load settings." });
  }
});

// Login, forgot password and reset password (public)
app.use("/api/auth", authRoutes);

// Public website, enquiries, page text, hero slides and About page blocks
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api", contentRoutes);
app.use("/api", publicAboutRouter);
app.use("/api", publicMapRouter);
app.use("/api", publicPropertyInfoRouter);

// Admin routes: every request must carry a valid login token
app.use(
  "/api/admin/properties",
  requireAuth,
  propertyAccess,
  adminPropertyRoutes,
);
app.use("/api/admin/property-map", requireAuth, propertyAccess, adminMapRouter);
app.use(
  "/api/admin/property-info",
  requireAuth,
  propertyAccess,
  adminPropertyInfoRouter,
);
app.use(
  "/api/admin/settings",
  requireAuth,
  requirePermission("settings"),
  adminSettingsRoutes,
);
app.use(
  "/api/admin/site-content",
  requireAuth,
  requirePermission("settings"),
  adminContentRoutes,
);
app.use(
  "/api/admin/about",
  requireAuth,
  requirePermission("settings"),
  adminAboutRouter,
);
app.use("/api/admin/users", requireAuth, adminUserRoutes);
app.use(
  "/api/admin/settings",
  requireAuth,
  requireSuperAdmin,
  adminSettingsRoutes,
);
app.use("/api/admin/audit-logs", requireAuth, requireSuperAdmin, auditRoutes);
app.use(
  "/api/admin/site-content",
  requireAuth,
  requireSuperAdmin,
  adminContentRoutes,
);
app.use(notFound);
app.use(errorHandler);

export default app;
