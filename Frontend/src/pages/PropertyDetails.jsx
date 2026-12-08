import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  getProperties,
  getPropertyMap,
  getPropertyInfo,
  createEnquiry,
} from "../services/propertyService";
import PropertyMap from "../components/PropertyMap";

// Distance from the top of the screen where the sticky details card stops.
// Change this if the navbar height changes.
const STICKY_TOP = 100;

const mediaUrl = (p) =>
  p && p.startsWith("/uploads") ? `http://localhost:5000${p}` : p;

// Converts a video link into an address that can play inside the page.
// Returns null if the site can't be embedded (the link is then shown as a button).
function embedVideo(url = "") {
  const yt = url.match(
    /(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/,
  );
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;

  const drive = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/);
  if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`;

  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;

  return null;
}

// Label and icon for a link that can't be embedded
function linkInfo(url = "") {
  const u = url.toLowerCase();
  if (u.includes("facebook") || u.includes("fb.watch"))
    return { label: "View on Facebook", icon: "bi-facebook", color: "#1877f2" };
  if (u.includes("instagram"))
    return {
      label: "View on Instagram",
      icon: "bi-instagram",
      color: "#c13584",
    };
  return { label: "Open video link", icon: "bi-link-45deg", color: "#444" };
}

const formatPrice = (value) => Number(value || 0).toLocaleString("en-IN");

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

// Groups the More Info rows by label, keeping the order they were entered.
// Each label keeps its values in order, with repeated values shown once.
const infoGroups = (rows) => {
  const groups = [];

  rows.forEach((row) => {
    let group = groups.find((g) => g.label === row.label);
    if (!group) {
      group = { label: row.label, values: [] };
      groups.push(group);
    }
    if (row.value && !group.values.includes(row.value)) group.values.push(row.value);
  });

  return groups;
};

export default function PropertyDetails() {
  const { id } = useParams();

  const [property, setProperty] = useState(null);
  const [mapUrl, setMapUrl] = useState("");
  const [moreInfo, setMoreInfo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [active, setActive] = useState(0);
  const [fullView, setFullView] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [sentMessage, setSentMessage] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    setActive(0);
    getProperties()
      .then((list) => {
        const found = list.find(
          (p) => String(p.id) === String(id) || p.propertyId === id,
        );
        setProperty(found || null);
        if (!found) setError("This property could not be found.");
      })
      .catch((err) => setError(err.message || "Failed to load property."))
      .finally(() => setLoading(false));
  }, [id]);

  // Location link and More info rows for this property
  useEffect(() => {
    setMapUrl("");
    setMoreInfo([]);
    if (!property) return;

    getPropertyMap(property.id)
      .then((d) => setMapUrl(d.mapUrl || ""))
      .catch(() => {});

    getPropertyInfo(property.id)
      .then((rows) => setMoreInfo(rows.filter((r) => r.label)))
      .catch(() => {});
  }, [property]);

  // Photos first, then uploaded videos, shown as one slideshow
  const media = useMemo(() => {
    if (!property) return [];

    const photos =
      Array.isArray(property.images) && property.images.length
        ? property.images.map((img) =>
            typeof img === "string" ? img : img.url,
          )
        : [property.image];

    const photoItems = photos
      .filter(Boolean)
      .map((src) => ({ kind: "image", src: mediaUrl(src) }));

    const videoItems = (property.videos || [])
      .filter((v) => v.type === "upload" && v.url)
      .map((v) => ({ kind: "video", src: mediaUrl(v.url) }));

    return [...photoItems, ...videoItems];
  }, [property]);

  // Link videos: playable ones are embedded, others become buttons
  const linkVideos = useMemo(
    () =>
      (property?.videos || [])
        .filter((v) => v.type !== "upload" && v.url)
        .map((v) => ({ url: v.url, embed: embedVideo(v.url) })),
    [property],
  );

  const current = media[active];

  const prev = () => setActive((i) => (i - 1 + media.length) % media.length);
  const next = () => setActive((i) => (i + 1) % media.length);

  // Full view: arrow keys move, Esc closes
  useEffect(() => {
    if (!fullView) return;
    const onKey = (e) => {
      if (e.key === "Escape") setFullView(false);
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submitEnquiry = async (e) => {
    e.preventDefault();
    setFormError("");
    setSentMessage("");
    try {
      setSending(true);
      await createEnquiry({ ...form, propertyId: property.id });
      setSentMessage("Thank you. Our team will contact you soon.");
      setForm({ name: "", phone: "", email: "", message: "" });
    } catch (err) {
      setFormError(
        err.message || "Could not send your enquiry. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">Loading property...</div>
    );
  }

  if (error || !property) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning">
          {error || "Property not found."}
        </div>
        <Link to="/properties" className="btn btn-dark">
          Back to properties
        </Link>
      </div>
    );
  }

  const postedDate = formatDate(
    property.postedAt || property.postedOn || property.createdAt,
  );
  const mapOpenLink =
    mapUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${property.name}, ${property.location}`)}`;
  const mapFallbackQuery = [property.name, property.location]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="container-fluid px-3 px-lg-5 py-4">
      {/* HEADER: name, location and posted date only */}
      <div className="mb-3">
        <h1 className="fw-bold mb-1" style={{ fontSize: "2rem" }}>
          {property.name}
        </h1>
        <div className="d-flex flex-wrap gap-3 text-muted">
          <span>📍 {property.location}</span>
          {postedDate && <span>Posted on {postedDate}</span>}
        </div>
      </div>

      {/* MEDIA: click the photo to open it full view */}
      <div
        className="position-relative rounded-4 overflow-hidden bg-dark shadow-sm mb-3"
        style={{
          height: "min(70vh, 540px)",
          cursor: current ? "zoom-in" : "default",
        }}
        onClick={() => current && setFullView(true)}
        title={current ? "Click to view full screen" : undefined}
      >
        {current ? (
          current.kind === "video" ? (
            <video
              key={current.src}
              src={current.src}
              controls
              playsInline
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                background: "#000",
              }}
            />
          ) : (
            <img
              key={current.src}
              src={current.src}
              alt={property.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          )
        ) : (
          <div className="d-flex h-100 align-items-center justify-content-center text-white">
            No photos yet
          </div>
        )}

        {media.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              className="btn btn-light position-absolute top-50 start-0 translate-middle-y ms-2 rounded-circle shadow"
              aria-label="Previous"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              className="btn btn-light position-absolute top-50 end-0 translate-middle-y me-2 rounded-circle shadow"
              aria-label="Next"
            >
              ›
            </button>
            <span
              className="position-absolute bottom-0 end-0 m-3 px-3 py-1 rounded-pill text-white small"
              style={{ background: "rgba(0,0,0,0.55)" }}
            >
              {active + 1} / {media.length}
            </span>
          </>
        )}

        {current && (
          <span
            className="position-absolute top-0 end-0 m-3 px-2 py-1 rounded text-white small"
            style={{ background: "rgba(0,0,0,0.45)" }}
          >
            ⛶ Full view
          </span>
        )}
      </div>

      {media.length > 1 && (
        <div className="d-flex gap-2 mb-4 overflow-auto pb-1">
          {media.map((item, index) => (
            <button
              key={item.src + index}
              type="button"
              onClick={() => setActive(index)}
              className="p-0 border-0 bg-transparent position-relative flex-shrink-0"
              style={{
                width: 96,
                height: 66,
                borderRadius: 8,
                overflow: "hidden",
                outline:
                  index === active ? "3px solid #ffc300" : "1px solid #e5e5e5",
                outlineOffset: index === active ? 2 : 0,
              }}
              aria-label={`Show ${item.kind} ${index + 1}`}
            >
              {item.kind === "video" ? (
                <div
                  className="w-100 h-100 d-flex align-items-center justify-content-center text-white"
                  style={{ background: "#222", fontSize: 20 }}
                >
                  ▶
                </div>
              ) : (
                <img
                  src={item.src}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              )}
            </button>
          ))}
        </div>
      )}

      <div className="row g-4">
        {/* LEFT COLUMN: property details, sticky while the right column scrolls */}
        <div className="col-lg-6">
          <div style={{ position: "sticky", top: STICKY_TOP }}>
            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-4">
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <span
                    className="badge text-dark"
                    style={{ background: "#fff3b0" }}
                  >
                    {property.type}
                  </span>
                  <span
                    className="badge text-dark"
                    style={{ background: "#fff3b0" }}
                  >
                    {property.listingType === "sell" ? "Sell" : "Buy"}
                  </span>
                </div>

                <div className="d-flex flex-wrap gap-4 mb-4">
                  <div>
                    <div className="text-muted small">Price</div>
                    <div
                      className="fw-bold"
                      style={{ fontSize: "1.5rem", color: "#8a6a00" }}
                    >
                      ₹{formatPrice(property.price)}
                      {property.priceUnit === "per_sqft" && (
                        <span className="small text-muted"> / sq.ft</span>
                      )}
                    </div>
                  </div>

                  {property.area ? (
                    <div>
                      <div className="text-muted small">Area</div>
                      <div className="fw-semibold">
                        {property.area} {property.areaUnit}
                      </div>
                    </div>
                  ) : null}

                  {property.bedrooms ? (
                    <div>
                      <div className="text-muted small">Bedrooms</div>
                      <div className="fw-semibold">{property.bedrooms}</div>
                    </div>
                  ) : null}

                  {property.bathrooms ? (
                    <div>
                      <div className="text-muted small">Bathrooms</div>
                      <div className="fw-semibold">{property.bathrooms}</div>
                    </div>
                  ) : null}
                </div>

                <h5 className="fw-bold">About this property</h5>
                <p
                  className="text-secondary"
                  style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}
                >
                  {property.description || "No description added yet."}
                </p>

                {moreInfo.length > 0 && (
                  <>
                                       <h6 className="fw-bold mt-4 mb-2">More info</h6>
                    {(() => {
                      const groups = infoGroups(moreInfo);
                      const columnCount = Math.max(1, ...groups.map((g) => g.values.length));
                      return (
                        <div className="table-responsive">
                          <table className="table table-sm table-bordered align-middle mb-0">
                            <tbody>
                              {groups.map((group) => (
                                <tr key={group.label}>
                                  <th className="text-secondary bg-light" style={{ width: "24%", fontWeight: 600 }}>
                                    {group.label}
                                  </th>
                                  {Array.from({ length: columnCount }).map((_, i) => (
                                    <td key={i} className="text-dark">
                                      {group.values[i] || ""}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: link videos, map and enquiry form (scrolls normally) */}
        <div className="col-lg-6">
          {linkVideos.length > 0 && (
            <div className="mb-4">
              <h5 className="fw-bold mb-3">Videos</h5>
              {linkVideos.map((v, i) =>
                v.embed ? (
                  <div
                    key={v.url + i}
                    className="ratio ratio-16x9 rounded-4 overflow-hidden shadow-sm mb-3"
                  >
                    <iframe
                      src={v.embed}
                      title={`Property video ${i + 1}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      style={{ border: 0 }}
                    />
                  </div>
                ) : (
                  (() => {
                    const info = linkInfo(v.url);
                    return (
                      <a
                        key={v.url + i}
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn d-inline-flex align-items-center gap-2 text-white fw-semibold me-2 mb-3"
                        style={{
                          background: info.color,
                          borderRadius: 10,
                          padding: "10px 16px",
                        }}
                      >
                        <i className={`bi ${info.icon}`}></i>
                        {info.label}
                      </a>
                    );
                  })()
                ),
              )}
            </div>
          )}

          <div className="card border-0 shadow-sm rounded-4 mb-4">
            <div className="card-body p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h5 className="fw-bold mb-0">Location</h5>
                <a
                  href={mapOpenLink}
                  target="_blank"
                  rel="noreferrer"
                  className="small fw-semibold"
                >
                  Open in Google Maps ↗
                </a>
              </div>
              <PropertyMap
                mapUrl={mapUrl}
                fallbackQuery={mapFallbackQuery}
                title={property.name}
              />
            </div>
          </div>

          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body p-4">
              <h5 className="fw-bold mb-1">Interested in this property?</h5>
              <p className="text-muted small mb-3">
                Send us your details and our team will get in touch.
              </p>

              {sentMessage && (
                <div className="alert alert-success py-2">{sentMessage}</div>
              )}
              {formError && (
                <div className="alert alert-danger py-2">{formError}</div>
              )}

              <form onSubmit={submitEnquiry}>
                <div className="mb-2">
                  <input
                    name="name"
                    className="form-control"
                    placeholder="Your name"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="mb-2">
                  <input
                    name="phone"
                    className="form-control"
                    placeholder="Phone number"
                    value={form.phone}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="mb-2">
                  <input
                    type="email"
                    name="email"
                    className="form-control"
                    placeholder="Email (optional)"
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>
                <div className="mb-3">
                  <textarea
                    name="message"
                    className="form-control"
                    rows="3"
                    placeholder="Your message"
                    value={form.message}
                    onChange={handleChange}
                  />
                </div>
                <button
                  type="submit"
                  className="btn w-100 fw-semibold"
                  style={{ background: "#ffc300" }}
                  disabled={sending}
                >
                  {sending ? "Sending..." : "Send enquiry"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* FULL VIEW OVERLAY */}
      {fullView && current && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ background: "rgba(0,0,0,0.92)", zIndex: 2000 }}
          onClick={() => setFullView(false)}
        >
          <button
            type="button"
            onClick={() => setFullView(false)}
            className="btn btn-light position-absolute top-0 end-0 m-3 rounded-circle shadow"
            aria-label="Close full view"
            style={{ width: 44, height: 44, fontSize: 22, lineHeight: 1 }}
          >
            ×
          </button>

          {media.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                className="btn btn-light position-absolute top-50 start-0 translate-middle-y ms-3 rounded-circle shadow"
                aria-label="Previous"
                style={{ width: 48, height: 48, fontSize: 26 }}
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                className="btn btn-light position-absolute top-50 end-0 translate-middle-y me-3 rounded-circle shadow"
                aria-label="Next"
                style={{ width: 48, height: 48, fontSize: 26 }}
              >
                ›
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "92vw", maxHeight: "88vh" }}
          >
            {current.kind === "video" ? (
              <video
                key={current.src}
                src={current.src}
                controls
                autoPlay
                playsInline
                style={{
                  maxWidth: "92vw",
                  maxHeight: "88vh",
                  background: "#000",
                }}
              />
            ) : (
              <img
                key={current.src}
                src={current.src}
                alt={property.name}
                style={{
                  maxWidth: "92vw",
                  maxHeight: "88vh",
                  objectFit: "contain",
                  borderRadius: 8,
                }}
              />
            )}
          </div>

          <span
            className="position-absolute bottom-0 start-50 translate-middle-x mb-3 px-3 py-1 rounded-pill text-white small"
            style={{ background: "rgba(0,0,0,0.55)" }}
          >
            {active + 1} / {media.length} · Press Esc to close
          </span>
        </div>
      )}
    </div>
  );
}
