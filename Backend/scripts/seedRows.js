// Turns properties.json into rows for each database table.
// Pure function (no database access), so it can be tested on its own.

// Empty strings and the placeholder "None" become NULL in the database.
const clean = (value) =>
  value === undefined || value === null || value === "" || value === "None"
    ? null
    : value;

const num = (value) =>
  value === undefined || value === null || value === "" ? null : Number(value);

export const TABLE_COLUMNS = {
  properties: [
    "id", "property_code", "name", "description", "listing_type", "property_type",
    "location", "price", "price_unit", "area", "area_unit", "bedrooms", "bathrooms",
    "parking", "furnishing", "facing", "frontage", "road_width", "developer_name",
    "total_plots", "approval_status", "approval_number", "video_url", "is_featured",
    "contact_name", "contact_phone", "contact_email", "status", "source", "posted_at",
  ],
  property_images: ["property_id", "image_path", "is_primary", "sort_order"],
  property_survey_numbers: ["property_id", "survey_number"],
  property_plots: ["property_id", "plot_number", "area_sq_ft", "survey_number"],
  property_road_details: ["property_id", "description", "sort_order"],
  property_nearby_places: ["property_id", "place_name", "distance_text"],
  property_tags: ["property_id", "tag_type", "label"],
};

export function buildSeedRows(properties) {
  const rows = Object.fromEntries(
    Object.keys(TABLE_COLUMNS).map((table) => [table, []]),
  );

  for (const p of properties) {
    rows.properties.push([
      p.id,
      p.propertyId,
      p.name,
      clean(p.description),
      p.listingType,
      p.type,
      p.location,
      num(p.price),
      p.priceUnit || "total",
      num(p.area),
      p.areaUnit || "sq.ft",
      num(p.bedrooms),
      num(p.bathrooms),
      num(p.parking),
      clean(p.furnishing),
      clean(p.facing),
      clean(p.frontage),
      clean(p.roadWidth),
      clean(p.developer),
      num(p.totalPlots),
      clean(p.approval?.type),
      clean(p.approval?.approvalNumber),
      clean(p.videoUrl),
      p.isFeatured ? 1 : 0,
      clean(p.contact?.name),
      clean(p.contact?.phone),
      clean(p.contact?.email),
      "approved",
      "admin",
      clean(p.postedAt),
    ]);

    // Main image first, then the rest of the gallery, without duplicates
    const images = [...new Set([p.image, ...(p.images || [])].filter(Boolean))];
    images.forEach((path, index) => {
      rows.property_images.push([p.id, path, path === p.image ? 1 : 0, index]);
    });

    for (const survey of p.surveyNumbers || []) {
      rows.property_survey_numbers.push([p.id, survey]);
    }

    for (const plot of p.plots || []) {
      rows.property_plots.push([
        p.id,
        plot.plotNumber,
        plot.areaSqFt,
        clean(plot.surveyNumber),
      ]);
    }

    (p.roadDetails || []).forEach((road, index) => {
      rows.property_road_details.push([p.id, road, index]);
    });

    // Places without a distance, then places with one
    for (const place of p.nearbyLocations || []) {
      rows.property_nearby_places.push([p.id, place, null]);
    }
    for (const item of p.distanceDetails || []) {
      rows.property_nearby_places.push([p.id, item.place, clean(item.distance)]);
    }

    for (const amenity of p.amenities || []) {
      rows.property_tags.push([p.id, "amenity", amenity]);
    }
    for (const feature of p.features || []) {
      rows.property_tags.push([p.id, "feature", feature]);
    }
  }

  return rows;
}
