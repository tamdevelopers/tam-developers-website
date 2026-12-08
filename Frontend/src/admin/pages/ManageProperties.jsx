import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  getAdminProperties,
  deleteProperty,
  updatePropertyOrder,
  updatePropertyFeatured,
} from "../../services/propertyService";
import { useDialog } from "../components/ConfirmDialog";
import { can } from "../utils/permissions";

// Uploaded photos live on the backend, so add its address in front of them
const imageUrl = (path) => {
  if (!path) return "";
  return path.startsWith("/uploads") ? `http://localhost:5000${path}` : path;
};

const statusClass = (status) =>
  status === "approved"
    ? "bg-success"
    : status === "pending"
      ? "bg-warning text-dark"
      : "bg-danger";

const formatPrice = (property) => (
  <>
    ₹{Number(property.price || 0).toLocaleString("en-IN")}
    {property.priceUnit === "per_sqft" && (
      <span className="small text-muted"> / sq.ft</span>
    )}
  </>
);

// Distance from the top or bottom of the screen where auto-scroll starts while dragging
const EDGE = 120;
// Pixels scrolled per frame while dragging near an edge
const SCROLL_STEP = 14;

function ManageProperties() {
  const { confirm, notify } = useDialog();

  // What this admin may do on this page
  const canAdd = can("properties_add");
  const canEdit = can("properties_edit");
  const canDelete = can("properties_delete");

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dragIndex, setDragIndex] = useState(null);

  const dragRef = useRef(null);
  const startOrderRef = useRef([]);
  const rowRefs = useRef(new Map());
  const oldTopsRef = useRef(new Map());
  const scrollDirRef = useRef(0);
  const scrollFrameRef = useRef(null);

  const reload = async () => {
    const data = await getAdminProperties();
    setProperties(data.properties || []);
  };

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        setError("");
        await reload();
      } catch (err) {
        setError(err.message || "Failed to load properties.");
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  // Stop the auto-scroll loop if the page is left while dragging
  useEffect(() => () => cancelAnimationFrame(scrollFrameRef.current), []);

  // After rows change position, slide each row from its old spot to its new spot
  useLayoutEffect(() => {
    oldTopsRef.current.forEach((oldTop, id) => {
      const el = rowRefs.current.get(id);
      if (!el) return;

      const dy = oldTop - el.getBoundingClientRect().top;
      if (dy === 0) return;

      el.style.transition = "none";
      el.style.transform = `translateY(${dy}px)`;
      el.getBoundingClientRect();
      el.style.transition = "transform 0.2s ease";
      el.style.transform = "";
    });
    oldTopsRef.current.clear();
  }, [properties]);

  // Scrolls the page while a drag is near the top or bottom of the screen
  const autoScroll = () => {
    if (scrollDirRef.current !== 0) {
      window.scrollBy(0, scrollDirRef.current);
      scrollFrameRef.current = requestAnimationFrame(autoScroll);
    } else {
      scrollFrameRef.current = null;
    }
  };

  const setScrollDirection = (dir) => {
    scrollDirRef.current = dir;
    if (dir !== 0 && scrollFrameRef.current === null) {
      scrollFrameRef.current = requestAnimationFrame(autoScroll);
    }
  };

  // Auto-scroll is active only while a drag is in progress
  useEffect(() => {
    if (dragIndex === null) return;

    const onDragOverWindow = (e) => {
      e.preventDefault();
      if (e.clientY < EDGE) setScrollDirection(-SCROLL_STEP);
      else if (window.innerHeight - e.clientY < EDGE)
        setScrollDirection(SCROLL_STEP);
      else setScrollDirection(0);
    };

    window.addEventListener("dragover", onDragOverWindow);
    return () => {
      window.removeEventListener("dragover", onDragOverWindow);
      setScrollDirection(0);
    };
  }, [dragIndex]);

  // Saves 1, 2, 3... for the given order. Only rows whose number changed are sent.
  const saveOrder = async (list) => {
    const changes = list
      .map((p, i) => ({ id: p.id, current: p.displayOrder, next: i + 1 }))
      .filter((c) => c.current !== c.next);

    for (const c of changes) {
      await updatePropertyOrder(c.id, c.next);
    }
    await reload();
  };

  const moveInList = (from, to) => {
    rowRefs.current.forEach((el, id) => {
      oldTopsRef.current.set(id, el.getBoundingClientRect().top);
    });

    setProperties((previous) => {
      const next = [...previous];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const moveWithArrow = async (from, to) => {
    if (to < 0 || to >= properties.length) return;

    const reordered = [...properties];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    setProperties(reordered);

    try {
      await saveOrder(reordered);
    } catch (err) {
      notify(err.message || "Failed to move property.", { title: "Error" });
    }
  };

  // Drag starts only from the photo, and only for admins who can edit
  const handleDragStart = (e, index) => {
    dragRef.current = index;
    setDragIndex(index);
    startOrderRef.current = properties.map((p) => p.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";

    const from = dragRef.current;
    if (from === null || from === index) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const middle = rect.top + rect.height / 2;

    if (from < index && e.clientY < middle) return;
    if (from > index && e.clientY > middle) return;

    moveInList(from, index);
    dragRef.current = index;
    setDragIndex(index);
  };

  const handleDragEnd = async () => {
    const startIds = startOrderRef.current;
    dragRef.current = null;
    setDragIndex(null);
    setScrollDirection(0);

    const changed = properties.some((p, i) => p.id !== startIds[i]);
    if (!changed) return;

    try {
      await saveOrder(properties);
    } catch (err) {
      notify(err.message || "Failed to save the new order.", {
        title: "Error",
      });
      await reload();
    }
  };

  const togglePinned = async (property) => {
    try {
      await updatePropertyFeatured(property.id, !property.isPinned);
      await reload();
    } catch (err) {
      notify(err.message || "Failed to change pin.", { title: "Error" });
    }
  };

  const handleDelete = async (property) => {
    const ok = await confirm(
      `Hide "${property.name}" from the website and admin lists?`,
      {
        title: "Delete property",
        okText: "Yes, delete",
        danger: true,
      },
    );
    if (!ok) return;

    try {
      await deleteProperty(property.id);
      setProperties((previous) => previous.filter((p) => p.id !== property.id));
      notify("Property deleted.", { title: "Deleted" });
    } catch (err) {
      notify(err.message || "Failed to delete property.", { title: "Error" });
    }
  };

  // The photo box is the drag handle on desktop, only for admins who can edit
  const PhotoHandle = ({ property, index }) => (
    <div
      draggable={canEdit}
      onDragStart={canEdit ? (e) => handleDragStart(e, index) : undefined}
      onDragEnd={canEdit ? handleDragEnd : undefined}
      title={canEdit ? "Drag to reorder" : undefined}
      style={{
        width: 70,
        height: 50,
        borderRadius: 4,
        overflow: "hidden",
        cursor: canEdit ? "grab" : "default",
        position: "relative",
        flexShrink: 0,
      }}
    >
      {property.image ? (
        <img
          src={imageUrl(property.image)}
          alt={property.name}
          draggable={false}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      ) : (
        <div className="d-flex h-100 align-items-center justify-content-center small text-muted bg-light">
          No photo
        </div>
      )}

      {canEdit && (
        <span
          className="position-absolute bottom-0 end-0 bg-dark text-white px-1"
          style={{
            fontSize: 11,
            borderTopLeftRadius: 4,
            pointerEvents: "none",
          }}
          aria-hidden="true"
        >
          <i className="bi bi-arrows-move"></i>
        </span>
      )}
    </div>
  );

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h2 className="fw-bold">Manage Properties</h2>
          <p className="text-muted mb-0">
            {canEdit
              ? "Drag a photo to reorder, or use the arrows. Tick the box to show a property in Featured Properties on the home page."
              : "Your access on this page is limited to what your permissions allow."}
          </p>
        </div>

        {canAdd && (
          <Link to="/admin/add-property" className="btn btn-primary">
            <i className="bi bi-plus-circle me-2"></i>
            Add Property
          </Link>
        )}
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-4">Loading properties...</div>
          ) : error ? (
            <div className="alert alert-danger">{error}</div>
          ) : (
            <>
              {/* DESKTOP: the table. No height limit, so the whole page scrolls. */}
              <div className="d-none d-md-block">
                <table className="table table-hover align-middle admin-table-cards mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>#</th>
                      <th>Position</th>
                      <th>Image</th>
                      <th>Property</th>
                      <th>Location</th>
                      <th>Price</th>
                      <th>Type</th>
                      <th>Status</th>
                      {(canEdit || canDelete) && <th>Actions</th>}
                    </tr>
                  </thead>

                  <tbody>
                    {properties.length > 0 ? (
                      properties.map((property, index) => (
                        <tr
                          key={property.id}
                          ref={(el) => {
                            if (el) rowRefs.current.set(property.id, el);
                            else rowRefs.current.delete(property.id);
                          }}
                          onDragOver={
                            canEdit
                              ? (e) => handleDragOver(e, index)
                              : undefined
                          }
                          onDrop={(e) => e.preventDefault()}
                          style={{
                            opacity: dragIndex === index ? 0.5 : 1,
                            background:
                              dragIndex === index ? "#fff3cd" : undefined,
                          }}
                        >
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <input
                                type="checkbox"
                                className="form-check-input m-0"
                                checked={!!property.isPinned}
                                disabled={!canEdit}
                                onChange={() => togglePinned(property)}
                                title="Show in Featured Properties on the home page"
                                aria-label="Show in Featured Properties"
                              />
                              <span>{index + 1}</span>
                            </div>
                          </td>

                          <td>
                            {canEdit && (
                              <div className="d-flex gap-1">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-secondary"
                                  onClick={() =>
                                    moveWithArrow(index, index - 1)
                                  }
                                  disabled={index === 0}
                                  title="Move up"
                                >
                                  ▲
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-secondary"
                                  onClick={() =>
                                    moveWithArrow(index, index + 1)
                                  }
                                  disabled={index === properties.length - 1}
                                  title="Move down"
                                >
                                  ▼
                                </button>
                              </div>
                            )}
                          </td>

                          <td>
                            <PhotoHandle property={property} index={index} />
                          </td>

                          <td className="fw-semibold">
                            {property.isPinned && (
                              <span
                                className="me-1"
                                title="Featured"
                                aria-label="Featured"
                              >
                                📌
                              </span>
                            )}
                            {property.name}
                            <div className="small text-muted">
                              {property.propertyId}
                            </div>
                          </td>

                          <td>{property.location}</td>

                          <td>{formatPrice(property)}</td>

                          <td>{property.propertyType}</td>

                          <td>
                            <span
                              className={`badge ${statusClass(property.status)}`}
                            >
                              {property.status}
                            </span>
                          </td>

                          {(canEdit || canDelete) && (
                            <td>
                              <div className="d-flex gap-2">
                                {canEdit && (
                                  <Link
                                    to={`/admin/edit-property/${property.id}`}
                                    className="btn btn-sm btn-outline-primary"
                                    title="Edit property"
                                  >
                                    <i className="bi bi-pencil-square"></i>
                                  </Link>
                                )}

                                {canDelete && (
                                  <button
                                    className="btn btn-sm btn-outline-danger"
                                    title="Delete"
                                    onClick={() => handleDelete(property)}
                                  >
                                    <i className="bi bi-trash"></i>
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="9" className="text-center py-4">
                          No properties available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* MOBILE: one card per property, same fields and buttons */}
              <div className="d-md-none">
                {properties.length === 0 && (
                  <div className="text-center text-muted py-4">
                    No properties available.
                  </div>
                )}

                {properties.map((property, index) => (
                  <div className="border rounded-3 p-3 mb-3" key={property.id}>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div className="d-flex align-items-center gap-2">
                        <input
                          type="checkbox"
                          className="form-check-input m-0"
                          checked={!!property.isPinned}
                          disabled={!canEdit}
                          onChange={() => togglePinned(property)}
                          aria-label="Show in Featured Properties"
                        />
                        <span className="fw-semibold">
                          Position {index + 1}
                        </span>
                      </div>
                      <span className={`badge ${statusClass(property.status)}`}>
                        {property.status}
                      </span>
                    </div>

                    <div className="d-flex gap-3 mb-3">
                      {property.image ? (
                        <img
                          src={imageUrl(property.image)}
                          alt={property.name}
                          style={{
                            width: 90,
                            height: 66,
                            objectFit: "cover",
                            borderRadius: 6,
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <div
                          className="d-flex align-items-center justify-content-center small text-muted bg-light rounded"
                          style={{ width: 90, height: 66, flexShrink: 0 }}
                        >
                          No photo
                        </div>
                      )}

                      <div>
                        <div className="fw-semibold">
                          {property.isPinned && (
                            <span className="me-1">📌</span>
                          )}
                          {property.name}
                        </div>
                        <div className="small text-muted">
                          {property.propertyId}
                        </div>
                      </div>
                    </div>

                    <div className="small mb-1">
                      <span className="text-muted">Location:</span>{" "}
                      {property.location}
                    </div>
                    <div className="small mb-1">
                      <span className="text-muted">Price:</span>{" "}
                      {formatPrice(property)}
                    </div>
                    <div className="small mb-3">
                      <span className="text-muted">Type:</span>{" "}
                      {property.propertyType}
                    </div>

                    <div className="d-flex flex-wrap gap-2">
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => moveWithArrow(index, index - 1)}
                            disabled={index === 0}
                            aria-label="Move up"
                          >
                            ▲ Up
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => moveWithArrow(index, index + 1)}
                            disabled={index === properties.length - 1}
                            aria-label="Move down"
                          >
                            ▼ Down
                          </button>
                          <Link
                            to={`/admin/edit-property/${property.id}`}
                            className="btn btn-sm btn-outline-primary"
                          >
                            <i className="bi bi-pencil-square me-1"></i>Edit
                          </Link>
                        </>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(property)}
                        >
                          <i className="bi bi-trash me-1"></i>Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ManageProperties;
