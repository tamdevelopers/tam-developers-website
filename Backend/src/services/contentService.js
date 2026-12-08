import { pool } from "../config/db.js";

// Reads all editable text as { key: value }
export async function getPageContent() {
  const [rows] = await pool.query("SELECT content_key, content_value FROM page_content");
  const content = {};
  for (const row of rows) content[row.content_key] = row.content_value;
  return content;
}

// Saves text values. Empty text removes the override, so the site shows its default.
export async function savePageContent(values) {
  for (const [key, value] of Object.entries(values)) {
    const clean = String(value ?? "").trim().slice(0, 5000);
    if (!clean) {
      await pool.query("DELETE FROM page_content WHERE content_key = ?", [key]);
    } else {
      await pool.query(
        `INSERT INTO page_content (content_key, content_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE content_value = VALUES(content_value)`,
        [key, clean],
      );
    }
  }
}

// Hero slides, in display order
export async function listHeroSlides({ activeOnly = false } = {}) {
  const [rows] = await pool.query(
    `SELECT h.id, h.slide_type AS slideType, h.property_id AS propertyId,
            h.media_path AS mediaPath, h.caption, h.sort_order AS sortOrder,
            h.is_active AS isActive, p.name AS propertyName, p.property_code AS propertyCode,
            p.status AS propertyStatus, p.deleted_at AS propertyDeletedAt
       FROM hero_slides h
       LEFT JOIN properties p ON p.id = h.property_id
      ${activeOnly ? "WHERE h.is_active = 1" : ""}
      ORDER BY h.sort_order ASC, h.id ASC`,
  );
  return rows.map((r) => ({ ...r, isActive: !!r.isActive }));
}

export async function addHeroSlide({ slideType, propertyId, mediaPath, caption }) {
  const [maxRows] = await pool.query("SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM hero_slides");
  const [result] = await pool.query(
    `INSERT INTO hero_slides (slide_type, property_id, media_path, caption, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [slideType, propertyId ?? null, mediaPath ?? null, caption || null, Number(maxRows[0].maxOrder) + 1],
  );
  return result.insertId;
}

export async function updateHeroSlide(id, { isActive, caption }) {
  const [result] = await pool.query(
    `UPDATE hero_slides
        SET is_active = COALESCE(?, is_active),
            caption = COALESCE(?, caption)
      WHERE id = ?`,
    [isActive === undefined ? null : isActive ? 1 : 0, caption === undefined ? null : caption, id],
  );
  return result.affectedRows > 0;
}

export async function setHeroOrder(orderedIds) {
  for (let i = 0; i < orderedIds.length; i++) {
    await pool.query("UPDATE hero_slides SET sort_order = ? WHERE id = ?", [i + 1, orderedIds[i]]);
  }
}

export async function deleteHeroSlide(id) {
  const [rows] = await pool.query("SELECT slide_type, media_path FROM hero_slides WHERE id = ?", [id]);
  if (rows.length === 0) return null;
  await pool.query("DELETE FROM hero_slides WHERE id = ?", [id]);
  return rows[0];
}