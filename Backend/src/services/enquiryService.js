import { pool } from "../config/db.js";

export async function createEnquiry({ propertyId, name, phone, email, address, message }) {
  const [result] = await pool.query(
    `INSERT INTO enquiries (property_id, name, phone, email, address, message)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [propertyId ?? null, name, phone, email || null, address || null, message || null],
  );

  return {
    id: result.insertId,
    propertyId: propertyId ?? null,
    name,
    phone,
    email: email || null,
    address: address || null,
    message: message || null,
    status: "new",
  };
}

const SELECT_ENQUIRY = `
  SELECT e.id, e.property_id AS propertyId, e.name, e.phone, e.email, e.address,
         e.message, e.status, e.source, e.created_at AS createdAt,
         p.property_code AS propertyCode,
         COALESCE(p.name, e.property_text) AS propertyName
    FROM enquiries e
    LEFT JOIN properties p ON e.property_id = p.id`;

// Adds each enquiry's note logs (oldest first) to its row
async function attachNotes(rows) {
  if (rows.length === 0) return rows;

  const ids = rows.map((r) => r.id);
  const [notes] = await pool.query(
    `SELECT id, enquiry_id AS enquiryId, note, author_name AS author,
            created_at AS createdAt, updated_at AS updatedAt, updated_by AS updatedBy
       FROM enquiry_notes
      WHERE enquiry_id IN (?)
      ORDER BY id ASC`,
    [ids],
  );

  const byId = new Map();
  rows.forEach((r) => {
    r.notes = [];
    byId.set(r.id, r);
  });
  notes.forEach((n) => byId.get(n.enquiryId)?.notes.push(n));

  return rows;
}

// One page of enquiries, newest first, with their notes, plus the total count
export async function getEnquiriesPage({ page = 1, limit = 10 }) {
  const offset = (page - 1) * limit;

  const [countRows] = await pool.query("SELECT COUNT(*) AS total FROM enquiries");
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `${SELECT_ENQUIRY} ORDER BY e.id DESC LIMIT ? OFFSET ?`,
    [Number(limit), Number(offset)],
  );

  return { enquiries: await attachNotes(rows), total };
}

export async function enquiryExists(id) {
  const [rows] = await pool.query("SELECT id FROM enquiries WHERE id = ?", [id]);
  return rows.length > 0;
}

export async function updateEnquiryStatus(id, status) {
  const [result] = await pool.query("UPDATE enquiries SET status = ? WHERE id = ?", [status, id]);
  return result.affectedRows > 0;
}

export async function addEnquiryNote(enquiryId, note, adminName) {
  const [result] = await pool.query(
    "INSERT INTO enquiry_notes (enquiry_id, note, author_name) VALUES (?, ?, ?)",
    [enquiryId, note, adminName],
  );
  return result.insertId;
}

export async function getEnquiryNoteById(noteId) {
  const [rows] = await pool.query(
    `SELECT id, enquiry_id AS enquiryId, note, author_name AS author, created_at AS createdAt
       FROM enquiry_notes WHERE id = ?`,
    [noteId],
  );
  return rows[0] || null;
}

export async function updateEnquiryNoteEntry(noteId, note, adminName) {
  const [result] = await pool.query(
    "UPDATE enquiry_notes SET note = ?, updated_at = NOW(), updated_by = ? WHERE id = ?",
    [note, adminName, noteId],
  );
  return result.affectedRows > 0;
}

export async function createManualEnquiry({ name, phone, email, propertyText, source, note, adminName }) {
  const [result] = await pool.query(
    `INSERT INTO enquiries (property_id, property_text, name, phone, email, source, status)
     VALUES (NULL, ?, ?, ?, ?, ?, 'new')`,
    [propertyText || null, name, phone, email || null, source || null],
  );

  if (note) {
    await addEnquiryNote(result.insertId, note, adminName);
  }

  return result.insertId;
}

export async function getAdminName(adminId) {
  const [rows] = await pool.query("SELECT name FROM admins WHERE id = ?", [adminId]);
  return rows[0]?.name || "Admin";
}

export async function deleteEnquiry(id) {
  const [result] = await pool.query("DELETE FROM enquiries WHERE id = ?", [id]);
  return result.affectedRows > 0;
}