import { useState } from "react";

const MAX_LABELS = 20;

// Common features, one click to add
const SUGGESTIONS = [
  "Swimming pool", "Gated community", "Garden", "Power backup", "Lift",
  "24x7 security", "Water supply", "Clubhouse", "Gym", "Children's play area",
  "Park nearby", "Bus stop nearby", "Corner plot", "East facing", "Ready to move",
];

// Tidies text: single spaces, max 60 characters, first letter capital
const cleanLabel = (text) => {
  const t = text.replace(/\s+/g, " ").trim().slice(0, 60);
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
};

export default function FeatureEditor({ value, onChange }) {
  const [label, setLabel] = useState("");
  const [type, setType] = useState("amenity");
  const [editIndex, setEditIndex] = useState(null);
  const [editLabel, setEditLabel] = useState("");
  const [editType, setEditType] = useState("amenity");
  const [message, setMessage] = useState("");

  const isDuplicate = (item, ignoreIndex = null) =>
    value.some(
      (f, i) =>
        i !== ignoreIndex &&
        f.type === item.type &&
        f.label.toLowerCase() === item.label.toLowerCase(),
    );

  // Returns true if the item was added
  const addItem = (text, itemType) => {
    const formatted = cleanLabel(text);
    if (!formatted) return false;

    if (value.length >= MAX_LABELS) {
      setMessage(`You can add up to ${MAX_LABELS} features per property.`);
      return false;
    }
    if (isDuplicate({ type: itemType, label: formatted })) {
      setMessage(`"${formatted}" is already added.`);
      return false;
    }

    onChange([...value, { type: itemType, label: formatted }]);
    setMessage("");
    return true;
  };

  const addTyped = () => {
    if (addItem(label, type)) setLabel("");
  };

  const removeAt = (index) => onChange(value.filter((_, i) => i !== index));

  const startEdit = (index) => {
    setEditIndex(index);
    setEditLabel(value[index].label);
    setEditType(value[index].type);
    setMessage("");
  };

  const saveEdit = () => {
    const formatted = cleanLabel(editLabel);
    if (!formatted) return;

    if (isDuplicate({ type: editType, label: formatted }, editIndex)) {
      setMessage(`"${formatted}" is already added.`);
      return;
    }

    onChange(
      value.map((f, i) => (i === editIndex ? { type: editType, label: formatted } : f)),
    );
    setEditIndex(null);
  };

  // Quick-add buttons: hide the ones already in the list
  const availableSuggestions = SUGGESTIONS.filter(
    (s) => !isDuplicate({ type, label: s }),
  );

  const amenities = value.map((f, i) => ({ ...f, index: i })).filter((f) => f.type === "amenity");
  const features = value.map((f, i) => ({ ...f, index: i })).filter((f) => f.type === "feature");

  const renderChip = (item) =>
    editIndex === item.index ? (
      <div key={item.index} className="border rounded p-2 bg-light w-100">
        <div className="row g-2 align-items-center">
          <div className="col-md-5">
            <input
              className="form-control form-control-sm"
              value={editLabel}
              onChange={(e) => setEditLabel(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), saveEdit())}
              autoFocus
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={editType}
              onChange={(e) => setEditType(e.target.value)}
            >
              <option value="amenity">Amenity</option>
              <option value="feature">Feature</option>
            </select>
          </div>
          <div className="col-md-4 d-flex gap-2">
            <button type="button" className="btn btn-sm btn-success" onClick={saveEdit}>
              Save
            </button>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditIndex(null)}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    ) : (
      <span
        key={item.index}
        className="badge bg-warning text-dark fs-6 d-inline-flex align-items-center gap-2 py-2"
      >
        {item.label}
        <button
          type="button"
          className="btn btn-sm p-0 text-dark"
          onClick={() => startEdit(item.index)}
          title="Edit"
          aria-label={`Edit ${item.label}`}
        >
          <i className="bi bi-pencil-square"></i>
        </button>
        <button
          type="button"
          className="btn btn-sm p-0 fw-bold text-dark"
          onClick={() => removeAt(item.index)}
          title="Remove"
          aria-label={`Remove ${item.label}`}
        >
          ×
        </button>
      </span>
    );

  return (
    <div>
      {/* Step 1: choose the type */}
      <div className="mb-2">
        <span className="form-label fw-semibold me-2">Type:</span>
        <div className="btn-group" role="group">
          <button
            type="button"
            className={`btn btn-sm ${type === "amenity" ? "btn-dark" : "btn-outline-dark"}`}
            onClick={() => setType("amenity")}
          >
            Amenity
          </button>
          <button
            type="button"
            className={`btn btn-sm ${type === "feature" ? "btn-dark" : "btn-outline-dark"}`}
            onClick={() => setType("feature")}
          >
            Feature
          </button>
        </div>
        <small className="text-muted ms-2">
          {type === "amenity" ? "Facilities, such as a pool or gym." : "Key details, such as a corner plot or ready to move."}
        </small>
      </div>

      {/* Step 2: type and add */}
      <div className="input-group mb-2">
        <input
          className="form-control"
          value={label}
          placeholder="Type a feature, e.g. Swimming pool"
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTyped();
            }
          }}
        />
        <button type="button" className="btn btn-primary" onClick={addTyped}>
          + Add
        </button>
      </div>

      {/* Step 3: quick add */}
      {availableSuggestions.length > 0 && (
        <div className="mb-3">
          <small className="text-muted d-block mb-1">Quick add ({type === "amenity" ? "Amenity" : "Feature"}):</small>
          <div className="d-flex flex-wrap gap-2">
            {availableSuggestions.map((s) => (
              <button
                key={s}
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => addItem(s, type)}
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {message && <div className="alert alert-warning py-2 small">{message}</div>}

      {/* Current list, split by type */}
      <div className="mb-3">
        <h6 className="fw-bold">Amenities ({amenities.length})</h6>
        <div className="d-flex flex-wrap gap-2">
          {amenities.length === 0 && <small className="text-muted">None added.</small>}
          {amenities.map(renderChip)}
        </div>
      </div>

      <div>
        <h6 className="fw-bold">Features ({features.length})</h6>
        <div className="d-flex flex-wrap gap-2">
          {features.length === 0 && <small className="text-muted">None added.</small>}
          {features.map(renderChip)}
        </div>
      </div>
    </div>
  );
}