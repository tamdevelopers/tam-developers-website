import * as enquiryService from "../services/enquiryService.js";

const NOTE_WINDOW_MS = 3 * 60 * 60 * 1000;

// Public: customer sends an enquiry from the website
export async function submitEnquiry(req, res) {
  const { propertyId, name, phone, email, address, message } = req.body;

  if (typeof name !== "string" || !name.trim() || typeof phone !== "string" || !phone.trim()) {
    return res.status(400).json({ message: "Name and phone number are required." });
  }

  let parsedPropertyId = null;

  if (propertyId !== undefined && propertyId !== null && propertyId !== "") {
    parsedPropertyId = Number(propertyId);

    if (!Number.isInteger(parsedPropertyId) || parsedPropertyId <= 0) {
      return res.status(400).json({ message: "Invalid property ID." });
    }
  }

  const enquiry = await enquiryService.createEnquiry({
    propertyId: parsedPropertyId,
    name: name.trim(),
    phone: phone.trim(),
    email: typeof email === "string" ? email.trim() : "",
    address: typeof address === "string" ? address.trim() : "",
    message: typeof message === "string" ? message.trim() : "",
  });

  res.status(201).json({ message: "Enquiry submitted successfully.", enquiry });
}

// Admin: one page of enquiries, newest first
export async function getEnquiries(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 10));

  const result = await enquiryService.getEnquiriesPage({ page, limit });
  res.status(200).json({ ...result, page, limit });
}

// Admin: add an enquiry typed by hand
export async function addManualEnquiry(req, res) {
  const { name, phone, email, propertyText, source, note } = req.body;

  if (typeof name !== "string" || !name.trim() || typeof phone !== "string" || !phone.trim()) {
    return res.status(400).json({ message: "Name and phone number are required." });
  }

  const adminName = await enquiryService.getAdminName(req.admin.id);

  const id = await enquiryService.createManualEnquiry({
    name: name.trim(),
    phone: phone.trim(),
    email: typeof email === "string" ? email.trim() : "",
    propertyText: typeof propertyText === "string" ? propertyText.trim() : "",
    source: typeof source === "string" ? source.trim() : "",
    note: typeof note === "string" ? note.trim() : "",
    adminName,
  });

  res.status(201).json({ message: "Enquiry added successfully.", id });
}

// Admin: change status (new, contacted, closed)
export async function changeEnquiryStatus(req, res) {
  const id = Number(req.params.id);
  const { status } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid enquiry ID." });
  }

  if (!["new", "contacted", "closed"].includes(status)) {
    return res.status(400).json({ message: "Invalid enquiry status." });
  }

  const updated = await enquiryService.updateEnquiryStatus(id, status);
  if (!updated) {
    return res.status(404).json({ message: "Enquiry not found." });
  }

  res.status(200).json({ message: "Enquiry status updated successfully." });
}

// Admin: add a new note log to an enquiry
export async function addNote(req, res) {
  const id = Number(req.params.id);
  const note = typeof req.body.note === "string" ? req.body.note.trim() : "";

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid enquiry ID." });
  }
  if (!note) {
    return res.status(400).json({ message: "Write a note before saving." });
  }

  if (!(await enquiryService.enquiryExists(id))) {
    return res.status(404).json({ message: "Enquiry not found." });
  }

  const adminName = await enquiryService.getAdminName(req.admin.id);
  await enquiryService.addEnquiryNote(id, note, adminName);

  res.status(201).json({ message: "Note added." });
}

// Admin: edit one note log. Allowed only within 3 hours of that log being written.
export async function editNote(req, res) {
  const noteId = Number(req.params.noteId);
  const note = typeof req.body.note === "string" ? req.body.note.trim() : "";

  if (!Number.isInteger(noteId) || noteId <= 0) {
    return res.status(400).json({ message: "Invalid note ID." });
  }
  if (!note) {
    return res.status(400).json({ message: "Write a note before saving." });
  }

  const current = await enquiryService.getEnquiryNoteById(noteId);
  if (!current) {
    return res.status(404).json({ message: "Note not found." });
  }

  if (Date.now() - new Date(current.createdAt).getTime() > NOTE_WINDOW_MS) {
    return res.status(403).json({
      message: "This note is locked. Notes can only be edited within 3 hours of being written.",
    });
  }

  const adminName = await enquiryService.getAdminName(req.admin.id);
  await enquiryService.updateEnquiryNoteEntry(noteId, note, adminName);

  res.status(200).json({ message: "Note updated." });
}

// Admin: delete an enquiry (its notes are removed with it)
export async function removeEnquiry(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid enquiry ID." });
  }

  const deleted = await enquiryService.deleteEnquiry(id);
  if (!deleted) {
    return res.status(404).json({ message: "Enquiry not found." });
  }

  res.status(200).json({ message: "Enquiry deleted." });
}