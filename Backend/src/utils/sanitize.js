import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = ["h1", "h2", "h3", "p", "br", "strong", "b", "em", "i", "span", "ul", "ol", "li", "blockquote"];

// The style attribute is allowed only on these tags, and only colour and alignment inside it
const ALLOWED_ATTRIBUTES = {
  p: ["style"],
  h1: ["style"],
  h2: ["style"],
  h3: ["style"],
  span: ["style"],
};

const ALLOWED_STYLES = {
  "*": {
    color: [/^#[0-9a-fA-F]{3,6}$/, /^rgb\(\s*\d{1,3},\s*\d{1,3},\s*\d{1,3}\s*\)$/],
    "text-align": [/^(left|center|right)$/],
  },
};

// Plain text is stored as typed. Text containing HTML is cleaned to the allowed tags and styles only.
export function cleanRichText(value, maxLength = 20000) {
  const raw = typeof value === "string" ? value.slice(0, maxLength) : "";
  if (!/<[a-z][\s\S]*>/i.test(raw)) return raw.trim();

  return sanitizeHtml(raw, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    allowedStyles: ALLOWED_STYLES,
  }).trim();
}