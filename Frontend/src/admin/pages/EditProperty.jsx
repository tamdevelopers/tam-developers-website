import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getAdminPropertyById,
  updateProperty,
  getAdminMedia,
  getAdminPropertyMap,
  uploadAdminPropertyImages,
  uploadAdminPropertyVideos,
  addAdminVideoLink,
  deleteAdminImage,
  deleteAdminVideo,
  getPropertyInfo,
  saveAdminPropertyInfo,
} from "../../services/propertyService";
import { useDialog } from "../components/ConfirmDialog";
import LocationLinkCard from "../components/LocationLinkCard";
import {
  groupInfoRows,
  renameGroup,
  addValueToGroup,
} from "../utils/infoGroups";

// Uploaded files live on the backend, so add its address in front of them
const mediaUrl = (path) =>
  path && path.startsWith("/uploads") ? `http://localhost:5000${path}` : path;

const emptyInfoRow = { label: "", value: "" };

// The dropdown values. A saved type is matched to one of them, ignoring case, spaces and underscores.
const PROPERTY_TYPE_VALUES = [
  "House",
  "Apartment",
  "Farm House",
  "Land",
  "Villa",
  "Plot",
];
const compact = (v) =>
  String(v || "")
    .toLowerCase()
    .replace(/[\s_]+/g, "");
const matchPropertyType = (item) =>
  PROPERTY_TYPE_VALUES.find(
    (o) =>
      compact(o) === compact(item.type) ||
      compact(o) === compact(item.propertyType),
  ) || "";

// Common labels offered as suggestions. The admin can type any other label too.
const LABEL_SUGGESTIONS = [
  "Facing",
  "Road width",
  "Floors",
  "Age of property",
  "Parking",
  "Approved by",
  "Water supply",
  "Power supply",
];

const FORM_ID = "property-edit-form";

function EditProperty() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { confirm, notify } = useDialog();

  const [property, setProperty] = useState({
    title: "",
    price: "",
    location: "",
    propertyType: "",
    listingType: "",
    area: "",
    areaUnit: "sq.ft",
    description: "",
  });

  const [media, setMedia] = useState({ images: [], videos: [] });
  const [infoRows, setInfoRows] = useState([{ ...emptyInfoRow }]);
  const [videoLink, setVideoLink] = useState("");
  const [mediaMessage, setMediaMessage] = useState("");
  const [mediaBusy, setMediaBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMedia = async () => {
    const data = await getAdminMedia(id);
    setMedia(data);
  };

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getAdminPropertyById(id);
        const item = data.property;

        setProperty({
          title: item.name || "",
          price: item.price ?? "",
          location: item.location || "",
          propertyType: matchPropertyType(item),
          listingType: item.listingType || "",
          area: item.area ?? "",
          areaUnit: item.areaUnit || "sq.ft",
          description: item.description || "",
        });

        const info = await getPropertyInfo(id);
        setInfoRows(
          info.length > 0
            ? info.map((r) => ({ label: r.label, value: r.value || "" }))
            : [{ ...emptyInfoRow }],
        );

        await loadMedia();
      } catch (err) {
        setError(err.message || "Failed to load property.");
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProperty((previous) => ({ ...previous, [name]: value }));
  };

  // More info rows
  const updateInfoRow = (index, field, value) => {
    setInfoRows((previous) =>
      previous.map((row, i) =>
        i === index ? { ...row, [field]: value } : row,
      ),
    );
  };

  const addInfoRow = () => {
    setInfoRows((previous) => [...previous, { ...emptyInfoRow }]);
  };

  const removeInfoRow = (index) => {
    setInfoRows((previous) => {
      const next = previous.filter((_, i) => i !== index);
      return next.length > 0 ? next : [{ ...emptyInfoRow }];
    });
  };

  // Changes a label for a whole group, and adds a value under a label
  const renameInfoGroup = (group, newLabel) =>
    setInfoRows((previous) => renameGroup(previous, group, newLabel));

  const addValueToInfoGroup = (group) =>
    setInfoRows((previous) => addValueToGroup(previous, group));

  // Checks the mandatory items that are saved separately (photos and location) using current data
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const [currentMedia, currentMap] = await Promise.all([
        getAdminMedia(id),
        getAdminPropertyMap(id),
      ]);

      if (!currentMedia.images || currentMedia.images.length === 0) {
        notify("Please keep at least one property photo (section 4).", {
          title: "Photo required",
        });
        return;
      }

      if (!currentMap.mapUrl) {
        notify("Please save the Google Maps location link (section 6).", {
          title: "Location required",
        });
        return;
      }

      await updateProperty(id, property);
      await saveAdminPropertyInfo(
        id,
        infoRows.filter((row) => row.label.trim()),
      );
      notify("Property updated successfully.", { title: "Saved" });
      navigate("/admin/properties");
    } catch (err) {
      notify(err.message || "Failed to update property.", { title: "Error" });
    }
  };

  const runMediaAction = async (action, successText) => {
    try {
      setMediaBusy(true);
      setMediaMessage("");
      await action();
      await loadMedia();
      setMediaMessage(successText);
    } catch (err) {
      setMediaMessage(err.message || "Something went wrong.");
    } finally {
      setMediaBusy(false);
    }
  };

  const handleAddPhotos = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    runMediaAction(() => uploadAdminPropertyImages(id, files), "Photos added.");
    e.target.value = "";
  };

  const handleAddVideos = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    runMediaAction(() => uploadAdminPropertyVideos(id, files), "Videos added.");
    e.target.value = "";
  };

  const handleAddLink = () => {
    if (!videoLink.trim()) return;
    runMediaAction(async () => {
      await addAdminVideoLink(id, videoLink.trim());
      setVideoLink("");
    }, "Video link added.");
  };

  const handleRemoveImage = async (imageId) => {
    const ok = await confirm("Remove this photo from the property?", {
      title: "Remove photo",
      okText: "Yes, remove",
      danger: true,
    });
    if (!ok) return;
    runMediaAction(() => deleteAdminImage(id, imageId), "Photo removed.");
  };

  const handleRemoveVideo = async (videoId) => {
    const ok = await confirm("Remove this video from the property?", {
      title: "Remove video",
      okText: "Yes, remove",
      danger: true,
    });
    if (!ok) return;
    runMediaAction(() => deleteAdminVideo(id, videoId), "Video removed.");
  };

  if (loading) {
    return (
      <div className="container-fluid text-center py-5">
        Loading property details...
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-fluid">
        <div className="alert alert-danger">{error}</div>
        <button
          className="btn btn-secondary"
          onClick={() => navigate("/admin/properties")}
        >
          Back to Properties
        </button>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      <div className="mb-4">
        <h2 className="fw-bold">Edit Property</h2>
        <p className="text-muted mb-0">Fields marked * are required.</p>
      </div>

      {/* 1, 2, 3: details, more info and description (saved with the Save button at the bottom) */}
      <form id={FORM_ID} onSubmit={handleSubmit}>
        {/* 1. BASIC INFORMATION */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4">
            <h5 className="fw-bold mb-3">1. Basic information</h5>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Property Title *</label>
                <input
                  type="text"
                  name="title"
                  className="form-control"
                  value={property.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Price *</label>
                <input
                  type="number"
                  name="price"
                  className="form-control"
                  value={property.price}
                  onChange={handleChange}
                  min="0"
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Location *</label>
                <input
                  type="text"
                  name="location"
                  className="form-control"
                  value={property.location}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Property Type *</label>
                <select
                  name="propertyType"
                  className="form-select"
                  value={property.propertyType}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Property Type</option>
                  <option value="House">House</option>
                  <option value="Apartment">Apartment</option>
                  <option value="Farm House">Farm House</option>
                  <option value="Land">Land</option>
                  <option value="Villa">Villa</option>
                  <option value="Plot">Residential Plot</option>
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label">Area *</label>
                <input
                  type="number"
                  name="area"
                  className="form-control"
                  value={property.area}
                  onChange={handleChange}
                  min="0"
                  step="any"
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Area Unit *</label>
                <select
                  name="areaUnit"
                  className="form-select"
                  value={property.areaUnit}
                  onChange={handleChange}
                  required
                >
                  <option value="sq.ft">Sq. Ft.</option>
                  <option value="sq.m">Sq. M.</option>
                  <option value="sq.yd">Sq. Yd.</option>
                  <option value="acre">Acre</option>
                  <option value="cent">Cent</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 2. MORE INFO */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4">
            <h5 className="fw-bold mb-1">2. More info</h5>
            <p className="text-muted small mb-3">
              Add as many label and value pairs as you need, such as Facing:
              East, or Road width: 30 ft. Rows with an empty label are not
              saved.
            </p>

            <datalist id="info-label-suggestions-edit">
              {LABEL_SUGGESTIONS.map((label) => (
                <option key={label} value={label} />
              ))}
            </datalist>

            {groupInfoRows(infoRows).map((group) => (
              <div className="border rounded p-3 mb-3" key={group.start}>
                <div className="mb-2">
                  <label className="form-label small text-muted mb-1">
                    Label
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    list="info-label-suggestions-edit"
                    placeholder="Label, e.g. Amenities"
                    maxLength={100}
                    value={group.label}
                    onChange={(e) => renameInfoGroup(group, e.target.value)}
                  />
                </div>

                {group.rows.map((row, k) => {
                  const index = group.start + k;
                  return (
                    <div
                      className="row g-2 align-items-center mb-2"
                      key={index}
                    >
                      <div className="col-md-9">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Value, e.g. Swimming pool"
                          maxLength={300}
                          value={row.value}
                          onChange={(e) =>
                            updateInfoRow(index, "value", e.target.value)
                          }
                        />
                      </div>
                      <div className="col-md-3">
                        <button
                          type="button"
                          className="btn btn-outline-danger w-100"
                          onClick={() => removeInfoRow(index)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  disabled={!group.label.trim()}
                  onClick={() => addValueToInfoGroup(group)}
                >
                  + Add value for this label
                </button>
              </div>
            ))}

            <button
              type="button"
              className="btn btn-outline-dark btn-sm mt-1"
              onClick={addInfoRow}
            >
              + Add more info
            </button>
          </div>
        </div>

        {/* 3. DESCRIPTION */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4">
            <h5 className="fw-bold mb-3">3. Description *</h5>
            <textarea
              name="description"
              className="form-control"
              rows="5"
              value={property.description}
              onChange={handleChange}
              required
            />
          </div>
        </div>
      </form>

      {/* 4. PROPERTY IMAGES (saved right away; at least one is required) */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-1">4. Property images *</h5>
          <p className="text-muted small mb-3">
            Keep at least one photo. Changes here are saved right away.
          </p>

          <input
            type="file"
            className="form-control mb-3"
            accept="image/*"
            multiple
            disabled={mediaBusy}
            onChange={handleAddPhotos}
          />

          <div className="d-flex flex-wrap gap-3">
            {media.images.length === 0 && (
              <span className="text-muted">No photos yet.</span>
            )}

            {media.images.map((img) => (
              <div key={img.id} className="position-relative">
                <img
                  src={mediaUrl(img.path)}
                  alt=""
                  style={{
                    width: "120px",
                    height: "90px",
                    objectFit: "cover",
                    borderRadius: "6px",
                  }}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-danger position-absolute top-0 end-0"
                  disabled={mediaBusy}
                  onClick={() => handleRemoveImage(img.id)}
                  title="Remove photo"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. PROPERTY VIDEOS (saved right away) */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-3">5. Property videos</h5>

          <label className="form-label">
            Upload video files (up to 500 MB each)
          </label>
          <input
            type="file"
            className="form-control mb-3"
            accept="video/*"
            multiple
            disabled={mediaBusy}
            onChange={handleAddVideos}
          />

          <label className="form-label">Or paste a video link</label>
          <div className="input-group mb-3">
            <input
              type="url"
              className="form-control"
              placeholder="https://www.youtube.com/watch?v=..."
              value={videoLink}
              onChange={(e) => setVideoLink(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={mediaBusy}
              onClick={handleAddLink}
            >
              Add link
            </button>
          </div>

          {media.videos.length === 0 && (
            <p className="text-muted mb-0">No videos yet.</p>
          )}

          <ul className="list-unstyled mb-0">
            {media.videos.map((video) => (
              <li
                key={video.id}
                className="d-flex justify-content-between align-items-center border-bottom py-2"
              >
                <span className="text-truncate me-3">
                  <strong>
                    {video.type === "upload" ? "File: " : "Link: "}
                  </strong>
                  {mediaUrl(video.url)}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  disabled={mediaBusy}
                  onClick={() => handleRemoveVideo(video.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          {mediaMessage && (
            <div className="alert alert-info mt-3 mb-0">{mediaMessage}</div>
          )}
        </div>
      </div>

      {/* 6. LOCATION (saved with its own button; required) */}
      <div className="mb-4">
        <h5 className="fw-bold mb-3 px-1">6. Location *</h5>
        <LocationLinkCard propertyId={id} />
      </div>

      {/* SAVE BAR: submits the details form above */}
      <div className="d-flex gap-2 mb-5">
        <button type="submit" form={FORM_ID} className="btn btn-primary">
          Save Changes
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => navigate("/admin/properties")}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export default EditProperty;
