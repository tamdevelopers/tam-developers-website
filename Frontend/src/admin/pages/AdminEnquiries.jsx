import { useEffect, useState } from "react";
import {
  getAdminEnquiries,
  updateAdminEnquiryStatus,
  addAdminEnquiryNote,
  editAdminEnquiryNote,
  createAdminEnquiry,
  deleteAdminEnquiry,
} from "../../services/propertyService";
import useTimedMessage from "../components/useTimedMessage";
import { useDialog } from "../components/ConfirmDialog";
import { can } from "../utils/permissions";

const PAGE_SIZES = [10, 20, 50, 100];
const NOTE_WINDOW_MS = 3 * 60 * 60 * 1000;

const emptyManual = {
  name: "",
  phone: "",
  email: "",
  propertyText: "",
  source: "",
  note: "",
};

const fmt = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const canEdit = (note) =>
  Date.now() - new Date(note.createdAt).getTime() <= NOTE_WINDOW_MS;
const editUntil = (note) =>
  fmt(new Date(new Date(note.createdAt).getTime() + NOTE_WINDOW_MS));

const statusClass = (status) =>
  status === "closed"
    ? "form-select text-danger border-danger fw-bold"
    : "form-select";

function AdminEnquiries() {
  const { confirm, notify } = useDialog();

  // What this admin may do on this page
  const canManage = can("enquiries_manage");
  const canDelete = can("enquiries_delete");

  const [enquiries, setEnquiries] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useTimedMessage();
  const [saving, setSaving] = useState(false);

  const [notesForId, setNotesForId] = useState(null);
  const [newNote, setNewNote] = useState("");
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editText, setEditText] = useState("");

  const [showManual, setShowManual] = useState(false);
  const [manual, setManual] = useState(emptyManual);

  const activeEnquiry = enquiries.find((e) => e.id === notesForId) || null;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, total);

  const loadPage = async (targetPage = page, targetSize = pageSize) => {
    const data = await getAdminEnquiries(targetPage, targetSize);
    setEnquiries(data.enquiries || []);
    setTotal(data.total || 0);

    const lastPage = Math.max(1, Math.ceil((data.total || 0) / targetSize));
    if (targetPage > lastPage) setPage(lastPage);
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        await loadPage(page, pageSize);
      } catch (err) {
        setError(err.message || "Failed to load enquiries.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, pageSize]);

  const changePageSize = (size) => {
    setPageSize(Number(size));
    setPage(1);
  };

  const handleStatusChange = async (id, status) => {
    try {
      await updateAdminEnquiryStatus(id, status);
      setEnquiries((previous) =>
        previous.map((e) => (e.id === id ? { ...e, status } : e)),
      );
    } catch (err) {
      notify(err.message || "Failed to update status.", { title: "Error" });
    }
  };

  const handleDelete = async (enquiry) => {
    const ok = await confirm(
      `Delete enquiry from ${enquiry.name}? This cannot be undone.`,
      {
        title: "Delete enquiry",
        okText: "Yes, delete",
        danger: true,
      },
    );
    if (!ok) return;

    try {
      await deleteAdminEnquiry(enquiry.id);
      await loadPage();
      setMessage("Enquiry deleted.");
    } catch (err) {
      notify(err.message || "Failed to delete enquiry.", { title: "Error" });
    }
  };

  const openNotes = (enquiry) => {
    setNotesForId(enquiry.id);
    setNewNote("");
    setEditingNoteId(null);
  };

  const closeNotes = () => {
    setNotesForId(null);
    setNewNote("");
    setEditingNoteId(null);
  };

  const saveNewNote = async () => {
    const text = newNote.trim();
    if (!text) return;
    try {
      setSaving(true);
      await addAdminEnquiryNote(activeEnquiry.id, text);
      setNewNote("");
      await loadPage();
      setMessage("Note added.");
    } catch (err) {
      notify(err.message || "Failed to add note.", { title: "Error" });
    } finally {
      setSaving(false);
    }
  };

  const saveEditNote = async () => {
    const text = editText.trim();
    if (!text) return;
    try {
      setSaving(true);
      await editAdminEnquiryNote(editingNoteId, text);
      setEditingNoteId(null);
      await loadPage();
      setMessage("Note updated.");
    } catch (err) {
      notify(err.message || "Failed to update note.", { title: "Error" });
    } finally {
      setSaving(false);
    }
  };

  const handleManualChange = (e) => {
    const { name, value } = e.target;
    setManual((previous) => ({ ...previous, [name]: value }));
  };

  const saveManual = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await createAdminEnquiry(manual);
      setManual(emptyManual);
      setShowManual(false);
      setPage(1);
      await loadPage(1, pageSize);
      setMessage("Enquiry added.");
    } catch (err) {
      notify(err.message || "Failed to add enquiry.", { title: "Error" });
    } finally {
      setSaving(false);
    }
  };

  const renderNotes = (notes) =>
    notes.map((n, index) => (
      <div key={n.id} className="border rounded p-2 mb-2">
        <div className="d-flex justify-content-between small text-muted mb-1">
          <span>Note {index + 1}</span>
          {canEdit(n) ? (
            <span className="text-success">Editable until {editUntil(n)}</span>
          ) : (
            <span>Locked</span>
          )}
        </div>

        {editingNoteId === n.id ? (
          <>
            <textarea
              className="form-control mb-2"
              rows="3"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
            />
            <div className="d-flex gap-2">
              <button
                className="btn btn-sm btn-primary"
                disabled={saving}
                onClick={saveEditNote}
              >
                {saving ? "Saving..." : "Save"}
              </button>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setEditingNoteId(null)}
              >
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mb-1" style={{ whiteSpace: "pre-wrap" }}>
              {n.note}
            </p>
            <div className="small text-muted">
              By {n.author}, {fmt(n.createdAt)}
              {n.updatedAt && (
                <div>
                  Edited by {n.updatedBy}, {fmt(n.updatedAt)}
                </div>
              )}
            </div>
            {canManage && canEdit(n) && (
              <button
                className="btn btn-sm btn-outline-primary mt-2"
                onClick={() => {
                  setEditingNoteId(n.id);
                  setEditText(n.note);
                }}
              >
                Edit
              </button>
            )}
          </>
        )}
      </div>
    ));

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <h2 className="fw-bold mb-0">Manage Enquiries</h2>
        {canManage && (
          <button
            className="btn btn-primary"
            onClick={() => setShowManual(true)}
          >
            + Add Enquiry
          </button>
        )}
      </div>

      {message && (
        <div className="alert alert-success py-2" role="status">
          {message}
        </div>
      )}

      {loading && <p>Loading enquiries...</p>}
      {error && <div className="alert alert-danger">{error}</div>}
      {!loading && !error && total === 0 && <p>No enquiries found.</p>}

      {!loading && !error && total > 0 && (
        <>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div className="d-flex align-items-center gap-2">
              <label className="form-label mb-0 small">Rows per page</label>
              <select
                className="form-select form-select-sm"
                style={{ width: "90px" }}
                value={pageSize}
                onChange={(e) => changePageSize(e.target.value)}
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <small className="text-muted">
                Showing {start + 1}–{end} of {total}
              </small>
            </div>

            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-dark"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span className="small">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-dark"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>

          {/* DESKTOP: the table */}
          <div className="table-responsive d-none d-md-block">
            <table className="table table-bordered table-hover align-middle">
              <thead className="table-dark">
                <tr>
                  <th className="text-center">S.No</th>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Property</th>
                  <th>Message</th>
                  <th>Date</th>
                  <th>Status</th>
                  {canManage && <th className="text-center">Notes</th>}
                  {canDelete && <th className="text-center">Delete</th>}
                </tr>
              </thead>
              <tbody>
                {enquiries.map((enquiry, index) => (
                  <tr key={enquiry.id}>
                    <td className="text-center">{start + index + 1}</td>
                    <td>
                      {enquiry.name}
                      {enquiry.source && (
                        <div className="small text-muted">{enquiry.source}</div>
                      )}
                    </td>
                    <td>{enquiry.phone}</td>
                    <td>{enquiry.email || "-"}</td>
                    <td>{enquiry.propertyName || "-"}</td>
                    <td>{enquiry.message || "-"}</td>
                    <td>
                      {enquiry.createdAt
                        ? new Date(enquiry.createdAt).toLocaleDateString(
                            "en-IN",
                          )
                        : "-"}
                    </td>
                    <td>
                      <select
                        className={statusClass(enquiry.status)}
                        value={enquiry.status}
                        disabled={!canManage}
                        onChange={(e) =>
                          handleStatusChange(enquiry.id, e.target.value)
                        }
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                    {canManage && (
                      <td className="text-center">
                        <div className="d-flex justify-content-center gap-1">
                          {enquiry.status !== "closed" && (
                            <button
                              className="btn btn-sm btn-outline-dark"
                              onClick={() => openNotes(enquiry)}
                            >
                              Add
                            </button>
                          )}
                          <button
                            className="btn btn-sm btn-outline-dark"
                            onClick={() => openNotes(enquiry)}
                          >
                            View
                          </button>
                        </div>
                      </td>
                    )}
                    {canDelete && (
                      <td className="text-center">
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(enquiry)}
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* MOBILE: one card per enquiry */}
          <div className="d-md-none">
            {enquiries.map((enquiry, index) => (
              <div key={enquiry.id} className="card shadow-sm border-0 mb-3">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <div className="fw-bold">
                        {start + index + 1}. {enquiry.name}
                      </div>
                      {enquiry.source && (
                        <small className="text-muted">{enquiry.source}</small>
                      )}
                    </div>
                    <small className="text-muted">
                      {enquiry.createdAt
                        ? new Date(enquiry.createdAt).toLocaleDateString(
                            "en-IN",
                          )
                        : ""}
                    </small>
                  </div>

                  <div className="small mb-1">📞 {enquiry.phone}</div>
                  <div className="small mb-1">✉️ {enquiry.email || "-"}</div>
                  <div className="small mb-1">
                    🏠 {enquiry.propertyName || "-"}
                  </div>
                  {enquiry.message && (
                    <div className="small mb-2">💬 {enquiry.message}</div>
                  )}

                  <div className="mb-2">
                    <select
                      className={`${statusClass(enquiry.status)} form-select-sm`}
                      value={enquiry.status}
                      disabled={!canManage}
                      onChange={(e) =>
                        handleStatusChange(enquiry.id, e.target.value)
                      }
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  {canManage && (
                    <div className="d-flex justify-content-center gap-1">
                      {enquiry.status !== "closed" && (
                        <button
                          className="btn btn-sm btn-outline-dark"
                          onClick={() => openNotes(enquiry)}
                        >
                          Add
                        </button>
                      )}
                      <button
                        className="btn btn-sm btn-outline-dark"
                        onClick={() => openNotes(enquiry)}
                      >
                        View
                      </button>
                    </div>
                  )}

                  {canDelete && (
                    <div className="text-center mt-2">
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(enquiry)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Notes popup */}
      {activeEnquiry && (
        <>
          <div className="modal d-block" tabIndex="-1" role="dialog">
            <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Notes - {activeEnquiry.name}</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={closeNotes}
                  />
                </div>

                <div className="modal-body">
                  {activeEnquiry.notes.length === 0 && (
                    <p className="text-muted">No notes yet.</p>
                  )}

                  {renderNotes(activeEnquiry.notes)}

                  {canManage && activeEnquiry.status !== "closed" && (
                    <div className="border-top pt-3 mt-3">
                      <label className="form-label fw-semibold">
                        Add a new note
                      </label>
                      <textarea
                        className="form-control mb-2"
                        rows="3"
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="Write what was discussed with the customer..."
                      />
                      <button
                        className="btn btn-primary"
                        disabled={saving || !newNote.trim()}
                        onClick={saveNewNote}
                      >
                        {saving ? "Saving..." : "Save note"}
                      </button>
                    </div>
                  )}
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={closeNotes}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop show" />
        </>
      )}

      {/* Add an enquiry by hand */}
      {showManual && canManage && (
        <>
          <div className="modal d-block" tabIndex="-1" role="dialog">
            <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
              <form className="modal-content" onSubmit={saveManual}>
                <div className="modal-header">
                  <h5 className="modal-title">Add enquiry manually</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowManual(false)}
                  />
                </div>

                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Customer name *</label>
                      <input
                        name="name"
                        className="form-control"
                        value={manual.name}
                        onChange={handleManualChange}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Phone *</label>
                      <input
                        name="phone"
                        className="form-control"
                        value={manual.phone}
                        onChange={handleManualChange}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Email</label>
                      <input
                        type="email"
                        name="email"
                        className="form-control"
                        value={manual.email}
                        onChange={handleManualChange}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Property name</label>
                      <input
                        name="propertyText"
                        className="form-control"
                        value={manual.propertyText}
                        onChange={handleManualChange}
                        placeholder="Type the property name"
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Source</label>
                      <input
                        name="source"
                        className="form-control"
                        value={manual.source}
                        onChange={handleManualChange}
                        placeholder="Phone call, WhatsApp, Walk-in..."
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label">First note</label>
                      <textarea
                        name="note"
                        className="form-control"
                        rows="3"
                        value={manual.note}
                        onChange={handleManualChange}
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowManual(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Add Enquiry"}
                  </button>
                </div>
              </form>
            </div>
          </div>
          <div className="modal-backdrop show" />
        </>
      )}
    </div>
  );
}

export default AdminEnquiries;
