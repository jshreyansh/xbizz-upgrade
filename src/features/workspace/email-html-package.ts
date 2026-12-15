import { csv } from "@/lib/csv";
import { makeZip } from "@/lib/zip";
import { recipientFor } from "@/features/workspace/email-canvas";
import { emailContent, PRIVACY_URL, SAFETY_LINK_LABEL } from "@/features/workspace/email-content";
import { emailHtml, esc, fileSlug, marker, packageNeeds, previewDialect } from "@/features/workspace/email-html";
import { previewFiles, type EmailPackage } from "@/features/workspace/email-package";
import { fetchBytes } from "@/features/workspace/email-package-files";
import type { EmailProject } from "@/features/workspace/email-project";

/**
 * The email as a plain folder, for an agency or any platform SwishX has no
 * package for: one HTML file, its images, the words as plain text and every
 * link. A file can't offer choices, so every block is in it.
 */
export function htmlPackage(p: EmailProject, values: Record<string, string>): EmailPackage {
  const content = emailContent(p);
  const needs = packageNeeds(values);
  const page = (key: string, label: string) => needs.get({ key: `url:${key}`, label, hint: "https://" });
  const greeting = p.professional ? "Dear Dr. [[LAST NAME]]," : "Hi [[FIRST NAME]],";
  const signoff = p.isHQ ? { name: `The ${p.unbranded ? content.heading : p.brandName} team`, detail: p.sender.signoff[1] } : { name: "[[SENDER NAME]]", detail: "[[SENDER TITLE]] · [[SENDER EMAIL]]" };
  const safetyLink = (l: "pi" | "isi" | "guide") => page(l, SAFETY_LINK_LABEL[l]);
  const unsubscribe = page("unsubscribe", "Unsubscribe page");
  const out = emailHtml(p, {
    image: (file) => `images/${file}`,
    subject: esc(p.subject),
    greeting,
    note: null,
    photo: null,
    signoff: { name: esc(signoff.name), detail: esc(signoff.detail) },
    safetyLink,
    unsubscribe,
    outside: (url) => url,
    blockLink: (b) => page(`block-${b.id}`, `Page for "${b.link}"`),
    piece: (pc) => page(pc.id, pc.title),
    media: (m) => page(m.uid, m.title),
    attaches: () => false,
    fragments: null,
    safetySlot: null,
  });

  const links: string[][] = [
    ...p.ctas.map((x) => [x.label || p.ctaText, x.url]),
    ...p.backlinks.map((bl) => [bl.title, bl.url]),
    ...p.included.filter((b) => b.link).map((b) => [b.link!, page(`block-${b.id}`, `Page for "${b.link}"`)]),
    ...p.email.media.filter((m) => m.kind !== "image").map((m) => [m.title, m.kind === "link" ? (m.url ?? "") : page(m.uid, m.title)]),
    ...p.attachedPieces.map((pc) => [pc.title, page(pc.id, pc.title)]),
    ...(p.unbranded ? [] : [...new Set([...content.topLinks, ...(content.safety?.paragraphs ?? []).flatMap((x) => x.runs.flatMap((r) => (typeof r === "string" ? [] : [r.link])))])].map((l) => [SAFETY_LINK_LABEL[l], safetyLink(l)])),
    ["Unsubscribe", unsubscribe],
    ["Privacy Policy", PRIVACY_URL],
  ];
  const plain = [
    content.strapline.toUpperCase(),
    greeting,
    content.opening,
    ...(content.topIndication ? [`INDICATION: ${content.topIndication}`] : []),
    ...p.included.map((b, i) => `${b.title.toUpperCase()}\n${b.stat && !b.text.includes(b.stat) ? `${b.stat}: ` : ""}${b.text} [${i + 1}]`),
    links.map(([label, url]) => `${label}: ${url}`).join("\n"),
    `${signoff.name}\n${signoff.detail}`,
    ...(content.safety
      ? [
          [
            "IMPORTANT SAFETY INFORMATION",
            ...(content.safetyIndication ? [`Indication: ${content.safetyIndication}`] : []),
            ...(content.safety.warning ? [content.safety.warning.title, content.safety.warning.text] : []),
            ...(content.safety.lead ? [content.safety.lead] : []),
            ...content.safety.paragraphs.map((x) => [x.label, x.runs.map((r) => (typeof r === "string" ? r : r.text)).join("")].filter(Boolean).join(" ")),
          ].join("\n"),
        ]
      : []),
    `References: ${p.included.map((b, i) => `${i + 1}. ${b.source}`).join(". ")}.`,
    [...content.footer, content.jobCode].join("\n"),
  ].join("\n\n");

  const uploads = p.attachedPieces.filter((pc) => pc.upload);
  const personal = out.html.includes("[[LAST NAME]]") || out.html.includes("[[FIRST NAME]]");
  const missing = needs.missing();
  const base = `${content.jobCode}_${fileSlug(p.brandName)}-${fileSlug(p.purpose.label)}`;
  const readme = `${p.brandName} ${p.purpose.label} email: HTML package
Prepared by SwishX · ${content.jobCode} · ${new Date().toLocaleDateString("en-CA")}

WHAT'S INSIDE
  index.html      The email
${out.images.length ? "  images/         Its images\n" : ""}  email.txt       The same words as plain text
  links.csv       Every link and where it goes
${uploads.length ? "  documents/      The documents you uploaded, to host and link to\n" : ""}  preview/        The email with sample values. Open preview.html

Subject line: ${p.subject}

BEFORE SENDING
  1. Finish your MLR review.
${out.images.length ? "  2. Host the images, then point index.html at them. Most email platforms do this when you import the folder.\n" : ""}  ${out.images.length ? 3 : 2}. Replace the markers in double square brackets:
${personal ? `     • ${p.professional ? "[[LAST NAME]]" : "[[FIRST NAME]]"}${p.isHQ ? "" : ", [[SENDER NAME]], [[SENDER TITLE]], [[SENDER EMAIL]]"}: your platform's personalisation fields\n` : ""}${missing.map((n) => `     • ${marker(n)}`).join("\n")}

The email goes out exactly as approved: nobody picks blocks or adds a note.
`;

  return {
    id: "html",
    title: "HTML Package",
    detail: "A folder for an agency or any other email platform. Sent exactly as approved.",
    fileName: `${base}_html-package.zip`,
    contents: [
      { kind: "html", label: "Email", detail: "index.html, with every block in it" },
      ...(out.images.length ? [{ kind: "images" as const, label: `${out.images.length} ${out.images.length === 1 ? "Image" : "Images"}`, detail: "The images folder" }] : []),
      ...(uploads.length ? [{ kind: "files" as const, label: `${uploads.length} ${uploads.length === 1 ? "Document" : "Documents"}`, detail: "What you uploaded, to host and link to" }] : []),
      { kind: "sheet", label: "Plain Text and Links", detail: `${links.length} links` },
    ],
    steps: ["Finish MLR review.", "Import the folder into your email platform.", "Replace the markers in double square brackets, listed in the README.", "Send a test before the real send."],
    needs: needs.list(),
    problems: [],
    async zip() {
      const images = await Promise.all(out.images.map(async (x) => ({ path: x.file, data: await x.load() })));
      return makeZip([
        { path: "README.txt", data: readme },
        { path: "index.html", data: out.html },
        { path: "email.txt", data: plain },
        { path: "links.csv", data: csv([["Label", "Goes to"], ...links]) },
        ...images.map((x) => ({ path: `images/${x.path}`, data: x.data })),
        ...(await Promise.all(uploads.map(async (pc) => ({ path: `documents/${pc.upload!.name}`, data: await fetchBytes(pc.upload!.url) })))),
        ...(await previewFiles(p, emailHtml(p, previewDialect(p, recipientFor(p).greeting)).html, images)),
      ]);
    },
  };
}
