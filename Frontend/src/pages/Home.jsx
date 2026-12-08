import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  getProperties,
  getPublicContent,
  getHeroSlides,
} from "../services/propertyService";
import PropertyCard from "../components/PropertyCard";
import { toSafeHtml, toHeadingHtml } from "../utils/richText";

// How many pinned properties the Featured section shows before "View more"
const FEATURED_PREVIEW = 6;

// How many pinned properties can be used as hero background (when no hero slides are saved)
const HERO_FALLBACK_COUNT = 5;

const categories = [
  { icon: "🏡", title: "House", value: "house", detail: "Independent homes" },
  { icon: "📐", title: "Plot", value: "plot", detail: "Ready-to-build plots" },
  {
    icon: "🏢",
    title: "Apartment",
    value: "apartment",
    detail: "Modern city living",
  },
  {
    icon: "🌳",
    title: "Farm House",
    value: "farm_house",
    detail: "Space to unwind",
  },
  { icon: "🌿", title: "Land", value: "land", detail: "Build your future" },
  { icon: "🏘️", title: "Villa", value: "villa", detail: "Private & premium" },
];

const OVERLAY =
  "linear-gradient(90deg, rgba(255,250,225,.96) 0%, rgba(255,250,225,.86) 43%, rgba(255,250,225,.12) 100%)";

// Uploaded files live on the backend, so add its address in front of them
const mediaUrl = (path) =>
  path && path.startsWith("/uploads") ? `http://localhost:5000${path}` : path;

// One background layer: a photo, or a muted looping video
function HeroLayer({ item, opacity }) {
  if (item?.kind === "video") {
    return (
      <div className="hero-bg" style={{ opacity }}>
        <video
          src={item.src}
          autoPlay
          muted
          loop
          playsInline
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
        <div style={{ position: "absolute", inset: 0, background: OVERLAY }} />
      </div>
    );
  }

  return (
    <div
      className="hero-bg"
      style={{
        backgroundImage: `${OVERLAY}, url("${item?.src || ""}")`,
        opacity,
      }}
    />
  );
}

export default function Home() {
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const [budget, setBudget] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [previousImage, setPreviousImage] = useState(0);
  const [isFading, setIsFading] = useState(false);
  const [showAllFeatured, setShowAllFeatured] = useState(false);
  const navigate = useNavigate();

  const [properties, setProperties] = useState([]);
  const [content, setContent] = useState({});
  const [heroSlides, setHeroSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [list, text, slides] = await Promise.all([
          getProperties(),
          getPublicContent(),
          getHeroSlides(),
        ]);
        setProperties(list);
        setContent(text);
        setHeroSlides(slides);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // All pinned properties, in the order set in Manage Properties (the position numbers)
  const allPinned = properties
    .filter((p) => p.isPinned)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  // Featured section: first 6, or all of them after "View more"
  const featuredProperties = showAllFeatured
    ? allPinned
    : allPinned.slice(0, FEATURED_PREVIEW);

  const hasMoreFeatured = allPinned.length > FEATURED_PREVIEW;

  // Hero background: each saved slide shows exactly its own type.
  // With no saved slides, up to 5 pinned properties are shown.
  const heroItems = heroSlides.length
    ? heroSlides
        .map((s) => {
          if (s.slideType === "property") {
            const p = properties.find((x) => x.id === s.propertyId);
            if (!p || !p.image) return null;
            return {
              id: `s${s.id}`,
              kind: "image",
              src: mediaUrl(p.image),
              name: s.caption || p.name,
              location: p.location,
            };
          }

          return {
            id: `s${s.id}`,
            kind: s.slideType,
            src: mediaUrl(s.mediaPath),
            name: s.caption || "",
            location: "",
          };
        })
        .filter((item) => item && item.src)
    : allPinned
        .slice(0, HERO_FALLBACK_COUNT)
        .map((p) => ({
          id: p.id,
          kind: "image",
          src: mediaUrl(p.image),
          name: p.name,
          location: p.location,
        }))
        .filter((item) => item.src);

  function changeHeroImage(nextImage) {
    if (nextImage === activeImage) return;

    setPreviousImage(activeImage);
    setActiveImage(nextImage);
    setIsFading(false);

    requestAnimationFrame(() => {
      setIsFading(true);
    });
  }

  useEffect(() => {
    if (heroItems.length < 2) return;

    const timer = window.setInterval(() => {
      setActiveImage((current) => {
        setPreviousImage(current);
        setIsFading(true);
        return (current + 1) % heroItems.length;
      });
    }, 5000);

    return () => window.clearInterval(timer);
  }, [heroItems.length]);

  useEffect(() => {
    if (!isFading) return;

    const timer = window.setTimeout(() => {
      setPreviousImage(activeImage);
      setIsFading(false);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [isFading, activeImage]);

  // Clicking the caption box scrolls to the Featured Properties section
  function goToFeatured() {
    const section = document.getElementById("featured-properties");
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function search(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) params.set("location", location.trim());
    if (type) params.set("type", type);
    if (budget) params.set("budget", budget);
    navigate(`/properties?${params.toString()}`);
  }

  const current = heroItems[activeImage];

  return (
    <main>
      <section className="hero hero-yellow">
        <HeroLayer item={heroItems[previousImage]} opacity={isFading ? 0 : 1} />
        <HeroLayer item={current} opacity={isFading ? 1 : 0} />

        <div className="hero-content">
          <span className="eyebrow">
            {content["home.hero_eyebrow"] || "A BRIGHTER WAY TO FIND HOME"}
          </span>

          {content["home.hero_title"] ? (
            <div
              dangerouslySetInnerHTML={{
                __html: toHeadingHtml(content["home.hero_title"], "h1"),
              }}
            />
          ) : (
            <h1>
              Find a place
              <br />
              you'll <span>love</span> to call home.
            </h1>
          )}

          <div
            className="hero-text"
            dangerouslySetInnerHTML={{
              __html: toSafeHtml(
                content["home.hero_text"] ||
                  "Explore carefully selected houses, apartments, farm houses, land and villas.",
              ),
            }}
          />

          <div className="hero-actions">
            <Link to="/properties" className="btn primary-button">
              Explore Properties <span>→</span>
            </Link>
            <Link to="/about" className="hero-secondary-link">
              Discover TAM
            </Link>
          </div>

          <div className="hero-trust">
            <span>✓ Curated listings</span>
            <span>✓ Simple property search</span>
          </div>

          <div className="hero-dots" aria-label="Change hero background">
            {heroItems.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show slide ${index + 1}`}
                className={activeImage === index ? "active" : ""}
                onClick={() => changeHeroImage(index)}
              />
            ))}
          </div>
        </div>

        {/* Whole caption box is clickable: it scrolls to Featured Properties */}
        <div
          className="hero-photo-caption"
          role="button"
          tabIndex={0}
          onClick={goToFeatured}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              goToFeatured();
            }
          }}
          style={{ cursor: "pointer" }}
          title="View Featured Properties"
        >
          <strong>{current?.name}</strong>
          <span>{current?.location}</span>
        </div>
      </section>

      <section className="search-section">
        <form className="search-box" onSubmit={search}>
          <div className="search-field">
            <label htmlFor="home-location">Location</label>
            <input
              id="home-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Enter city or location"
            />
          </div>
          <div className="search-field">
            <label htmlFor="home-type">Property Type</label>
            <select
              id="home-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">All Types</option>
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>
          <div className="search-field">
            <label htmlFor="home-budget">Maximum Budget</label>
            <select
              id="home-budget"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            >
              <option value="">Any Budget</option>
              <option value="5000000">₹50 Lakhs</option>
              <option value="10000000">₹1 Crore</option>
              <option value="20000000">₹2 Crore</option>
              <option value="30000000">₹3 Crore</option>
            </select>
          </div>
          <button type="submit" className="btn primary-button">
            <i className="bi bi-search"></i> Search
          </button>
        </form>
      </section>

      <section className="category-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">BROWSE BY CATEGORY</span>
            <h2>Find the right kind of property.</h2>
            <p>Choose a category and explore matching listings.</p>
          </div>
        </div>
        <div className="category-marquee">
          <div className="category-track">
            <div className="category-track-group">
              {categories.map((item) => (
                <button
                  type="button"
                  className="category-card"
                  key={item.value}
                  onClick={() => navigate(`/properties?type=${item.value}`)}
                >
                  <span className="category-emoji">{item.icon}</span>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                  <em>Explore {item.title} →</em>
                </button>
              ))}
            </div>
            <div className="category-track-group" aria-hidden="true">
              {categories.map((item) => (
                <button
                  type="button"
                  className="category-card"
                  key={`duplicate-${item.value}`}
                  tabIndex={-1}
                  onClick={() => navigate(`/properties?type=${item.value}`)}
                >
                  <span className="category-emoji">{item.icon}</span>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                  <em>Explore {item.title} →</em>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* id is the target the hero caption scrolls to */}
      <section id="featured-properties" className="section featured-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">HANDPICKED FOR YOU</span>
            <div
              dangerouslySetInnerHTML={{
                __html: toHeadingHtml(
                  content["home.featured_title"] || "Featured Properties",
                  "h2",
                ),
              }}
            />
            <div
              dangerouslySetInnerHTML={{
                __html: toSafeHtml(
                  content["home.featured_text"] ||
                    "Take a closer look at a few selected TAM properties.",
                ),
              }}
            />
          </div>
          <Link to="/properties" className="text-link">
            View All Properties →
          </Link>
        </div>

        {error && <p>{error}</p>}
        {!loading && (
          <>
            <div className="property-grid">
              {featuredProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>

            {hasMoreFeatured && (
              <div className="text-center mt-4">
                <button
                  type="button"
                  className="btn btn-outline-dark px-4"
                  onClick={() => setShowAllFeatured((show) => !show)}
                >
                  {showAllFeatured
                    ? "Show less"
                    : `View more (${allPinned.length - FEATURED_PREVIEW} more)`}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <section className="about-banner">
        <div>
          <span className="eyebrow">WHY TAM?</span>
          <div
            dangerouslySetInnerHTML={{
              __html: toHeadingHtml(
                content["home.why_title"] ||
                  "Finding your next home\nshould feel exciting.",
                "h2",
              ),
            }}
          />
          <div
            dangerouslySetInnerHTML={{
              __html: toSafeHtml(
                content["home.why_text"] ||
                  "Compare property details, explore neighbourhoods and discover a place that suits your lifestyle.",
              ),
            }}
          />
          <Link to="/about" className="btn primary-button">
            Learn More
          </Link>
        </div>
        <img
          src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900"
          alt="Beautiful modern home"
        />
      </section>
    </main>
  );
}
