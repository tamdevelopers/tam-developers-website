import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = path.resolve("uploads/properties");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

// Images: up to 10 per request, 5 MB each
export const uploadImages = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed."));
  },
  limits: { fileSize: 5 * 1024 * 1024 },
}).array("images", 10);

// Videos: up to 5 per request, 500 MB each
const videoFilter = (req, file, cb) => {
  console.log("Video received:", file.originalname, "type:", file.mimetype);

  if (file.mimetype.startsWith("video/")) {
    return cb(null, true);
  }

  const err = new Error(`Not a video file (detected type: ${file.mimetype}).`);
  err.status = 400;
  cb(err);
};

export const uploadVideos = multer({
  storage,
  fileFilter: videoFilter,
  limits: { fileSize: 500 * 1024 * 1024 },
}).array("videos", 5);

// Hero slides: one image or video file per request, field name "file"
export const uploadMedia = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/")) cb(null, true);
    else cb(new Error("Only image or video files are allowed."));
  },
  limits: { fileSize: 500 * 1024 * 1024 },
}).single("file");