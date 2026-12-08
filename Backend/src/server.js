import app from "./app.js";
import { pool } from "./config/db.js";

const PORT = process.env.PORT || 5000;

// Listens on all network addresses, so other devices on the same Wi-Fi can reach the API
app.listen(PORT, "0.0.0.0", async () => {
  console.log(`API running at http://localhost:${PORT}`);

  try {
    await pool.query("SELECT 1");
    console.log("MySQL connected");
  } catch (err) {
    console.error("MySQL connection failed:", err.message);
  }
});