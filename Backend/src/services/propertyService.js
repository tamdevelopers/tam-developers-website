import { pool } from "../config/db.js";
import { toPropertyDTO } from "./propertyMapper.js";

// Only approved, non-deleted listings are visible to the public.
const PUBLIC_FILTER = "p.status = 'approved' AND p.deleted_at IS NULL";

// DATE_FORMAT keeps posted_at as a plain "YYYY-MM-DD" string.
const PROPERTY_COLUMNS = `
  p.id, p.property_code, p.name, p.description, p.listing_type, p.property_type,
  p.location, p.price, p.price_unit, p.area, p.area_unit, p.bedrooms, p.bathrooms,
  p.parking, p.furnishing, p.facing, p.frontage, p.road_width, p.developer_name,
  p.total_plots, p.approval_status, p.approval_number, p.video_url, p.is_featured,
  p.is_pinned, p.contact_name, p.contact_phone, p.contact_email, p.display_order,
  DATE_FORMAT(p.posted_at, '%Y-%m-%d') AS posted_at`;

const group = (list) => {
  const map = new Map();
  for (const item of list) {
    if (!map.has(item.property_id)) map.set(item.property_id, []);
    map.get(item.property_id).push(item);
  }
  return map;
};

// Loads the child tables that are still in use: images, videos, tags.
// The survey numbers, plots, road details and nearby places tables are no longer read.
async function attachDetails(rows) {
  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.id);
  const run = async (sql) => (await pool.query(sql, [ids]))[0];

  const [images, tags, videos] = await Promise.all([
    run(
      "SELECT property_id, image_path, is_primary FROM property_images WHERE property_id IN (?) ORDER BY sort_order, id",
    ),
    run(
      "SELECT property_id, tag_type, label FROM property_tags WHERE property_id IN (?) ORDER BY id",
    ),
    run(
      "SELECT property_id, video_type, video_url FROM property_videos WHERE property_id IN (?) ORDER BY sort_order, id",
    ),
  ]);

  const byImages = group(images);
  const byTags = group(tags);
  const byVideos = group(videos);

  return rows.map((row) =>
    toPropertyDTO(row, {
      images: byImages.get(row.id),
      surveys: [],
      plots: [],
      roads: [],
      nearby: [],
      tags: byTags.get(row.id),
      videos: byVideos.get(row.id),
    }),
  );
}

// Public list: ordered only by the position numbers set in Manage Properties.
export async function findProperties({ listingType, type, featured, q } = {}) {
  const where = [PUBLIC_FILTER];
  const params = [];

  if (listingType) {
    where.push("p.listing_type = ?");
    params.push(listingType);
  }
  if (type) {
    where.push("p.property_type = ?");
    params.push(type);
  }
  if (featured) {
    where.push("p.is_featured = 1");
  }
  if (q) {
    where.push("(p.name LIKE ? OR p.location LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }

  const [rows] = await pool.query(
    `SELECT ${PROPERTY_COLUMNS}
       FROM properties p
      WHERE ${where.join(" AND ")}
      ORDER BY p.display_order ASC, p.id ASC`,
    params,
  );

  return attachDetails(rows);
}

export async function findPropertyById(id) {
  const [rows] = await pool.query(
    `SELECT ${PROPERTY_COLUMNS} FROM properties p WHERE p.id = ? AND ${PUBLIC_FILTER}`,
    [id],
  );

  if (rows.length === 0) return null;
  const [property] = await attachDetails(rows);
  return property;
}

// Admin: all non-deleted properties, in the position order
export async function findAdminProperties() {
  const [rows] = await pool.query(
    `SELECT ${PROPERTY_COLUMNS}, p.status, p.source
       FROM properties p
      WHERE p.deleted_at IS NULL
      ORDER BY p.display_order ASC, p.id ASC`,
  );

  const properties = await attachDetails(rows);

  return properties.map((property, index) => ({
    ...property,
    status: rows[index].status,
    source: rows[index].source,
  }));
}

// Admin: one property for the edit page
export async function findAdminPropertyById(id) {
  const [rows] = await pool.query(
    `SELECT ${PROPERTY_COLUMNS}, p.status, p.source
       FROM properties p
      WHERE p.id = ? AND p.deleted_at IS NULL`,
    [id],
  );

  if (rows.length === 0) return null;

  const [property] = await attachDetails(rows);

  return {
    ...property,
    status: rows[0].status,
    source: rows[0].source,
  };
}

// Updates the edit form fields. Parking, furnishing and facing keep their
// old values if the form doesn't send them.
export async function updateAdminProperty(
  id,
  {
    title,
    price,
    location,
    propertyType,
    listingType,
    bedrooms,
    bathrooms,
    description,
    area,
    areaUnit,
    priceUnit,
    parking,
    furnishing,
    facing,
  },
) {
  const emptyToNull = (value) =>
    value === "" || value === undefined ? null : value;

  const [result] = await pool.query(
    `UPDATE properties
        SET name = ?,
            price = ?,
            location = ?,
            property_type = ?,
            listing_type = COALESCE(?, listing_type),
            bedrooms = ?,
            bathrooms = ?,
            description = ?,
            area = ?,
            area_unit = ?,
            price_unit = ?,
            parking = COALESCE(?, parking),
            furnishing = COALESCE(?, furnishing),
            facing = COALESCE(?, facing)
      WHERE id = ?
        AND deleted_at IS NULL`,
    [
      title,
      price,
      location,
      propertyType,
      listingType || null,
      emptyToNull(bedrooms),
      emptyToNull(bathrooms),
      description || null,
      emptyToNull(area),
      areaUnit || "sq.ft",
      priceUnit === "per_sqft" ? "per_sqft" : "total",
      emptyToNull(parking),
      emptyToNull(furnishing),
      emptyToNull(facing),
      id,
    ],
  );

  return result.affectedRows > 0;
}

export async function createAdminProperty(data) {
  const {
    title,
    price,
    location,
    mapUrl,
    propertyType,
    bedrooms,
    bathrooms,
    description,
    area,
    areaUnit,
    priceUnit,
  } = data;

  const emptyToNull = (value) =>
    value === "" || value === undefined ? null : value;

  // New properties go to the end of the current order
  const [maxRows] = await pool.query(
    "SELECT COALESCE(MAX(display_order), 0) AS maxOrder FROM properties",
  );
  const nextPosition = Number(maxRows[0].maxOrder) + 1;

  // If two saves race and pick the same code, the database rejects one.
  // That save then reads the codes again and tries the next number.
  for (let attempt = 1; attempt <= 5; attempt++) {
    const [codeRows] = await pool.query(`
      SELECT COALESCE(
        MAX(CAST(SUBSTRING(property_code, 4) AS UNSIGNED)),
        0
      ) AS maxNumber
      FROM properties
      WHERE property_code REGEXP '^GN-[0-9]+$'
    `);

    const nextNumber = Number(codeRows[0].maxNumber) + attempt;
    const propertyCode = `GN-${String(nextNumber).padStart(4, "0")}`;

    try {
      const [result] = await pool.query(
        `INSERT INTO properties
           (property_code, name, description, listing_type, property_type,
            location, map_url, price, price_unit, area, area_unit, bedrooms, bathrooms,
            status, source, posted_at, display_order)
         VALUES (?, ?, ?, 'buy', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'admin', CURDATE(), ?)`,
        [
          propertyCode,
          title,
          description || null,
          propertyType,
          location,
          emptyToNull(mapUrl),
          price,
          priceUnit === "per_sqft" ? "per_sqft" : "total",
          emptyToNull(area),
          areaUnit || "sq.ft",
          emptyToNull(bedrooms),
          emptyToNull(bathrooms),
          nextPosition,
        ],
      );

      return result.insertId;
    } catch (err) {
      // Only retry on a duplicate code; anything else is a real error
      if (err.code !== "ER_DUP_ENTRY" || attempt === 5) throw err;
    }
  }
}

export async function updatePropertyStatus(id, status) {
  const [result] = await pool.query(
    `UPDATE properties
        SET status = ?,
            approved_at = CASE WHEN ? = 'approved' THEN NOW() ELSE approved_at END
      WHERE id = ?
        AND deleted_at IS NULL`,
    [status, status, id],
  );

  return result.affectedRows > 0;
}

export async function softDeleteProperty(id) {
  const [result] = await pool.query(
    `UPDATE properties
        SET deleted_at = NOW()
      WHERE id = ?
        AND deleted_at IS NULL`,
    [id],
  );

  return result.affectedRows > 0;
}

export async function addPropertyImages(propertyId, files) {
  const [countRows] = await pool.query(
    "SELECT COUNT(*) AS total FROM property_images WHERE property_id = ?",
    [propertyId],
  );
  const existingCount = Number(countRows[0].total);

  const values = files.map((file, index) => [
    propertyId,
    `/uploads/properties/${file.filename}`,
    existingCount === 0 && index === 0 ? 1 : 0,
    existingCount + index,
  ]);

  await pool.query(
    "INSERT INTO property_images (property_id, image_path, is_primary, sort_order) VALUES ?",
    [values],
  );

  return values.length;
}

export async function addPropertyVideos(propertyId, files) {
  const [countRows] = await pool.query(
    "SELECT COUNT(*) AS total FROM property_videos WHERE property_id = ?",
    [propertyId],
  );
  const existing = Number(countRows[0].total);

  const values = files.map((file, index) => [
    propertyId,
    "upload",
    `/uploads/properties/${file.filename}`,
    existing + index,
  ]);

  await pool.query(
    "INSERT INTO property_videos (property_id, video_type, video_url, sort_order) VALUES ?",
    [values],
  );

  return values.length;
}

export async function addPropertyVideoLink(propertyId, url) {
  const [countRows] = await pool.query(
    "SELECT COUNT(*) AS total FROM property_videos WHERE property_id = ?",
    [propertyId],
  );

  await pool.query(
    "INSERT INTO property_videos (property_id, video_type, video_url, sort_order) VALUES (?, 'link', ?, ?)",
    [propertyId, url, Number(countRows[0].total)],
  );
}

// Admin: photos and videos with their IDs, so they can be removed
export async function findAdminMedia(propertyId) {
  const [images] = await pool.query(
    "SELECT id, image_path, is_primary FROM property_images WHERE property_id = ? ORDER BY sort_order, id",
    [propertyId],
  );
  const [videos] = await pool.query(
    "SELECT id, video_type, video_url FROM property_videos WHERE property_id = ? ORDER BY sort_order, id",
    [propertyId],
  );

  return {
    images: images.map((i) => ({
      id: i.id,
      path: i.image_path,
      isPrimary: !!i.is_primary,
    })),
    videos: videos.map((v) => ({
      id: v.id,
      type: v.video_type,
      url: v.video_url,
    })),
  };
}

export async function deletePropertyImage(propertyId, imageId) {
  const [result] = await pool.query(
    "DELETE FROM property_images WHERE id = ? AND property_id = ?",
    [imageId, propertyId],
  );
  return result.affectedRows > 0;
}

export async function deletePropertyVideo(propertyId, videoId) {
  const [result] = await pool.query(
    "DELETE FROM property_videos WHERE id = ? AND property_id = ?",
    [videoId, propertyId],
  );
  return result.affectedRows > 0;
}

export async function updateDisplayOrder(id, displayOrder) {
  const [result] = await pool.query(
    `UPDATE properties
        SET display_order = ?
      WHERE id = ?
        AND deleted_at IS NULL`,
    [displayOrder, id],
  );

  return result.affectedRows > 0;
}

// Pin to the Featured section on the Home page (no longer affects the Properties page)
export async function updateFeatured(id, pinned) {
  const [result] = await pool.query(
    "UPDATE properties SET is_pinned = ? WHERE id = ? AND deleted_at IS NULL",
    [pinned ? 1 : 0, id],
  );
  return result.affectedRows > 0;
}

// Replaces the whole custom label list for a property
export async function replacePropertyTags(propertyId, tags) {
  await pool.query("DELETE FROM property_tags WHERE property_id = ?", [
    propertyId,
  ]);

  if (tags.length === 0) return;

  await pool.query(
    "INSERT INTO property_tags (property_id, tag_type, label) VALUES ?",
    [tags.map((t) => [propertyId, t.type, t.label])],
  );
}
