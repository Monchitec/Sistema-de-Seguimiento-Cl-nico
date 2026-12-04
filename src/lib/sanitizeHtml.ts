const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "ul",
  "ol",
  "li",
  "div",
  "span",
]);

function escapeHtmlText(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function sanitizeNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtmlText(node.textContent ?? "");
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return "";
  }

  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  const childrenHtml = Array.from(element.childNodes)
    .map((child) => sanitizeNode(child))
    .join("");

  if (
    tag === "script" ||
    tag === "style" ||
    tag === "iframe" ||
    tag === "object"
  ) {
    return "";
  }

  if (!ALLOWED_TAGS.has(tag)) {
    return childrenHtml;
  }

  if (tag === "br") {
    return "<br />";
  }

  return `<${tag}>${childrenHtml}</${tag}>`;
}

export function sanitizeReportHtml(rawHtml: string): string {
  if (!rawHtml.trim()) return "";

  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, "text/html");
    return Array.from(doc.body.childNodes)
      .map((child) => sanitizeNode(child))
      .join("")
      .trim();
  }

  return rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/\son\w+='[^']*'/gi, "")
    .trim();
}

export function hasVisibleHtmlText(rawHtml: string): boolean {
  const plain = rawHtml
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  return plain.length > 0;
}
