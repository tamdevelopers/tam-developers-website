import { useEffect, useState } from "react";
import {
  getContactSettings,
  getPublicContent,
} from "../services/propertyService";
import { toSafeHtml, toHeadingHtml } from "../utils/richText";
import PropertyMap from "../components/PropertyMap";

export default function Contact() {
  const [settings, setSettings] = useState({});
  const [content, setContent] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, c] = await Promise.all([
          getContactSettings(),
          getPublicContent(),
        ]);
        setSettings(s);
        setContent(c);
      } catch {
        // Keep the empty defaults if the backend is unreachable
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const address = settings.address || "";
  const locationName = settings.location_name || "";
  const phone = settings.contact_phone || "";
  const phoneRaw = settings.contact_phone_raw || "";
  const email = settings.contact_email || "";

  // The Google Maps link the admin pasted (embed code, or a normal Google Maps link)
  const mapLink = (settings.map_embed_url || "").trim();

  // Opens the same place in Google Maps: the admin's link if given, otherwise the address
  const openLink = mapLink.startsWith("http")
    ? mapLink
    : address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
      : "";

  // Extracts the URL from pasted embed code (the src="..." part), if the admin pasted the whole code
  const mapUrl = (() => {
    const match = mapLink.match(/src="([^"]+)"/);
    return match ? match[1] : mapLink;
  })();

  return (
    <main>
      <section className="page-heading">
        <span className="eyebrow">FIND US</span>
        <div
          dangerouslySetInnerHTML={{
            __html: toHeadingHtml(
              content["contact.title"] || "Visit TAM in Chennai.",
              "h1",
            ),
          }}
        />
        <div
          className="page-heading-intro"
          dangerouslySetInnerHTML={{
            __html: toSafeHtml(
              content["contact.intro"] ||
                "Explore the map below. You can zoom, drag and move around the map.",
            ),
          }}
        />
      </section>

      <section className="section map-contact-layout">
        <div className="map-info">
          <span className="eyebrow">OUR LOCATION</span>
          <h2>{locationName || "Our office"}</h2>

          {!loading && !address && !mapLink && (
            <p className="text-muted">
              The office location has not been added yet. It can be set in Site
              Settings.
            </p>
          )}

          {address && (
            <div className="contact-item">
              <strong>
                <i className="bi bi-geo-alt-fill"></i> Address
              </strong>
              <p>{address}</p>
            </div>
          )}

          {phone && (
            <div className="contact-item">
              <strong>
                <i className="bi bi-telephone-fill"></i> Phone
              </strong>
              <p>
                <a href={`tel:${phoneRaw}`}>{phone}</a>
              </p>
            </div>
          )}

          {email && (
            <div className="contact-item">
              <strong>
                <i className="bi bi-envelope-fill"></i> Email
              </strong>
              <p>
                <a href={`mailto:${email}`}>{email}</a>
              </p>
            </div>
          )}

          {openLink && (
            <a
              className="btn primary-button"
              href={openLink}
              target="_blank"
              rel="noreferrer"
            >
              Open in Google Maps ↗
            </a>
          )}
        </div>

        <div className="map-frame-wrap">
          {mapLink || address ? (
            <PropertyMap
              mapUrl={mapUrl.startsWith("http") ? mapUrl : ""}
              address={mapUrl.startsWith("http") ? "" : address}
              fallbackQuery={locationName}
              title={locationName || "Our office"}
              height="100%"
            />
          ) : (
            <div className="text-muted p-4">
              Map will appear once the location is saved.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
