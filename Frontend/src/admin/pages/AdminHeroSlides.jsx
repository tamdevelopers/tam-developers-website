import { useEffect, useState } from "react";
import {
  getAdminHeroSlides,
  addHeroSlide,
  updateHeroSlide,
  saveHeroOrder,
  deleteHeroSlide,
  getAdminProperties,
} from "../../services/propertyService";

const mediaUrl = (path) =>
  path && path.startsWith("/uploads") ? `http://localhost:5000${path}` : path;

function AdminHeroSlides() {
  const [slides, setSlides] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [newType, setNewType] = useState("property");
  const [newPropertyId, setNewPropertyId] = useState("");
  const [newFile, setNewFile] = useState(null);
  const [newCaption, setNewCaption] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [slideData, propertyData] = await Promise.all([getAdminHeroSlides(), getAdminProperties()]);
    setSlides(slideData.slides || []);
    setProperties(propertyData.properties || []);
  };

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        await load();
      } catch (err) {
        setError(err.message || "Failed to load slides.");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const run = async (action, successText) => {
    try {
      setBusy(true);
      setError("");
      setMessage("");
      await action();
      await load();
      setMessage(successText);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append("slideType", newType);
    form.append("caption", newCaption);
    if (newType === "property") {
      form.append("propertyId", newPropertyId);
    } else if (newFile) {
      form.append("file", newFile);
    }

    run(async () => {
      await addHeroSlide(form);
      setNewCaption("");
      setNewFile(null);
      setNewPropertyId("");
      e.target.reset();
    }, "Slide added.");
  };

  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    const reordered = [...slides];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    run(() => saveHeroOrder(reordered.map((s) => s.id)), "Order saved.");
  };

  const toggle = (slide) =>
    run(() => updateHeroSlide(slide.id, { isActive: !slide.isActive }), "Slide updated.");

  const remove = (slide) => {
    if (!window.confirm("Remove this slide from the hero?")) return;
    run(() => deleteHeroSlide(slide.id), "Slide removed.");
  };

  const labelFor = (slide) => {
    if (slide.slideType === "property") return slide.propertyName || "Property (hidden or removed)";
    return slide.slideType === "video" ? "Video" : "Image";
  };

  if (loading) return <div className="text-center py-5">Loading...</div>;

  return (
    <div className="container-fluid">
      <div className="mb-4">
        <h2 className="fw-bold">Hero Slides</h2>
        <p className="text-muted">
          Choose what runs in the Home page background: pinned properties, images or videos. Videos play muted and loop.
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-3">Add a slide</h5>
          <form onSubmit={handleAdd} className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label">Type</label>
              <select className="form-select" value={newType} onChange={(e) => setNewType(e.target.value)}>
                <option value="property">Pinned property</option>
                <option value="image">Upload image</option>
                <option value="video">Upload video</option>
              </select>
            </div>

            {newType === "property" ? (
              <div className="col-md-5">
                <label className="form-label">Property</label>
                <select className="form-select" value={newPropertyId} onChange={(e) => setNewPropertyId(e.target.value)} required>
                  <option value="">Choose a property</option>
                  {properties
                    .filter((p) => p.status === "approved")
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.propertyId})
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <div className="col-md-5">
                <label className="form-label">File</label>
                <input
                  type="file"
                  className="form-control"
                  accept={newType === "video" ? "video/*" : "image/*"}
                  onChange={(e) => setNewFile(e.target.files[0] || null)}
                  required
                />
              </div>
            )}

            <div className="col-md-2">
              <label className="form-label">Caption (optional)</label>
              <input className="form-control" value={newCaption} onChange={(e) => setNewCaption(e.target.value)} />
            </div>

            <div className="col-md-2">
              <button type="submit" className="btn btn-primary w-100" disabled={busy}>
                {busy ? "Working..." : "Add slide"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-3">Slides in order</h5>
          {slides.length === 0 && (
            <p className="text-muted">No slides yet. The Home page shows pinned properties until you add one.</p>
          )}

          {slides.map((slide, index) => (
            <div key={slide.id} className="d-flex flex-wrap align-items-center gap-3 border-bottom py-3">
              <span className="fw-bold">{index + 1}</span>

              {slide.slideType === "image" && slide.mediaPath && (
                <img src={mediaUrl(slide.mediaPath)} alt="" style={{ width: "100px", height: "60px", objectFit: "cover", borderRadius: "6px" }} />
              )}
              {slide.slideType === "video" && slide.mediaPath && (
                <video src={mediaUrl(slide.mediaPath)} muted style={{ width: "100px", height: "60px", objectFit: "cover", borderRadius: "6px" }} />
              )}

              <div className="flex-grow-1">
                <div className="fw-semibold">{labelFor(slide)}</div>
                <small className="text-muted text-capitalize">{slide.slideType}</small>
              </div>

              <span className={`badge ${slide.isActive ? "bg-success" : "bg-secondary"}`}>
                {slide.isActive ? "On" : "Off"}
              </span>

              <div className="d-flex gap-1">
                <button className="btn btn-sm btn-outline-secondary" disabled={busy || index === 0} onClick={() => move(index, -1)}>▲</button>
                <button className="btn btn-sm btn-outline-secondary" disabled={busy || index === slides.length - 1} onClick={() => move(index, 1)}>▼</button>
                <button className="btn btn-sm btn-outline-dark" disabled={busy} onClick={() => toggle(slide)}>
                  {slide.isActive ? "Turn off" : "Turn on"}
                </button>
                <button className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => remove(slide)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AdminHeroSlides;