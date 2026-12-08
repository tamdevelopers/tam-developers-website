import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const geocodeCache = new Map();

// Pulls a place name out of a Google Maps link (search or place form)
function placeFromLink(mapUrl) {
  if (!mapUrl) return "";
  const query = mapUrl.match(/[?&](?:q|query)=([^&]+)/);
  if (query) return decodeURIComponent(query[1].replace(/\+/g, " "));
  const place = mapUrl.match(/\/place\/([^/@?]+)/);
  if (place) return decodeURIComponent(place[1].replace(/\+/g, " "));
  return "";
}

// Finds coordinates: from a link if it has them, otherwise by looking up a place or address
async function resolvePosition({ mapUrl, address, fallbackQuery }) {
  if (mapUrl) {
    const data = mapUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (data) return [Number(data[1]), Number(data[2])];

    const at = mapUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (at) return [Number(at[1]), Number(at[2])];
  }

  const query = address || placeFromLink(mapUrl) || fallbackQuery;
  if (!query) return null;

  if (geocodeCache.has(query)) return geocodeCache.get(query);

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
    );
    const results = await res.json();
    const position = results[0]
      ? [Number(results[0].lat), Number(results[0].lon)]
      : null;
    geocodeCache.set(query, position);
    return position;
  } catch {
    return null;
  }
}

const pinIcon = L.divIcon({
  className: "",
  html: '<div style="font-size:30px;line-height:30px;text-shadow:0 2px 4px rgba(0,0,0,.4)">📍</div>',
  iconSize: [30, 30],
  iconAnchor: [15, 28],
});

// Shows a map that can be zoomed with the scroll wheel and dragged without Ctrl.
// Pass either a Google Maps link (property page), or a plain address (contact page).
export default function PropertyMap({
  mapUrl = "",
  address = "",
  fallbackQuery = "",
  title = "Location",
  height = 320,
}) {
  const containerRef = useRef(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let map = null;
    let cancelled = false;

    resolvePosition({ mapUrl, address, fallbackQuery }).then((position) => {
      if (cancelled) return;
      if (!position || !containerRef.current) {
        setStatus("notfound");
        return;
      }

      map = L.map(containerRef.current, {
        scrollWheelZoom: true,
        dragging: true,
        touchZoom: true,
      }).setView(position, 15);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      L.marker(position, { icon: pinIcon }).addTo(map).bindPopup(title);
      setStatus("ready");

      // Re-measure once the layout has settled
      setTimeout(() => map && map.invalidateSize(), 150);
    });

    return () => {
      cancelled = true;
      if (map) map.remove();
    };
  }, [mapUrl, address, fallbackQuery, title]);

  return (
    <div
      className="position-relative rounded-3 overflow-hidden"
      style={{
        height,
        // Keeps the map's internal layers inside this box, so they can't cover the navbar
        isolation: "isolate",
        zIndex: 0,
      }}
    >
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
      {status !== "ready" && (
        <div
          className="position-absolute top-50 start-50 translate-middle text-muted small text-center"
          style={{
            background: "rgba(255,255,255,0.9)",
            borderRadius: 8,
            padding: "10px 14px",
            zIndex: 1,
          }}
        >
          {status === "loading"
            ? "Loading map..."
            : "Map location not found. Use Open in Google Maps."}
        </div>
      )}
    </div>
  );
}
