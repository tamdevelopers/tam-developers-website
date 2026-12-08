import propertiesData from "./properties.json";

export const properties = propertiesData;
export const featuredProperties = properties.filter(
  (property) => property.isFeatured,
);

export const formatPrice = (price) =>
  "₹" + Number(price).toLocaleString("en-IN");

export const formatPostedDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
