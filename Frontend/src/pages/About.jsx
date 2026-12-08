import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPublicContent, getPublicAbout } from "../services/propertyService";
import { toSafeHtml, toHeadingHtml } from "../utils/richText";
import "../styles/about-blocks.css";

const mediaUrl = (p) => (p && p.startsWith("/uploads") ? `http://localhost:5000${p}` : p);
const STATIC_IMAGE = "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1000";

const DEFAULT_STORY_EYEBROW = "OUR STORY";
const DEFAULT_STORY_HEADING = "A better way to find your next home.";
const DEFAULT_STORY_TEXT =
  "TAM is a real estate website designed to make property discovery simple and convenient. Our goal is to help people explore different properties, compare their options and find a home that suits their lifestyle.";

// Shows the uploaded slideshow images, or the built-in photo if there are none
function AboutImage({ images }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (images.length < 2) return;
    const timer = setInterval(() => setIndex((c) => (c + 1) % images.length), 4000);
    return () => clearInterval(timer);
  }, [images.length]);

  if (images.length === 0) {
    return <img src={STATIC_IMAGE} alt="Beautiful home interior" />;
  }

  const current = images[index % images.length];
  return <img src={mediaUrl(current.path)} alt={current.caption || "About TAM"} />;
}

// One admin-created block, full width. Heading and text are formatted HTML; the picture is optional.
function BlockRow({ block }) {
  const hasImage = !!block.imagePath;
  const pictureLeft = block.imagePosition !== "right";

  const picture = hasImage ? (
    <div className="about-block-media">
      <img src={mediaUrl(block.imagePath)} alt={block.heading ? "About TAM" : "About TAM"} />
    </div>
  ) : null;

  const text = (
    <div>
      {block.heading && (
        <div className="about-block-heading" dangerouslySetInnerHTML={{ __html: toHeadingHtml(block.heading, "h3") }} />
      )}
      {block.intro && <p className="about-block-intro">{block.intro}</p>}
      <div className="about-block-body" dangerouslySetInnerHTML={{ __html: toSafeHtml(block.body) }} />
    </div>
  );

  return (
    <article className={`about-block-row${hasImage ? " has-image" : ""}`}>
      {hasImage && pictureLeft && picture}
      {text}
      {hasImage && !pictureLeft && picture}
    </article>
  );
}

export default function About() {
  const [content, setContent] = useState({});
  const [blocks, setBlocks] = useState([]);
  const [images, setImages] = useState([]);

  useEffect(() => {
    getPublicContent().then(setContent).catch(() => {});
    getPublicAbout()
      .then((d) => {
        setBlocks(d.blocks || []);
        setImages(d.images || []);
      })
      .catch(() => {});
  }, []);

  const html = (key, fallback) => ({ __html: toSafeHtml(content[key] || fallback) });

  return (
    <main>
      <section className="page-heading">
        <span className="eyebrow">ABOUT TAM</span>
        <div
          dangerouslySetInnerHTML={{
            __html: toHeadingHtml(content["about.title"] || "Making your home search simple.", "h1"),
          }}
        />
        <div
          className="page-heading-intro"
          dangerouslySetInnerHTML={html("about.intro", "We believe everyone deserves a place they love.")}
        />
      </section>

      <section className="section about-page">
        <AboutImage images={images} />
        <div>
          <span className="eyebrow">{content["about.story_eyebrow"] || DEFAULT_STORY_EYEBROW}</span>
          <div
            dangerouslySetInnerHTML={{
              __html: toHeadingHtml(content["about.story_heading"] || DEFAULT_STORY_HEADING, "h2"),
            }}
          />
          <div className="story-body" dangerouslySetInnerHTML={html("about.body", DEFAULT_STORY_TEXT)} />
          <Link to="/properties" className="btn primary-button">
            Explore Properties
          </Link>
        </div>
      </section>

      {blocks.length > 0 && (
        <section className="about-blocks-full">
          {blocks.map((b) => (
            <BlockRow key={b.id} block={b} />
          ))}
        </section>
      )}

      <section className="section values-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">WHAT WE BELIEVE</span>
            <h2>Our Values</h2>
          </div>
        </div>
        <div className="values-grid">
          <article className="value-card">
            <span>01</span>
            <h3>Simplicity</h3>
            <p>Making property discovery easy for everyone.</p>
          </article>
          <article className="value-card">
            <span>02</span>
            <h3>Transparency</h3>
            <p>Clear property information and straightforward choices.</p>
          </article>
          <article className="value-card">
            <span>03</span>
            <h3>Trust</h3>
            <p>Helping people make confident property decisions.</p>
          </article>
        </div>
      </section>
    </main>
  );
}