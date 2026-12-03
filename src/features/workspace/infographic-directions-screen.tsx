"use client";

import { useIsDemoWorkspace } from "@/features/settings/settings-store";
import { ProjectMenu, ProjectTitle } from "@/features/workspace/project-title";
import { useState, useRef, useEffect } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  PanelRight,
  ShieldCheck,
  Palette,
  Users,
  Stamp,
  Stethoscope,
  LayoutList,
  Languages,
  Files,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatComposer, ComposerAttachButton } from "@/components/patterns/chat-composer";
import { SwishXMark } from "@/components/ui/swishx-mark";
import { useBrandName } from "@/features/workspace/brand-catalogue";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { DossierReaderModal } from "@/features/dossiers/dossier-reader-modal";
import { dossierFor } from "@/features/dossiers/dossier-for";
import { moleculeFor } from "@/features/workspace/grounding-dossiers";
import type { BrandDossier } from "@/features/dossiers/dossier-types";
import { ResearchSourcesContent, researchSummary, type UploadedDoc } from "@/features/workspace/research-sources-section";
import { cn } from "@/lib/cn";
import { useCreditBalance } from "@/features/billing/credit-gate";
import { ScreenHeader } from "@/components/patterns/screen-header";
import { useProjectExit } from "@/features/workspace/project-exit";
import { SaveOrDiscardDialog } from "@/components/patterns/save-or-discard-dialog";
import { VersionChip, type AssetVersion } from "@/features/workspace/version-trail";
import { PlanChatHeader } from "@/components/patterns/inspector-tabs";
import { ActionBar } from "@/components/patterns/action-bar";
import { PlanSectionContinue } from "@/features/workspace/plan-section-continue";
import {
  AUDIENCE_OPTIONS as PLAN_AUDIENCES,
  BrandMarkContent,
  ChipChoices,
  ChoiceGroup,
  CountChoices,
  DecisionRow,
  FormatChoices,
  FrameGlyph,
  DOC_CREDITS_PER_PAGE,
  HCP_SPECIALITIES,
  pageCountLabel,
  specialityLabel,
  useBrandMarkMissing, useKitLogoEmpty,
} from "@/features/workspace/plan-decisions";
import { IndicationRows } from "@/features/workspace/indication-rows";
import { LOGO_CORNERS } from "@/features/workspace/logo-watermark";
import { AudienceIcon } from "@/components/ui/select-icons";
import type { Audience } from "@/types/content";
import { usePlanResearch } from "@/features/workspace/use-plan-research";
import { SplitLayout } from "@/components/patterns/workbench-layout";
import { ScenarioDrawer } from "@/features/workspace/scenario-drawer";
import { IntakePlaceholder } from "@/features/workspace/intake-checklist";
import { demoScenarios, type DemoScenario } from "@/features/workspace/demo-scenarios";
import { TemplateStepScreen } from "@/features/workspace/template-step-screen";
import { PlanSectionShell, planState } from "@/features/workspace/plan-status";
import { GenerationProgress } from "@/features/workspace/generation-progress";
import { FileNoteDialog } from "@/features/workspace/file-note-dialog";
import {
  AssetStrip,
  MediaAssetTile,
  MediaAttachmentGrid,
  brandVariations,
  workspaceAssets,
} from "@/features/workspace/workspace-assets";
import {
  ChatAttachmentRow,
  useChatAttachments,
  type LocalAttachment,
} from "@/features/workspace/chat-attachments";
import { FormattedMessageText } from "@/features/workspace/chat-message";
import {
  CongressSectionContent,
  congressBrandingNotes,
  congressSummary,
  posterMissing,
  useChosenCongress,
} from "@/features/workspace/congress-section";
import { focusQuestion } from "@/features/workspace/congress-guidelines";
import { Toast, useToast } from "@/components/patterns/toast";
import {
  buildIntakeQuestions,
  filedAttachments,
  readBriefDefaults,
  intakeSteps,
  choicesMessage,
  readIntakeBundle,
  type IntakeAnswer,
} from "@/features/workspace/plan-intake";
import { IntakeQuestionCard } from "@/features/workspace/intake-question-card";

type InfographicSubStep = "brief" | "template";
type PlanSectionId = "sources" | "logo" | "treatment" | "audience" | "format" | "design" | "assets" | "references";

const FORMAT_OPTIONS = [
  { id: "16:9", label: "Landscape 16:9", sub: "Screens, laptops, projected", whyFits: "Best for Veeva digital detailers and slide deck presentations." },
  { id: "3:4", label: "Portrait 3:4", sub: "Held upright, and prints well", whyFits: "Ideal for iPad clinical discussions and vertical digital reading." },
  { id: "A4", label: "A4 Document", sub: "Printed and left behind", whyFits: "Standard clinic leave-behind format with high-density evidence layout." },
];

const CONTENT_ANGLES = [
  "Product Introduction",
  "Mechanism of Action",
  "Indications",
  "Dosage and Safety",
  "Drug Interactions",
  "Side Effects",
];

const LANGUAGES = ["English", "Hindi", "Spanish", "French"];
/** A document runs one to twelve pages; the editor builds as many as are planned. */
const MAX_PAGES = 12;
const CREDITS_PER_PAGE = DOC_CREDITS_PER_PAGE;

/* Nothing has been published yet on the way in, so the trail is one entry. */
const DRAFT_ONLY: AssetVersion[] = [
  { label: "Draft v1", state: "current", at: "Saved just now" },
];

export function InfographicDirectionsScreen() {
  const demo = useIsDemoWorkspace();
  const claimsBasis = demo ? "214 approved claims" : "your evidence dossier";
  const unbrandedProject = useWorkspaceStore((s) => s.unbrandedProject);
  const brandMarkMissing = useBrandMarkMissing();
  const kitLogoEmpty = useKitLogoEmpty();
  const creditBalance = useCreditBalance();
  /* The page count sets the cost, so it starts unpicked; a count the brief or
     the chat states counts as picked. See credit-gate.tsx. */
  const [pagesPicked, setPagesPicked] = useState(false);
  const {
    brief,
    audience,
    pageShape,
    infographicPages,
    infographicTemplate,
    sourcePayload,
    chatMessages,
    setChatMessages,
    addChatMessage,
    setAudience,
    setPageShape,
    setInfographicPages,
    setInfographicTemplate,
    specialities,
    setSpecialities,
    language,
    setLanguage,
    logoMark,
    setBrief,
    setMarket,
    setIntendedUse,
    setSelectedSourceIds,
    demoScenarioId,
    setDemoScenarioId,
    setView,
    setVideoSubStage,
    copilotPanelOpen,
    copilotPanelWidth,
    setCopilotPanelWidth,
    toggleCopilotPanel,
    setCopilotPanelOpen,
  } = useWorkspaceStore();
  const exit = useProjectExit();

  /* From the catalogue, not from two hard-coded ids and a "Velmora" default. */
  const brandName = useBrandName(sourcePayload?.dossierId);

  /* In the store, not local, so other screens can send you back to this step. */
  const currentStep = useWorkspaceStore((st) => st.creativeStep) as InfographicSubStep;
  const setCurrentStep = useWorkspaceStore((st) => st.setCreativeStep);

  /* ── The use case is the whole context, not a label ──────────────────────
     Same switcher as the video plan, filtered to image cases. Changing it
     swaps brief, audience, market, intended use, sources, page shape and
     archetype, because the plan is derived from those. */
  /** Set when the layout came from the library rather than the five. */
  const [libraryTemplateId, setLibraryTemplateId] = useState<string | null>(null);

  const [useCaseDrawerOpen, setUseCaseDrawerOpen] = useState(false);
  /* Only image cases count here. demoScenarioId is shared with the video flow,
     so matching the whole library made this button announce "HCP launch video"
     on a deck — a label that is simply untrue. Unmatched reads as unchosen. */
  const imageScenarios = demoScenarios.filter((sc) => sc.inputs.assetType === "infographic");
  const activeScenario = imageScenarios.find((sc) => sc.id === demoScenarioId) ?? null;

  /* Whether the attachments will fail verification is known to the case from
     the start, but it is not KNOWN to the user until Confirm runs the check.
     Two flags, because showing the failure early gives away an answer the
     screen has not earned yet. */
  const [sourcesWillFail, setSourcesWillFail] = useState(false);
  const [sourcesUnusable, setSourcesUnusable] = useState(false);
  const [verifyingSources, setVerifyingSources] = useState(false);
  /* What the check FOUND, as opposed to what it would find. The latent block
     is derived and always knowable; showing it before Confirm runs gives away
     an answer the screen has not earned, and the pill sat there reading as a
     failure on a plan nobody had submitted. */
  const [foundBlock, setFoundBlock] = useState<{ section: PlanSectionId; title: string; detail: string } | null>(null);
  const [openSection, setOpenSection] = useState<PlanSectionId | null>("sources");
  const research = usePlanResearch();

  /**
   * Same ordered walk as the video plan: every section advances through this,
   * so the canvas is worked top to bottom by clicking rather than by hunting
   * for whichever tile still needs attention.
   */
  /* No "design" here: the layout archetype became its own step, because it
     decides the page's whole composition and because the twelve hundred
     variants behind the five families need room the accordion never had. */
  /* The video plan's order, so the two read the same way down. A poster
     asks for the congress second: it decides the shape, and whether a logo
     is allowed at all, before anything below it. */
  const isPoster = useWorkspaceStore((st) => st.documentType) === "poster";
  const sectionOrder: PlanSectionId[] = isPoster
    ? ["sources", "format", "logo", "assets", "references", "audience"]
    : ["sources", "logo", "assets", "references", "audience", "format"];

  const advanceFrom = (section: PlanSectionId) => {
    // Working a section through is what confirms it; the status then reads as
    // a record rather than a recommendation.
    setFoundBlock((prev) => (prev?.section === section ? null : prev));
    /* Continue goes to the next thing that still needs an answer, not the
       literal next tile — walking someone past settled sections to reach the
       one blocking them is the accordion wasting their time on its own
       ordering. */
    const from = sectionOrder.indexOf(section);
    const rest = sectionOrder.slice(from + 1);
    setOpenSection(rest.find((id) => sectionNeedsYou(id)) ?? rest[0] ?? null);
  };

  /**
   * Switching the use case swaps the context the plan is derived from.
   *
   * Page shape and archetype come across too, which the video flow has no
   * equivalent of — they are the image flow's own axes, and a case that says
   * "three-page detail aid" is not being honoured if the plan stays on one.
   */
  const loadUseCase = (scenario: DemoScenario) => {
    setBrief(scenario.inputs.brief);
    setAudience(scenario.inputs.audience);
    setMarket(scenario.inputs.market);
    setIntendedUse(scenario.inputs.intendedUse);
    setSelectedSourceIds(scenario.inputs.selectedSourceIds);
    setDemoScenarioId(scenario.id);
    setUseCaseDrawerOpen(false);

    if (scenario.assertions.archetypeId) {
      setInfographicTemplate(scenario.assertions.archetypeId as never);
    }
    if (scenario.assertions.pages) {
      setInfographicPages(String(scenario.assertions.pages) as never);
      setPagesPicked(true);
    }

    // What the user has attached is part of the case, not a constant.
    const docs = scenario.inputs.uploadedDocs;
    setUploadedDocs(
      docs
        ? docs.map((name) => ({
            name,
            size: "1.2 MB",
            date: "Today",
            note: "Attached with the brief",
            origin: "new" as const,
          }))
        : !demo ? [] : [
            {
              name: `${brandName}_Clinical_Summary_LeaveBehind.pdf`,
              size: "3.6 MB",
              date: "Today",
              note: "Endpoint figures for the hero stat",
              origin: "new" as const,
              previewUrl: "/documents/sample-clinical-study-report.pdf",
            },
            {
              name: `${brandName}_Visual_Claims_Master.docx`,
              size: "720 KB",
              date: "Today",
              note: "Approved claim wording, verbatim",
              origin: "new" as const,
            },
          ]
    );

    // Latent, not found: the check runs on Confirm.
    setSourcesWillFail(scenario.inputs.sourcesVerify === false);
    setSourcesUnusable(false);
    setVerifyingSources(false);

    // The plan is being rebuilt around a different job, so the worked-through
    // state goes back to the top rather than pretending the old answers hold.
    setOpenSection("sources");
    setFoundBlock(null);
    setChatMessages([]);
  };


  /* The verified dossier is offered, not pre-added: the user takes it in. */
  const [dossierInUse, setDossierInUse] = useState(false);
  /* The demo's working files; a new account starts with none. */
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDoc[]>(() => !demo ? [] : [
    {
      name: `${brandName}_Clinical_Summary_LeaveBehind.pdf`,
      size: "3.6 MB",
      date: "Today",
      note: "Endpoint figures for the hero stat",
      origin: "new",
      previewUrl: "/documents/sample-clinical-study-report.pdf",
    },
    {
      name: `${brandName}_Visual_Claims_Master.docx`,
      size: "720 KB",
      date: "Today",
      note: "Approved claim wording, verbatim",
      origin: "new",
    },
  ]);
  const [previewDossier, setPreviewDossier] = useState<BrandDossier | null>(null);

  /**
   * Why the plan cannot be confirmed, or null.
   *
   * Three reasons, and the third is the image flow's own. A page is a fixed
   * box: copy that does not fit is copy that gets clipped, and a clipped
   * safety block is a regulatory failure rather than a layout preference. So
   * fit blocks, the same as having nothing to ground on.
   */
  const hasGrounding = (sourcePayload?.dossierId ?? "").length > 0 || uploadedDocs.length > 0;

  /* A poster takes its format and page count from a congress, so it cannot be
     planned until one is chosen — and, where the congress accepts both,
     printed or ePoster. */
  const { congress, posterType, sizeIndex, focus: posterFocus } = useChosenCongress();
  const posterGap = isPoster ? posterMissing(congress, posterType, sizeIndex, posterFocus) : null;
  const posterUnset = posterGap !== null;
  /* Where the congress's rules change other sections: logos, drug names. */
  const brandNotes = isPoster ? congressBrandingNotes(congress) : { noLogo: null, genericNames: null };

  /**
   * Whether a section is still asking something of you.
   *
   * One definition behind the chip, the bar, what opens on arrival and where
   * Continue goes — and deliberately narrow: a section filled in from the
   * brief is answered, whether or not you have looked at it. Treating
   * "unacknowledged" as "needs you" marks a settled plan as outstanding and
   * makes the count say nothing.
   */
  const pageCount = Math.min(MAX_PAGES, Math.max(1, Number(infographicPages) || 1));
  const pagesCost = CREDITS_PER_PAGE * pageCount;
  /* A poster's pages come from its congress; anything else waits for a count it can pay for. */
  const pagesNeedYou = !isPoster && (!pagesPicked || pagesCost > creditBalance);

  const sectionNeedsYou = (section: PlanSectionId) =>
    section === "sources" ? !hasGrounding || sourcesUnusable : section === "format" ? posterUnset || pagesNeedYou : section === "logo" ? brandMarkMissing : false;

  /* References are always optional: a page blocked for want of a mood board
     is a plan refusing to start over a nice-to-have. */
  const sectionOptional = (section: PlanSectionId) =>
    section === "assets" || section === "references";

  const planBlock: { section: PlanSectionId; title: string; detail: string } | null = !hasGrounding
    ? {
        section: "sources",
        title: "Nothing to ground this on",
        detail: "Attach a document or choose a dossier. A creative with no source cannot carry a claim.",
      }
    : sourcesUnusable
      ? {
          section: "sources",
          title: "Those attachments hold nothing usable",
          detail: "The files verified as having no approved claim text. Attach the label or the study readout, or edit the request to something they can support.",
        }
      : posterUnset
        ? {
            section: "format",
            title:
              posterGap === "type"
                ? "Choose the presentation type"
                : posterGap === "focus" && congress && posterType
                  ? focusQuestion(congress, posterType).question
                : posterGap === "size"
                  ? "Choose the poster size"
                  : "Choose the congress",
            detail:
              posterGap === "type"
                ? `${congress?.acronym} offers more than one. It decides what you deliver and what the poster may contain.`
                : posterGap === "focus"
                  ? "It decides what the poster leads with."
                : posterGap === "size"
                  ? `${congress?.acronym} accepts more than one size. Pick the one you are printing.`
                  : "A poster takes its size, delivery and branding rules from the congress it is for.",
          }
        : pagesNeedYou
          ? pagesPicked
            ? { section: "format", title: "Not enough credits for this document", detail: `${pageCountLabel(pageCount)} needs ${pagesCost.toLocaleString()} credits and you have ${creditBalance.toLocaleString()}. See Format and Pages.` }
            : { section: "format", title: "Pick how many pages", detail: "The page count sets the cost. Choose it in Format and Pages." }
        : brandMarkMissing
          ? { section: "logo", title: "Add your logo to continue", detail: "Branded content carries a logo, and its brand kit has none yet. Add one in Brand Kit and Logo." }
          : null;

  /* Verification happens on Confirm, not on arrival — and a failure sends you
     back to the offending section with everything else still Confirmed. */
  /* What the bar reports: a block found on Confirm, or — for a poster — the
     congress still to choose, said before anyone clicks into it. */
  const barBlock =
    (foundBlock && !(foundBlock.section === "format" && !posterUnset && !pagesNeedYou) && !(foundBlock.section === "logo" && !brandMarkMissing) ? foundBlock : null) ??
    (posterUnset || pagesNeedYou || brandMarkMissing ? planBlock : null);

  const handleConfirmPlan = () => {
    if (verifyingSources) return;
    setVerifyingSources(true);

    setTimeout(() => {
      setVerifyingSources(false);
      const unusable = sourcesWillFail;
      if (unusable) setSourcesUnusable(true);

      const block = !hasGrounding || unusable ? "sources" : posterUnset || pagesNeedYou ? "format" : brandMarkMissing ? "logo" : null;

      if (block) {
        setFoundBlock(planBlock);
        setOpenSection(block as PlanSectionId);
        return;
      }
      // The plan settles the brief; the layout is the next decision.
      goToLayout();
    }, 900);
  };

  /* Credits are taken here, where the plan becomes a document being built. */
  const goToLayout = () => {
    showToast(`${(CREDITS_PER_PAGE * pageCount).toLocaleString()} credits deducted`);
    setCurrentStep("template");
  };
  const { message: toastMessage, open: toastOpen, tone: toastTone, showToast } = useToast();


  // Local state for brief questions
  /** The one decision row open at a time, as in the video plan. */
  const [editingDecision, setEditingDecision] = useState<string | null>(null);
  const formatLabel = FORMAT_OPTIONS.find((f) => f.id === pageShape)?.label ?? "Portrait 3:4";
  const [selectedAngles, setSelectedAngles] = useState<string[]>(["Product Introduction", "Mechanism of Action", "Indications"]);
  /** Reference material: how it should look, not what it may say. */
  const [referenceList, setReferenceList] = useState<
    Array<{ id: string; name: string; note: string; previewUrl?: string; kind?: "image" | "video" }>
  >([]);
  const [packshots, setPackshots] = useState<
    Array<{ id: string; name: string; url: string; note?: string; variation?: string }>
  >(() => !demo || unbrandedProject ? [] : [
    {
      id: "packshot-1",
      name: `${brandName}_Autoinjector_3D_Packshot.png`,
      url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80",
    },
  ]);

  // Expanded citations state in Content step


  // The intake conversation that settles what the brief could not say.
  const planPhase = useWorkspaceStore((st) => st.planPhase);
  const setPlanPhase = useWorkspaceStore((st) => st.setPlanPhase);
  const briefAttachments = useWorkspaceStore((st) => st.briefAttachments);
  const [intakeIndex, setIntakeIndex] = useState(0);
  /* Kept as the record of what was answered; nothing renders it, because the
     plan below IS what the answers produced. */
  const [, setIntakeAnswers] = useState<IntakeAnswer[]>([]);
  const intakeQuestions = buildIntakeQuestions(briefAttachments);
  const currentIntake = planPhase === "intake" ? intakeQuestions[intakeIndex] : undefined;
  const intakeStepList = intakeSteps(briefAttachments, brandName);

  const handleIntakeResearched = () => {
    /* What the brief says wins over the default; nothing else is asked. A
       poster's size and pages come from its congress, so the brief can't set them. */
    const said = readBriefDefaults(brief);
    if (!isPoster) {
      if (said.pages) {
        setInfographicPages(said.pages);
        setPagesPicked(true);
      }
      if (said.shape) setPageShape(said.shape);
    }
    if (intakeQuestions.length === 0) {
      const pages = Number((!isPoster && said.pages) || infographicPages) || 1;
      const shape = FORMAT_OPTIONS.find((f) => f.id === ((!isPoster && said.shape) || pageShape))?.label ?? formatLabel;
      addChatMessage({
        role: "swishx",
        text: isPoster
          ? `I've read the brief against the **${brandName}** dossier. Choose the congress on the left: its guidelines set the poster's size, orientation and type sizes, and the plan follows from that.`
          : `I've laid the plan out on the left from your brief and the **${brandName}** dossier, **${shape}**. ${said.pages ? `It's **${pages} ${pages === 1 ? "page" : "pages"}**, as the brief says; change either in the plan` : "Pick how many pages in **Format and Pages**; that sets what it costs"}, or tell me anything else to change.`,
      });
      setPlanPhase("plan");
      return;
    }
    setPlanPhase("intake");
    const count = briefAttachments.length;
    addChatMessage({
      role: "swishx",
      text: `I've read the brief and opened ${count === 1 ? "the attachment" : `all ${count} attachments`}. Before I lay the plan out, tell me what ${count === 1 ? "it's" : "each one is"} for: pick below, add a note if it helps, or just type.`,
    });
    /* The questions themselves arrive as a card above the composer. */
  };

  /**
   * The reply, read against every question at once. Everything was asked
   * together, so everything is answered together and the plan follows.
   */
  const answerIntake = (text: string) => {
    if (intakeQuestions.length === 0) return;
    finishIntake(
      readIntakeBundle(intakeQuestions, text, (question) => {
        const file = briefAttachments.find((f) => `file-${f.id}` === question.id);
        return file?.kind ?? "doc";
      })
    );
  };

  /* Answered on the card: said back as the user's message, then the same as typing. */
  const answerIntakeChoices = (answers: IntakeAnswer[]) => {
    addChatMessage({ role: "user", text: choicesMessage(answers, intakeQuestions) });
    finishIntake(answers);
  };

  const finishIntake = (answers: IntakeAnswer[]) => {
    setIntakeAnswers(answers);
    setIntakeIndex(intakeQuestions.length);

    /* Each file goes to the row its answer names, with the note on it. */
    const filed = filedAttachments(answers, briefAttachments);
    const toSources = filed.filter((f) => f.homes.includes("sources"));
    const toMedia = filed.filter((f) => f.homes.includes("media"));
    const toRefs = filed.filter((f) => f.homes.includes("references"));
    if (toSources.length)
      setUploadedDocs((prev) => [...prev, ...toSources.map(({ file, note }) => ({ name: file.name, size: "—", date: "Just now", note, origin: "new" as const }))]);
    if (toMedia.length)
      setPackshots((prev) => [...prev, ...toMedia.map(({ file, note }) => ({ id: `ps-brief-${file.id}`, name: file.name, url: file.previewUrl ?? "", note }))]);
    if (toRefs.length)
      setReferenceList((prev) => [
        ...prev,
        ...toRefs.map(({ file, note }) => ({ id: `ref-brief-${file.id}`, name: file.name, note, previewUrl: file.previewUrl, kind: (file.kind === "video" ? "video" : "image") as "image" | "video" })),
      ]);

    setTimeout(() => {
      addChatMessage({
        role: "swishx",
        text: `${answers.map((a) => a.reply).join(" ")}\n\nThat's everything I needed. Each file is in its row on the left, and the plan is grounded in the **${brandName}** dossier and approved claims. Check it over, or tell me what to change.`,
      });
      setPlanPhase("plan");
    }, 650);
  };

  // Chat state
  const chatFiles = useChatAttachments();
  const [pendingChatFiles, setPendingChatFiles] = useState<LocalAttachment[]>([]);
  const [chatInput, setChatInput] = useState("");
  const chatBottomRef = useRef<HTMLDivElement>(null);
  /* Media picked but not yet attached: what it is for is asked before it
     joins the plan, the same as a source file and the same as the video
     flow. The uploader here used to open a file input with no handler at
     all, so nothing was ever added and nothing was ever asked. */
  const [pendingMedia, setPendingMedia] = useState<
    Array<{ id: string; name: string; url: string }>
  >([]);
  const [editingPackshot, setEditingPackshot] = useState<
    { id: string; name: string; note: string; variation?: string; previewUrl?: string } | null
  >(null);
  const [pendingReference, setPendingReference] = useState<
    Array<{ id: string; name: string; kind: "image" | "video"; previewUrl?: string }>
  >([]);
  const [editingReference, setEditingReference] = useState<
    { id: string; name: string; note: string; previewUrl?: string; mediaKind?: "image" | "video" } | null
  >(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, currentStep]);

  const toggleAngle = (angle: string) => {
    setSelectedAngles((prev) =>
      prev.includes(angle) ? prev.filter((a) => a !== angle) : [...prev, angle]
    );
  };

  const handleSendChat = (directText?: string) => {
    const attached = directText ? [] : chatFiles.take();
    const text = directText || chatInput.trim();
    if (!text && attached.length === 0) return;

    addChatMessage({
      role: "user",
      text: attached.length
        ? [text, ...attached.map((f) => `\u{1F4CE} ${f.name}`)].filter(Boolean).join("\n")
        : text,
    });
    if (!directText) setChatInput("");

    /* A file arrives without a job, and the two it could be doing here are
       different enough that guessing is worse than asking. */
    if (attached.length > 0) {
      setPendingChatFiles(attached);
      setTimeout(() => {
        addChatMessage({
          role: "swishx",
          text:
            attached.length === 1
              ? `Got **${attached[0].name}**. Where should it go: a grounded source, page artwork, a creative reference for the look, or just context for this question?`
              : `Got ${attached.length} files. Where should they go: grounded sources, page artwork, creative references for the look, or just context for this question?`,
        });
      }, 600);
      return;
    }

    if (pendingChatFiles.length > 0) {
      const lower = text.toLowerCase();
      const files = pendingChatFiles;
      const say = (message: string) =>
        setTimeout(() => addChatMessage({ role: "swishx", text: message }), 500);
      if (/\b(source|ground|grounding|evidence|research|dossier|claims?|study|data)\b/.test(lower)) {
        setPendingChatFiles([]);
        setUploadedDocs((prev) => [
          ...prev,
          ...files.map((f) => ({
            name: f.name,
            size: "—",
            date: "Just now",
            note: text.trim(),
            origin: "new" as const,
          })),
        ]);
        setOpenSection("sources");
        say(
          `Added ${files.length === 1 ? `**${files[0].name}**` : `${files.length} files`} to **Research and Sources**, with what you just said as the note.`
        );
        return;
      }
      if (/\b(reference|look|style|feel|layout|density|palette|inspiration)\b/.test(lower)) {
        setPendingChatFiles([]);
        setReferenceList((prev) => [
          ...prev,
          ...files.map((f, i) => ({
            id: `ref-chat-${Date.now()}-${i}`,
            name: f.name,
            note: text.trim(),
            previewUrl: f.previewUrl,
            kind: (f.kind === "video" ? "video" : "image") as "image" | "video",
          })),
        ]);
        setOpenSection("references");
        say(
          `Filed ${files.length === 1 ? `**${files[0].name}**` : `${files.length} files`} under **Visual and Creative References**, with your note against ${files.length === 1 ? "it" : "them"}. It steers the layout. No claim will ground in it.`
        );
        return;
      }
      if (/\b(packshot|pack shot|product|artwork|photo|image|asset|device|pen)\b/.test(lower)) {
        setPendingChatFiles([]);
        setPackshots((prev) => [
          ...prev,
          ...files.map((f, i) => ({ id: `ps-chat-${Date.now()}-${i}`, name: f.name, url: f.previewUrl ?? "" })),
        ]);
        setOpenSection("assets");
        say(
          `Placed ${files.length === 1 ? `**${files[0].name}**` : `${files.length} files`} in **Product and Device Visual Assets**.`
        );
        return;
      }
      if (/\b(context|just|only|nothing|ignore|question|message)\b/.test(lower)) {
        setPendingChatFiles([]);
        say(`Understood, reading ${files.length === 1 ? "it" : "them"} for this question only. Nothing added to the plan.`);
        return;
      }
    }

    /* While a question is outstanding, what you type is its answer — not a
       change request against a plan that does not exist yet. */
    if (currentIntake) {
      answerIntake(text);
      return;
    }

    setTimeout(() => {
      const lower = text.toLowerCase();
      let reply = `Understood. I have updated the creative parameters grounded in the **${brandName}** dossier.`;

      if (isPoster && /16:9|landscape|3:4|portrait|\ba4\b|print|\bpages?\b/.test(lower)) {
        /* The congress decides these for a poster; chat does not overrule it. */
        reply = `This poster's size, orientation and page count come from the congress. To change them, edit its rules in **Congress and Visual Guidelines**.`;
      } else if (lower.includes("16:9") || lower.includes("landscape")) {
        setPageShape("16:9");
        reply = `Updated page shape to **Landscape 16:9** (optimised for screen projection and desktop detailers).`;
      } else if (lower.includes("3:4") || lower.includes("portrait")) {
        setPageShape("3:4");
        reply = `Updated page shape to **Portrait 3:4** (ideal for iPad detailers and vertical reading).`;
      } else if (lower.includes("a4") || lower.includes("print")) {
        setPageShape("A4");
        reply = `Updated page format to **A4 Print** with standard 3mm bleed and print-ready typography.`;
      } else if (lower.includes("stat hero") || lower.includes("stat")) {
        setInfographicTemplate("stat-hero");
        reply = `Selected **Stat Hero** template: dark hero band with high-impact PASI 90 clearance callouts.`;
      } else if (lower.includes("trial summary") || lower.includes("trial")) {
        setInfographicTemplate("trial-summary");
        reply = `Selected **Trial Summary** template: clean highlights box with study credential markers.`;
      } else if (lower.includes("bench data") || lower.includes("bench")) {
        setInfographicTemplate("bench-data");
        reply = `Selected **Bench Data** template: circular callouts and horizontal bar metrics.`;
      } else if (lower.includes("2 page") || lower.includes("two")) {
        setInfographicPages("2");
        setPagesPicked(true);
        reply = `Expanded format to **Two Pages** (Front summary + back evidence and safety breakdown).`;
      } else if (lower.includes("1 page") || lower.includes("one")) {
        setInfographicPages("1");
        setPagesPicked(true);
        reply = `Set format to **One Page** concise executive leave-behind.`;
      }

      addChatMessage({ role: "swishx", text: reply });
    }, 450);
  };


  return (
    <SplitLayout
      className="bg-[#eef1ed] text-left"
      panelOpen={copilotPanelOpen}
      onPanelOpenChange={setCopilotPanelOpen}
      panelWidth={copilotPanelWidth}
      onPanelWidthChange={setCopilotPanelWidth}
      panelStorageKey="swishx.copilotPanelWidth"
      /* Below 1024 there is not enough width for canvas + inspector:
         the panel closes once on the way down, and a deliberate
         re-open sticks. Tablet portrait is review-only by design. */
      autoCollapsePanelBelow="laptop"
      header={
        <ScreenHeader onClose={() => exit.requestExit()}>

          <SwishXMark compact />
          <div className="mx-3 h-5 w-px bg-hair" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ProjectTitle kind="document" fallback={`${brandName} HCP Infographic`} className="text-body font-[800]" />
            </div>
            <div className="mt-0.5 hidden text-micro text-ink-3 sm:block">
              Saved just now · MLR ready
            </div>
          </div>

          {/* The case this plan is for, changeable without walking back to
              the brief — the same switcher the video plan has, filtered to
              image cases. */}
          <div className="ml-6 hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => setUseCaseDrawerOpen(true)}
              aria-haspopup="dialog"
              className="flex max-w-[240px] cursor-pointer items-center gap-1.5 rounded-chip border border-hair-2 bg-card px-2.5 py-1 text-caption font-bold text-ink-2 transition-colors hover:border-brand hover:text-brand"
            >
              <Layers className="size-3 shrink-0 text-brand" />
              <span className="truncate">{activeScenario?.label ?? "Choose Use Case"}</span>
              <ChevronDown className="size-3 shrink-0 opacity-60" />
            </button>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <ProjectMenu kind="document" fallback={`${brandName} HCP Infographic`} />
            {/* Toggle Right Sidebar Panel Button */}
            <button
              type="button"
              onClick={toggleCopilotPanel}
              className={cn(
                "grid size-8 place-items-center rounded-chip border transition-colors cursor-pointer",
                copilotPanelOpen
                  ? "border-hair-2 bg-black/5 text-ink hover:bg-black/10"
                  : "border-hair-2 bg-card text-ink-3 hover:text-ink hover:border-brand shadow-2xs"
              )}
              title={copilotPanelOpen ? "Collapse sidebar (⌘\\)" : "Expand sidebar (⌘\\)"}
            >
              <PanelRight className="size-4" />
            </button>
            {/* The version sits with the header actions on every stage, as in the editors. */}
            <VersionChip versions={DRAFT_ONLY} variant="button" />
          </div>
        </ScreenHeader>
      }
      main={
        currentStep === "template" ? (
          <TemplateStepScreen
            brief={brief}
            pageShape={pageShape}
            pages={Number(infographicPages) || 1}
            selectedId={infographicTemplate}
            libraryTemplateId={libraryTemplateId}
            onSelectArchetype={(id) => {
              setInfographicTemplate(id);
              setLibraryTemplateId(null);
            }}
            onSelectTemplate={(template) => {
              // A library pick sets the family too, because the family is what
              // decides which blocks exist — the variant only arranges them.
              setInfographicTemplate(template.family);
              setLibraryTemplateId(template.id);
              setPageShape(template.shape as never);
            }}
            onContinue={() => {
              setView("studio");
              setVideoSubStage("studio");
            }}
          />
        ) : (
          <section
            className="flex flex-1 min-w-0 flex-col min-h-0 border-r border-hair bg-[#eef1ed] overflow-y-auto p-4 sm:p-6 lg:p-7 space-y-4 relative"
          >
            {/* ══════════════════════════════════════════════════════════════════
                STAGE 1: BRIEF & CREATIVE PARAMETERS (Exact Layout as Video Screen)
               ══════════════════════════════════════════════════════════════════ */}
            {currentStep === "brief" && planPhase === "research" && (
              /* Reading the request and whatever came with it — which is what
                 the questions are about, so the wait explains why it asks. */
              <GenerationProgress
                title="Reading your request…"
                subtitle={
                  briefAttachments.length
                    ? `Understanding the brief and checking what each of the ${briefAttachments.length} attached ${briefAttachments.length === 1 ? "file" : "files"} can ground.`
                    : "Understanding the brief and checking it against the approved dossier."
                }
                steps={intakeStepList}
                onDone={handleIntakeResearched}
              />
            )}

            {currentStep === "brief" && planPhase === "intake" && (
              /* No plan to review yet — one drawn before the questions were
                 answered would be a guess presented as a decision. What there
                 is instead is the questions themselves, and what has been
                 answered so far. */
              <IntakePlaceholder />
            )}

            {currentStep === "brief" && planPhase === "plan" && (
              <>
                {/* Header first, then the shape of the work — as the video
                    plan has it. The progress bar was above the heading here,
                    so the screen answered "how much is left" before it had
                    said what it was. */}
                <div className="flex items-center justify-between pb-1 shrink-0">
                  <div>
                    {/* Named after what it wants, as the video plan is. This
                        flow has no production plan stage, so it names the
                        thing it actually leads to. */}
                    <h2 className="text-display font-[850] text-ink tracking-tight">
                      Need Your Input
                    </h2>
                    <p className="text-body text-ink-3 mt-0.5">
                      Answer below to help us refine the creative for you.
                    </p>
                  </div>
                </div>

                {/* No progress bar — see the video plan: the rails on the
                    rows already say which sections want something. */}

                {/* ─── Rich Accordion Sections with Distinct Icons & Zoom Animation ─── */}
                {/* Same stagger as the video plan: this screen is shared
                    in spirit and the list arrives the same way. */}
                <div className="stagger-children space-y-3 min-w-0 w-full">
                  {/* 1. Research & Sources (Unified Top Starting Tile) */}
                  <CreativePlanSection
                    icon={ShieldCheck}
                    title="Research and Sources"
                    summary={researchSummary(brandName, dossierInUse, uploadedDocs.length)}
                    state={planState(sectionNeedsYou("sources"))}
                    source={research.researching ? `researching ${research.current}/${research.total}` : "from source"}
                    error={foundBlock?.section === "sources" ? foundBlock : null}
                    /* Open while the research runs — same as the video plan. */
                    open={research.researching || openSection === "sources"}
                    onToggle={() => { if (!research.researching) setOpenSection(openSection === "sources" ? null : "sources"); }}
                  >
                    <ResearchSourcesContent
                      brandName={brandName || "Velmora"}
                      uploadedDocs={uploadedDocs}
                      onSetUploadedDocs={setUploadedDocs}
                      onPreviewDossier={() => setPreviewDossier(dossierFor(brandName, moleculeFor(brandName)))}
                      onContinue={() => advanceFrom("sources")}
                      research={research}
                      dossierInUse={dossierInUse}
                      onDossierInUseChange={setDossierInUse}
                      notice={brandNotes.genericNames}
                    />
                  </CreativePlanSection>

                  {isPoster && (
                    /* A poster's shape is the congress's: one decision, and
                       its format, pages and visual rules follow from it. */
                    <CreativePlanSection
                      icon={LayoutGrid}
                      title="Congress and Visual Guidelines"
                      summary={congressSummary(congress, posterType, sizeIndex, posterFocus)}
                      state={planState(sectionNeedsYou("format"))}
                      source="from congress"
                      open={openSection === "format"}
                      onToggle={() => setOpenSection(openSection === "format" ? null : "format")}
                    >
                      <CongressSectionContent onContinue={() => advanceFrom("format")} />
                    </CreativePlanSection>
                  )}

                  {/* Brand mark — one corner, every page. Its own section, as
                      in the video plan, rather than tucked into the visuals. */}
                  <CreativePlanSection
                    icon={Stamp}
                    title="Brand Kit and Logo"
                    summary={
                      brandNotes.noLogo && congress
                        ? `No logo · not allowed by ${congress.acronym}`
                        : unbrandedProject
                          && kitLogoEmpty
                          ? "Optional. Your brand kit has no logo yet"
                          : brandMarkMissing
                            ? "Your brand kit has no logo yet"
                            : logoMark.position === "none"
                              ? "No logo. The asset ships unbranded"
                              : `${LOGO_CORNERS.find((c) => c.id === logoMark.position)?.label} · ${logoMark.name}`
                    }
                    state={planState(sectionNeedsYou("logo"), sectionOptional("logo") || unbrandedProject)}
                    source={brandNotes.noLogo ? "from congress" : logoMark.source === "brand-kit" ? "from brand kit" : "replaced"}
                    open={openSection === "logo"}
                    onToggle={() => setOpenSection(openSection === "logo" ? null : "logo")}
                  >
                    {brandNotes.noLogo ? (
                      /* The congress decides this one; offering corners would
                         offer a poster it would reject. */
                      <p className="rounded-control border border-hair-2 bg-subtle px-3.5 py-3 text-body leading-snug text-ink-2">
                        {brandNotes.noLogo}
                      </p>
                    ) : (
                      <BrandMarkContent unit="page" />
                    )}
                    <PlanSectionContinue onClick={() => advanceFrom("logo")} />
                  </CreativePlanSection>

                  {/* 5. Product & Brand Visual Assets */}
                  <CreativePlanSection
                    icon={ImageIcon}
                    title="Product and Device Visual Assets"
                    summary={packshots.length > 0 ? `${packshots.length} packshot${packshots.length === 1 ? "" : "s"} attached` : "Packshots and device media"}
                    state={planState(sectionNeedsYou("assets"), sectionOptional("assets"))}
                    open={openSection === "assets"}
                    onToggle={() => setOpenSection(openSection === "assets" ? null : "assets")}
                  >
                    <div className="space-y-4">
                      <div>
                        <div className="text-body font-bold text-ink mb-1">Product Packshots (Optional)</div>
                        <MediaAttachmentGrid
                          items={packshots.map((ps) => ({
                            id: ps.id,
                            name: ps.name,
                            note: ps.note,
                            previewUrl: ps.url,
                            kind: "image" as const,
                            variation: ps.variation,
                          }))}
                          uploadLabel={packshots.length === 0 ? "Upload Product Image" : "Add Another"}
                          uploadHint="PNG, JPG"
                          onUpload={() =>
                            setPendingMedia([
                              {
                                id: `ps-${Date.now()}`,
                                name: `${brandName}_${brandVariations(brandName)[0].replace(/[^a-zA-Z0-9]+/g, "_")}_Pack_Front.png`,
                                url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80",
                              },
                            ])
                          }
                          onRemove={(id) => setPackshots((prev) => prev.filter((ps) => ps.id !== id))}
                          onEditNote={(item) =>
                            setEditingPackshot({
                              id: item.id,
                              name: item.name,
                              note: item.note ?? "",
                              variation: item.variation,
                              previewUrl: item.previewUrl,
                            })
                          }
                        />

                        {/* Cleared artwork this brand already has, shown as
                            artwork rather than as a filename. */}
                        {(() => {
                          const reusable = workspaceAssets(brandName, "product").filter(
                            (asset) => !packshots.some((ps) => ps.name === asset.name)
                          );
                          if (reusable.length === 0) return null;
                          return (
                            <div className="mt-3">
                              <span className="mb-1.5 block text-label font-bold uppercase tracking-wider text-ink-3">
                                Suggested From Platform
                              </span>
                              <AssetStrip>
                                {reusable.map((asset) => (
                                  <MediaAssetTile
                                    key={asset.id}
                                    source="workspace"
                                    name={asset.name}
                                    note={asset.note}
                                    origin={asset.origin}
                                    previewUrl={asset.previewUrl}
                                    kind={asset.kind}
                                    variation={asset.variation}
                                    onAdd={() =>
                                      setPackshots((prev) => [
                                        ...prev,
                                        {
                                          id: `ps-${asset.id}-${Date.now()}`,
                                          name: asset.name,
                                          url: asset.previewUrl ?? "",
                                          note: asset.note,
                                          variation: asset.variation,
                                        },
                                      ])
                                    }
                                  />
                                ))}
                              </AssetStrip>
                            </div>
                          );
                        })()}
                      </div>

                    </div>
                    <PlanSectionContinue onClick={() => advanceFrom("assets")} />
                  </CreativePlanSection>

                  {/* 6. Visual & creative references — how it should look, not
                      what it may say. Its own section because an asset from you
                      is doing one of three jobs, and this is the third:
                      evidence grounds a claim, a packshot appears on the page,
                      and a reference shapes the layout. */}
                  <CreativePlanSection
                    icon={Palette}
                    title="Visual and Creative References"
                    summary={
                      referenceList.length > 0
                        ? `${referenceList.length} reference${referenceList.length === 1 ? "" : "s"}`
                        : "The look you are after"
                    }
                    state={planState(false, referenceList.length === 0)}
                    source={referenceList.length > 0 ? `${referenceList.length} attached` : undefined}
                    open={openSection === "references"}
                    onToggle={() => setOpenSection(openSection === "references" ? null : "references")}
                  >
                    <div className="space-y-3">
                      <p className="text-body leading-snug text-ink-3">
                        A poster or a spread that shows the look you want. Steers density, hierarchy
                        and palette. <strong className="font-bold text-ink-2">Grounds no claims.</strong>
                      </p>

                      <MediaAttachmentGrid
                        items={referenceList.map((r) => ({
                          id: r.id,
                          name: r.name,
                          note: r.note,
                          previewUrl: r.previewUrl,
                          kind: r.kind ?? "image",
                        }))}
                        uploadLabel={referenceList.length === 0 ? "Upload a Reference" : "Add Another"}
                        onUpload={() =>
                          setPendingReference([
                            {
                              id: `ref-${Date.now()}`,
                              name: "Congress_Poster_Reference.png",
                              kind: "image" as const,
                              previewUrl:
                                "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=400&q=80",
                            },
                          ])
                        }
                        onRemove={(id) => setReferenceList((prev) => prev.filter((r) => r.id !== id))}
                        onEditNote={(item) =>
                          setEditingReference({
                            id: item.id,
                            name: item.name,
                            note: item.note ?? "",
                            previewUrl: item.previewUrl,
                            mediaKind: item.kind,
                          })
                        }
                      />

                      {/* What earlier projects referenced, shown as what it is. */}
                      {(() => {
                        const reusable = workspaceAssets(brandName, "reference").filter(
                          (asset) => !referenceList.some((r) => r.name === asset.name)
                        );
                        if (reusable.length === 0) return null;
                        return (
                          <div>
                            <span className="mb-1.5 block text-label font-bold uppercase tracking-wider text-ink-3">
                              Suggested From Platform
                            </span>
                            <AssetStrip>
                              {reusable.map((asset) => (
                                <MediaAssetTile
                                  key={asset.id}
                                  source="workspace"
                                  name={asset.name}
                                  note={asset.note}
                                  origin={asset.origin}
                                  previewUrl={asset.previewUrl}
                                  kind={asset.kind}
                                  onAdd={() =>
                                    setReferenceList((prev) => [
                                      ...prev,
                                      {
                                        id: `ref-${asset.id}-${Date.now()}`,
                                        name: asset.name,
                                        note: asset.note,
                                        previewUrl: asset.previewUrl,
                                        kind: asset.kind === "video" ? ("video" as const) : ("image" as const),
                                      },
                                    ])
                                  }
                                />
                              ))}
                            </AssetStrip>
                          </div>
                        );
                      })()}
                    </div>
                    <PlanSectionContinue
                      label={referenceList.length === 0 ? "Skip and Continue" : "Save and Continue"}
                      onClick={() => advanceFrom("references")}
                    />
                  </CreativePlanSection>

                  {/* Message and audience — decision rows, closed until
                      changed, the same as the video plan. */}
                  <CreativePlanSection
                    icon={Users}
                    title="Message and Audience"
                    summary={`${audience || "HCP"}${audience === "HCP" && specialities.length > 0 ? ` · ${specialityLabel(specialities)}` : ""} · ${selectedAngles.length} topics · ${language}`}
                    state={planState(sectionNeedsYou("audience"), sectionOptional("audience"))}
                    source="from brief"
                    open={openSection === "audience"}
                    onToggle={() => setOpenSection(openSection === "audience" ? null : "audience")}
                  >
                    <div className="space-y-2">
                      <IndicationRows editing={editingDecision} onEdit={setEditingDecision} />
                      <DecisionRow
                        label="Audience"
                        value={audience || "HCP"}
                        icon={<AudienceIcon value={audience || "HCP"} />}
                        editing={editingDecision === "audience"}
                        onEdit={() => setEditingDecision(editingDecision === "audience" ? null : "audience")}
                      >
                        <ChoiceGroup
                          label="Choose the primary audience"
                          value={audience || "HCP"}
                          onChange={(next) => {
                            setAudience(next as Audience);
                            setEditingDecision(null);
                          }}
                          options={PLAN_AUDIENCES}
                          icon={(next) => <AudienceIcon value={next} />}
                        />
                      </DecisionRow>
                      {(audience || "HCP") === "HCP" && (
                        <DecisionRow
                          label="Specialty"
                          value={specialityLabel(specialities)}
                          icon={<Stethoscope className="size-4" />}
                          editing={editingDecision === "specialty"}
                          onEdit={() => setEditingDecision(editingDecision === "specialty" ? null : "specialty")}
                        >
                          <ChipChoices
                            label="Narrow to a specialty (optional)"
                            options={HCP_SPECIALITIES}
                            values={specialities}
                            onToggle={(spec) =>
                              setSpecialities(
                                specialities.includes(spec)
                                  ? specialities.filter((x) => x !== spec)
                                  : [...specialities, spec]
                              )
                            }
                            onDone={() => setEditingDecision(null)}
                            footnote="Decides which endpoints and terms count as key messages."
                          />
                        </DecisionRow>
                      )}
                      <DecisionRow
                        label="Topics"
                        value={selectedAngles.join(" · ") || "None picked"}
                        icon={<LayoutList className="size-4" />}
                        editing={editingDecision === "topics"}
                        onEdit={() => setEditingDecision(editingDecision === "topics" ? null : "topics")}
                      >
                        <ChipChoices
                          label="Include only what matters"
                          options={CONTENT_ANGLES}
                          values={selectedAngles}
                          onToggle={toggleAngle}
                          onDone={() => setEditingDecision(null)}
                        />
                      </DecisionRow>
                      <DecisionRow
                        label="Language"
                        value={language}
                        icon={<Languages className="size-4" />}
                        editing={editingDecision === "language"}
                        onEdit={() => setEditingDecision(editingDecision === "language" ? null : "language")}
                      >
                        <ChoiceGroup
                          label="Write it in"
                          value={language}
                          onChange={(next) => {
                            setLanguage(next);
                            setEditingDecision(null);
                          }}
                          options={LANGUAGES}
                          icon={() => <Languages className="size-4" />}
                        />
                      </DecisionRow>
                    </div>
                    <PlanSectionContinue onClick={() => advanceFrom("audience")} />
                  </CreativePlanSection>

                  {!isPoster && (
                    <>
                    {/* Format and pages — the document's shape, together. Page
                        count used to sit under the visual assets; it is part of
                        the shape, not something attached to it. */}
                    <CreativePlanSection
                      icon={LayoutGrid}
                      title="Format and Pages"
                      summary={`${formatLabel} · ${pagesPicked ? pageCountLabel(pageCount) : "Pick how many pages"}`}
                      state={planState(sectionNeedsYou("format"), sectionOptional("format"))}
                      source="from brief"
                      open={openSection === "format"}
                      onToggle={() => setOpenSection(openSection === "format" ? null : "format")}
                    >
                      <div className="space-y-2">
                        <DecisionRow
                          label="Format"
                          value={formatLabel}
                          icon={<FrameGlyph value={formatLabel} />}
                          editing={editingDecision === "format"}
                          onEdit={() => setEditingDecision(editingDecision === "format" ? null : "format")}
                        >
                          <FormatChoices
                            label="Choose the page shape"
                            value={formatLabel}
                            options={FORMAT_OPTIONS.map((f) => f.label)}
                            hint={(label) => FORMAT_OPTIONS.find((f) => f.label === label)?.sub}
                            onChange={(label) => {
                              const next = FORMAT_OPTIONS.find((f) => f.label === label);
                              if (next) setPageShape(next.id as never);
                              setEditingDecision(null);
                            }}
                          />
                        </DecisionRow>
                        <DecisionRow
                          label="Pages"
                          value={pagesPicked ? `${pageCountLabel(pageCount)} · ${pagesCost.toLocaleString()} credits` : "Not chosen yet"}
                          icon={<Files className="size-4" />}
                          editing={editingDecision === "pages"}
                          onEdit={() => setEditingDecision(editingDecision === "pages" ? null : "pages")}
                        >
                          <CountChoices
                            label="How many pages?"
                            value={pagesPicked ? pageCount : null}
                            max={MAX_PAGES}
                            costPerUnit={CREDITS_PER_PAGE}
                            balance={creditBalance}
                            onChange={(count) => {
                              setInfographicPages(String(count));
                              setPagesPicked(true);
                            }}
                          />
                        </DecisionRow>
                      </div>
                      <PlanSectionContinue onClick={() => advanceFrom("format")} />
                    </CreativePlanSection>
                    </>
                  )}

                </div>
              </>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                STAGE 2: CONTENT BLUEPRINT / PLAN (Expandable Citations)
               ══════════════════════════════════════════════════════════════════ */}
            

            {/* ══════════════════════════════════════════════════════════════════
                UNIFIED FLOATING ACTION PILL AT MIDDLE BOTTOM (Exact Video Twin)
               ══════════════════════════════════════════════════════════════════ */}
            {/* Not while the intake is still running: confirming a plan is not
                on offer until there is one. */}
            {(currentStep !== "brief" || planPhase === "plan") && (
            <ActionBar
              icon={
                barBlock && currentStep === "brief" ? (
                  <AlertTriangle className="size-4.5 shrink-0 text-warn-on-dark" />
                ) : (
                  <CheckCircle2 className="size-4.5 text-ok-on-dark shrink-0" />
                )
              }
              title={
                verifyingSources
                  ? "Checking your sources…"
                  : barBlock && currentStep === "brief"
                    ? barBlock.title
                    : currentStep === "brief"
                      ? "Ready to create creative"
                      : "Ready to generate canvas"
              }
              description={
                barBlock && currentStep === "brief" && !verifyingSources
                  ? barBlock.detail
                  : `Grounded against ${claimsBasis}`
              }
              action={
                <Button
                  disabled={verifyingSources}
                  onClick={() => {
                    if (currentStep === "brief") handleConfirmPlan();
                    // The blueprint approves the structure; the words come
                    // next. Going straight to the studio meant the first read
                    // of the copy happened after the art was paid for.
                    else {
                      setView("studio");
                      setVideoSubStage("studio");
                    }
                  }}
                  className="h-9 px-5 rounded-control text-body font-bold shadow-sm transition-all duration-200 shrink-0 bg-brand hover:bg-brand-deep text-white cursor-pointer hover:-translate-y-0.5"
                >
                  <span>
                    {currentStep === "brief"
                      ? "Confirm Plan and Choose Template"
                      : "Choose Template"}
                  </span>
                  <ArrowRight className="size-3.5 ml-1.5" />
                </Button>
              }
            />
            )}
          </section>
        )
      }
      panel={
        <>
          <PlanChatHeader />

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex gap-2.5 max-w-full",
                  msg.role === "user" ? "ml-auto justify-end" : "mr-auto"
                )}
              >
                {msg.role === "swishx" && (
                  <div className="size-7 rounded-full bg-brand text-white grid place-items-center font-bold text-caption shrink-0 mt-0.5 shadow-2xs">
                    SX
                  </div>
                )}
                <div className="space-y-2 max-w-[88%]">
                  <div
                    className={cn(
                      "rounded-panel p-3 text-body leading-relaxed",
                      msg.role === "user"
                        ? "bg-brand text-white rounded-tr-xs"
                        : "bg-subtle text-ink border border-hair rounded-tl-xs"
                    )}
                  >
                    <FormattedMessageText text={msg.text} />
                  </div>

                  {/* Suggestion Chips in SwishX bubble. Only against a plan —
                      under an intake question they offered changes to
                      something that had not been drawn yet. */}
                  {msg.role === "swishx" && idx === chatMessages.length - 1 && planPhase === "plan" && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(isPoster
                        ? ["Use the Stat Hero template", "Elevate MoA in section 2"]
                        : ["Switch to portrait 3:4", "Use the Stat Hero template", "Elevate MoA in section 2", "Set to 2 pages"]
                      ).map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => handleSendChat(chip)}
                          className="text-label font-semibold text-ink-2 bg-card hover:bg-tint hover:text-brand border border-hair-2 rounded-chip px-2.5 py-1 transition cursor-pointer shadow-2xs"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={chatBottomRef} />
          </div>

          {/* Chat Input Area with Synchronized Docked Action Bar */}
          <div className="p-3 border-t border-hair bg-card shrink-0 space-y-2">
            {/* ── Sub-step 1 Action Bar ── */}
            {currentStep === "brief" && planPhase === "plan" && (
              <div className="rounded-panel border border-brand/20 bg-gradient-to-r from-tint via-white to-tint p-2 shadow-2xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={cn("size-6 rounded-full text-white grid place-items-center shrink-0", barBlock ? "bg-warn" : "bg-ok")}>
                    {barBlock ? <AlertTriangle className="size-3.5" /> : <Check className="size-3.5 stroke-[3]" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-label font-bold text-ink truncate">
                      {barBlock ? barBlock.title : "Plan ready"}
                    </div>
                    <div className="text-micro text-ink-3 truncate">
                      {barBlock ? barBlock.detail : `Grounded against ${claimsBasis}`}
                    </div>
                  </div>
                </div>
                <Button
                  type="button"
                  /* The same check as the plan's own Confirm: a congress, a
                     page count the balance covers, a logo. */
                  onClick={handleConfirmPlan}
                  disabled={verifyingSources}
                  size="sm"
                  className="h-7.5 px-3 rounded-chip text-label font-bold shadow-xs transition-all shrink-0 cursor-pointer bg-brand hover:bg-brand-deep text-white hover:scale-[1.02]"
                >
                  <span>Choose Template</span>
                  <ArrowRight className="size-3 ml-1" />
                </Button>
              </div>
            )}

            {/* ── Sub-step 2 Action Bar ── */}
            

            {/* The same composer as the video plan: the files on this
                message above the field, the plus and send under it. */}
            {planPhase === "intake" && intakeIndex < intakeQuestions.length && (
              <IntakeQuestionCard
                questions={intakeQuestions}
                attachments={briefAttachments}
                onComplete={answerIntakeChoices}
              />
            )}

            <ChatComposer
              value={chatInput}
              onChange={setChatInput}
              onSubmit={() => handleSendChat()}
              placeholder="Ask SwishX or request a change to the plan…"
              attachControl={<ComposerAttachButton onClick={chatFiles.open} label="Attach a file" />}
            >
              <ChatAttachmentRow attachments={chatFiles} />
            </ChatComposer>
          </div>
        </>
      }
      overlay={
        <>
          <Toast message={toastMessage} open={toastOpen} tone={toastTone} />
          {/* The same note dialog the sources uploader and the video flow use:
              a file arrives with a note about what it is for, or it does not
              arrive. */}
          {pendingMedia.length > 0 && (
            <FileNoteDialog
              files={pendingMedia.map((m) => ({
                id: m.id,
                name: m.name,
                kind: "media" as const,
                previewUrl: m.url,
                mediaKind: "image" as const,
              }))}
              title="What is this asset for?"
              prompt="A note and a variant travel with each asset, so it lands in the catalogue as one pack rather than as a file."
              placeholder="e.g. the hero packshot, front of pack"
              variations={brandVariations(brandName)}
              onCancel={() => setPendingMedia([])}
              onConfirm={(notes, variations) => {
                setPackshots((prev) => [
                  ...prev,
                  ...pendingMedia.map((m) => ({
                    ...m,
                    note: notes[m.id].trim(),
                    variation: variations[m.id],
                  })),
                ]);
                setPendingMedia([]);
              }}
            />
          )}

          {editingPackshot && (
            <FileNoteDialog
              files={[{
                id: editingPackshot.id,
                name: editingPackshot.name,
                kind: "media",
                note: editingPackshot.note,
                variation: editingPackshot.variation,
                previewUrl: editingPackshot.previewUrl,
                mediaKind: "image",
              }]}
              title="What is this asset for?"
              prompt="The note and the variant travel with the asset wherever the page places it."
              placeholder="e.g. the hero packshot, front of pack"
              variations={brandVariations(brandName)}
              onCancel={() => setEditingPackshot(null)}
              onConfirm={(notes, variations) => {
                const next = notes[editingPackshot.id].trim();
                setPackshots((prev) =>
                  prev.map((ps) =>
                    ps.id === editingPackshot.id
                      ? { ...ps, note: next, variation: variations[editingPackshot.id] }
                      : ps
                  )
                );
                setEditingPackshot(null);
              }}
            />
          )}

          {pendingReference.length > 0 && (
            <FileNoteDialog
              files={pendingReference.map((r) => ({
                id: r.id,
                name: r.name,
                kind: "media" as const,
                previewUrl: r.previewUrl,
                mediaKind: r.kind,
              }))}
              title="What should we take from this reference?"
              prompt="A reference steers the layout. Saying which part matters is what makes it usable."
              placeholder="e.g. the density of the evidence block"
              onCancel={() => setPendingReference([])}
              onConfirm={(notes) => {
                setReferenceList((prev) => [
                  ...prev,
                  ...pendingReference.map((r) => ({ ...r, note: notes[r.id].trim() })),
                ]);
                setPendingReference([]);
              }}
            />
          )}

          {editingReference && (
            <FileNoteDialog
              files={[{
                id: editingReference.id,
                name: editingReference.name,
                kind: "media",
                note: editingReference.note,
                previewUrl: editingReference.previewUrl,
                mediaKind: editingReference.mediaKind,
              }]}
              title="What should we take from this reference?"
              prompt="The note travels with the reference wherever the layout uses it."
              placeholder="e.g. the density of the evidence block"
              onCancel={() => setEditingReference(null)}
              onConfirm={(notes) => {
                const next = notes[editingReference.id].trim();
                setReferenceList((prev) =>
                  prev.map((r) => (r.id === editingReference.id ? { ...r, note: next } : r))
                );
                setEditingReference(null);
              }}
            />
          )}

          {useCaseDrawerOpen && (
            <ScenarioDrawer
              currentScenarioId={demoScenarioId}
              assetType="infographic"
              title="Use Cases"
              onSelect={loadUseCase}
              onReset={() => {
                const fallback =
                  demoScenarios.find((sc) => sc.id === "mechanism-infographic") ??
                  demoScenarios.find((sc) => sc.inputs.assetType === "infographic")!;
                loadUseCase(fallback);
              }}
              onClose={() => setUseCaseDrawerOpen(false)}
            />
          )}
          {previewDossier && (
            <DossierReaderModal
              dossier={previewDossier}
              onClose={() => setPreviewDossier(null)}
            />
          )}
          <SaveOrDiscardDialog
            open={!!exit.pending}
            destinationLabel={exit.pending?.label}
            onSaveDraft={() => exit.resolve(true)}
            onDiscard={() => exit.resolve(false)}
            onCancel={exit.cancel}
          />
        </>
      }
    />
  );
}

/** The same shell the video plan uses — this was a second copy of it. */
const CreativePlanSection = PlanSectionShell;

