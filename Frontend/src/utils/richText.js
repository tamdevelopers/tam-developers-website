import DOMPurify from "dompurify";

const LOOKS_LIKE_HTML = /<[a-z][\s\S]*>/i;

const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Body text: safe HTML. Old plain text is turned into paragraphs.
export function toSafeHtml(value) {
  const text = value || "";
  if (!text) return "";

  if (!LOOKS_LIKE_HTML.test(text)) {
    return text
      .split(/\n\s*\n/)
      .filter(Boolean)
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join("");
  }

  return DOMPurify.sanitize(text, { USE_PROFILES: { html: true } });
}

// Headings: one line, in the chosen tag. The editor's paragraph wrapper is removed,
// and its alignment and colour are kept (colour is marked important so site styles can't override it).
export function toHeadingHtml(value, tag = "h1") {
  const text = value || "";
  if (!text) return "";

  if (!LOOKS_LIKE_HTML.test(text)) {
    return `<${tag}>${escapeHtml(text).replace(/\n/g, "<br />")}</${tag}>`;
  }

  const clean = DOMPurify.sanitize(text, { USE_PROFILES: { html: true } });
  const doc = new DOMParser().parseFromString(clean, "text/html");

  const blocks = Array.from(doc.body.querySelectorAll("p, h1, h2, h3")).filter(
    (el) => el.textContent.trim().length > 0,
  );

  if (blocks.length === 0) return "";

  // Keep the alignment, and the colour, of the first block
  const style = blocks[0].getAttribute("style") || "";
  const styleValue = style
    .replace(/"/g, "")
    .replace(/color:\s*([^;]+)/i, "color: $1 !important");
  const styleAttr = styleValue ? ` style="${styleValue}"` : "";

  // Colour on the inner text too, so it wins over the site's heading colour
  const colorMatch = style.match(/color:\s*([^;]+)/i);
  const inner = blocks
    .map((b) => {
      const html = b.innerHTML;
      return colorMatch
        ? `<span style="color: ${colorMatch[1].trim()} !important">${html}</span>`
        : html;
    })
    .join("<br />");

  return `<${tag}${styleAttr}>${inner}</${tag}>`;
}