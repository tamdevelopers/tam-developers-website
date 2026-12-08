import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  getAdminSettings,
  saveAdminSettings,
  getAdminContent,
  saveAdminContent,
} from "../../services/propertyService";
import RichTextEditor from "../components/RichTextEditor";
import RichHeadingEditor from "../components/RichHeadingEditor";
import AboutEditor from "../components/AboutEditor";

const TABS = [
  { to: "home", label: "Home" },
  { to: "hero", label: "Hero Slides" },
  { to: "about", label: "About" },
  { to: "contact", label: "Contact" },
];

// Shared form. rich = formatted paragraph; richHeading = formatted heading; otherwise plain.
function SettingsPage({ title, intro, fields }) {
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [s, c] = await Promise.all([getAdminSettings(), getAdminContent()]);
        const next = {};
        fields.forEach((f) => {
          next[f.key] = f.source === "settings" ? s.settings[f.key] || "" : c.content[f.key] || "";
        });
        setValues(next);
      } catch (err) {
        setError(err.message || "Failed to load.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const settingsPart = {};
    const contentPart = {};
    fields.forEach((f) => {
      const target = f.source === "settings" ? settingsPart : contentPart;
      target[f.key] = values[f.key] || "";
    });

    try {
      setSaving(true);
      setError("");
      setMessage("");
      if (Object.keys(settingsPart).length) await saveAdminSettings(settingsPart);
      if (Object.keys(contentPart).length) await saveAdminContent(contentPart);
      setMessage("Saved. Refresh the website to see the changes.");
    } catch (err) {
      setError(err.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center py-5">Loading...</div>;

  return (
    <>
      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <form onSubmit={handleSave}>
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4">
            <h5 className="fw-bold mb-1">{title}</h5>
            {intro && <p className="text-muted small mb-4">{intro}</p>}

            {fields.map((f) => (
              <div className="mb-3" key={f.key}>
                <label className="form-label">{f.label}</label>

                {f.richHeading ? (
                  <RichHeadingEditor
                    value={values[f.key] || ""}
                    onChange={(html) => setValues((prev) => ({ ...prev, [f.key]: html }))}
                  />
                ) : f.rich ? (
                  <RichTextEditor
                    value={values[f.key] || ""}
                    onChange={(html) => setValues((prev) => ({ ...prev, [f.key]: html }))}
                  />
                ) : f.multiline ? (
                  <textarea
                    className="form-control"
                    rows="3"
                    value={values[f.key] || ""}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                  />
                ) : (
                  <input
                    type={f.type || "text"}
                    className="form-control"
                    value={values[f.key] || ""}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                  />
                )}

                {f.help && <small className="text-muted d-block mt-1">{f.help}</small>}
              </div>
            ))}

            <button type="submit" className="btn btn-primary px-4" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

const HOME_FIELDS = [
  { source: "settings", key: "social_instagram", label: "Instagram link", type: "url", help: "Shown in the navbar and footer. Leave empty to hide the icon." },
  { source: "settings", key: "social_facebook", label: "Facebook link", type: "url" },
  { source: "settings", key: "social_youtube", label: "YouTube link", type: "url" },
  { source: "settings", key: "social_linkedin", label: "LinkedIn link", type: "url" },
  { source: "content", key: "home.hero_eyebrow", label: "Hero small heading" },
  { source: "content", key: "home.hero_title", label: "Hero main heading", richHeading: true },
  { source: "content", key: "home.hero_text", label: "Hero paragraph", rich: true },
  { source: "content", key: "home.featured_title", label: "Featured section heading", richHeading: true },
  { source: "content", key: "home.featured_text", label: "Featured section text", rich: true },
  { source: "content", key: "home.why_title", label: "'Why TAM' heading", richHeading: true },
  { source: "content", key: "home.why_text", label: "'Why TAM' paragraph", rich: true },
];

const ABOUT_FIELDS = [
  { source: "content", key: "about.title", label: "Page heading", richHeading: true },
  { source: "content", key: "about.intro", label: "Introduction", rich: true },
  { source: "content", key: "about.story_eyebrow", label: "Our Story small label", help: "Example: OUR STORY" },
  { source: "content", key: "about.story_heading", label: "Our Story heading", richHeading: true },
  { source: "content", key: "about.body", label: "Our Story text", rich: true },
];

const CONTACT_FIELDS = [
  { source: "content", key: "contact.title", label: "Page heading", richHeading: true },
  { source: "content", key: "contact.intro", label: "Introduction", rich: true },
  { source: "settings", key: "location_name", label: "Location name" },
  { source: "settings", key: "address", label: "Address", multiline: true, help: "Paste the address from Google Maps." },
  { source: "settings", key: "contact_email", label: "Email", type: "email" },
  { source: "settings", key: "contact_phone", label: "Phone (as shown)", help: "Example: +91 98406 47221" },
  { source: "settings", key: "contact_phone_raw", label: "Phone (for call and WhatsApp)", help: "Digits with +, no spaces. Example: +919840647221" },
  { source: "settings", key: "map_embed_url", label: "Google Map embed link", help: "Paste the whole embed code or the link from Google Maps. Leave empty to show the map from the address." },
];

export function SettingsHome() {
  return <SettingsPage title="Social links and Home page text" intro="Social links appear in the navbar and footer." fields={HOME_FIELDS} />;
}

export function SettingsAbout() {
  return (
    <>
      <SettingsPage title="About page" intro="Leave a box empty to show the original wording." fields={ABOUT_FIELDS} />
      <div className="mt-5">
        <AboutEditor />
      </div>
    </>
  );
}

export function SettingsContact() {
  return <SettingsPage title="Contact page, address and map" intro="These details also appear in the footer." fields={CONTACT_FIELDS} />;
}

export default function SiteSettingsHub() {
  return (
    <div className="container-fluid">
      <div className="mb-3">
        <h2 className="fw-bold">Site Settings</h2>
        <p className="text-muted">Edit the website text, links, contact details, and hero slides.</p>
      </div>

      <ul className="nav nav-tabs mb-4">
        {TABS.map((tab) => (
          <li className="nav-item" key={tab.to}>
            <NavLink to={tab.to} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>

      <Outlet />
    </div>
  );
}