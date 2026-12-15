"use client";

import { create } from "zustand";
import type { UploadedDoc } from "@/features/workspace/research-sources-section";
import {
  DEFAULT_EMAIL_STYLES,
  isPersonalSender,
  purposesFor,
  sendersFor,
  type EmailAudience,
  type EmailBacklinkItem,
  type EmailBlock,
  type EmailBlockFix,
  type EmailBlockRule,
  type EmailCtaItem,
  type EmailKind,
  type EmailMedia,
  type EmailPurpose,
  type EmailRepEdit,
  type EmailSender,
  type EmailTypographyStyles,
  type EmailUpload,
} from "@/features/workspace/email-options";

export interface EmailPackshot {
  id: string;
  name: string;
  url: string;
  note?: string;
  variation?: string;
}

export interface EmailReference {
  id: string;
  name: string;
  note?: string;
  previewUrl?: string;
  kind: "image" | "video";
}

interface EmailState {
  audience: EmailAudience;
  sender: EmailSender;
  purpose: EmailPurpose;
  /** The approved piece the email is built from, if any. Its claims lead and it is attached. */
  startPiece: string | null;
  /** The disease or therapy area, when the email is unbranded and grounded in a therapy. */
  therapy: string | null;
  /** One of the brand's approved email shells, or null when SwishX designs it. */
  template: string | null;
  /** Product and device shots, placed in the email by SwishX. */
  packshots: EmailPackshot[];
  /** The look the user is after, or their own assets to use, each with a note. Grounds no claims. */
  references: EmailReference[];
  /** Files the user added as sources, each with what it is for. */
  files: UploadedDoc[];
  /** Active typography and layout styles controllable via editor toolbar */
  styles: EmailTypographyStyles;
  /** Subject lines the marketer wrote, after SwishX's own. */
  extraSubjects: string[];
  /** Content blocks drafted by user via SwishX chat assistant. */
  extraBlocks: EmailBlock[];
  /** Planned images the marketer left out. */
  offImages: string[];
  /** Indexes into the purpose's subject lines. One unless senders pick from options. */
  subjects: number[];
  subjectMode: "one" | "choice";
  /** Blocks left out of the set. Everything else is in it. */
  offBlocks: string[];
  repEdit: EmailRepEdit;
  /** Text only or rich. Null until the marketer picks: it sets the cost. */
  kind: EmailKind | null;
  /** Documents the marketer marked: true is Mandatory, false is Optional. One left alone follows the default. */
  pieceRules: Record<string, boolean>;
  /** What the marketer set for each block. One left alone follows the defaults in blockRule. */
  blockRules: Record<string, EmailBlockRule>;
  /** Approved pieces the sender can attach. */
  attached: string[];
  /** The marketer's own documents, sent beside the approved ones and reviewed by MLR. */
  uploads: EmailUpload[];
  /** Blocks whose approval had ended, as fixed in chat: renewed, or given another claim. */
  blockFixes: Record<string, EmailBlockFix>;
  /** Addresses and document IDs the packages need and only the customer has, added in Share. */
  packageLinks: Record<string, string>;
  media: EmailMedia[];
  /** What the button says; empty means the purpose's own wording. */
  ctaText: string;
  /** The page the button opens, as the marketer gives it. */
  ctaUrl: string;
  /** Multiple CTAs with primary / secondary priorities and optional block attachments */
  ctas: EmailCtaItem[];
  /** Custom resource backlinks with context and destination URLs */
  backlinks: EmailBacklinkItem[];
  setAbout: (patch: Partial<Pick<EmailState, "audience" | "sender" | "purpose" | "therapy">>) => void;
  set: (patch: Partial<Omit<EmailState, "set" | "setAbout" | "setAttached" | "start">>) => void;
  /** Attach these approved pieces. Leaving out the one the email was built from lets go of it too. */
  setAttached: (ids: string[]) => void;
  /** A fresh email, from the start step's answers. */
  start: (about: { audience: EmailAudience; sender: EmailSender; purpose: EmailPurpose; startPiece: string | null; attached: string[]; media: EmailMedia[]; therapy?: string | null }) => void;
}

/** Who can send to this audience, and what they can send, kept consistent with each other. */
function fit(audience: EmailAudience, sender: EmailSender, purpose: EmailPurpose, therapy: string | null) {
  const s = sendersFor(audience).includes(sender) ? sender : sendersFor(audience)[0];
  const purposes = purposesFor(s, audience, !!therapy);
  const p = purposes.includes(purpose) ? purpose : purposes[0];
  return { audience, sender: s, purpose: p };
}

const editsFor = (sender: EmailSender): EmailRepEdit => ({
  note: isPersonalSender(sender),
  piece: isPersonalSender(sender),
});

/** A new email has one button with no page yet. SwishX never fills in a link: the marketer pastes each one. */
const MAIN_BUTTON: EmailCtaItem = { id: "cta-primary", label: "", url: "", priority: "primary", blockId: null };

/**
 * The email being made, as a store rather than screen state — the plan and the
 * editor are two screens working on one email, and what the plan settles has
 * to be what the editor opens on.
 *
 * Not persisted, like the rest of the workspace's mocks.
 */
export const useEmailStore = create<EmailState>((set) => ({
  audience: "HCP",
  sender: "rep",
  purpose: "followup",
  styles: DEFAULT_EMAIL_STYLES,
  startPiece: null,
  therapy: null,
  template: null,
  packshots: [],
  references: [],
  files: [],
  extraSubjects: [],
  extraBlocks: [],
  offImages: [],
  subjects: [0],
  subjectMode: "one",
  offBlocks: [],
  repEdit: editsFor("rep"),
  kind: null,
  uploads: [],
  blockFixes: {},
  packageLinks: {},
  pieceRules: {},
  blockRules: {},
  attached: [],
  media: [],
  ctaText: "",
  ctaUrl: "",
  ctas: [MAIN_BUTTON],
  backlinks: [],
  setAbout: (patch) =>
    set((state) => {
      const next = { ...state, ...patch };
      const fitted = fit(next.audience, next.sender, next.purpose, next.therapy);
      /* A new sender starts with that sender's usual freedoms. */
      const repEdit = fitted.sender !== state.sender ? editsFor(fitted.sender) : state.repEdit;
      /* A new audience has its own pieces and blocks. */
      const reset = fitted.audience !== state.audience ? { attached: [], offBlocks: [], startPiece: null, template: null, blockFixes: {}, pieceRules: {} } : {};
      return { ...next, ...fitted, ...reset, repEdit, subjects: [0] };
    }),
  set: (patch) =>
    set((state) => {
      let nextCtas = patch.ctas ?? state.ctas;
      let nextCtaText = patch.ctaText ?? state.ctaText;
      let nextCtaUrl = patch.ctaUrl ?? state.ctaUrl;

      // If ctaText or ctaUrl is directly patched, sync primary CTA in ctas array
      if (patch.ctaText !== undefined || patch.ctaUrl !== undefined) {
        nextCtas = nextCtas.map((c) =>
          c.priority === "primary"
            ? { ...c, label: nextCtaText, url: nextCtaUrl }
            : c
        );
      } else if (patch.ctas !== undefined && patch.ctas.length > 0) {
        // If ctas is directly patched, sync primary CTA values to ctaText and ctaUrl
        const prim = patch.ctas.find((c) => c.priority === "primary") || patch.ctas[0];
        if (prim) {
          nextCtaText = prim.label;
          nextCtaUrl = prim.url;
        }
      }

      return {
        ...patch,
        ctas: nextCtas,
        ctaText: nextCtaText,
        ctaUrl: nextCtaUrl,
      };
    }),
  setAttached: (ids) => set((state) => ({ attached: ids, startPiece: state.startPiece && ids.includes(state.startPiece) ? state.startPiece : null })),
  start: (about) => {
    const fitted = fit(about.audience, about.sender, about.purpose, about.therapy ?? null);
    set({
      ...about,
      ...fitted,
      therapy: about.therapy ?? null,
      subjects: [0],
      subjectMode: "one",
      offBlocks: [],
      repEdit: editsFor(fitted.sender),
      kind: null,
      uploads: [],
      blockFixes: {},
      packageLinks: {},
      pieceRules: {},
      blockRules: {},
      styles: DEFAULT_EMAIL_STYLES,
      template: null,
      packshots: [],
      references: [],
      files: [],
      extraSubjects: [],
      extraBlocks: [],
      offImages: [],
      ctaText: "",
      ctaUrl: "",
      ctas: [MAIN_BUTTON],
      backlinks: [],
    });
  },
}));
