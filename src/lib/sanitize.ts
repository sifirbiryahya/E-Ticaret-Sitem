import sanitizeHtml from "sanitize-html";

/** Açıklamada izin verilen vurgu sınıfları (inline renk yok; stil `globals.css` `.prose-pdp` içinde). */
const ALLOWED_CLASSES = ["accent", "warn"];

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h3", "h4", "span", "a"],
  allowedAttributes: {
    a: ["href", "rel", "target"],
    p: ["class"],
    span: ["class"],
    li: ["class"],
  },
  allowedClasses: {
    p: ALLOWED_CLASSES,
    span: ALLOWED_CLASSES,
    li: ALLOWED_CLASSES,
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        rel: "noopener noreferrer nofollow",
        ...(attribs.target ? { target: "_blank" } : {}),
      },
    }),
  },
};

/** Ürün açıklaması HTML'ini temizler: izin listesi dışındaki etiket/öznitelik/sınıf/şema atılır. */
export function sanitizeDescription(html: string | null | undefined): string {
  if (!html) return "";
  return sanitizeHtml(html, OPTIONS);
}

/** HTML → düz metin (meta açıklama, JSON-LD). Hiçbir etiket kalmaz; boşluklar tek aralığa iner. */
export function htmlToText(html: string | null | undefined): string {
  if (!html) return "";
  // Blok sonlarında boşluk bırak ki bitişik paragraflar kelime yapışmasın.
  const spaced = html.replace(/<\/(p|li|h[1-6]|div)>|<br\s*\/?>/gi, " ");
  return sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}
