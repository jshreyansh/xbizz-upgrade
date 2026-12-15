"use client";

import { csv } from "@/lib/csv";
import { makeZip, zipBytes, type ZipEntry } from "@/lib/zip";
import { recipientFor } from "@/features/workspace/email-canvas";
import { emailContent } from "@/features/workspace/email-content";
import { emailHtml, esc, fileSlug, marker, packageNeeds, previewDialect } from "@/features/workspace/email-html";
import { previewFiles, type EmailPackage } from "@/features/workspace/email-package";
import type { EmailBlock, EmailPiece } from "@/features/workspace/email-options";
import type { EmailProject } from "@/features/workspace/email-project";

/**
 * What a marketer uploads into Veeva PromoMats by hand, built from the email.
 *
 * PromoMats does not take "an email". It takes documents — an Email Template,
 * a Template Fragment for the safety footer, one Email Fragment per block a
 * rep can choose — each with an HTML source file, an assets ZIP, its fields
 * (the "metadata": product, country, language, subject, sender, consent,
 * expiry…) and its relationships to approved PI, ISI and pieces. There is no
 * integration yet, so this is the package and a sheet of every value to type
 * in, plus a Vault Loader CSV for teams that load in bulk.
 *
 * Field API names are the ones Veeva documents for the Email Template type
 * (subject__v, from_address__v…); a customer's Vault can add or rename
 * fields, which the README says.
 */

export interface VeevaField {
  label: string;
  api: string;
  value: string;
  required: boolean;
}

/**
 * What each PromoMats field does once Vault CRM syncs the document. The
 * integration maps fields of the same name by default; the API names given
 * here are the ones Veeva documents.
 */
const IN_CRM: Record<string, string> = {
  file: "The email body reps send",
  assets__v: "Images, hosted by Vault",
  product__v: "Matched to the CRM product by its External ID",
  country__v: "Needs a Vault country abbreviation, or the sync fails",
  language__v: "Language of the email in the rep's library",
  expiration_date__v: "Expired in CRM on the next sync after this date",
  subject__v: "Subject line of the sent email (255 characters at most)",
  from_address__v: "From address of the sent email",
  from_name__v: "From name of the sent email",
  reply_to_address__v: "Where replies go; the From Address if blank",
  reply_to_name__v: "Name replies go to",
  check_consent__v: "check_consent__v: Yes, No or Default",
  email_template_type__v: "Blank means a standard template",
  restrict_fragments_by_product__v: "Reps only see fragments for the same product",
  crm_hidden__v: "hidden__v: hides it from the rep's library",
  key_message__v: "Key message recorded on the sent-email activity",
};

/** Where in PromoMats the value goes. */
const WHERE: Record<string, string> = { file: "Upload: choose file", assets__v: "Assets field" };
const whereFor = (api: string) => WHERE[api] ?? "Doc Info";

export interface VeevaDocument {
  /** Stable key for the relationships sheet. */
  key: string;
  name: string;
  number: string;
  type: "Email Template" | "Template Fragment" | "Email Fragment";
  file: string;
  assets?: string;
  fields: VeevaField[];
}

export interface VeevaRelationship {
  source: string;
  type: "Related PI" | "Related ISI" | "Related Pieces" | "Related Email Fragments" | "Related Template Fragments" | "Other Related Documents";
  target: string;
  targetNumber: string;
}

/** SwishX has no link to the customer's Vault, so it can't know a document's number there. */
const IN_VAULT = "Find it by name in your Vault";

const MONTHS: Record<string, string> = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
/** "14 Nov 2026" → "2026-11-14", the date format Vault Loader reads. */
const isoDate = (d: string | undefined, fallback: string) => {
  const m = d?.match(/^(\d{1,2}) (\w{3}) (\d{4})$/);
  return m && MONTHS[m[2]] ? `${m[3]}-${MONTHS[m[2]]}-${m[1].padStart(2, "0")}` : fallback;
};

/** The text after the stat, when the text leads with the same number. */
const bodyText = (b: EmailBlock) => (b.stat && b.text.startsWith(b.stat) ? b.text.slice(b.stat.length).trim() : b.text);

/**
 * Every outside link is tracked by document: Veeva's own example adds the
 * token as a query. It goes before any #, and after & when there's a query.
 */
const tracked = (url: string) => {
  const [page, hash] = url.split("#");
  return `${page}${page.includes("?") ? "&" : "?"}{{AppDocId}}${hash ? `#${hash}` : ""}`;
};

export function veevaPackage(p: EmailProject, values: Record<string, string>): EmailPackage {
  const brd = p.brandName.slice(0, 3).toUpperCase();
  const job = (n: number) => `US-${brd}-2611-${String(42 + n).padStart(4, "0")}`;
  const yearOn = "2027-11-02";
  const rules = (b: EmailBlock) => p.ruleFor(b.id);
  /* Fixed content is part of the template; what a rep may leave out becomes a fragment. */
  const fixed = p.isHQ ? p.included : p.included.filter((b) => rules(b).mandatory);
  const optional = p.isHQ ? [] : p.included.filter((b) => !rules(b).mandatory);
  const subjects = p.email.subjects.map((i) => p.subjects[i]).filter(Boolean);
  const subjectField =
    p.subjectChoice && subjects.length > 1 ? `{{customText[${subjects.join("|")}]}}` : p.subject;
  /* A document expires when the first claim fixed in it does. */
  const templateExpiry = fixed.map((b) => isoDate(b.expires, yearOn)).sort()[0] ?? yearOn;
  /* Veeva has no document picker, so a document the rep may leave out is a fragment of its own, after the blocks. */
  const fixedPieces = p.attachedPieces.filter((pc) => p.pieceMandatory(pc.id));
  const { optionalPieces } = p;
  const choices = optional.length + optionalPieces.length;
  const fragmentsToken = "{{insertEmailFragments}}";
  const pieceNumber = (pc: EmailPiece) => (pc.upload ? `New: upload ${pc.upload.name} and get it approved first` : IN_VAULT);
  /* {{PieceLink}} is the first related piece. Veeva links the rest by the document ID in the customer's Vault, which only they have. */
  const needs = packageNeeds(values);
  const vaultLink = (key: string, label: string) => {
    const id = needs.get({ key: `vault:${key}`, label: `Vault document ID: ${label}`, hint: "The number after doc_info/ in its Vault address" });
    return `{{$${id}}}`;
  };
  const webPage = (key: string, label: string) => tracked(needs.get({ key: `url:${key}`, label, hint: "https://" }));
  const pieceHref = (pc: EmailPiece) => (pc.id === fixedPieces[0]?.id ? "{{PieceLink}}" : vaultLink(pc.id, pc.title));

  const out = emailHtml(p, {
    image: (file) => file,
    subject: esc(p.subject),
    greeting: p.professional ? "Dear {{accTitle}} {{accLname}}," : "Hi {{accFname}},",
    note: "{{customText(255)}}",
    photo: "{{userPhoto}}",
    signoff: p.isHQ ? { name: esc(`The ${p.unbranded ? emailContent(p).heading : p.brandName} team`), detail: esc(p.sender.signoff[1]) } : { name: "{{userName}}", detail: "{{userEmailAddress}}" },
    safetyLink: (l) => (l === "pi" ? "{{PILink}}" : l === "isi" ? "{{ISILink}}" : vaultLink("guide", "Medication Guide")),
    unsubscribe: "{{unsubscribe_product_link}}",
    outside: tracked,
    blockLink: (b) => webPage(`block-${b.id}`, `Page for "${b.link}"`),
    piece: pieceHref,
    media: (m) => (m.kind === "doc" ? vaultLink(m.uid, m.title) : webPage(m.uid, `Video: ${m.title}`)),
    attaches: () => false,
    fragments: p.isHQ ? null : () => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${"{{insertEmailFragments}}"}</table>`,
    safetySlot: "{{emailTemplateFragment}}",
  });
  const hasImages = out.images.length > 0;

  const common = (expiry: string) => [
    { label: "Product", api: "product__v", value: p.brandName, required: true },
    { label: "Country", api: "country__v", value: "United States", required: true },
    { label: "Language", api: "language__v", value: "English", required: true },
    { label: "Expiration Date", api: "expiration_date__v", value: expiry, required: false },
  ];

  /* ── Documents ── */
  const template: VeevaDocument = {
    key: "template",
    name: `${p.brandName} ${p.purpose.label} Email Template`,
    number: job(0),
    type: "Email Template",
    file: "template/email-template.html",
    ...(hasImages ? { assets: "template/assets.zip" } : {}),
    fields: [
      ...common(templateExpiry),
      { label: "Subject", api: "subject__v", value: subjectField, required: true },
      { label: "From Address", api: "from_address__v", value: p.isHQ ? p.sender.address : "{{userEmailAddress}}", required: true },
      { label: "From Name", api: "from_name__v", value: p.isHQ ? `${p.brandName} team` : "{{userName}}", required: false },
      { label: "Reply To Address", api: "reply_to_address__v", value: p.isHQ ? p.sender.address : "{{userEmailAddress}}", required: false },
      { label: "Reply To Name", api: "reply_to_name__v", value: p.isHQ ? `${p.brandName} team` : "{{userName}}", required: false },
      { label: "Consent Check", api: "check_consent__v", value: "Yes", required: false },
      { label: "Email Template Type", api: "email_template_type__v", value: "", required: false },
      { label: "Restrict Fragments by Product", api: "restrict_fragments_by_product__v", value: "Yes", required: false },
      { label: "Hide from CRM Library", api: "crm_hidden__v", value: "No", required: false },
      { label: "Key Message", api: "key_message__v", value: "", required: false },
    ],
  };
  const footer: VeevaDocument | null = !out.safetyDocument
    ? null
    : {
        key: "isi-footer",
        name: `${p.brandName} ISI Footer (HCP email)`,
        number: job(1),
        type: "Template Fragment",
        file: "template-fragment/isi-footer.html",
        fields: common(yearOn),
      };
  const fragments: VeevaDocument[] = optional.map((b, i) => ({
    key: `fragment-${i + 1}`,
    name: `${p.brandName} Email Fragment: ${b.title}`,
    number: job(2 + i),
    type: "Email Fragment",
    file: `fragments/${String(i + 1).padStart(2, "0")}-${fileSlug(b.title)}.html`,
    fields: [...common(isoDate(b.expires, yearOn)), { label: "Key Message", api: "key_message__v", value: "", required: false }],
  }));
  const pieceFragments: VeevaDocument[] = optionalPieces.map((pc, i) => ({
    key: `document-${i + 1}`,
    name: `${p.brandName} Email Fragment, Document Link: ${pc.title}`,
    number: job(2 + optional.length + i),
    type: "Email Fragment",
    file: `fragments/${String(optional.length + i + 1).padStart(2, "0")}-document-${fileSlug(pc.title)}.html`,
    fields: [...common(yearOn), { label: "Key Message", api: "key_message__v", value: "", required: false }],
  }));
  const allFragments = [...fragments, ...pieceFragments];
  const documents = [template, ...(footer ? [footer] : []), ...allFragments];

  /* ── Relationships to what is already approved in PromoMats ── */
  const relationships: VeevaRelationship[] = [
    ...(p.unbranded
      ? []
      : ([
          { source: template.number, type: "Related PI", target: `${p.brandName} Prescribing Information`, targetNumber: IN_VAULT },
          { source: template.number, type: "Related ISI", target: `${p.brandName} Important Safety Information`, targetNumber: IN_VAULT },
        ] as VeevaRelationship[])),
    ...(footer ? [{ source: template.number, type: "Related Template Fragments" as const, target: footer.name, targetNumber: footer.number }] : []),
    ...fixedPieces.map((pc, i): VeevaRelationship => ({ source: template.number, type: i === 0 ? "Related Pieces" : "Other Related Documents", target: pc.title, targetNumber: pieceNumber(pc) })),
    ...pieceFragments.map((f, i): VeevaRelationship => ({ source: f.number, type: "Other Related Documents", target: optionalPieces[i].title, targetNumber: pieceNumber(optionalPieces[i]) })),
    ...allFragments.map((f): VeevaRelationship => ({ source: template.number, type: "Related Email Fragments", target: f.name, targetNumber: f.number })),
    ...allFragments.flatMap((f) => (p.unbranded ? [] : [{ source: f.number, type: "Related ISI" as const, target: `${p.brandName} Important Safety Information`, targetNumber: IN_VAULT }])),
  ];

  /* ── Sheets ── */
  const metadataSheet = csv([
    ["Document number", "Document name", "Veeva document type", "Field", "Field API name", "Value", "Required", "Where to set it", "What it does in Vault CRM"],
    ...documents.flatMap((d) => [
      [d.number, d.name, d.type, "Source file", "file", d.file, "Yes", whereFor("file"), IN_CRM.file],
      ...(d.assets ? [[d.number, d.name, d.type, "Assets", "assets__v", d.assets, "No", whereFor("assets__v"), IN_CRM.assets__v]] : []),
      ...d.fields.map((f) => [d.number, d.name, d.type, f.label, f.api, f.value || "(leave blank)", f.required ? "Yes" : "No", whereFor(f.api), IN_CRM[f.api] ?? ""]),
    ]),
  ]);
  const fieldCols = ["product__v", "country__v", "language__v", "expiration_date__v", "subject__v", "from_address__v", "from_name__v", "reply_to_address__v", "reply_to_name__v", "check_consent__v", "email_template_type__v", "restrict_fragments_by_product__v", "crm_hidden__v", "key_message__v"];
  /* external_id__v carries SwishX's number; Vault assigns its own document number. */
  const loaderDocuments = csv([
    ["file", "name__v", "type__v", "lifecycle__v", "external_id__v", ...fieldCols],
    ...documents.map((d) => [d.file, d.name, d.type, "Approved Email", d.number, ...fieldCols.map((api) => d.fields.find((x) => x.api === api)?.value ?? "")]),
  ]);
  /* Vault Loader creates custom relationship types only, so these are added by hand. */
  const relationshipSheet = csv([
    ["From document", "From document name", "Relationship", "To document", "To document name", "Add it in"],
    ...relationships.map((r) => [r.source, documents.find((d) => d.number === r.source)?.name ?? "", r.type, r.targetNumber, r.target, "The From document's Relationships panel"]),
  ]);
  const fragmentOf = (b: EmailBlock) => fragments[optional.indexOf(b)];
  const contentRules = csv([
    ["Block", "Lives in", "Veeva document", "Rep can leave it out", "Rep can add a note", "Claim", "Expires", "How Veeva enforces it"],
    ...p.included.map((b) => {
      const f = optional.includes(b) ? fragmentOf(b) : undefined;
      const r = rules(b);
      return [
        b.title,
        f ? "Email Fragment" : "Email Template",
        f ? f.number : template.number,
        f ? "Yes" : "No",
        r.editable && !f ? "Yes, up to 255 characters" : "No",
        b.claimId,
        f ? isoDate(b.expires, yearOn) : templateExpiry,
        [f ? "Listed in Related Email Fragments; rep picks it" : "Fixed in the template HTML", r.editable && !f ? "{{customText(255)}} in the block" : "Text locked"].join("; "),
      ];
    }),
    ["Fragments a rep can add", "Email Template", template.number, "", "", "", "", choices ? `${fragmentsToken}: any number, or none` : "No fragments: the email goes as approved"],
    ...p.attachedPieces.map((pc) => {
      const f = pieceFragments[optionalPieces.indexOf(pc)];
      return [`Document: ${pc.title}`, f ? "Email Fragment" : "Email Template", f ? f.number : template.number, f ? "Yes" : "No", "No", "", yearOn, f ? "Listed in Related Email Fragments; rep picks it" : "Linked in the template HTML"];
    }),
    ["Subject line", "Email Template", template.number, "", "", "", "", subjects.length > 1 && p.subjectChoice ? `Rep picks one of ${subjects.length}: {{customText[…]}} in Subject` : "Fixed subject"],
    ["Personal note", "Email Template", template.number, "", p.showNote ? "Yes, up to 255 characters" : "No", "", "", p.showNote ? "{{customText(255)}} under the greeting" : "None"],
    ["Consent", "Email Template", template.number, "", "", "", "", "Consent Check = Yes: consent is checked before every send"],
    ["Safety information", footer ? "Template Fragment" : "None", footer?.number ?? "", "No", "No", "", "", footer ? "{{emailTemplateFragment}}; cannot be removed" : "Unbranded: no ISI"],
  ]);
  const claimsSheet = csv([
    ["#", "Claim", "Block", "Text in the email", "Source", "Veeva document", "Expires"],
    ...p.included.map((b, i) => [String(i + 1), b.claimId, b.title, b.stat ? `${b.stat} ${bodyText(b)}` : b.text, b.source, optional.includes(b) ? fragmentOf(b).number : template.number, isoDate(b.expires, yearOn)]),
  ]);
  const linkSheet = csv([
    ["Where", "Label", "Goes to", "Tracking"],
    ...p.ctas.map((x) => [x.priority === "primary" ? "Main button" : "Button", x.label || p.ctaText, tracked(x.url), "{{AppDocId}}"]),
    ...p.backlinks.map((bl) => ["Link", bl.title, tracked(bl.url), "{{AppDocId}}"]),
    ...p.email.media.filter((m) => m.kind === "link").map((m) => ["Link", m.title, tracked(m.url ?? ""), "{{AppDocId}}"]),
    ...p.attachedPieces.map((pc) => ["Document", pc.title, pieceHref(pc), "Tracked by Vault"]),
    ...(p.unbranded ? [] : [["Header", "Prescribing Information", "{{PILink}}", "Tracked by Vault"], ["Header", "Important Safety Information", "{{ISILink}}", "Tracked by Vault"]]),
    ["Footer", "Unsubscribe", "{{unsubscribe_product_link}}", "Recorded as product opt-out"],
  ]);

  const inside: Array<[string, string]> = [
    [template.file, "Email Template source file"],
    ...(hasImages ? [["template/assets.zip", "Images for the template (add under the Assets field)"] as [string, string]] : []),
    ...(footer ? [[footer.file, "Template Fragment: the ISI footer"] as [string, string]] : []),
    ...fragments.map((f, i): [string, string] => [f.file, `Email Fragment: ${optional[i].title}`]),
    ...pieceFragments.map((f, i): [string, string] => [f.file, `Email Fragment: link to ${optionalPieces[i].title}`]),
    ["metadata-sheet.csv", "Every field value to enter, per document, and its Vault CRM field"],
    ["content-rules.csv", "What's locked, what a rep can pick, leave out or annotate"],
    ["claims-references.csv", "Every claim in the email, its source and where it sits"],
    ["relationships.csv", "Related PI, ISI, pieces and fragments, to add on each document"],
    ["vault-loader/documents.csv", "The same fields, as a Vault Loader CSV"],
    ["links.csv", "Every link and how it is tracked"],
    ["preview/preview.html", "The email with sample values, for reviewers"],
  ];
  const width = Math.max(...inside.map(([f]) => f.length)) + 3;
  const contentsList = inside.map(([f, what]) => `  ${f.padEnd(width)}${what}`).join("\n");
  const readme = `${p.brandName} · ${p.purpose.label} email — Veeva PromoMats package
Prepared by SwishX · ${job(0)} · ${new Date().toLocaleDateString("en-CA")}

WHAT'S INSIDE
${contentsList}

UPLOADING BY HAND (Vault PromoMats)
  1. Create > Upload. Choose ${template.file}; set the document type to Email Template.
  2. Fill the fields from metadata-sheet.csv. Product, Country, Language, Subject and From Address are required.
  3. ${hasImages ? "Under Assets, upload template/assets.zip." : "Leave Assets empty: this email has no images."}
${footer ? "  4. Upload the ISI footer as a Template Fragment with the same Product, Country and Language.\n" : ""}  ${footer ? "5" : "4"}. Upload each file in fragments/ as an Email Fragment: one product each, with its Expiration Date.
  ${footer ? "6" : "5"}. Add the relationships in relationships.csv: Related PI, Related ISI, Related Pieces,
     Related Email Fragments and Related Template Fragments (the ISI footer). The PI, ISI and pieces must already be approved in PromoMats.
  ${footer ? "7" : "6"}. Start your MLR review workflow. After approval, move the documents to Staged to test-send, then Approved.

BULK LOADING (Vault Loader)
  Upload the files to file staging, then load vault-loader/documents.csv as Documents > Create.
  Product, Country and Language are object references: Loader may need their Vault record IDs in place of names.
  Vault Loader creates custom relationship types only, so add the relationships by hand afterwards.

${needs.missing().length ? `FILL IN BEFORE UPLOADING
  These were left blank in SwishX. Search the HTML for each marker and replace it.
${needs.missing().map((n) => `  • ${marker(n)}`).join("\n")}

` : ""}NOTES
  • Field API names are Veeva's standard ones for Approved Email. Your Vault may add or rename fields: check with your Vault admin.
    Veeva's 18R1 notes spell one restrict_fargments_by_product__v; use whichever your Vault shows.
  • The PromoMats product needs an External ID matching the Vault CRM product, or the email won't sync.
  • The Country needs a Vault country abbreviation, or the sync to Vault CRM fails.
  • Every linked document (PI, ISI, pieces, fragments) must be Approved, or sends fail.
  • Tokens in the HTML are Veeva Approved Email tokens; Vault and CRM fill them when a rep sends.
  • ${job(0)} and the other US-${brd}-… numbers are SwishX's (external_id__v). Vault assigns its own document numbers on upload.
`;

  const preview = emailHtml(p, previewDialect(p, recipientFor(p).greeting));
  const textProblems = [
    ...(out.html.length > 131072 ? [`The email is ${out.html.length.toLocaleString("en-GB")} characters. Veeva takes up to 131,072.`] : []),
    ...(subjectField.length > 255 ? ["The subject lines are over 255 characters together, Veeva's limit. Leave one out."] : []),
    ...(p.subjectChoice && subjects.some((x) => /["|]/.test(x)) ? ['A subject line has " or | in it, which Veeva can\'t use in a choice. Change it in the Email Plan.'] : []),
  ];

  return {
    id: "veeva",
    title: "Package for Veeva PromoMats",
    detail: "Upload it in PromoMats, where MLR review happens.",
    fileName: `${job(0)}_${fileSlug(p.brandName)}-${fileSlug(p.purpose.label)}_veeva-package.zip`,
    sheet: { label: "Download Metadata Only (.csv)", fileName: `${job(0)}_metadata-sheet.csv`, text: metadataSheet },
    contents: [
      { kind: "html", label: "Email Template", detail: `${template.number} · HTML with Veeva tokens` },
      ...(footer ? [{ kind: "html" as const, label: "ISI Footer", detail: `${footer.number} · Template Fragment` }] : []),
      ...(allFragments.length ? [{ kind: "html" as const, label: `${allFragments.length} Email ${allFragments.length === 1 ? "Fragment" : "Fragments"}`, detail: "The blocks and documents a rep can choose" }] : []),
      ...(hasImages ? [{ kind: "images" as const, label: `${out.images.length} ${out.images.length === 1 ? "Image" : "Images"}`, detail: "assets.zip, for the Assets field" }] : []),
      { kind: "sheet", label: "Metadata", detail: `${documents.reduce((n, d) => n + d.fields.length, 0)} fields, ${relationships.length} relationships, content rules, claims, links` },
    ],
    steps: [
      "In PromoMats, upload the template HTML as an Email Template.",
      `Fill its fields from the metadata sheet${hasImages ? ", and add assets.zip under Assets" : ""}.`,
      ...(footer ? ["Upload the ISI footer as a Template Fragment."] : []),
      ...(allFragments.length ? ["Upload each fragment as an Email Fragment, one product each."] : []),
      "Add the relationships in relationships.csv.",
      "Start MLR review. Once approved, reps see it after the next CRM sync.",
    ],
    needs: needs.list(),
    problems: textProblems,
    async zip() {
      const files = await Promise.all(out.images.map(async (x) => ({ path: x.file, data: await x.load() })));
      const entries: ZipEntry[] = [
        { path: "README.txt", data: readme },
        { path: template.file, data: out.html },
        ...(files.length ? [{ path: "template/assets.zip", data: await zipBytes(files) }] : []),
        ...(footer && out.safetyDocument ? [{ path: footer.file, data: out.safetyDocument }] : []),
        ...fragments.map((f, i) => ({ path: f.file, data: out.fragments[i].html })),
        ...pieceFragments.map((f, i) => ({ path: f.file, data: out.pieceFragments[i].html })),
        { path: "metadata-sheet.csv", data: metadataSheet },
        { path: "content-rules.csv", data: contentRules },
        { path: "claims-references.csv", data: claimsSheet },
        { path: "relationships.csv", data: relationshipSheet },
        { path: "vault-loader/documents.csv", data: loaderDocuments },
        { path: "links.csv", data: linkSheet },
        ...(await previewFiles(p, preview.html, files)),
      ];
      return makeZip(entries);
    },
  };
}
