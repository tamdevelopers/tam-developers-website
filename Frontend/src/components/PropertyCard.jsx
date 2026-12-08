import { Link } from "react-router-dom";
import { formatPrice, formatPostedDate } from "../data/properties";

export default function PropertyCard({ property }) {
  return (
    <article className="property-card">
      <Link
        to={`/property/${property.id}`}
        className="property-image-link"
        aria-label={`View ${property.name}`}
      >
        <img src={property.image} alt={property.name} loading="lazy" />
      </Link>
      <div className="property-card-content">
        <div className="card-meta">
          <span className="property-tag">
            {property.type
              .replace("_", " ")
              .replace(/\b\w/g, (char) => char.toUpperCase())}{" "}
          </span>
          <span className="posted-date">
            Posted {formatPostedDate(property.postedAt)}
          </span>
        </div>
        <h3>{property.name}</h3>
        <p className="property-location">📍 {property.location}</p>
        <div className="property-price">
          {formatPrice(property.price)}
          {property.priceUnit === "per_sqft" ? " / sq.ft." : ""}
        </div>
        <div className="property-features">
          {property.type === "plot" ? (
            <>
              <span>🌳 {property.totalPlots} Plots</span>
              <span>
                📐 {Number(property.area).toLocaleString("en-IN")} Sq.ft
              </span>
              <span>📋 {property.approval?.type}</span>
            </>
          ) : (
            <>
              <span>🛏 {property.bedrooms} Beds</span>
              <span>🚿 {property.bathrooms} Baths</span>
              <span>
                📐 {Number(property.area).toLocaleString("en-IN")} Sq.ft
              </span>
            </>
          )}
        </div>

        <Link to={`/property/${property.id}`} className="view-property">
          View Details <span>→</span>
        </Link>
      </div>
    </article>
  );
}
