import { useEffect, useState } from "react";
import { getAdminPropertyMap, saveAdminPropertyMap } from "../../services/propertyService";
import { useDialog } from "./ConfirmDialog";

export default function LocationLinkCard({ propertyId }) {
  const { notify } = useDialog();
  const [link, setLink] = useState("");
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAdminPropertyMap(propertyId)
      .then((d) => {
        setLink(d.mapUrl || "");
        setSaved(d.mapUrl || "");
      })
      .catch(() => {});
  }, [propertyId]);

  const save = async (value) => {
    try {
      setSaving(true);
      const data = await saveAdminPropertyMap(propertyId, value.trim());
      setLink(value.trim());
      setSaved(value.trim());
      notify(data.message, { title: "Saved" });
    } catch (err) {
      notify(err.message || "Could not save the location link.", { title: "Error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body p-4">
        <h5 className="fw-bold mb-1">Location link (Google Maps)</h5>
        <p className="text-muted small mb-3">
          Open Google Maps, find the property, click <strong>Share</strong>, copy the link, and paste it here.
          It appears as a <strong>View on Google Maps</strong> button on the property page.
        </p>

        <div className="input-group mb-2">
          <input
            type="url"
            className="form-control"
            placeholder="https://maps.app.goo.gl/... or https://www.google.com/maps/..."
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          <button className="btn btn-primary" disabled={saving || !link.trim()} onClick={() => save(link)}>
            {saving ? "Saving..." : "Save link"}
          </button>
          {saved && (
            <button className="btn btn-outline-danger" disabled={saving} onClick={() => save("")}>
              Remove
            </button>
          )}
        </div>

        {saved && (
          <small className="text-muted">
            Current link: <a href={saved} target="_blank" rel="noreferrer">open in Google Maps</a>
          </small>
        )}
      </div>
    </div>
  );
}