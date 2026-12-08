import fs from "fs";
import path from "path";

// Deletes an uploaded file when it's no longer used. Ignores missing files.
export function removeFileIfExists(publicPath) {
  const filePath = path.resolve(".", publicPath.replace(/^\//, ""));
  fs.unlink(filePath, () => {});
}