import { emailContent, PRIVACY_URL, SAFETY_LINK_LABEL, type SafetyLink } from "@/features/workspace/email-content";
import { artworkImage, fetchBytes, jpegOf } from "@/features/workspace/email-package-files";
import { isBacklinkAttachedToBlock, isBacklinkUnassigned, isCtaAttachedToBlock, isCtaUnassigned, type EmailBlock, type EmailCtaItem, type EmailMedia, type EmailPiece } from "@/features/workspace/email-options";
import type { EmailProject } from "@/features/workspace/email-project";

/**
 * The email as HTML a mail app can show: tables, inline styles, hosted images.
 *
 * One drawing for every destination. A dialect supplies what differs — who
 * fills in the doctor's name, where Optional blocks go, what a document link
 * looks like — so the layout, chart, images, buttons and references match the
 * canvas on all of them.
 */

/** A value only the customer has, such as the address of their Prescribing Information. */
export interface PackageNeed {
  key: string;
  label: string;
  hint: string;
}

export interface EmailImage {
  file: string;
  load: () => Promise<Uint8Array>;
}

export interface EmailDialect {
  /** An image's address. */
  image: (file: string) => string;
  /** The heading, where the subject line shows. */
  subject: string;
  greeting: string;
  /** Where the sender types, or null when they can't. */
  note: string | null;
  photo: string | null;
  signoff: { name: string; detail: string };
  safetyLink: (link: SafetyLink) => string;
  unsubscribe: string;
  /** A page on the web. */
  outside: (url: string) => string;
  /** The page a block's own link opens. */
  blockLink: (block: EmailBlock) => string;
  /** A document, video or ad in the email. */
  piece: (piece: EmailPiece) => string;
  media: (media: EmailMedia) => string;
  /** Pieces that aren't links in the body, because this platform attaches them. */
  attaches: (piece: EmailPiece) => boolean;
  /** Where the sender's chosen blocks land. Null puts every block in the body. */
  fragments: ((count: number) => string) | null;
  /** Stands in for the safety information when the platform keeps it as its own document. */
  safetySlot: string | null;
}

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const fileSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const FONT = "font-family: Arial, Helvetica, sans-serif;";
/* Mail apps can't read the app's tokens, so these are their values. */
const VIOLET = "#5b21b6";
const BRAND = "#fd4816";
const INK = "#111827";
const BODY = "#374151";
const MUTED = "#6b7280";
const HAIR = "#e5e7eb";
const firstColour = (gradient: string) => gradient.match(/#[0-9a-f]{3,8}/i)?.[0] ?? VIOLET;

/** What stands in for a blank value. No quotes or brackets, so it reads the same in the HTML as in the README. */
export const marker = (need: PackageNeed) => `[[${need.label.toUpperCase().replace(/["<>&[\]]/g, "")}]]`;

/** Values the marketer can add on the package's card. One left blank is marked in the file, never guessed. */
export function packageNeeds(values: Record<string, string>) {
  const needs = new Map<string, PackageNeed>();
  return {
    list: () => [...needs.values()],
    missing: () => [...needs.values()].filter((n) => !values[n.key]?.trim()),
    /** The value, or a marker that's easy to find. */
    get(need: PackageNeed) {
      needs.set(need.key, need);
      return values[need.key]?.trim() || marker(need);
    },
  };
}

export function emailHtml(p: EmailProject, d: EmailDialect) {
  const c = emailContent(p);
  const { email, textOnly } = p;
  const s = email.styles;
  const images: EmailImage[] = [];
  const image = (file: string, load: EmailImage["load"]) => {
    if (!images.some((x) => x.file === file)) images.push({ file, load });
    return esc(d.image(file));
  };
  const optional = new Set(p.optionalBlocks.map((b) => b.id));
  const apart = d.fragments !== null;
  const bodyBlocks = apart ? p.included.filter((b) => !optional.has(b.id)) : p.included;
  const bodyPieces = p.attachedPieces.filter((pc) => !d.attaches(pc) && (!apart || p.pieceMandatory(pc.id)));

  const link = (href: string, text: string, style = "") => `<a href="${esc(href)}" style="color: ${VIOLET}; font-weight: bold; ${style}">${esc(text)}</a>`;
  const row = (html: string, pad = "6px 28px", style = "") => `  <tr><td style="padding: ${pad}; ${FONT} font-size: ${s.bodySize}px; line-height: 1.55; color: ${BODY}; ${style}">${html}</td></tr>\n`;
  const button = (cta: Pick<EmailCtaItem, "label" | "url">, primary: boolean) => {
    const fill = s.buttonStyle === "brand" ? BRAND : VIOLET;
    const big = primary && s.buttonSize === "lg";
    const full = primary && s.buttonAlign === "full";
    return `<a href="${esc(d.outside(cta.url))}" style="display: ${full ? "block" : "inline-block"}; ${primary ? `background: ${fill}; color: #ffffff;` : `border: 1px solid ${VIOLET}; color: ${VIOLET};`} ${FONT} font-size: ${big ? 18 : 15}px; font-weight: bold; text-align: center; text-decoration: none; padding: ${big ? "16px 36px" : primary ? "12px 28px" : "9px 16px"}; border-radius: 4px;">${esc(cta.label)}</a>`;
  };
  const backlink = (bl: { title: string; context: string; url: string }) => `${link(d.outside(bl.url), bl.title)}${bl.context ? ` <span style="color: ${MUTED};">&middot; ${esc(bl.context)}</span>` : ""}`;

  /** One content block. A Mandatory one is numbered; an Optional one carries its own reference, so numbers stay right whatever is left out. */
  const block = (b: EmailBlock) => {
    const index = p.included.indexOf(b);
    const own = optional.has(b.id);
    const bars = c.bars(b, index);
    const shot = index === 0 ? c.packshot : undefined;
    const number = own ? "" : `<sup style="color: ${VIOLET}; font-weight: bold;">${index + 1}</sup>`;
    const parts = [
      `<div style="font-size: 11px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; color: ${VIOLET};">${esc(b.title)}</div>`,
      b.stat ? `<div style="font-size: 36px; font-weight: bold; color: ${VIOLET}; line-height: 1.2;">${esc(b.stat)}</div>` : "",
      `<div style="font-size: ${s.bodySize}px; line-height: 1.55; color: ${BODY}; padding-top: 4px;">${esc(b.text)}${number}</div>`,
      bars
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 10px;">${[[p.brandName, bars[0], VIOLET], ["Placebo", bars[1], "#d1d5db"]]
            .map(([label, value, colour]) => `<tr><td width="80" style="${FONT} font-size: 11px; font-weight: bold; color: ${MUTED};">${esc(String(label))}</td><td style="padding: 2px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="${Math.max(1, Math.round(Number(value) * 0.8))}%" height="12" bgcolor="${colour}" style="font-size: 1px; line-height: 12px;">&nbsp;</td><td style="${FONT} font-size: 11px; font-weight: bold; color: ${BODY}; padding-left: 6px;">${value}%</td></tr></table></td></tr>`)
            .join("")}</table>`
        : "",
      b.link ? `<div style="padding-top: 6px;">${link(d.blockLink(b), `${b.link} ›`)}</div>` : "",
      own ? `<div style="font-size: 11px; color: ${MUTED}; padding-top: 6px;">Reference: ${esc(b.source)}.</div>` : "",
      ...p.backlinks.filter((bl) => isBacklinkAttachedToBlock(bl, b.id)).map((bl) => `<div style="font-size: 12px; padding-top: 6px;">${backlink(bl)}</div>`),
      ...p.ctas.filter((x) => isCtaAttachedToBlock(x, b.id)).map((x) => `<div style="padding-top: 10px;">${button({ ...x, label: x.label || p.ctaText }, x.priority === "primary")}</div>`),
      d.note && !own && p.ruleFor(b.id).editable ? d.note : "",
    ].filter(Boolean);
    const words = parts.join("\n    ");
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top: 1px solid ${HAIR};">
  <tr><td valign="top" style="padding: 16px 0; ${FONT}">
    ${words}
  </td>${shot ? `<td valign="top" width="128" style="padding: 16px 0 16px 16px;"><img src="${image("product.jpg", () => jpegOf(shot.url))}" width="112" alt="${esc(shot.note || `${p.brandName} pack`)}" style="display: block; width: 112px; height: auto;"></td>` : ""}</tr>
</table>`;
  };

  const pieceRow = (pc: EmailPiece) => {
    const href = esc(d.piece(pc));
    const what = pc.kind === "Video" ? "Watch the video" : pc.kind === "Ad" ? "View" : "Download the PDF";
    return textOnly
      ? `<tr><td style="padding: 4px 0; ${FONT} font-size: ${s.bodySize}px;"><a href="${href}" style="color: ${VIOLET}; font-weight: bold;">${esc(pc.title)}</a></td></tr>`
      : `<tr><td style="padding: 4px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background: #f9fafb; border: 1px solid ${HAIR};"><tr><td width="36" bgcolor="${firstColour(pc.asset.gradient)}">&nbsp;</td><td style="padding: 10px 12px; ${FONT} font-size: 15px;"><a href="${href}" style="color: ${INK}; font-weight: bold; text-decoration: none;">${esc(pc.title)}</a><br><span style="font-size: 12px; color: ${MUTED};">${what} &middot; ${esc(pc.spec)}</span></td></tr></table></td></tr>`;
  };

  const mediaRow = (m: EmailMedia) => {
    if (m.kind === "link") return row(link(d.outside(m.url ?? ""), m.title));
    if (m.kind === "doc" || textOnly) return row(link(d.media(m), m.title));
    const file = `${fileSlug(m.title.replace(/\.[^.]+$/, ""))}-${email.media.indexOf(m) + 1}.jpg`;
    const source = m.previewUrl ?? m.fileUrl;
    const still = `<img src="${image(file, () => (source && m.kind === "image" ? jpegOf(source) : artworkImage({ gradient: m.gradient, label: m.label ?? m.title, play: m.kind === "video" })))}" width="544" alt="${esc(m.alt)}" style="display: block; width: 100%; height: auto; border: 0;">`;
    if (m.kind === "image") return row(still);
    const href = esc(d.media(m));
    return row(`<a href="${href}" style="text-decoration: none;">${still}</a><div style="background: #f9fafb; padding: 6px 10px; font-size: 12px; font-weight: bold;"><a href="${href}" style="color: ${BODY}; text-decoration: none;">Watch: ${esc(m.title)}${m.duration ? ` (${esc(m.duration)})` : ""}</a></div>`);
  };

  /* ── Safety information: the text, then the sentence with links in it ── */
  const isLinked = (x: NonNullable<typeof c.safety>["paragraphs"][number]) => x.runs.some((r) => typeof r !== "string");
  const paragraph = (x: NonNullable<typeof c.safety>["paragraphs"][number]) =>
    `<p style="margin: 0 0 8px;">${x.label ? `<b style="color: ${INK};">${esc(x.label)}</b> ` : ""}${x.runs.map((r) => (typeof r === "string" ? esc(r) : link(d.safetyLink(r.link), r.text))).join("")}</p>`;
  const safetyCell = (html: string, top: boolean) => `<td style="padding: ${top ? "18px 28px 0" : "0 28px 12px"}; ${FONT} font-size: 12px; line-height: 1.5; color: ${BODY};">${html}</td>`;
  const safetyText = c.safety
    ? [
        c.safetyIndication ? `<p style="margin: 0 0 8px;"><b style="color: ${INK};">INDICATION</b><br>${esc(c.safetyIndication)}</p>` : "",
        `<p style="margin: 0 0 8px;"><b style="color: ${INK};">IMPORTANT SAFETY INFORMATION</b></p>`,
        c.safety.warning ? `<div style="border: 2px solid ${INK}; padding: 8px 12px; margin: 0 0 8px; font-size: 11px;"><b style="color: ${INK};">${esc(c.safety.warning.title)}</b><br>${esc(c.safety.warning.text)}</div>` : "",
        c.safety.lead ? `<p style="margin: 0 0 8px;"><b style="color: ${INK};">${esc(c.safety.lead)}</b></p>` : "",
        ...c.safety.paragraphs.filter((x) => !isLinked(x)).map(paragraph),
      ]
        .filter(Boolean)
        .join("\n    ")
    : "";
  const safetyOpen = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background: #f9fafb; border-top: 3px solid ${VIOLET};">`;
  /** The safety information as a document of its own: no links, which Veeva doesn't list as supported there. */
  const safetyDocument = `${safetyOpen}\n  <tr>${safetyCell(safetyText, true)}</tr>\n</table>\n`;
  const safetyRows = c.safety
    ? `  <tr><td>${d.safetySlot ?? safetyDocument}</td></tr>\n  <tr style="background: #f9fafb;">${safetyCell(c.safety.paragraphs.filter(isLinked).map(paragraph).join(""), false)}</tr>\n`
    : "";

  const banner = c.look?.header === "banner";
  const heading = banner
    ? `  <tr><td bgcolor="#5b3a9e" style="padding: 22px 28px; background: #5b3a9e; background-image: linear-gradient(120deg, #3b2370, #5b3a9e 60%, #7d5cc4); ${FONT} color: #ffffff;"><div style="font-size: 10px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase;">${esc(p.purpose.label)}</div><div style="font-size: 26px; font-weight: bold; line-height: 1.2; padding-top: 4px;">${d.subject}</div></td></tr>\n`
    : `  <tr><td style="padding: 22px 28px 6px; ${FONT} font-size: ${s.headerSize}px; font-weight: ${s.headerBold ? "bold" : "normal"}; line-height: 1.2; color: ${INK};">${d.subject}</td></tr>\n`;
  const hero = c.hero ? `  <tr><td><img src="${image("header.jpg", () => fetchBytes(c.hero!.src))}" width="600" alt="${esc(c.hero.alt)}" style="display: block; width: 100%; max-width: 600px; height: auto; border: 0;"></td></tr>\n` : "";
  const mainUrl = p.primaryCta?.url ?? "";
  const extras = p.secondaryCtas.filter(isCtaUnassigned);
  const looseLinks = p.backlinks.filter(isBacklinkUnassigned);
  const numbered = p.included.map((b, i) => ({ b, n: i + 1 })).filter(({ b }) => !optional.has(b.id));
  const choices = apart ? p.optionalBlocks.length + p.optionalPieces.filter((pc) => !d.attaches(pc)).length : 0;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(p.subject)}</title>
</head>
<body style="margin: 0; padding: 0; background: #f3f4f6;">
<div style="display: none; max-height: 0; overflow: hidden;">${esc(c.opening)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background: #f3f4f6;">
<tr><td align="center" style="padding: 24px 0;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; background: #ffffff;">
  <tr><td style="padding: 8px 28px; background: #f9fafb; ${FONT} font-size: 11px; color: ${MUTED};">${esc(c.strapline)}</td></tr>
  <tr><td style="padding: 14px 28px; border-bottom: 1px solid ${HAIR};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td style="${FONT} font-size: ${p.unbranded ? 16 : 22}px; font-weight: bold; color: ${INK};">${esc(c.heading)}${p.unbranded ? "" : "<sup style=\"font-size: 11px;\">&reg;</sup>"}</td>
    ${c.topLinks.length ? `<td align="right" style="${FONT} font-size: 11px;">${c.topLinks.map((l) => link(d.safetyLink(l), SAFETY_LINK_LABEL[l])).join(" &nbsp; ")}</td>` : ""}
  </tr></table></td></tr>
${banner ? heading + hero : hero + heading}${row(d.greeting, "12px 28px 6px")}${p.showNote && d.note ? row(d.note) : ""}${row(esc(c.opening))}${c.topIndication ? row(`<div style="border-left: 3px solid ${VIOLET}; background: #f9fafb; padding: 8px 12px;"><b style="color: ${INK};">INDICATION:</b> ${esc(c.topIndication)}</div>`) : ""}${bodyBlocks.length ? `  <tr><td style="padding: 10px 28px 0;">
${bodyBlocks.map(block).join("\n")}
  </td></tr>\n` : ""}${choices && d.fragments ? `  <tr><td style="padding: 0 28px;">${d.fragments(choices)}</td></tr>\n` : ""}${email.media.map(mediaRow).join("")}${bodyPieces.length ? `  <tr><td style="padding: 8px 28px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${bodyPieces.map(pieceRow).join("\n")}</table></td></tr>\n` : ""}  <tr><td align="${s.buttonAlign === "left" ? "left" : "center"}" style="padding: 18px 28px;">${button({ label: p.ctaText, url: mainUrl }, true)}</td></tr>
${extras.length ? `  <tr><td align="center" style="padding: 0 28px 14px;">${extras.map((x) => button(x, false)).join(" &nbsp; ")}</td></tr>\n` : ""}${looseLinks.length ? `  <tr><td align="center" style="padding: 0 28px 14px; ${FONT} font-size: 12px;">${looseLinks.map(backlink).join(" &nbsp; ")}</td></tr>\n` : ""}  <tr><td style="padding: 14px 28px; border-top: 1px solid ${HAIR};"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${c.photo && d.photo ? `<td style="padding-right: 12px;">${d.photo}</td>` : ""}<td style="${FONT} font-size: ${s.bodySize}px; line-height: 1.5; color: ${BODY};"><b style="color: ${INK};">${d.signoff.name}</b><br><span style="font-size: 13px; color: ${MUTED};">${d.signoff.detail}</span></td></tr></table></td></tr>
${safetyRows}  <tr><td style="padding: 18px 28px; background: ${INK}; ${FONT} font-size: 11px; line-height: 1.6; color: #d1d5db;">
    ${numbered.length ? `<b>References:</b> ${numbered.map(({ b, n }) => `${n}. ${esc(b.source)}`).join(". ")}.<br>` : ""}${c.footer.map((l) => `${esc(l)}<br>`).join("")}
    <a href="${esc(d.unsubscribe)}" style="color: #d1d5db;">Unsubscribe</a> &middot; <a href="${esc(d.outside(PRIVACY_URL))}" style="color: #d1d5db;">Privacy Policy</a><br>${c.jobCode} &middot; 11/26
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;

  const asRow = (b: EmailBlock) => `<tr><td>\n${block(b)}\n</td></tr>\n`;
  return {
    html,
    /** Each Optional block, as a fragment the sender can add. */
    fragments: apart ? p.optionalBlocks.map((b) => ({ id: b.id, title: b.title, html: asRow(b) })) : [],
    /** Each Optional document that goes as a link. */
    pieceFragments: apart ? p.optionalPieces.filter((pc) => !d.attaches(pc)).map((pc) => ({ id: pc.id, title: pc.title, html: `${pieceRow(pc)}\n` })) : [],
    safetyDocument: c.safety ? safetyDocument : null,
    images,
  };
}

/** The email with sample names and every block in it, to open in a browser. */
export function previewDialect(p: EmailProject, greeting: string): EmailDialect {
  const none = () => "#";
  return {
    image: (file) => file,
    subject: esc(p.subject),
    greeting: esc(greeting),
    note: `<span>${esc(p.sender.sampleNote)}</span>`,
    photo: `<img src="sender.jpg" width="48" height="48" alt="" style="display: block; border-radius: 24px;">`,
    signoff: p.isHQ ? { name: esc(`The ${p.unbranded ? emailContent(p).heading : p.brandName} team`), detail: esc(p.sender.signoff[1]) } : { name: esc(p.sender.signoff[0]), detail: esc(`${p.sender.signoff[1]} · ${p.sender.address}`) },
    safetyLink: none,
    unsubscribe: "#",
    outside: (url) => url,
    blockLink: none,
    piece: none,
    media: none,
    attaches: () => false,
    fragments: null,
    safetySlot: null,
  };
}
