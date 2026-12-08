// Converts database rows into the same JSON shape the frontend used
// from properties.json, so the React pages need minimal changes.

const toNumber = (value) =>
  value === null || value === undefined ? null : Number(value);

const TYPE_LABELS = {
  House: "House",
  Apartment: "Apartment",
  villa: "Villa",
  'Farm House': "Farm House",
  Land: "Land",
  Plot: "Residential Plot",
};

// Turns "/uploads/..." into a full address on the backend server
const fullUrl = (path) =>
  path && path.startsWith("/uploads") ? `http://localhost:5000${path}` : path;

export function toPropertyDTO(row, details = {}) {
  const images = details.images ?? [];
  const nearby = details.nearby ?? [];
  const tags = details.tags ?? [];

  const imagePaths = images.map((img) => fullUrl(img.image_path));
  const primaryImage =
    fullUrl(images.find((img) => img.is_primary)?.image_path) ||
    imagePaths[0] ||
    "";

  return {
    id: row.id,
    propertyId: row.property_code,
    name: row.name,
    description: row.description,
    location: row.location,
    type: row.property_type,
    propertyType: TYPE_LABELS[row.property_type] ?? row.property_type,
    listingType: row.listing_type,
    price: toNumber(row.price),
    priceUnit: row.price_unit,
    area: toNumber(row.area),
    areaUnit: row.area_unit,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    parking: row.parking,
    furnishing: row.furnishing,
    facing: row.facing,
    frontage: row.frontage,
    roadWidth: row.road_width,
    developer: row.developer_name,
    totalPlots: row.total_plots,
    approval: row.approval_status
      ? { type: row.approval_status, approvalNumber: row.approval_number ?? "" }
      : null,
    contact: {
      name: row.contact_name,
      phone: row.contact_phone,
      email: row.contact_email,
    },

    videoUrl: row.video_url ?? "",
    videos: (details.videos ?? []).map((v) => ({
      type: v.video_type,
      url: v.video_type === "upload" ? fullUrl(v.video_url) : v.video_url,
    })),

    isPinned: Boolean(row.is_pinned),
    displayOrder: row.display_order ?? 0,
    postedAt: row.posted_at,
    image: primaryImage,
    images: imagePaths,
    surveyNumbers: (details.surveys ?? []).map((s) => s.survey_number),
    plots: (details.plots ?? []).map((p) => ({
      plotNumber: p.plot_number,
      areaSqFt: toNumber(p.area_sq_ft),
      surveyNumber: p.survey_number ?? "",
    })),

    roadDetails: (details.roads ?? []).map((r) => r.description),
    nearbyLocations: nearby
      .filter((n) => !n.distance_text)
      .map((n) => n.place_name),
    distanceDetails: nearby
      .filter((n) => n.distance_text)
      .map((n) => ({ place: n.place_name, distance: n.distance_text })),
    amenities: tags.filter((t) => t.tag_type === "amenity").map((t) => t.label),
    features: tags.filter((t) => t.tag_type === "feature").map((t) => t.label),
       customTags: tags.map((t) => ({ type: t.tag_type, label: t.label })),
  };
}