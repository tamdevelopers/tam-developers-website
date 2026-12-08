import * as propertyService from "../services/propertyService.js";

const LISTING_TYPES = ["buy", "sell"];
const PROPERTY_TYPES = ["House", "Apartment", "Villa", "Farm House", "Land", "plot"];

export async function listProperties(req, res) {
  const { listingType, type, featured, q } = req.query;

  const properties = await propertyService.findProperties({
    listingType: LISTING_TYPES.includes(listingType) ? listingType : undefined,
    type: PROPERTY_TYPES.includes(type) ? type : undefined,
    featured: featured === "true",
    q: typeof q === "string" ? q.trim().slice(0, 100) : undefined,
  });

  res.json(properties);
}

export async function getProperty(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid property id" });
  }

  const property = await propertyService.findPropertyById(id);

  if (!property) {
    return res.status(404).json({ message: "Property not found" });
  }

  res.json(property);
}
