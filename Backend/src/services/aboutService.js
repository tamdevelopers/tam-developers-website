import { pool } from "../config/db.js";

const TABLES = { blocks: "about_blocks", images: "about_images" };

export async function listAboutBlocks({ activeOnly = false } = {}) {
  const [rows] = await pool.query(
    `SELECT id, heading, intro, body,
            image_path AS imagePath, image_position AS imagePosition,
            sort_order AS sortOrder, is_active AS isActive
       FROM about_blocks ${activeOnly ? "WHERE is_active = 1" : ""}
      ORDER BY sort_order ASC, id ASC`,
  );
  return rows.map((r) => ({ ...r, isActive: !!r.isActive }));
}

export async function getAboutBlock(id) {
  const [rows] = await pool.query(
    "SELECT id, image_path AS imagePath FROM about_blocks WHERE id = ?",
    [id],
  );
  return rows[0] || null;
}

export async function addAboutBlock({ heading, intro, body, imagePath, imagePosition }) {
  const [maxRows] = await pool.query("SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM about_blocks");
  const [result] = await pool.query(
    `INSERT INTO about_blocks (heading, intro, body, image_path, image_position, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [
      heading || null,
      intro || null,
      body || null,
      imagePath || null,
      imagePosition || "left",
      Number(maxRows[0].maxOrder) + 1,
    ],
  );
  return result.insertId;
}

// Fields left undefined keep their current value
export async function updateAboutBlock(id, { heading, intro, body, isActive }) {
  const [result] = await pool.query(
    `UPDATE about_blocks
        SET heading = COALESCE(?, heading),
            intro = COALESCE(?, intro),
            body = COALESCE(?, body),
            is_active = COALESCE(?, is_active)
      WHERE id = ?`,
    [
      heading ?? null,
      intro ?? null,
      body ?? null,
      isActive === undefined ? null : isActive ? 1 : 0,
      id,
    ],
  );
  return result.affectedRows >= 0;
}

// path undefined = keep the picture; path null = remove it
export async function setAboutBlockImage(id, { path, position }) {
  await pool.query(
    `UPDATE about_blocks
        SET image_path = CASE WHEN ? THEN ? ELSE image_path END,
            image_position = COALESCE(?, image_position)
      WHERE id = ?`,
    [path !== undefined, path ?? null, position ?? null, id],
  );
}

export async function deleteAboutBlock(id) {
  const [result] = await pool.query("DELETE FROM about_blocks WHERE id = ?", [id]);
  return result.affectedRows > 0;
}

export async function listAboutImages({ activeOnly = false } = {}) {
  const [rows] = await pool.query(
    `SELECT id, image_path AS path, caption, sort_order AS sortOrder, is_active AS isActive
       FROM about_images ${activeOnly ? "WHERE is_active = 1" : ""}
      ORDER BY sort_order ASC, id ASC`,
  );
  return rows.map((r) => ({ ...r, isActive: !!r.isActive }));
}

export async function addAboutImage({ imagePath, caption }) {
  const [maxRows] = await pool.query("SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM about_images");
  const [result] = await pool.query(
    `INSERT INTO about_images (image_path, caption, sort_order, is_active)
     VALUES (?, ?, ?, 1)`,
    [imagePath, caption || null, Number(maxRows[0].maxOrder) + 1],
  );
  return result.insertId;
}

export async function updateAboutImage(id, { caption, isActive }) {
  const [result] = await pool.query(
    `UPDATE about_images
        SET caption = COALESCE(?, caption),
            is_active = COALESCE(?, is_active)
      WHERE id = ?`,
    [caption ?? null, isActive === undefined ? null : isActive ? 1 : 0, id],
  );
  return result.affectedRows > 0;
}

export async function deleteAboutImage(id) {
  const [rows] = await pool.query("SELECT image_path FROM about_images WHERE id = ?", [id]);
  if (rows.length === 0) return null;
  await pool.query("DELETE FROM about_images WHERE id = ?", [id]);
  return rows[0].image_path;
}

export async function setAboutOrder(table, ids) {
  const name = TABLES[table] || TABLES.blocks;
  for (let i = 0; i < ids.length; i++) {
    await pool.query(`UPDATE ${name} SET sort_order = ? WHERE id = ?`, [i + 1, ids[i]]);
  }
}