import { useState } from "react";
import { useDialog } from "../components/ConfirmDialog";
import {
  createProperty,
  uploadAdminPropertyImages,
  uploadAdminPropertyVideos,
  addAdminVideoLink,
  saveAdminPropertyInfo,
  saveAdminPropertyMap,
} from "../../services/propertyService";
import { groupInfoRows, renameGroup, addValueToGroup } from "../utils/infoGroups";

const emptyProperty = {
  title: "",
  description: "",
  price: "",
  location: "",
  propertyType: "",
  area: "",
  areaUnit: "sq.ft",
};

const emptyInfoRow = { label: "", value: "" };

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

function AddProperty() {
  const { confirm, notify } = useDialog();

  const [property, setProperty] = useState(emptyProperty);
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [videoLinks, setVideoLinks] = useState([]);
  const [videoLinkInput, setVideoLinkInput] = useState("");
  const [infoRows, setInfoRows] = useState([{ ...emptyInfoRow }]);
  const [mapLink, setMapLink] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProperty((previous) => ({ ...previous, [name]: value }));
  };

  const handleImageChange = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (picked.length === 0) return;
    setImages((previous) => [...previous, ...picked]);
  };

  const handleVideoChange = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (picked.length === 0) return;
    setVideos((previous) => [...previous, ...picked]);
  };

  const removeImage = (index) => {
    setImages((previous) => previous.filter((_, i) => i !== index));
  };

  const removeVideo = (index) => {
    setVideos((previous) => previous.filter((_, i) => i !== index));
  };

  const addVideoLink = () => {
    const link = videoLinkInput.trim();
    if (!/^https?:\/\//.test(link)) {
      notify("Please enter a link starting with https://", {
        title: "Check the link",
      });
      return;
    }
    setVideoLinks((previous) => [...previous, link]);
    setVideoLinkInput("");
  };

  const removeVideoLink = (index) => {
    setVideoLinks((previous) => previous.filter((_, i) => i !== index));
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

  // Step 1: check the items the form cannot check by itself
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (images.length === 0) {
      notify("Please add at least one property photo.", {
        title: "Photo required",
      });
      return;
    }

    const link = mapLink.trim();
    if (!/^https:\/\//.test(link)) {
      notify(
        "Please paste the Google Maps location link (starting with https://).",
        { title: "Location required" },
      );
      return;
    }

    // Step 2: ask for confirmation
    const ok = await confirm(
      `Add "${property.title}" now? It will be sent for approval before it appears on the website.`,
      { title: "Add property", okText: "Yes, add it" },
    );
    if (!ok) return;

    // Step 3: save only after the user confirms
    await saveProperty(e.target, link);
  };

  const saveProperty = async (form, link) => {
    try {
      setSaving(true);

      const result = await createProperty(property, "");
      const id = result.id;

      await uploadAdminPropertyImages(id, images);

      if (videos.length > 0) {
        await uploadAdminPropertyVideos(id, videos);
      }
      for (const url of videoLinks) {
        await addAdminVideoLink(id, url);
      }

      const filledInfo = infoRows.filter((row) => row.label.trim());
      if (filledInfo.length > 0) {
        await saveAdminPropertyInfo(id, filledInfo);
      }

      await saveAdminPropertyMap(id, link);

      notify("Property added successfully. It is now pending approval.", {
        title: "Saved",
      });

      setProperty(emptyProperty);
      setImages([]);
      setVideos([]);
      setVideoLinks([]);
      setVideoLinkInput("");
      setInfoRows([{ ...emptyInfoRow }]);
      setMapLink("");
      form.reset();
    } catch (err) {
      notify(err.message || "Failed to add property.", { title: "Error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container-fluid">
      <div className="mb-4">
        <h2 className="fw-bold">Add New Property</h2>
        <p className="text-muted mb-0">Fields marked * are required.</p>
      </div>

      <form onSubmit={handleSubmit}>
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
                  placeholder="Enter property title"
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
                  placeholder="Enter property price"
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
                  placeholder="Enter property location"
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
                  placeholder="Enter area"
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

            <datalist id="info-label-suggestions">
              {LABEL_SUGGESTIONS.map((label) => (
                <option key={label} value={label} />
              ))}
            </datalist>

                        {groupInfoRows(infoRows).map((group) => (
              <div className="border rounded p-3 mb-3" key={group.start}>
                <div className="mb-2">
                  <label className="form-label small text-muted mb-1">Label</label>
                  <input
                    type="text"
                    className="form-control"
                    list="info-label-suggestions"
                    placeholder="Label, e.g. Amenities"
                    maxLength={100}
                    value={group.label}
                    onChange={(e) => renameInfoGroup(group, e.target.value)}
                  />
                </div>

                {group.rows.map((row, k) => {
                  const index = group.start + k;
                  return (
                    <div className="row g-2 align-items-center mb-2" key={index}>
                      <div className="col-md-9">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Value, e.g. Swimming pool"
                          maxLength={300}
                          value={row.value}
                          onChange={(e) => updateInfoRow(index, "value", e.target.value)}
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
              placeholder="Enter complete property description"
              value={property.description}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        {/* 4. PROPERTY IMAGES */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4">
            <h5 className="fw-bold mb-1">4. Property images *</h5>
            <p className="text-muted small mb-3">
              Add at least one photo. You can select several at once.
            </p>

            <input
              type="file"
              className="form-control mb-2"
              accept="image/*"
              multiple
              onChange={handleImageChange}
            />

            {images.length > 0 && (
              <div className="d-flex flex-wrap gap-3 mt-3">
                {images.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="position-relative"
                  >
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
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
                      onClick={() => removeImage(index)}
                      title="Remove photo"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 5. PROPERTY VIDEOS */}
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
              onChange={handleVideoChange}
            />

            {videos.length > 0 && (
              <ul className="list-unstyled mb-3">
                {videos.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="d-flex justify-content-between align-items-center border-bottom py-2"
                  >
                    <span className="text-truncate me-3">
                      File: {file.name}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => removeVideo(index)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <label className="form-label">Or paste a video link</label>
            <div className="input-group mb-3">
              <input
                type="url"
                className="form-control"
                placeholder="https://www.youtube.com/watch?v=..."
                value={videoLinkInput}
                onChange={(e) => setVideoLinkInput(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={addVideoLink}
              >
                Add link
              </button>
            </div>

            {videoLinks.length > 0 && (
              <ul className="list-unstyled mb-0">
                {videoLinks.map((url, index) => (
                  <li
                    key={`${url}-${index}`}
                    className="d-flex justify-content-between align-items-center border-bottom py-2"
                  >
                    <span className="text-truncate me-3">Link: {url}</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => removeVideoLink(index)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* 6. LOCATION */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4">
            <h5 className="fw-bold mb-1">6. Location *</h5>
            <p className="text-muted small mb-3">
              Open Google Maps, search for the property, click{" "}
              <strong>Share</strong>, and paste the link here. It appears as the
              map on the property page.
            </p>
            <input
              type="url"
              className="form-control"
              placeholder="https://maps.app.goo.gl/... or https://www.google.com/maps/..."
              value={mapLink}
              onChange={(e) => setMapLink(e.target.value)}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary px-4"
          disabled={saving}
        >
          {saving ? "Saving..." : "Add Property"}
        </button>
      </form>
    </div>
  );
}

export default AddProperty;
