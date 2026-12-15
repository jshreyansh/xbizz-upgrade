"use client";

import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { useEmailPlatforms } from "@/features/settings/settings-store";
import { useBrandName } from "@/features/workspace/brand-catalogue";
import { DOSSIERS } from "@/features/workspace/brand-modal-data";
import { brandAdFacts } from "@/features/workspace/ad-options";
import { conditionPhrase } from "@/features/workspace/ad-subject";
import { useProjectIndication } from "@/features/workspace/indication-rows";
import { useEmailStore } from "@/features/workspace/email-store";
import { diseaseClaims } from "@/features/therapy-library/disease-extras";
import { useTherapyLibraryStore } from "@/features/therapy-library/therapy-library-store";
import { approvalEnded, approvedLinks, blockRule, ctaLink, diseaseBlocks, emailBlocks, emailLinks, emailTemplates, isProfessional, libraryPieces, platformRules, purposeDef, senderInfo, sourceBlocks, uploadedPiece, type EmailBlockRule } from "@/features/workspace/email-options";

/** The parts of an email, top to bottom. Inserted images and links are "m:" + their id. */
export type EmailZone =
  | "header"
  | "header:logo"
  | "header:links"
  | "header:image"
  | "header:heading"
  | "greeting"
  | "note"
  | "opening"
  | "blocks"
  | "piece"
  | "cta"
  | "signoff"
  | "isi"
  | "footer";
export type ZoneType = "lock" | "auto" | "choose" | "type";

export const ZONE_NAME: Record<EmailZone, string> = {
  header: "Header",
  "header:logo": "Logo and Brand Mark",
  "header:links": "Safety Links (PI / ISI)",
  "header:image": "Hero Image",
  "header:heading": "Subject Heading",
  greeting: "Greeting",
  note: "Personal Note",
  opening: "Opening and Indication",
  blocks: "Content Blocks",
  piece: "Attached Documents",
  cta: "Call to Action",
  signoff: "Sign-Off and Signature",
  isi: "Important Safety Information",
  footer: "Footer and Compliance",
};

export const ZONE_TYPE_LABEL: Record<ZoneType, string> = { lock: "Locked", auto: "Filled in", choose: "Sender chooses", type: "Sender types" };

/**
 * The email as the start step, the plan and the editor left it, with
 * everything derived from those answers worked out once.
 */
export function useEmailProject() {
  const dossierId = useWorkspaceStore((s) => s.sourcePayload.dossierId) ?? "";
  const projectName = useWorkspaceStore((s) => s.projectName);
  const brandName = useBrandName(dossierId) || "Onkavia";
  const brandId = DOSSIERS[dossierId]?.brandId ?? dossierId;
  const indication = useProjectIndication();
  const lead = indication.only ?? indication.picked[0] ?? indication.options[0];
  const email = useEmailStore();
  /* Started from a disease, not a product: nothing in the email may name or imply one. */
  const aboutDisease = !!email.therapy;
  /* "Lung Cancer +1" reads as its first disease in a sentence. */
  const diseaseName = email.therapy?.replace(/ \+\d+$/, "");
  const diseaseDossiers = useTherapyLibraryStore((s) => s.dossiers);
  const condition = diseaseName ? conditionPhrase(diseaseName) : (lead?.condition ?? "the indication");
  const purpose = purposeDef(email.purpose, aboutDisease);
  const audience = email.audience;
  const professional = isProfessional(audience);
  const unbranded = aboutDisease || !!purpose.unbranded;
  const sender = senderInfo(email.sender, audience);
  const isHQ = email.sender === "hq";
  /* What the platforms chosen in Settings allow. Until one is chosen, or when only a file goes out, there is nothing a sender can be offered. */
  const platforms = platformRules(useEmailPlatforms());
  const fixed = isHQ || platforms.unset || platforms.fileOnly;
  const textOnly = email.kind === "text";
  const library = libraryPieces(brandName, audience);
  const pieces = library.filter((p) => p.linkable);
  const startPiece = unbranded ? undefined : pieces.find((p) => p.id === email.startPiece);
  /* The pieces the user attached from approved materials or startPiece. */
  const approvedAttached = unbranded
    ? []
    : pieces.filter((p) => email.attached.includes(p.id) || p.id === email.startPiece).sort((a, b) => Number(b.id === startPiece?.id) - Number(a.id === startPiece?.id));
  /* Then the marketer's own documents. MLR hasn't seen those, so no claim is drafted from them. */
  const attachedPieces = [...approvedAttached, ...email.uploads.map(uploadedPiece)];
  const ownDossiers = dossierId.split(",").flatMap((id) => diseaseDossiers.filter((d) => d.id === id || d.diseaseId === id));
  const citedClaims = ownDossiers.flatMap(diseaseClaims);
  /* The dossier's blocks, then approved blocks from attached materials, one per file the user added, and custom blocks from chat. */
  const blocks = [
    ...(aboutDisease
      ? diseaseBlocks(citedClaims.length ? citedClaims : diseaseClaims({ id: dossierId, disease: diseaseName ?? brandName, status: "ready" }))
      : emailBlocks(brandId, brandName, email.sender, audience, condition, email.purpose)
    ).map((b) => ({ ...b, group: "dossier" as const })),
    ...sourceBlocks(approvedAttached, email.files),
    ...(email.extraBlocks || []),
  ].map((b) => (email.blockFixes[b.id] ? { ...b, ...email.blockFixes[b.id] } : b));
  /* A block whose approval has ended can't be in the email, ticked or not. */
  const ticked = blocks.filter((b) => !email.offBlocks.includes(b.id) && !approvalEnded(b.expires));
  const ruleFor = (id: string) => blockRule(email.blockRules[id], id === ticked[0]?.id, fixed);
  /* Mandatory blocks are fixed in the template and Optional ones follow them, on every platform. */
  const included = [...ticked.filter((b) => ruleFor(b.id).mandatory), ...ticked.filter((b) => !ruleFor(b.id).mandatory)];
  const optionalBlocks = included.filter((b) => !ruleFor(b.id).mandatory);
  /* The first document goes with the email and the rest can be left out, like the blocks, until the marketer says otherwise. */
  const pieceMandatory = (id: string) => fixed || !email.repEdit.piece || (email.pieceRules[id] ?? id === attachedPieces[0]?.id);
  const optionalPieces = attachedPieces.filter((x) => !pieceMandatory(x.id));
  /** Sets every block at once: all fixed, or all but the lead left to the sender. */
  const rulesForAll = (choose: boolean): Record<string, EmailBlockRule> =>
    Object.fromEntries(
      blocks.map((b) => {
        const mandatory = !choose || (ticked.length > 1 && b.id === ticked[0].id);
        return [b.id, { mandatory, editable: mandatory && ruleFor(b.id).editable }];
      })
    );
  /* Text only has no header image or banner, which leaves the letter layouts. */
  const templates = emailTemplates(brandName, audience, condition, unbranded).filter((t) => !textOnly || t.header === "letter");
  /* Nothing chosen yet: SwishX's first layout. */
  const template = templates.find((t) => t.id === email.template) ?? templates[0];
  const showNote = !fixed && email.repEdit.note;
  const subjectChoice = !fixed && email.subjectMode === "choice";
  const links = approvedLinks(brandName, unbranded ? "Consumer" : audience, condition);
  const ctas = email.ctas?.length
    ? email.ctas
    : [{ id: "cta-primary", label: email.ctaText.trim() || purpose.cta, url: email.ctaUrl, priority: "primary" as const, blockId: null }];
  const primaryCta = ctas.find((c) => c.priority === "primary") || ctas[0];
  const secondaryCtas = ctas.filter((c) => c.id !== primaryCta.id);
  const backlinks = email.backlinks || [];

  /* What the primary button says: the marketer's words, or the purpose's own. */
  const ctaText = primaryCta?.label.trim() || email.ctaText.trim() || purpose.cta;
  const ctaUrl = primaryCta?.url.trim() || email.ctaUrl.trim();
  const cta = ctaLink(ctaText, ctaUrl, "primary");
  const allLinks = emailLinks(cta, email.media, attachedPieces, audience, unbranded, secondaryCtas, backlinks);
  const subjects = [...purpose.subjects(brandName, condition), ...email.extraSubjects];

  const zoneType = (id: string): ZoneType => {
    if (id === "greeting" || id === "footer") return "auto";
    if (id === "signoff") return isHQ ? "lock" : "auto";
    if (id === "note") return "type";
    if (id === "blocks") return optionalBlocks.length ? "choose" : "lock";
    if (id === "piece") return optionalPieces.length ? "choose" : "lock";
    return "lock";
  };

  /* The parts this email has, in order. */
  const zones: string[] = [
    "header",
    "greeting",
    ...(showNote ? ["note"] : []),
    "opening",
    "blocks",
    ...email.media.map((m) => `m:${m.uid}`),
    ...(attachedPieces.length ? ["piece"] : []),
    "cta",
    "signoff",
    ...(unbranded ? [] : ["isi"]),
    "footer",
  ];

  return {
    email,
    brandName,
    brandId,
    condition,
    wording: unbranded ? undefined : lead?.wording,
    boxedWarning: !unbranded && brandAdFacts(brandId).boxedWarning,
    purpose,
    audience,
    professional,
    unbranded,
    sender,
    isHQ,
    /** What the chosen sending platforms allow. */
    platforms,
    /** Sent exactly as approved: by head office, or because no chosen platform lets a sender change anything. */
    fixed,
    /** No images anywhere in the email. */
    textOnly,
    /** The sender picks from several approved subject lines. */
    subjectChoice,
    pieceMandatory,
    optionalPieces,
    blocks,
    included,
    /** What the sender can do with a block, and the blocks they can leave out. */
    ruleFor,
    optionalBlocks,
    rulesForAll,
    /** Every library piece for this audience, linkable or not, for the picker. */
    library,
    pieces,
    startPiece,
    attachedPieces,
    templates,
    template,
    showNote,
    cta,
    ctaText,
    ctas,
    primaryCta,
    secondaryCtas,
    backlinks,
    /** The audience's approved pages, for the button and the link picker. */
    approved: links,
    links: allLinks,
    subjects,
    subject: subjects[email.subjects[0] ?? 0],
    zoneType,
    zones,
    title: projectName || `${unbranded ? condition[0].toUpperCase() + condition.slice(1) : brandName} · ${purpose.label} Email`,
    /** Every claim the email shows: its blocks and anything inserted with a claim on it. */
    claimIds: [...new Set([...included.filter((b) => !b.newClaim).map((b) => b.claimId), ...email.media.flatMap((m) => m.claims)])],
  };
}

export type EmailProject = ReturnType<typeof useEmailProject>;
