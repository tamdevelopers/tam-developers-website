import { useEffect, useState } from "react";
import {
  getAdminAbout,
  addAboutBlockApi,
  updateAboutBlockApi,
  deleteAboutBlockApi,
  uploadAboutImageApi,
  updateAboutImageApi,
  deleteAboutImageApi,
  saveAboutOrderApi,
} from "../../services/propertyService";
import { useDialog } from "./ConfirmDialog";
import RichTextEditor from "./RichTextEditor";
import RichHeadingEditor from "./RichHeadingEditor";
import { toHeadingHtml } from "../../utils/richText";

const mediaUrl = (p) => (p && p.startsWith("/uploads") ? `http://localhost:5000${p}` : p);

const emptyBlock = {
  heading: "",
  intro: "",
  body: "",
  imagePosition: "left",
  imageFile: null,
  imagePreview: "",
  removeImage: false,
};

// Builds form data so the optional picture can be sent with the text
const buildForm = (d) => {
  const form = new FormData();
  form.append("heading", d.heading || "");
  form.append("intro", d.intro || "");
  form.append("body", d.body || "");
  form.append("imagePosition", d.imagePosition || "left");
  if (d.imageFile) form.append("file", d.imageFile);
  if (d.removeImage) form.append("removeImage", "true");
  return form;
};

function BlockFormCard({ title, value, onChange, onSave, onCancel, saving }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });

  const pickImage = (e) => {
    const file = e.target.files[0] || null;
    if (!file) return;
    onChange({ ...value, imageFile: file, imagePreview: URL.createObjectURL(file), removeImage: false });
  };

  const removePicture = () =>
    onChange({ ...value, imageFile: null, imagePreview: "", removeImage: true });

  return (
    <div className="card border-primary shadow-sm mb-3">
      <div className="card-header bg-primary text-white fw-semibold">{title}</div>
      <div className="card-body">
        <div className="mb-3">
          <label className="form-label fw-semibold">Block heading</label>
          <RichHeadingEditor
            value={value.heading}
            onChange={(html) => onChange({ ...value, heading: html })}
          />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Introduction</label>
          <textarea className="form-control" rows="2" value={value.intro} onChange={set("intro")} />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Main text</label>
          <RichTextEditor value={value.body} onChange={(html) => onChange({ ...value, body: html })} />
        </div>

        <div className="border rounded p-3 bg-light">
          <label className="form-label fw-semibold">Picture (optional)</label>
          {value.imagePreview && (
            <img
              src={value.imagePreview}
              alt=""
              className="d-block mb-2 rounded"
              style={{ width: 220, height: 140, objectFit: "cover" }}
            />
          )}
          <input type="file" accept="image/*" className="form-control mb-2" onChange={pickImage} />
          <div className="row g-2 align-items-center">
            <div className="col-md-6">
              <select className="form-select" value={value.imagePosition} onChange={set("imagePosition")}>
                <option value="left">Picture on the left</option>
                <option value="right">Picture on the right</option>
              </select>
            </div>
            <div className="col-md-6">
              {value.imagePreview && (
                <button type="button" className="btn btn-outline-danger w-100" onClick={removePicture}>
                  Remove picture
                </button>
              )}
            </div>
          </div>
          <small className="text-muted d-block mt-2">
            Leave empty to show the text only, across the full width.
          </small>
        </div>
      </div>
      <div className="card-footer bg-white d-flex gap-2">
        <button className="btn btn-primary" disabled={saving} onClick={onSave}>
          {saving ? "Saving..." : "Save block"}
        </button>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function AboutEditor() {
  const { confirm, notify } = useDialog();

  const [blocks, setBlocks] = useState([]);
  const [images, setImages] = useState([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(emptyBlock);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(emptyBlock);
  const [imageFile, setImageFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const data = await getAdminAbout();
    setBlocks(data.blocks || []);
    setImages(data.images || []);
  };

  useEffect(() => {
    load().catch((err) => setError(err.message || "Failed to load."));
  }, []);

  const run = async (action, successText) => {
    try {
      setBusy(true);
      setError("");
      setMessage("");
      await action();
      await load();
      if (successText) setMessage(successText);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const saveNewBlock = () =>
    run(async () => {
      await addAboutBlockApi(buildForm(draft));
      setDraft(emptyBlock);
      setAdding(false);
    }, "Block added. It now appears on the About page.");

  const startEdit = (b) => {
    setAdding(false);
    setEditingId(b.id);
    setEditDraft({
      heading: b.heading || "",
      intro: b.intro || "",
      body: b.body || "",
      imagePosition: b.imagePosition || "left",
      imageFile: null,
      imagePreview: mediaUrl(b.imagePath) || "",
      removeImage: false,
    });
  };

  const saveEdit = (id) =>
    run(async () => {
      await updateAboutBlockApi(id, buildForm(editDraft));
      setEditingId(null);
    }, "Block saved.");

  const toggleBlock = (b) =>
    run(() => updateAboutBlockApi(b.id, { isActive: !b.isActive }), "Visibility updated.");

  const removeBlock = async (b) => {
    const ok = await confirm("Delete this block and its picture? This cannot be undone.", {
      title: "Delete block",
      okText: "Yes, delete",
      danger: true,
    });
    if (!ok) return;
    run(() => deleteAboutBlockApi(b.id), "Block deleted.");
  };

  const moveItem = (list, table, index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const reordered = [...list];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    run(() => saveAboutOrderApi(table, reordered.map((x) => x.id)), "Order saved.");
  };

  const uploadImage = () => {
    if (!imageFile) return;
    run(async () => {
      await uploadAboutImageApi(imageFile, caption);
      setImageFile(null);
      setCaption("");
      setFileKey((k) => k + 1);
    }, "Image added to the slideshow.");
  };

  const cancelImage = () => {
    setImageFile(null);
    setCaption("");
    setFileKey((k) => k + 1);
  };

  const toggleImage = (img) =>
    run(() => updateAboutImageApi(img.id, { isActive: !img.isActive }), "Visibility updated.");

  const removeImage = async (img) => {
    const ok = await confirm("Remove this slideshow image?", {
      title: "Remove image",
      okText: "Yes, remove",
      danger: true,
    });
    if (!ok) return;
    run(() => deleteAboutImageApi(img.id), "Image removed.");
  };

  return (
    <div>
      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h5 className="fw-bold mb-0">About page blocks</h5>
          <small className="text-muted">Shown full width, below "Our Story", in this order.</small>
        </div>
        {!adding && !editingId && (
          <button className="btn btn-primary" disabled={busy} onClick={() => setAdding(true)}>
            + Add block
          </button>
        )}
      </div>

      {adding && (
        <BlockFormCard
          title="New block"
          value={draft}
          onChange={setDraft}
          onSave={saveNewBlock}
          onCancel={() => {
            setAdding(false);
            setDraft(emptyBlock);
          }}
          saving={busy}
        />
      )}

      {blocks.length === 0 && !adding && (
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body text-center text-muted py-4">
            No blocks yet. Click <strong>+ Add block</strong> to create one.
          </div>
        </div>
      )}

      <div className="row g-3 mb-4">
        {blocks.map((b, index) =>
          editingId === b.id ? (
            <div className="col-12" key={b.id}>
              <BlockFormCard
                title="Edit block"
                value={editDraft}
                onChange={setEditDraft}
                onSave={() => saveEdit(b.id)}
                onCancel={() => setEditingId(null)}
                saving={busy}
              />
            </div>
          ) : (
            <div className="col-md-6 col-xl-4" key={b.id}>
              <div className="card h-100 shadow-sm border-0">
                {b.imagePath && (
                  <img src={mediaUrl(b.imagePath)} alt="" style={{ width: "100%", height: 150, objectFit: "cover" }} />
                )}
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div
                      className="fw-bold"
                      dangerouslySetInnerHTML={{ __html: toHeadingHtml(b.heading || "(no heading)", "h6") }}
                    />
                    {b.isActive ? (
                      <span className="badge bg-success">Visible</span>
                    ) : (
                      <span className="badge bg-secondary">Hidden</span>
                    )}
                  </div>
                  {b.intro && <p className="text-dark small fw-semibold mb-2">{b.intro}</p>}
                  <p className="text-muted small mb-0">
                    {(b.body || "").replace(/<[^>]+>/g, "").slice(0, 160)}
                    {(b.body || "").replace(/<[^>]+>/g, "").length > 160 ? "..." : ""}
                  </p>
                  {b.imagePath && (
                    <small className="text-muted d-block mt-2">
                      Picture on the {b.imagePosition === "right" ? "right" : "left"}
                    </small>
                  )}
                </div>
                <div className="card-footer bg-white d-flex flex-wrap gap-1">
                  <button className="btn btn-sm btn-outline-secondary" disabled={busy || index === 0} onClick={() => moveItem(blocks, "blocks", index, -1)} title="Move up">▲</button>
                  <button className="btn btn-sm btn-outline-secondary" disabled={busy || index === blocks.length - 1} onClick={() => moveItem(blocks, "blocks", index, 1)} title="Move down">▼</button>
                  <button className="btn btn-sm btn-outline-dark" disabled={busy} onClick={() => toggleBlock(b)}>
                    {b.isActive ? "Hide" : "Show"}
                  </button>
                  <button className="btn btn-sm btn-outline-primary" disabled={busy || adding} onClick={() => startEdit(b)}>Edit</button>
                  <button className="btn btn-sm btn-outline-danger ms-auto" disabled={busy} onClick={() => removeBlock(b)}>Delete</button>
                </div>
              </div>
            </div>
          ),
        )}
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-1">About page slideshow images</h5>
          <p className="text-muted small mb-3">
            While at least one image is shown here, the About page displays these as a slideshow
            instead of the built-in photo.
          </p>

          <div className="row g-2 align-items-end mb-3">
            <div className="col-md-5">
              <input
                key={fileKey}
                type="file"
                accept="image/*"
                className="form-control"
                onChange={(e) => setImageFile(e.target.files[0] || null)}
              />
            </div>
            <div className="col-md-3">
              <input
                className="form-control"
                placeholder="Caption (optional)"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
            </div>
            <div className="col-md-4 d-flex gap-2">
              <button className="btn btn-primary flex-fill" disabled={busy || !imageFile} onClick={uploadImage}>
                Add image
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={busy || (!imageFile && !caption)}
                onClick={cancelImage}
              >
                Cancel
              </button>
            </div>
          </div>

          {images.length === 0 && <p className="text-muted">No images added. The built-in photo is shown.</p>}

          {images.map((img, index) => (
            <div key={img.id} className="d-flex flex-wrap align-items-center gap-3 border-bottom py-2">
              <img src={mediaUrl(img.path)} alt="" style={{ width: 90, height: 60, objectFit: "cover", borderRadius: 6 }} />
              <div className="flex-grow-1">
                {img.caption || "(no caption)"}
                {!img.isActive && <span className="badge bg-secondary ms-2">Hidden</span>}
              </div>
              <div className="d-flex gap-1">
                <button className="btn btn-sm btn-outline-secondary" disabled={busy || index === 0} onClick={() => moveItem(images, "images", index, -1)}>▲</button>
                <button className="btn btn-sm btn-outline-secondary" disabled={busy || index === images.length - 1} onClick={() => moveItem(images, "images", index, 1)}>▼</button>
                <button className="btn btn-sm btn-outline-dark" disabled={busy} onClick={() => toggleImage(img)}>
                  {img.isActive ? "Hide" : "Show"}
                </button>
                <button className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => removeImage(img)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}