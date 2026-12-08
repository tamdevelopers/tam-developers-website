import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
//backend API
import { getProperties } from "../services/propertyService";

import PropertyCard from "../components/PropertyCard";

const categories = [
  { value: "House", label: "House" },
  { value: "Plot", label: "Plot" },
  { value: "Apartment", label: "Apartment" },
  { value: "Farm House", label: "Farm House" },
  { value: "Land", label: "Land" },
  { value: "Villa", label: "Villa" },
];

export default function Properties() {
  const [params] = useSearchParams();

  //Added API state variables
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [location, setLocation] = useState(params.get("location") || "");
  const [type, setType] = useState(
    params.get("category") || params.get("type") || "",
  );
  const [budget, setBudget] = useState(params.get("budget") || "");
  // Default is "position": the order set in Manage Properties (pinned first)
  const [sort, setSort] = useState("position");

  useEffect(() => {
    setLocation(params.get("location") || "");
    setType(params.get("category") || params.get("type") || "");
    setBudget(params.get("budget") || "");
  }, [params]);

  //Added backened API request
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const data = await getProperties();
        setProperties(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  const filtered = useMemo(
    () =>
      properties
        .filter(
          (p) =>
            p.location.toLowerCase().includes(location.trim().toLowerCase()) &&
            (!type || p.type === type) &&
            (!budget || p.price <= Number(budget)),
        )
        .sort((a, b) => {
          // "position" returns 0, so the server order (pinned, then position) is kept
          if (sort === "position") return 0;
          if (sort === "newest") return new Date(b.postedAt) - new Date(a.postedAt);
          if (sort === "price-low") return a.price - b.price;
          if (sort === "price-high") return b.price - a.price;
          return a.name.localeCompare(b.name);
        }),
    [properties, location, type, budget, sort],
  );

  function reset() {
    setLocation("");
    setType("");
    setBudget("");
    setSort("position");
  }

  return (
    <main>
      <section className="page-heading">
        <span className="eyebrow">EXPLORE OUR COLLECTION</span>
        <h1>
          {type
            ? `${categories.find((c) => c.value === type)?.label || type} Properties`
            : "Find your perfect property."}
        </h1>
        <p>Browse houses, apartments, farm houses, land and villas.</p>
      </section>

      <section className="section properties-section">
        <div className="filter-box">
          <div className="search-field">
            <label htmlFor="filter-location">Location</label>
            <input
              id="filter-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Search location"
            />
          </div>

          <div className="search-field">
            <label htmlFor="filter-type">Property Type</label>
            <select
              id="filter-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">All Types</option>
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="search-field">
            <label htmlFor="filter-budget">Maximum Price</label>
            <select
              id="filter-budget"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            >
              <option value="">Any Price</option>
              <option value="5000000">₹50 Lakhs</option>
              <option value="10000000">₹1 Crore</option>
              <option value="20000000">₹2 Crore</option>
              <option value="30000000">₹3 Crore</option>
            </select>
          </div>

          <button
            className="btn secondary-button"
            type="button"
            onClick={reset}
          >
            Reset Filters
          </button>
        </div>

        <div className="results-toolbar">
          <div>
            <h2>Available Properties</h2>
            <p>{filtered.length} properties found</p>
          </div>
          <label className="sort-control">
            Sort by{" "}
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="position">Our order</option>
              <option value="newest">Newest first</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Name</option>
            </select>
          </label>
        </div>

        {/* Added loading and error msg (API) */}
        {loading ? (
          <p>Loading properties...</p>
        ) : error ? (
          <p>{error}</p>
        ) : filtered.length ? (
          <div className="property-grid">
            {filtered.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No properties found</h3>
            <p>Try changing your search or filters.</p>
            <button className="btn secondary-button" onClick={reset}>
              Clear all filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}