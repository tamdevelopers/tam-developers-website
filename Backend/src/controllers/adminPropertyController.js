import * as propertyService from "../services/propertyService.js";

// Admin: list all properties
export async function listAdminProperties(req, res) {
  const properties = await propertyService.findAdminProperties();
  res.status(200).json({ properties });
}

// Admin: one property for the edit page
export async function getAdminProperty(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  const property = await propertyService.findAdminPropertyById(id);

  if (!property) {
    return res.status(404).json({ message: "Property not found." });
  }

  res.status(200).json({ property });
}

// Admin: save the edit form
export async function updateAdminProperty(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  const {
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
  } = req.body;

  if (!title || !location || price === undefined || price === "") {
    return res.status(400).json({
      message: "Title, price, and location are required.",
    });
  }

  const updated = await propertyService.updateAdminProperty(id, {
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
  });

  if (!updated) {
    return res.status(404).json({ message: "Property not found." });
  }

  res.status(200).json({ message: "Property updated successfully." });
}

// Admin: add a new property
export async function createAdminProperty(req, res) {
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
  } = req.body;

  if (
    !title ||
    !location ||
    !propertyType ||
    price === undefined ||
    price === ""
  ) {
    return res.status(400).json({
      message: "Title, price, location and property type are required.",
    });
  }

  const newId = await propertyService.createAdminProperty({
    title,
    price,
    location,
    mapUrl,
    propertyType,
    listingType: "buy",
    bedrooms,
    bathrooms,
    description,
    area,
    areaUnit,
    priceUnit,
  });

  res.status(201).json({
    message: "Property created successfully.",
    id: newId,
  });
}

// Admin: approve, reject or set pending
export async function changeAdminPropertyStatus(req, res) {
  const id = Number(req.params.id);
  const { status } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  if (!["pending", "approved", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Invalid property status." });
  }

  const updated = await propertyService.updatePropertyStatus(id, status);

  if (!updated) {
    return res.status(404).json({ message: "Property not found." });
  }

  res.status(200).json({ message: "Property status updated successfully." });
}

// Admin: hide a property (soft delete)
export async function removeAdminProperty(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  const deleted = await propertyService.softDeleteProperty(id);

  if (!deleted) {
    return res.status(404).json({ message: "Property not found." });
  }

  res.status(200).json({ message: "Property deleted successfully." });
}

// Admin: upload photos
export async function uploadAdminPropertyImages(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: "No images were uploaded." });
  }

  const count = await propertyService.addPropertyImages(id, req.files);

  res.status(201).json({ message: `${count} image(s) uploaded successfully.` });
}

// Admin: upload video files (up to 5 at a time)
export async function uploadAdminPropertyVideos(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: "No videos were uploaded." });
  }

  const count = await propertyService.addPropertyVideos(id, req.files);

  res.status(201).json({ message: `${count} video(s) uploaded successfully.` });
}

// Admin: save a YouTube or other video link
export async function addAdminPropertyVideoLink(req, res) {
  const id = Number(req.params.id);
  const { url } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  if (typeof url !== "string" || !/^https?:\/\//.test(url.trim())) {
    return res.status(400).json({
      message: "Please enter a valid link starting with https://",
    });
  }

  await propertyService.addPropertyVideoLink(id, url.trim());

  res.status(201).json({ message: "Video link added successfully." });
}

// Admin: list photos and videos with their IDs
export async function getAdminMedia(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  const media = await propertyService.findAdminMedia(id);
  res.status(200).json(media);
}

// Admin: remove one photo (the file stays on disk)
export async function removeAdminImage(req, res) {
  const id = Number(req.params.id);
  const imageId = Number(req.params.imageId);
  if (!Number.isInteger(id) || !Number.isInteger(imageId)) {
    return res.status(400).json({ message: "Invalid ID." });
  }

  const deleted = await propertyService.deletePropertyImage(id, imageId);
  if (!deleted) {
    return res.status(404).json({ message: "Photo not found." });
  }

  res.status(200).json({ message: "Photo removed." });
}

// Admin: remove one video (the file stays on disk)
export async function removeAdminVideo(req, res) {
  const id = Number(req.params.id);
  const videoId = Number(req.params.videoId);
  if (!Number.isInteger(id) || !Number.isInteger(videoId)) {
    return res.status(400).json({ message: "Invalid ID." });
  }

  const deleted = await propertyService.deletePropertyVideo(id, videoId);
  if (!deleted) {
    return res.status(404).json({ message: "Video not found." });
  }

  res.status(200).json({ message: "Video removed." });
}
export async function changeAdminPropertyOrder(req, res) {
  const id = Number(req.params.id);
  const order = Number(req.body.displayOrder);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  if (!Number.isInteger(order) || order < 0) {
    return res
      .status(400)
      .json({ message: "Position must be a whole number, 0 or more." });
  }

  const updated = await propertyService.updateDisplayOrder(id, order);

  if (!updated) {
    return res.status(404).json({ message: "Property not found." });
  }

  res.status(200).json({ message: "Position saved." });
}

export async function changeAdminFeatured(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  const updated = await propertyService.updateFeatured(
    id,
    Boolean(req.body.featured),
  );

  if (!updated) {
    return res.status(404).json({ message: "Property not found." });
  }

  res.status(200).json({ message: "Pin updated." });
}

// Admin: save the label list (amenities and features) for a property
export async function changeAdminTags(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property ID." });
  }

  const incoming = Array.isArray(req.body.tags) ? req.body.tags : [];
  const clean = [];
  const seen = new Set();

  for (const t of incoming) {
    const type = t?.type === "feature" ? "feature" : "amenity";
    const text = String(t?.label ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
    if (!text) continue;

    const label = text.charAt(0).toUpperCase() + text.slice(1);
    const key = `${type}|${label.toLowerCase()}`;
    if (seen.has(key)) continue;

    seen.add(key);
    clean.push({ type, label });
    if (clean.length >= 20) break;
  }

  await propertyService.replacePropertyTags(id, clean);

  res.status(200).json({ message: "Features saved." });
}
