// Loads seed/properties.json into the database.
// Run with: npm run seed
// Safe to run again: it clears the property tables first, inside one transaction.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../src/config/env.js";
import { pool } from "../src/config/db.js";
import { buildSeedRows, TABLE_COLUMNS } from "./seedRows.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const properties = JSON.parse(
  fs.readFileSync(path.join(here, "..", "seed", "properties.json"), "utf8"),
);

// Children are cleared before parents
const CLEAR_ORDER = [
  "property_tags",
  "property_nearby_places",
  "property_road_details",
  "property_plots",
  "property_survey_numbers",
  "property_images",
  "properties",
];

async function seed() {
  const rows = buildSeedRows(properties);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.query("SET FOREIGN_KEY_CHECKS = 0");

    for (const table of CLEAR_ORDER) {
      await connection.query(`DELETE FROM ${table}`);
    }

    for (const [table, tableRows] of Object.entries(rows)) {
      if (tableRows.length === 0) continue;
      await connection.query(
        `INSERT INTO ${table} (${TABLE_COLUMNS[table].join(", ")}) VALUES ?`,
        [tableRows],
      );
    }

    await connection.query("SET FOREIGN_KEY_CHECKS = 1");
    await connection.commit();

    console.log(`Imported ${rows.properties.length} properties:`);
    for (const [table, tableRows] of Object.entries(rows)) {
      console.log(`  ${table}: ${tableRows.length} rows`);
    }
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.query("SET FOREIGN_KEY_CHECKS = 1").catch(() => {});
    connection.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
});
