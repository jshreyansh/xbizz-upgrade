"use client";

import { CLONE_LONG_PROMPT, ClonedFromChip, cloneJumpStep } from "@/features/workspace/clone-project";
import { useMyName } from "@/features/settings/settings-store";
import { ProjectMenu, ProjectTitle } from "@/features/workspace/project-title";
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  FileText,
  Film,
  FlaskConical,
  Image as ImageIcon,
  Info,
  Layers,
  Megaphone,
  Paperclip,
  Search,
  ShieldCheck,
  Target,
  Upload,
  UserCircle2,
  Users,
  X,
  Mail,
} from "lucide-react";
import { useMemo, useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { SwishXMark } from "@/components/ui/swishx-mark";
import { deriveContentPlan, isRequestSpecific } from "@/features/workspace/content-plan";
import { defaultDemoScenarioId, demoScenarios, type DemoScenario } from "@/features/workspace/demo-scenarios";
import { ScenarioDrawer } from "@/features/workspace/scenario-drawer";
import { planningSources } from "@/features/workspace/mock-data";
import { useBrandName } from "@/features/workspace/brand-catalogue";
import { useEmailStore } from "@/features/workspace/email-store";
import { AUDIENCE_LABEL, EMAIL_PURPOSES, emailSamplePrompts, libraryPieces, senderInfo } from "@/features/workspace/email-options";
import { EmailMaterialsShelf } from "@/features/workspace/email-materials-shelf";
import { ApprovedMaterialsModal } from "@/features/workspace/approved-materials-modal";
import { EmailAboutFields } from "@/features/workspace/email-about-fields";
import { Modal } from "@/components/ui/modal";
import { useAdSubject } from "@/features/workspace/ad-subject";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { cn } from "@/lib/cn";
import type { PlanningSource } from "@/types/content";
import { ScreenHeader } from "@/components/patterns/screen-header";
import { useProjectExit } from "@/features/workspace/project-exit";
import { SaveOrDiscardDialog } from "@/components/patterns/save-or-discard-dialog";
import { VersionChip, type AssetVersion } from "@/features/workspace/version-trail";
import { AUDIENCE_OPTIONS, INITIAL_BRANDS } from "@/features/workspace/brand-modal-data";
import { Portal } from "@/components/ui/portal";
import { AD_KIND_PRESETS, AD_TYPES, adSamplePrompts, brandAdFacts, formatsLabel, prescribersFor, promptKindFor } from "@/features/workspace/ad-options";
import { areasLabel, useProjectIndication } from "@/features/workspace/indication-rows";

import {
  ProjectContextModal,
  type ContextField,
} from "@/features/workspace/project-context-modal";
import {
  AttachmentChip,
  AttachmentPreviewModal,
  attachmentKind,
  type LocalAttachment,
} from "@/features/workspace/chat-attachments";

/* Nothing has been published yet on the way in, so the trail is one entry. */
const DRAFT_ONLY: AssetVersion[] = [
  { label: "Draft v1", state: "current", at: "Saved just now" },
];

const VIDEO_HEADLINES = [
  "What video would you like to create today?",
  "Describe your brief in detail to generate directly from text",
  "Use the example prompts below to start creating an asset",
];

const INFOGRAPHIC_HEADLINES = [
  "What infographic would you like to design today?",
  "Describe your clinical brief to generate directly from approved claims",
  "Use the example prompts below to create a high-impact leave-behind",
];

const AD_HEADLINES = [
  "What ads would you like to create today?",
  "Describe your campaign to generate ads from approved claims",
  "Use the example prompts below to start a campaign",
];

const EMAIL_HEADLINES = [
  "What should this email say?",
  "Describe the email to draft it from approved claims",
  "Use the example prompts below to start an approved email",
];

const PRESENTERS = [
  {
    id: "none",
    name: "No Avatar",
    role: "Voiceover narration and cinematic 3D motion only",
    image: "",
  },
  {
    id: "maya",
    name: "Dr. Maya Kapoor",
    role: "Dermatologist · warm, reassuring",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "rohan",
    name: "Dr. Rohan Mehta",
    role: "Physician · clear, authoritative",
    image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "aisha",
    name: "Dr. Aisha Shah",
    role: "Medical presenter · calm, precise",
    image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "daniel",
    name: "Dr. Daniel Lee",
    role: "Physician · conversational",
    image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "elena",
    name: "Dr. Elena Rostova",
    role: "Oncology specialist · measured",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&q=80",
  },
];

export function CreateScreen({ embedded = false }: { embedded?: boolean }) {
  const myName = useMyName();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    assetType,
    setAssetType,
    brief,
    audience,
    market,
    intendedUse,
    goal,
    topics,
    format,
    pageShape,
    selectedSourceIds,
    demoScenarioId,
    setBrief,
    setAudience,
    setMarket,
    setIntendedUse,
    setFormat,
    setPageShape,
    setTopics,
    setDuration,
    setLanguage,
    setPresentationMode,
    setVoice,
    setMusic,
    toggleSource,
    setSelectedSourceIds,
    setDemoScenarioId,
    setView,
    setPlanResearching,
    setChatMessages,
    setPlanPhase,
    setBriefAttachments,
    setBriefFromScenario,
  } = useWorkspaceStore();
  const exit = useProjectExit();

  const isInfographic = assetType === "infographic";
  const isAd = assetType === "ad";
  const isEmail = assetType === "email";
  const emailSender = useEmailStore((s) => s.sender);
  const emailAudience = useEmailStore((s) => s.audience);
  const emailPurpose = useEmailStore((s) => s.purpose);
  const emailTherapy = useEmailStore((s) => s.therapy);
  const [emailAboutOpen, setEmailAboutOpen] = useState(false);
  const adKind = useWorkspaceStore((s) => s.adKind);
  const adType = useWorkspaceStore((s) => s.adType);
  const adPlacements = useWorkspaceStore((s) => s.adPlacements);
  const adFormats = useWorkspaceStore((s) => s.adFormats);
  const storedProjectName = useWorkspaceStore((s) => s.projectName);
  const activeHeadlines = isAd ? AD_HEADLINES : isEmail ? EMAIL_HEADLINES : isInfographic ? INFOGRAPHIC_HEADLINES : VIDEO_HEADLINES;
  // Longest by character count, which is what decides the wrap.
  const longestHeadline = activeHeadlines.reduce((a, b) => (b.length > a.length ? b : a));

  const [sourceLibraryOpen, setSourceLibraryOpen] = useState(false);
  const [scenarioLibraryOpen, setScenarioLibraryOpen] = useState(false);
  const [activePopover, setActivePopover] = useState<"engine" | "aspect" | "pageshape" | "audience" | "topics" | "character" | "pages" | "template" | null>(null);
  const [selectedPresenterId, setSelectedPresenterId] = useState<string>("maya");
  const selectedPresenter = PRESENTERS.find((p) => p.id === selectedPresenterId) || PRESENTERS[0];
  const [sourceQuery, setSourceQuery] = useState("");
  const [clarificationOpen, setClarificationOpen] = useState(false);
  const [localFiles, setLocalFiles] = useState<LocalAttachment[]>([]);
  const [previewFile, setPreviewFile] = useState<LocalAttachment | null>(null);

  // ── Typewriter Animated Switching Headline Hook ──
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [displayedHeadline, setDisplayedHeadline] = useState(activeHeadlines[0]);
  const [isDeletingHeadline, setIsDeletingHeadline] = useState(false);

  useEffect(() => {
    const currentPhrase = activeHeadlines[headlineIndex % activeHeadlines.length];
    let timer: NodeJS.Timeout;

    if (!isDeletingHeadline) {
      if (displayedHeadline.length < currentPhrase.length) {
        timer = setTimeout(() => {
          setDisplayedHeadline(currentPhrase.slice(0, displayedHeadline.length + 1));
        }, 36);
      } else {
        // Hold full phrase for 4 seconds
        timer = setTimeout(() => {
          setIsDeletingHeadline(true);
        }, 4000);
      }
    } else {
      if (displayedHeadline.length > 0) {
        timer = setTimeout(() => {
          setDisplayedHeadline(currentPhrase.slice(0, displayedHeadline.length - 1));
        }, 18);
      } else {
        // Pause briefly at empty before typing next phrase
        timer = setTimeout(() => {
          setIsDeletingHeadline(false);
          setHeadlineIndex((prev) => (prev + 1) % activeHeadlines.length);
        }, 350);
      }
    }

    return () => clearTimeout(timer);
  }, [displayedHeadline, isDeletingHeadline, headlineIndex, activeHeadlines]);

  const creationMode = useWorkspaceStore((s) => s.creationMode);
  const setCreationMode = useWorkspaceStore((s) => s.setCreationMode);
  const sourceType = useWorkspaceStore((s) => s.sourceType);
  const sourcePayload = useWorkspaceStore((s) => s.sourcePayload);
  const clonedFrom = useWorkspaceStore((s) => s.clonedFrom);
  const setSourcePayload = useWorkspaceStore((s) => s.setSourcePayload);
  const setVideoSubStage = useWorkspaceStore((s) => s.setVideoSubStage);


  const selectedSources = planningSources.filter((source) => selectedSourceIds.includes(source.id));
  const requestIsSpecific = isRequestSpecific(brief);
  const filteredSources = useMemo(() => {
    const query = sourceQuery.trim().toLowerCase();
    return query ? planningSources.filter((source) => `${source.name} ${source.detail}`.toLowerCase().includes(query)) : planningSources;
  }, [sourceQuery]);

  // Attachments live only as long as this screen; free their URLs with it.
  const localFilesRef = useRef<LocalAttachment[]>([]);
  useEffect(() => {
    localFilesRef.current = localFiles;
  }, [localFiles]);
  useEffect(
    () => () => {
      localFilesRef.current.forEach((file) => {
        if (file.previewUrl) URL.revokeObjectURL(file.previewUrl);
      });
    },
    []
  );

  const removeAttachment = (target: LocalAttachment) => {
    // The object URL is ours; nothing else can free it.
    if (target.previewUrl) URL.revokeObjectURL(target.previewUrl);
    setPreviewFile((open) => (open?.id === target.id ? null : open));
    setLocalFiles((current) => current.filter((file) => file.id !== target.id));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setLocalFiles((current) => {
      const known = new Set(current.map((file) => file.name));
      const added = files
        .filter((file) => !known.has(file.name))
        .map((file) => {
          const kind = attachmentKind(file);
          return {
            id: `${file.name}-${file.size}-${file.lastModified}`,
            name: file.name,
            kind,
            // Only media earns a URL — a docx preview is just its name.
            previewUrl: kind === "doc" ? undefined : URL.createObjectURL(file),
          } satisfies LocalAttachment;
        });
      return [...current, ...added];
    });
    event.target.value = "";
  };

  /* From the catalogue, so a brand that only exists in the Product Library
     still answers to its own name. */
  const drugName = useBrandName(sourcePayload.dossierId);
  /* An Ads project can be about a medical device or a disease instead of a drug. */
  const adSubject = useAdSubject();
  const currentBrandName = isAd ? adSubject.brandName : drugName;
  /* The indication and therapy area from the start step, so the examples are
     about what this project is about rather than the brand in general. */
  const projectIndication = useProjectIndication();
  const condition = projectIndication.only?.condition;
  /* One or two indications are named in the examples; more read as a list, so the brand alone. */
  const named = projectIndication.picked.length > 0 ? projectIndication.picked : projectIndication.only ? [projectIndication.only] : [];
  const subjectPhrase = named.length > 0 && named.length <= 2 ? `${currentBrandName} for ${named.map((i) => i.condition ?? i.label).join(" and ")}` : currentBrandName;
  const prescribers = prescribersFor(projectIndication.therapyAreas);

  /* Which of the four context questions is open, or none. Clicking a tile
     above the prompt opens that one; the modal keeps the other three
     reachable so a second change does not mean a second trip. */
  const [contextField, setContextField] = useState<ContextField | null>(null);

  /* Approved materials attached for email */
  const [approvedMaterialsOpen, setApprovedMaterialsOpen] = useState(false);
  const emailAttached = useEmailStore((s) => s.attached);
  const setEmailAttached = useEmailStore((s) => s.setAttached);
  const allLibraryPieces = useMemo(() => (emailTherapy ? [] : libraryPieces(currentBrandName, emailAudience)), [currentBrandName, emailAudience, emailTherapy]);

  /* A clone either skips ahead or walks the whole flow; see clone-project. */
  const cloneFullFlow =
    !!clonedFrom && (currentBrandName.toLowerCase() !== clonedFrom.brandName.toLowerCase() || brief.trim().length > CLONE_LONG_PROMPT);

  const preparePlan = () => {
    if (!requestIsSpecific) {
      setClarificationOpen(true);
      return;
    }
    if (clonedFrom) {
      if (!cloneFullFlow) {
        jumpAhead();
        return;
      }
      /* A new brand or a long rework: every step, asked afresh. */
      setBriefFromScenario(false);
      useWorkspaceStore.getState().setCreativeStep("brief");
    }
    goPlan();
  };

  /** A clone's small change: on to the step before the editor, with the original's answers kept. */
  const jumpAhead = () => {
    if (!clonedFrom) return;
    const w = useWorkspaceStore.getState();
    const step = cloneJumpStep(assetType);
    const said = [
      { role: "user" as const, text: brief },
      {
        role: "swishx" as const,
        text: `I've carried **${clonedFrom.title}** over and made your change. Here's the ${step.toLowerCase()}: check it, then go on to the editor.`,
      },
    ];
    if (assetType === "video") {
      /* The video's storyboard is the studio's first stage. */
      w.setChatMessages(said);
      w.setStudioEntry("create");
      w.setVideoSubStage("studio");
      w.setView("studio");
      return;
    }
    w.setBriefFromScenario(true);
    w.setCloneJump(true);
    if (isInfographic) w.setCreativeStep("template");
    goPlan();
    w.setChatMessages(said);
  };

  /** Into the clone's editor, without the flow. */
  const skipToEditor = () => {
    const w = useWorkspaceStore.getState();
    /* One opening line, so no studio seeds a made-up history: the original's chat stayed with it. */
    w.setChatMessages([
      {
        role: "swishx",
        text: clonedFrom
          ? `This is a clone of **${clonedFrom.title}**, with its content, brand and settings. Its chat and comments stayed with the original, so this conversation starts here.`
          : "Your project is ready to edit.",
        seeded: true,
      },
    ]);
    w.setStudioEntry("clone");
    w.setVideoSubStage("studio");
    w.setView("studio");
  };

  const goPlan = () => {
    const plan = deriveContentPlan({ assetType, brief, audience, market, intendedUse, selectedSourceIds, creationMode, sourceType, sourcePayload });
    setFormat(plan.format);
    setDuration(plan.length);
    setLanguage(plan.language);
    setPresentationMode(plan.presentationMode);
    setVoice(plan.voice);
    setMusic(plan.music);
    const bName = currentBrandName;
    /* A demo scenario is a brief with every answer already supplied, so there
       is nothing for the intake to ask and it opens on the plan. A brief typed
       by a person does not arrive that way. */
    const scenarioDriven = useWorkspaceStore.getState().briefFromScenario;
    const openingLine = {
      role: "user" as const,
      text: brief || `Create a concise ${bName} HCP launch video explaining clinical need, mechanism, and pivotal risk reduction.`,
    };
    /* Only the brief, otherwise. The plan screen writes the rest of this
       conversation itself, because what it says next depends on what it has to
       ask — and until it has asked, there is no plan to announce. */
    setChatMessages(
      scenarioDriven
        ? [
            openingLine,
            {
              role: "swishx" as const,
              text: `I've structured a 5-scene video plan grounded in the **${bName}** dossier and approved claims. You can review the parameters on the left canvas, or chat with me to make any adjustments.`,
            },
          ]
        : [openingLine]
    );
    /* The files travel with the brief. They were local state here and died on
       navigation, so the plan screen invented a list — which is why it could
       never ask what any of them were for. */
    setBriefAttachments(
      localFiles.map((file) => ({ id: file.id, name: file.name, kind: file.kind, previewUrl: file.previewUrl }))
    );
    /* Their previews go with them, so the plan can show each file it asks
       about: this screen no longer frees those URLs when it closes. */
    localFilesRef.current = [];
    setPlanPhase(scenarioDriven ? "plan" : "research");
    // Kick off the grounding research the plan screen shows while it settles.
    setPlanResearching(true);
    setView("directions");
    setVideoSubStage("directions");
  };

  const loadScenario = (scenario: DemoScenario) => {
    setBrief(scenario.inputs.brief);
    setAudience(scenario.inputs.audience);
    setMarket(scenario.inputs.market);
    setIntendedUse(scenario.inputs.intendedUse);
    setSelectedSourceIds(scenario.inputs.selectedSourceIds);
    setDemoScenarioId(scenario.id);
    setBriefFromScenario(true);
    setClarificationOpen(false);
    setLocalFiles([]);
    setScenarioLibraryOpen(false);
  };


  const samplePrompts = useMemo(
    () => isEmail ? emailSamplePrompts(emailAudience, emailSender, emailPurpose, subjectPhrase, prescribers, condition ?? projectIndication.options[0]?.condition ?? "the condition", emailTherapy) : isAd ? adSamplePrompts(promptKindFor(adKind, adType, audience), currentBrandName, condition ?? (adSubject.kind === "disease" ? adSubject.condition : undefined)) : [
      {
        id: "hcp-launch",
        tag: isInfographic ? "HCP Clinical Leave-Behind" : "HCP Launch Video",
        prompt: isInfographic
          ? `Create a high-impact clinical leave-behind for ${prescribers} on ${subjectPhrase}, summarising the pivotal Phase III result, mechanism of action and licensed indication cut-offs.`
          : `Create a concise HCP launch video for ${prescribers} that explains the clinical need, mechanism, and pivotal evidence of ${subjectPhrase}.`,
      },
      {
        id: "moa-efficacy",
        tag: isInfographic ? "3D MoA Cellular Cascade" : "Mechanism and Efficacy",
        prompt: isInfographic
          ? `Design a 3D mechanism of action visual flow showing receptor binding and the downstream effect of ${subjectPhrase}.`
          : `Produce a 45-second clinical education video highlighting the Phase III efficacy endpoints and dosing safety of ${subjectPhrase}.`,
      },
      {
        id: "presenter-briefing",
        tag: isInfographic ? "Clinical Readout and Cut-Offs" : "Clinical Briefing",
        prompt: isInfographic
          ? `Summarise the pivotal trial endpoints with prescribing cut-offs and mandatory ISI fair balance, on ${subjectPhrase}.`
          : `Generate a presenter-led clinical briefing for ${prescribers} explaining the mechanism of action and fair balance safety profile of ${subjectPhrase}.`,
      },
    ],
    [isEmail, emailAudience, emailSender, emailPurpose, emailTherapy, projectIndication.options, currentBrandName, isInfographic, isAd, adKind, adType, audience, condition, subjectPhrase, prescribers, adSubject.kind, adSubject.condition]
  );


  const projectKind = isAd ? "ad" : isEmail ? "email" : isInfographic ? "document" : "video";
  const projectName = isEmail
    ? storedProjectName || `${currentBrandName} · ${EMAIL_PURPOSES[emailPurpose].label} Email`
    : isAd
    ? storedProjectName || `${currentBrandName} · ${AD_KIND_PRESETS[adKind].noun}`
    : sourceType === "dossier"
      ? `${currentBrandName} ${isInfographic ? "HCP Infographic" : "HCP launch"}`
      : isInfographic ? "New Doc Project" : "New Video Project";

  return (
    <div className="min-h-screen flex flex-col bg-subtle" onClick={() => setActivePopover(null)}>
      {/* ─── Top Studio-Matched Header Bar ─── */}
      <ScreenHeader onClose={() => exit.requestExit()}>
        <SwishXMark compact />
        <div className="mx-3 h-5 w-px bg-hair" />

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ProjectTitle kind={projectKind} fallback={projectName} className="text-body font-[800]" />
          </div>
          <div className="mt-0.5 hidden text-micro text-ink-3 sm:block">
            Saved just now · {myName}
          </div>
        </div>


        {/* The brand lives in the context tiles above the input, alongside the
            audience, focus and frame it was chosen with — and clicking one
            opens the same dialog this did. A second entry point in the header
            reopened the whole start modal to change one of four answers that
            are already on screen. */}

        <div className="ml-auto flex items-center gap-2">
          <ProjectMenu kind={projectKind} fallback={projectName} />
          {/* Sample Briefs Button moved to Top Header */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setScenarioLibraryOpen(true)}
            className="gap-1.5 text-body font-bold text-ink-2 hover:text-brand hover:bg-tint transition cursor-pointer"
          >
            <FlaskConical className="size-3.5 text-brand" />
            <span>Sample Briefs</span>
          </Button>
          {/* The version sits with the header actions on every stage, as in the editors. */}
          <VersionChip versions={DRAFT_ONLY} variant="button" />
        </div>
      </ScreenHeader>

      {/* Center stage */}
      <main className={cn("flex-1 flex flex-col items-center justify-center px-4", isEmail ? "py-6" : "py-8 sm:py-14")}>
        <div className="w-full flex flex-col items-center space-y-5">
          {/* ── Hero Heading ──
              The headline types itself and cycles between phrases of very
              different lengths, so its height changed mid-animation and shoved
              the prompt box down the page. A fixed min-height cannot fix that:
              how many lines the longest phrase takes depends on the width.

              So the box is sized by an invisible copy of the LONGEST phrase —
              cursor included, since that can tip a line into wrapping — and the
              live headline is laid over it. The reserve is therefore always the
              worst case at whatever width you are at, and nothing below moves. */}
          <div className="relative w-full max-w-[840px] text-center">
            <h1
              aria-hidden
              className="invisible text-display-lg sm:text-hero md:text-hero-lg font-[850] tracking-tight"
            >
              {longestHeadline}
              <span className="inline-block w-[3px] ml-2" />
            </h1>
            {/* Top-aligned, not centred. Centring in a two-line reserve puts a
                one-line phrase ~25px lower than a two-line one, so the headline
                still jumped — including mid-typing, the moment a long phrase
                wrapped. Anchored to the top, the first line never moves and the
                second simply appears beneath it. */}
            {/* Plain text flow, NOT flex. As a flex container the caret was a
                separate flex item, so flex-wrap dropped it onto a line of its
                own below the text instead of trailing the last word. Inline,
                it sits at the end of the final line and wraps with it. */}
            <h1 className="absolute inset-x-0 top-0 text-center text-display-lg sm:text-hero md:text-hero-lg font-[850] text-ink tracking-tight">
              {displayedHeadline || "\u00A0"}
              <span
                className="ml-2 inline-block h-[0.85em] w-[3px] rounded-full bg-brand align-middle animate-cursor-blink"
                aria-hidden="true"
              />
            </h1>
          </div>

          {/* ── Prominently Wide AI Chat Input Box ── */}
          {/* A clone's original peeks out from behind the box's top-left corner, like a card under the one you're writing on. */}
          <div className={cn("relative w-full max-w-[940px]", clonedFrom && "pt-11")}>
          {clonedFrom && <ClonedFromChip from={clonedFrom} />}
          <div className="relative z-10 w-full rounded-card border border-hair bg-card shadow-float focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10 transition-all duration-200">
            {/* ── What this prompt is already grounded in ──
                Above the box, not under it. These are the answers the start
                modal already took, and they qualify what you are about to
                type: under the input they read as a footnote about the page;
                over it they read as the context the next sentence is written
                into.

                Each one is a control, not a label. Clicking a tile opens the
                same four questions the start modal asked, on the one you
                clicked — because sending someone back through intake to change
                an audience turns a two-second correction into a five-step
                detour. */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-hair px-3 py-2.5">
              {(isAd
                ? [
                    { id: "brand" as const, icon: ShieldCheck, label: [currentBrandName, adSubject.kind === "disease" ? "" : projectIndication.short].filter(Boolean).join(" · "), sub: [adSubject.kind === "device" ? "Medical device" : adSubject.kind === "disease" ? "Disease" : "Dossier", areasLabel(projectIndication.therapyAreas)].join(" · "), tinted: true },
                    {
                      id: "audience" as const,
                      icon: Users,
                      label: AUDIENCE_OPTIONS.find((a) => a.id === audience)?.title ?? audience ?? "Audience",
                      sub: "Audience",
                      tinted: false,
                    },
                    { id: "adType" as const, icon: Target, label: AD_TYPES.find((t) => t.id === adType)?.label ?? "Product Claim Ads", sub: "Branding", tinted: false },
                    {
                      id: "placements" as const,
                      icon: Megaphone,
                      label: `${adPlacements.length} ${adPlacements.length === 1 ? "placement" : "placements"}`,
                      sub: "Runs on",
                      tinted: false,
                    },
                    /* Not a question of its own: what gets made follows from
                       the placements, so this opens them. */
                    {
                      id: "placements" as const,
                      icon: Layers,
                      label: formatsLabel(adPlacements, adFormats),
                      sub: "Makes",
                      tinted: false,
                    },
                  ]
                : isEmail
                  ? [
                      {
                        id: "brand" as const,
                        icon: ShieldCheck,
                        label: [currentBrandName, projectIndication.short].filter(Boolean).join(" · "),
                        sub: ["Dossier", areasLabel(projectIndication.therapyAreas)].join(" · "),
                        tinted: true,
                      },
                      { id: "email" as const, icon: Users, label: AUDIENCE_LABEL[emailAudience].title, sub: "Audience", tinted: false },
                      { id: "email" as const, icon: Mail, label: `${senderInfo(emailSender, emailAudience).label} · ${EMAIL_PURPOSES[emailPurpose].label}`, sub: "Who sends it · what it's for", tinted: false },
                    ]
                : [
                {
                  id: "brand" as const,
                  icon: ShieldCheck,
                  label: [currentBrandName, projectIndication.short].filter(Boolean).join(" · "),
                  sub: ["Dossier", areasLabel(projectIndication.therapyAreas)].join(" · "),
                  tinted: true,
                },
                {
                  id: "audience" as const,
                  icon: Users,
                  label: AUDIENCE_OPTIONS.find((a) => a.id === audience)?.title ?? audience ?? "Audience",
                  sub: "Audience",
                  tinted: false,
                },
                {
                  id: "topics" as const,
                  icon: Layers,
                  label: `${topics.length} ${topics.length === 1 ? "topic" : "topics"}`,
                  sub: "Focus",
                  tinted: false,
                },
                {
                  id: "frame" as const,
                  icon: Film,
                  label: isInfographic ? pageShape : format,
                  sub: "Frame size",
                  tinted: false,
                },
              ]).map((chip) => {
                const Icon = chip.icon;
                return (
                  <button
                    key={chip.sub}
                    type="button"
                    onClick={() => (chip.id === "email" ? setEmailAboutOpen(true) : setContextField(chip.id))}
                    title={`Change ${chip.sub.toLowerCase()}`}
                    className={cn(
                      "group flex cursor-pointer items-center gap-2 rounded-control border px-2.5 py-1.5 text-left transition",
                      chip.tinted
                        ? "border-tint-line bg-tint hover:border-brand"
                        : "border-hair-2 bg-card hover:border-brand"
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-chip",
                        chip.tinted ? "bg-brand/15 text-brand-deep" : "bg-subtle text-brand"
                      )}
                    >
                      <Icon className="size-3.5" />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block truncate text-label font-bold leading-tight",
                          chip.tinted ? "text-brand-deep" : "text-ink"
                        )}
                      >
                        {chip.label}
                      </span>
                      <span className="block text-micro leading-tight text-ink-4">{chip.sub}</span>
                    </span>
                    <ChevronDown className="size-2.5 shrink-0 text-ink-4 opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                );
              })}

              {selectedSources.map((source) => {
                const dynamicSource = {
                  ...source,
                  name: source.name.replace(/DERMORA/g, currentBrandName),
                };
                return (
                  <SourceChip key={source.id} source={dynamicSource} onRemove={() => toggleSource(source.id)} />
                );
              })}
              {localFiles.map((file) => (
                <AttachmentChip
                  key={file.id}
                  file={file}
                  onOpen={file.kind === "doc" ? undefined : () => setPreviewFile(file)}
                  onRemove={() => removeAttachment(file)}
                />
              ))}
            </div>

            <div className="p-6 pb-3">
              <textarea
                value={brief}
                onChange={(e) => {
                  setBrief(e.target.value);
                  /* Typing over a loaded scenario makes it your brief, and
                     yours has not answered anything yet. */
                  setBriefFromScenario(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) preparePlan();
                }}
                rows={isEmail ? 3 : 4}
                placeholder={
                  isEmail
                    ? "Describe the email: who it's for, the one thing it should say, and what you want the doctor to do next."
                    : isAd
                    ? `Describe the campaign: who it's for, the message, and where people should land (e.g. "Launch ${currentBrandName} to adults with plaque psoriasis and drive sign-ups to the savings card")…`
                    : `Ask SwishX or describe what you want to create (e.g. "Create a concise ${currentBrandName} HCP launch video for dermatologists explaining clinical need, mechanism, and pivotal PASI 90 evidence")…`
                }
                className="w-full resize-none bg-transparent text-subhead leading-relaxed outline-none placeholder:text-ink-4 text-ink font-normal"
              />
            </div>

            {isEmail && !emailTherapy && !EMAIL_PURPOSES[emailPurpose].unbranded && (
              <EmailMaterialsShelf pieces={allLibraryPieces} attached={emailAttached} brandName={currentBrandName} onChange={setEmailAttached} onBrowse={() => setApprovedMaterialsOpen(true)} />
            )}

            {/* Bottom Toolbar */}
            <div
              className="relative flex items-center justify-between gap-2 border-t border-hair bg-canvas/95 px-3.5 py-2.5 rounded-b-[26px]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                {/* Attach file button shortcut */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-chip px-2.5 py-1.5 text-label font-medium text-ink-3 hover:text-brand hover:bg-tint transition-colors cursor-pointer"
                >
                  <Paperclip className="size-3.5" />
                  <span>Attach</span>
                </button>
              </div>

              {/* A clone says where Send will take it, and offers the editor straight away. */}
              {clonedFrom && (
                <span className="hidden min-w-0 truncate text-label text-ink-4 md:block">
                  {cloneFullFlow
                    ? currentBrandName.toLowerCase() !== clonedFrom.brandName.toLowerCase()
                      ? `New brand: goes through every step`
                      : `Over ${CLONE_LONG_PROMPT} characters: goes through every step`
                    : `Send goes to the ${cloneJumpStep(assetType).toLowerCase()}`}
                </span>
              )}
              {/* Far Right Bottom Action: Send Arrow CTA */}
              <div className="flex items-center gap-2.5 ml-auto shrink-0 pl-2">
                {clonedFrom && (
                  <Button size="sm" variant="secondary" onClick={skipToEditor} className="gap-1.5 font-bold">
                    Skip to Editor
                    <ArrowRight className="size-3.5" />
                  </Button>
                )}
                <button
                  type="button"
                  onClick={preparePlan}
                  disabled={!brief.trim()}
                  title="Generate Plan (⌘↵)"
                  aria-label="Generate Plan"
                  className="grid size-8 place-items-center rounded-control bg-brand hover:bg-brand-deep text-white shadow-sm transition-all duration-150 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer hover:shadow-md hover:scale-105"
                >
                  <ArrowUp className="size-4 stroke-[2.8]" />
                </button>
              </div>
            </div>
          </div>
          </div>

          {/* Clarification warning */}
          {clarificationOpen && (
            <div className="w-full max-w-[940px] rounded-panel border border-[#f0cfa0] bg-[#fffbf2] p-4 text-body-lg text-[#78531d] shadow-2xs">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 size-4 shrink-0 text-[#b57314]" />
                <div>
                  <b className="font-bold">Add a little more detail before continuing.</b>
                  <p className="mt-0.5 leading-relaxed text-[#8c672e]">
                    Mention the topic, disease state, evidence point, or launch objective so SwishX can recommend an appropriate storyboard structure.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── Example Prompts — BELOW the input ── */}
          <div className="w-full max-w-[940px] flex flex-col gap-3 pt-2">
            {samplePrompts.map((sample) => {
              const isSelected = brief.trim() === sample.prompt.trim();
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setBrief(sample.prompt);
                      setSelectedSourceIds(["dermora-core", "dermora-claims", "dermora-brand"]);
                  }}
                  className={cn(
                    "group flex items-center justify-between gap-3.5 rounded-panel border p-2.5 px-3.5 text-left transition-all duration-150 cursor-pointer shadow-2xs hover:shadow-xs",
                    isSelected
                      ? "border-brand bg-tint/70 ring-2 ring-brand/15 shadow-xs"
                      : "border-hair bg-card hover:border-brand hover:bg-[#fffcfb]"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="inline-flex items-center rounded-chip bg-tint px-2 py-0.5 text-label font-extrabold text-brand-deep border border-tint-line shrink-0">
                      {sample.tag}
                    </span>
                    <span className="text-body text-ink font-medium leading-normal line-clamp-1 flex-1">
                      &ldquo;{sample.prompt}&rdquo;
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-label font-bold text-brand opacity-80 group-hover:opacity-100 shrink-0 ml-2">
                    <span className="hidden sm:inline">Use Prompt</span>
                    <ArrowRight className="size-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileUpload} />

      {previewFile && <AttachmentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />}

      {/* The start modal's four questions, asked again from here. Update
          rather than Start Project, because this amends a project that
          already exists. */}
      {emailAboutOpen && (
        <Modal
          open
          onClose={() => setEmailAboutOpen(false)}
          title="About This Email"
          description="Who it's for and who sends it decide what can be personalised."
          size="lg"
          footer={
            <div className="flex justify-end">
              <Button onClick={() => setEmailAboutOpen(false)} className="px-5 font-bold">
                Done
              </Button>
            </div>
          }
        >
          <EmailAboutFields withAudience />
        </Modal>
      )}
      {isEmail && approvedMaterialsOpen && (
        <ApprovedMaterialsModal
          open={approvedMaterialsOpen}
          onClose={() => setApprovedMaterialsOpen(false)}
          brandName={currentBrandName}
          audience={emailAudience}
          allPieces={allLibraryPieces}
          selectedIds={emailAttached}
          onConfirm={setEmailAttached}
        />
      )}
      {contextField && (
        <ProjectContextModal
          ad={isAd}
          open={contextField}
          context={{
            adType,
            placements: adPlacements,
            formats: adFormats,
            brandId:
              INITIAL_BRANDS.find(
                (b) => b.name.toLowerCase() === currentBrandName.toLowerCase()
              )?.id ?? INITIAL_BRANDS[0].id,
            audience: audience ?? "HCP",
            topics,
            shape: (isInfographic ? pageShape === "3:4" : format === "9:16") ? "portrait" : "landscape",
          }}
          onClose={() => setContextField(null)}
          onSave={(next) => {
            const brand = INITIAL_BRANDS.find((b) => b.id === next.brandId);
            if (brand && brand.name.toLowerCase() !== currentBrandName.toLowerCase()) {
              /* Another product has other indications: start again from all of them. */
              useWorkspaceStore.getState().setIndications([]);
              useWorkspaceStore.getState().setTherapyAreas([]);
            }
            if (brand) setSourcePayload({ dossierId: brand.id });
            setAudience(next.audience);
            if (isAd) {
              const store = useWorkspaceStore.getState();
              /* A brand with a boxed warning cannot run reminder ads. */
              const blocked = next.adType === "reminder" && brand && brandAdFacts(brand.id).boxedWarning;
              store.setAdType(blocked ? "product-claim" : next.adType ?? adType);
              store.setAdPlacements(next.placements ?? adPlacements);
              store.setAdFormats(next.formats ?? adFormats);
              setContextField(null);
              return;
            }
            setTopics(next.topics);
            // Each flow calls the same two shapes by its own name.
            if (isInfographic) setPageShape(next.shape === "portrait" ? "3:4" : "16:9");
            else setFormat(next.shape === "portrait" ? "9:16" : "16:9");
            setContextField(null);
          }}
        />
      )}

      {sourceLibraryOpen && (
        <SourceLibraryModal
          selectedIds={selectedSourceIds}
          query={sourceQuery}
          onQueryChange={setSourceQuery}
          sources={filteredSources}
          onToggle={toggleSource}
          onUpload={() => { setSourceLibraryOpen(false); fileInputRef.current?.click(); }}
          onClose={() => setSourceLibraryOpen(false)}
          brandName={currentBrandName}
        />
      )}
      {scenarioLibraryOpen && (
        <ScenarioDrawer
          currentScenarioId={demoScenarioId}
          onSelect={loadScenario}
          onReset={() => loadScenario(demoScenarios.find((s) => s.id === defaultDemoScenarioId) ?? demoScenarios[0])}
          onClose={() => setScenarioLibraryOpen(false)}
        />
      )}
      <SaveOrDiscardDialog
        open={!!exit.pending}
        destinationLabel={exit.pending?.label}
        onSaveDraft={() => exit.resolve(true)}
        onDiscard={() => exit.resolve(false)}
        onCancel={exit.cancel}
      />
    </div>
  );
}

function SourceChip({ source, onRemove }: { source: PlanningSource; onRemove: () => void }) {
  const approved = source.status === "current" && source.kind !== "reference";
  const color =
    source.kind === "brand" ? "bg-ok-bg text-[#355f4e]"
    : source.kind === "claims" ? "bg-[#eef1f7] text-[#4f5f78]"
    : source.kind === "reference" ? "bg-[#f3eee8] text-[#705f4d]"
    : "bg-[#f5ece8] text-[#775548]";
  return (
    <span className={cn("flex min-h-9 max-w-full items-center gap-2 rounded-chip px-2.5 text-body font-medium border border-hair", color)}>
      <FileText className="size-3.5 shrink-0 opacity-75" />
      <span className="max-w-[210px] truncate">{source.name}</span>
      {approved && <span className="rounded-chip bg-white/65 px-1.5 py-0.5 text-caption font-semibold opacity-80">Current</span>}
      <button onClick={onRemove} className="grid size-5 shrink-0 place-items-center rounded-full opacity-60 hover:bg-white/70 hover:opacity-100 transition" aria-label={`Remove ${source.name}`}>
        <X className="size-3" />
      </button>
    </span>
  );
}


function SourceLibraryModal({
  selectedIds,
  query,
  onQueryChange,
  sources,
  onToggle,
  onUpload,
  onClose,
  brandName = "Brand",
}: {
  selectedIds: string[];
  query: string;
  onQueryChange: (q: string) => void;
  sources: PlanningSource[];
  onToggle: (id: string) => void;
  onUpload: () => void;
  onClose: () => void;
  brandName?: string;
}) {
  return (
    <Portal>
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/38 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true">
      <div className="flex max-h-[85vh] w-full max-w-[620px] flex-col rounded-card border border-white/60 bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-hair p-5">
          <div>
            <div className="text-label font-bold uppercase tracking-[0.12em] text-brand">Regulatory Sources</div>
            <h3 className="text-title font-semibold">Attach Verified Evidence</h3>
          </div>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-full text-ink-3 hover:bg-ok-bg" aria-label="Close"><X className="size-4" /></button>
        </div>
        <div className="p-4 border-b border-hair">
          <div className="flex items-center gap-2 rounded-control border border-hair bg-canvas px-3 py-2">
            <Search className="size-4 text-ink-3" />
            <input value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder="Search FDA labels, trial protocols, brand assets…" className="w-full bg-transparent text-body-lg outline-none" />
          </div>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {sources.map((source) => {
            const active = selectedIds.includes(source.id);
            return (
              <div key={source.id} className={cn("flex items-center justify-between rounded-control border p-3 transition", active ? "border-hair-3 bg-ok-bg" : "border-hair bg-card")}>
                <div className="min-w-0 flex-1 pr-3">
                  <b className="block truncate text-body-lg font-semibold">{source.name.replace(/DERMORA/g, brandName)}</b>
                  <span className="block truncate text-body text-ink-3">{source.detail.replace(/DERMORA/g, brandName)}</span>
                </div>
                <Button size="sm" variant={active ? "secondary" : "primary"} onClick={() => onToggle(source.id)} className="shrink-0 text-body">
                  {active ? "Remove" : "Attach"}
                </Button>
              </div>
            );
          })}
        </div>
        <div className="flex items-center justify-between border-t border-hair p-4">
          <Button variant="secondary" size="sm" onClick={onUpload} className="gap-1.5"><Upload className="size-3.5" /> Upload Document</Button>
          <Button size="sm" onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
    </Portal>
  );
}
