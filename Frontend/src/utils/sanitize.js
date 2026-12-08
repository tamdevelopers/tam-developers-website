import DOMPurify from "dompurify";

const LOOKS_LIKE_HTML = /<[a-z][\s\S]*>/i;

// Returns safe HTML for display. Old plain text is turned into paragraphs.
export function toSafeHtml(value) {
  const text = value || "";
  if (!text) return "";

  if (!LOOKS_LIKE_HTML.test(text)) {
    return text
      .split(/\n\s*\n/)
      .filter(Boolean)
      .map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`)
      .join("");
  }

  return DOMPurify.sanitize(text, { USE_PROFILES: { html: true } });
}