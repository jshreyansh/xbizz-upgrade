import { csv } from "@/lib/csv";
import { makeZip, zipBytes, type ZipEntry } from "@/lib/zip";
import { recipientFor } from "@/features/workspace/email-canvas";
import { emailContent } from "@/features/workspace/email-content";
import { emailHtml, esc, fileSlug, marker, packageNeeds, previewDialect } from "@/features/workspace/email-html";
import { sentAsAttachment } from "@/features/workspace/email-options";
import { previewFiles, type EmailPackage } from "@/features/workspace/email-package";
import { fetchBytes, samplePdf, thumbnail } from "@/features/workspace/email-package-files";
import type { EmailProject } from "@/features/workspace/email-project";

/* Salesforce's limits: each attachment, and all of them for the email to send. */
const ATTACHMENT_MAX = 2.97 * 1024 * 1024;
const ATTACHMENTS_MAX = 6 * 1024 * 1024;

/**
 * An email template for Salesforce Life Sciences Cloud.
 *
 * Salesforce takes one ZIP, uploaded by an administrator: index.html,
 * thumbnail.jpg, fragments/ and attachments/. That ZIP is inside this
 * download, beside what isn't uploaded with it: the setup sheet, the images
 * to host, and a preview. Markup is from Salesforce's "Supported Content in
 * Email Templates" and "Supported Attributes in Email Templates", read on
 * 2026-12-15. It hasn't been tried in a live org.
 */
export function salesforcePackage(p: EmailProject, values: Record<string, string>): EmailPackage {
  const content = emailContent(p);
  const needs = packageNeeds(values);
  const page = (key: string, label: string) => needs.get({ key: `url:${key}`, label, hint: "https://" });
  const subjects = p.email.subjects.map((i) => p.subjects[i]).filter(Boolean);
  const picksSubject = p.subjectChoice && subjects.length > 1;

  const out = emailHtml(p, {
    image: (file) => `${page("images", "Web folder for the images").replace(/\/$/, "")}/${file}`,
    /* Salesforce's own way to offer approved subjects. The heading follows the one the sender picks. */
    subject: picksSubject ? `<span class="LSC_DropDownInput" subject>${subjects.map((x, i) => `<span${i === 0 ? " default" : ""}>${esc(x)}</span>`).join("")}</span>` : esc(p.subject),
    greeting: p.professional ? "Dear {{recipient.salutation}} {{recipient.lastname}}," : "Hi {{recipient.firstname}},",
    note: '<div class="LSC_RichTextInput"></div>',
    photo: '{{#sender.useradditionalinfo.userpictureurl}}<img src="{{{sender.useradditionalinfo.userpictureurl}}}" alt="" height="48" width="48" />{{/sender.useradditionalinfo.userpictureurl}}',
    signoff: p.isHQ ? { name: esc(`The ${p.unbranded ? content.heading : p.brandName} team`), detail: esc(p.sender.signoff[1]) } : { name: "{{sender.name}}", detail: "{{sender.title}} &middot; {{sender.email}}" },
    safetyLink: (l) => (l === "pi" ? page("pi", "Prescribing Information") : l === "isi" ? page("isi", "Important Safety Information") : page("guide", "Medication Guide")),
    unsubscribe: page("unsubscribe", "Unsubscribe page"),
    outside: (url) => url,
    blockLink: (b) => page(`block-${b.id}`, `Page for "${b.link}"`),
    piece: (pc) => page(pc.id, pc.title),
    media: (m) => page(m.uid, m.title),
    attaches: sentAsAttachment,
    fragments: p.isHQ ? null : (count) => `<table class="LSC_EmailFragments" min="0" max="${count}" width="100%" cellpadding="0" cellspacing="0" border="0"></table>`,
    safetySlot: null,
  });

  /* The file name becomes the record's name in Salesforce, under 80 characters. */
  const fragments = [...out.fragments, ...out.pieceFragments].map((f, i) => ({ ...f, path: `fragments/${String(i + 1).padStart(2, "0")}-${fileSlug(f.title).slice(0, 60)}.html` }));
  const attachments = p.attachedPieces.filter(sentAsAttachment).map((pc) => {
    const name = (pc.upload?.name ?? `${pc.title}.pdf`).replace(/[;/\\]/g, "-");
    return { piece: pc, mandatory: p.pieceMandatory(pc.id), path: `attachments/${p.pieceMandatory(pc.id) ? "required__" : ""}${name}` };
  });
  const sizes = attachments.map((a) => a.piece.upload?.size ?? 0);
  const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;
  const problems = [
    ...attachments.filter((_, i) => sizes[i] > ATTACHMENT_MAX).map((a) => `${a.piece.upload!.name} is ${mb(a.piece.upload!.size)}. Salesforce takes attachments under 2.97 MB each.`),
    ...(sizes.reduce((a, b) => a + b, 0) > ATTACHMENTS_MAX ? ["The attachments are over 6 MB together, Salesforce's limit for one email."] : []),
  ];

  const name = `${p.brandName} ${p.purpose.label}`;
  const base = `${content.jobCode}_${fileSlug(p.brandName)}-${fileSlug(p.purpose.label)}`;
  const uploadName = `${base}_upload-to-salesforce.zip`;
  const ends = p.included.map((b) => b.expires).filter((x): x is string => !!x).sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
  const setupSheet = csv([
    ["Setting in Salesforce", "Value", "Note"],
    ["Template name", name, ""],
    ["Subject", p.subject, picksSubject ? `Reps choose from ${subjects.length} approved subjects, which are in index.html` : "Keep it locked: reps send the approved subject"],
    ["Can users edit the subject", "No", "Approved subjects still appear when this is off"],
    ["Start date", "", "The day your MLR approval takes effect"],
    ["End date", ends ?? "", ends ? "The first claim's approval ends on this day" : "The day your MLR approval ends"],
    ["Product", p.unbranded ? "None: unbranded" : p.brandName, "Must match the product in your org"],
    ["Language", "English", ""],
    ["Country", "United States", ""],
    ["Sender", p.isHQ ? p.sender.address : "The signed-in user", ""],
    ["Reply-to", p.isHQ ? p.sender.address : "The signed-in user", ""],
    ["Topics, territories, communication subscription", "", "Set by your administrator"],
    ["Ignore opt-out preferences", "Off", "So doctors who opted out aren't emailed"],
    ["Job code", content.jobCode, "Printed in the email's footer"],
  ]);
  const missing = needs.missing();
  const readme = `${name} email: Salesforce Life Sciences Cloud package
Prepared by SwishX · ${content.jobCode} · ${new Date().toLocaleDateString("en-CA")}

Salesforce has no MLR step for email templates. Finish your MLR review before uploading.

WHAT'S INSIDE
  ${uploadName}
      The email template. This is the one file you upload. It holds index.html, thumbnail.jpg${fragments.length ? ", fragments/" : ""}${attachments.length ? ", attachments/" : ""}.
  setup-sheet.csv     Values to enter on the template in Salesforce
${out.images.length ? "  images-to-host/     The email's images, for your web folder\n" : ""}  preview/            The email with sample values. Open preview.html

STEPS (for a Salesforce administrator)
${out.images.length ? "  1. Put the files in images-to-host/ in the web folder named in SwishX. Salesforce documents no place for images in the ZIP.\n" : ""}  ${out.images.length ? 2 : 1}. Create an email template in Life Sciences Cloud and upload ${uploadName}.
  ${out.images.length ? 3 : 2}. Fill in its settings from setup-sheet.csv.
  ${out.images.length ? 4 : 3}. Send a test to yourself, then activate it.

${missing.length ? `FILL IN BEFORE UPLOADING
  These were left blank in SwishX. Add them in Share and download again, or replace each marker in the HTML.
${missing.map((n) => `  • ${marker(n)}`).join("\n")}

` : ""}NOTES
  • Always upload the whole ZIP. Uploading a version without fragments/ deletes the earlier fragments.
  • An attachment whose name starts with required__ always goes. Reps can remove the others.
  • Salesforce documents no limit on the personal note's length.
  • Library documents are sample PDFs in this prototype. Uploaded documents are the real files.
`;

  return {
    id: "sfdc",
    title: "Package for Salesforce Life Sciences Cloud",
    detail: "Finish MLR review first, then an administrator uploads it.",
    fileName: `${base}_salesforce-package.zip`,
    sheet: { label: "Download Setup Sheet Only (.csv)", fileName: `${base}_salesforce-setup-sheet.csv`, text: setupSheet },
    contents: [
      { kind: "html", label: "Email Template", detail: "The ZIP to upload, with the email and its thumbnail" },
      ...(fragments.length ? [{ kind: "html" as const, label: `${fragments.length} ${fragments.length === 1 ? "Fragment" : "Fragments"}`, detail: "The blocks a rep can choose" }] : []),
      ...(attachments.length ? [{ kind: "files" as const, label: `${attachments.length} ${attachments.length === 1 ? "Attachment" : "Attachments"}`, detail: `${attachments.filter((a) => a.mandatory).length} always sent` }] : []),
      ...(out.images.length ? [{ kind: "images" as const, label: `${out.images.length} ${out.images.length === 1 ? "Image" : "Images"}`, detail: "To host on the web" }] : []),
      { kind: "sheet", label: "Setup Sheet", detail: "Name, subject, dates and sender to enter in Salesforce" },
    ],
    steps: [
      "Finish MLR review. Salesforce has no MLR step for email templates.",
      ...(out.images.length ? ["Put the images in your web folder."] : []),
      "An administrator uploads the template ZIP in Life Sciences Cloud.",
      "They fill in its settings from the setup sheet, send a test and activate it.",
    ],
    needs: needs.list(),
    problems,
    async zip() {
      const images = await Promise.all(out.images.map(async (x) => ({ path: x.file, data: await x.load() })));
      const upload: ZipEntry[] = [
        { path: "index.html", data: out.html },
        { path: "thumbnail.jpg", data: await thumbnail({ heading: content.heading, subject: p.subject, hero: content.hero?.src ?? null }) },
        ...fragments.map((f) => ({ path: f.path, data: f.html })),
        ...(await Promise.all(attachments.map(async (a) => ({ path: a.path, data: a.piece.upload ? await fetchBytes(a.piece.upload.url) : samplePdf(a.piece.title) })))),
      ];
      return makeZip([
        { path: "README.txt", data: readme },
        { path: uploadName, data: await zipBytes(upload) },
        { path: "setup-sheet.csv", data: setupSheet },
        ...images.map((x) => ({ path: `images-to-host/${x.path}`, data: x.data })),
        ...(await previewFiles(p, emailHtml(p, previewDialect(p, recipientFor(p).greeting)).html, images)),
      ]);
    },
  };
}
