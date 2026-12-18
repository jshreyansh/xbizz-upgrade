import { create } from "zustand";
import { SIDE_PANEL_DEFAULT_WIDTH } from "@/components/patterns/side-panel";
import { creativeDirections } from "@/features/workspace/mock-data";
import type { CaptionStyle } from "@/features/workspace/subtitle-sync";
import type { AppView, AssetType, Audience, AuthView, InspectorTab, LogoMark, OnboardingBeat, PresentationMode } from "@/types/content";
import type { BriefAttachment } from "@/features/workspace/plan-intake";
import type { AdFormatChoice, AdKind, BannerChoice, AdPlacement, AdType } from "@/features/workspace/ad-options";

export type CreationMode = "magic-reel" | "magic-avatar" | "magic-chart" | "scratch";
export type SourceSelectionType = "dossier" | "url" | "text";
export type VideoSubStage = "mode-select" | "source-select" | "intake" | "directions" | "studio";
/** "clone" is Skip to Editor on a cloned project: the studio opens straight on its editor. */
export type StudioEntry = "create" | "review" | "mlr-review" | "clone";

/** What a cloned project was cloned from, for the prompt screen's chip and its preview. */
export interface ClonedFrom {
  title: string;
  kind: AssetType;
  /** The original's status when it was cloned: Draft, In review, Approved or Archived. */
  status: "Draft" | "In review" | "Approved" | "Archived";
  /** The Content Library row, when there is one, for its preview. */
  libraryId?: string;
  /** The brand (dossier or ad subject) it was made for: changing it sends the clone through the whole flow. */
  brandKey: string;
  brandName: string;
  audience?: string;
  updated?: string;
}
/** The plan screen's three states — see planPhase. */
export type PlanPhase = "research" | "intake" | "plan";
/** Which half of the creative plan screen is showing — its own step in the
 *  trail, so the breadcrumb can send you back to it from the canvas. */
export type CreativeStep = "brief" | "template";
export type DocumentType = "infographic" | "deck" | "poster";

export type ChatMessage = {
  role: "user" | "swishx";
  text: string;
  chips?: string[];
  seeded?: boolean;
  /** A storyboard shot the message is about, shown as its frame. */
  shotRef?: { sceneId: string; shotId: string };
  /** A piece of document art the message is about, shown as itself. */
  artRef?: { pageId: number; layerId: string };
};

/**
 * What the Ads plan settled, handed to the Ads studio: the words, the ads that
 * were kept and how the still ads get their look. Everything else is rebuilt
 * from the brand, the branding and the placements.
 */
export interface AdCampaignSnapshot {
  leadMessage: string;
  claimIds: string[];
  closing: string;
  /** AdOutput ids, e.g. "v-16x9", "s-4x5", "b-set", "c-1x1". */
  keptIds: string[];
  look: { mode: "fresh" | "references" | "template"; image?: string; carousel?: string; document?: string };
}

/** What an Ads project is about: a drug, a medical device or a disease. */
export interface AdSubject {
  kind: "drug" | "device" | "disease";
  id: string;
  name: string;
  /** How the ads name the condition, when it isn't the product's own (a disease, or one indication). */
  condition?: string;
}

/** A video being assembled after Publish, so the Content Library can say so. */
export interface PendingRender {
  title: string;
  id: string;
  /** "5 scenes · 50s · HD Motion". */
  detail: string;
  version: string;
}

interface WorkspaceState {
  view: AppView;
  // Magic Video workflow states
  creationMode: CreationMode;
  sourceType: SourceSelectionType;
  sourcePayload: { dossierId?: string; url?: string; text?: string };
  videoSubStage: VideoSubStage;
  assetType: AssetType;
  brief: string;
  /** Suggested from the opening choices, editable in the modal header. */
  projectName: string;
  audience: Audience;
  /** HCP specialities the asset narrows to. Empty means any. */
  specialities: string[];
  goal: string;
  topics: string[];
  /** Which presentations of the brand this project covers. Empty means all. */
  variations: string[];
  /** The label indications the project is about, from the dossier, among those
   *  the picked variants carry. Empty means all of them. */
  indications: string[];
  /** Picked from the areas the indications sit in. */
  therapyAreas: string[];
  market: string;
  intendedUse: string;
  format: string;
  duration: string;
  language: string;
  presentationMode: PresentationMode;
  voice: string;
  music: string;
  /**
   * The plan's choices the editor shows but the store did not hold: who is
   * on screen, and the shape of the story. Written when the plan is
   * confirmed, so the Edit tab's Video section shows what was actually
   * picked rather than a default.
   */
  characters: string[];
  storyStructure: string;
  selectedSourceIds: string[];
  demoScenarioId: string;
  /**
   * How the studio was arrived at. "create" is the flow; "review" is the
   * Content Library opening something already published, which lands on the
   * shared review rather than walking the whole wizard to reach it.
   */
  studioEntry: StudioEntry;
  /** Set while a project is a clone; cleared when a new project starts. */
  clonedFrom: ClonedFrom | null;
  /** The Content Library row the open project was loaded from, if any. */
  libraryAssetId: string | null;
  /** A clone's short prompt skips ahead: the plan screens open on their last step before the editor. Read once by them. */
  cloneJump: boolean;
  creativeStep: CreativeStep;
  directionId: string;
  selectedSceneId: string;
  inspectorTab: InspectorTab;
  selectedQuality: "hd" | "cinematic";
  /** `seeded` marks the opening transcript a studio writes for itself — not
      something the user said, so not an edit. */
  chatMessages: Array<ChatMessage>;
  // Auth & onboarding
  authView: AuthView;
  onboardingBeat: OnboardingBeat;
  isFirstRun: boolean;
  navCollapsed: boolean;
  teamDockOpen: boolean;
  copilotPanelOpen: boolean;
  /** True for the few seconds after a brief is submitted, while the plan
   *  screen shows the grounding research being assembled. */
  planResearching: boolean;
  /**
   * Where the plan screen is between the brief and the accordion.
   *
   * "research" is the wait while the request and its attachments are read,
   * "intake" is the conversation that settles what could not be inferred, and
   * "plan" is the filled-in accordion. Arriving from the brief starts at the
   * top; a demo scenario supplies every answer at once and starts at "plan".
   */
  planPhase: PlanPhase;
  /** What came attached to the brief, so the plan screen can ask about it. */
  briefAttachments: BriefAttachment[];
  /**
   * True when the brief was loaded from the demo drawer rather than typed.
   * A scenario supplies every answer at once, so there is nothing for the
   * intake conversation to ask and the plan screen opens on the accordion.
   * demoScenarioId cannot answer this — it always holds a value.
   */
  briefFromScenario: boolean;
  /** Right inspector width in px. Drag-resizable; persisted by <SidePanel>. */
  copilotPanelWidth: number;
  /** True only mid-drag, so width transitions can be suspended. */
  copilotPanelResizing: boolean;
  /** The brand mark, across every scene and page — see LogoMark. */
  logoMark: LogoMark;
  /** A therapy-grounded project names no product, so it carries no brand mark. */
  unbrandedProject: boolean;
  /** The captions burned into a video: a style, or off. On by default. */
  videoCaptions: CaptionStyle;
  // Infographic / Creative specific states
  pageShape: "3:4" | "16:9" | "A4";
  infographicPages: "1" | "2" | "3" | string;
  infographicTemplate: "stat-hero" | "trial-summary" | "bench-data" | "moa-scroll" | "burden-disease";
  infographicLogoPlacement: "bottom-right" | "bottom-left" | "top-right" | "top-left" | "none";
  infographicActivePage: number;
  /** Which kind of document a Docs project is. A poster takes its format from a congress. */
  documentType: DocumentType;
  /** The congress a poster is for, its presentation type, and which allowed size it uses. */
  congressId: string | null;
  posterType: "poster" | "tip" | "eposter" | "encore" | null;
  posterSizeIndex: number | null;
  /** The third poster question, which depends on the type: what it reports, where the trial is, or where it was first shown. */
  posterFocus: string | null;
  /** A video sent to render from the editor, announced in the Content Library until dismissed. */
  pendingRender: PendingRender | null;
  /** Values for the congress's required items: acceptance code, contact email… */
  posterFields: Record<string, string>;
  /** Ads: the starting point picked, the kind of ad it implies and where it
   *  runs. What gets made follows from the placements. See ad-options. */
  adKind: AdKind;
  adType: AdType;
  adPlacements: AdPlacement[];
  /** Which formats each placement makes; a placement not listed makes all it can. */
  adFormats: AdFormatChoice;
  /** Banner sizes and motion per display placement; one not listed uses the standard five. */
  adBanners: BannerChoice;
  adSubject: AdSubject | null;
  adCampaign: AdCampaignSnapshot | null;
  // Setters
  setView: (view: AppView) => void;
  setSelectedQuality: (quality: "hd" | "cinematic") => void;
  setChatMessages: (messages: Array<ChatMessage>) => void;
  addChatMessage: (message: ChatMessage) => void;
  setCreationMode: (mode: CreationMode) => void;
  setSourceType: (type: SourceSelectionType) => void;
  setSourcePayload: (payload: { dossierId?: string; url?: string; text?: string }) => void;
  setVideoSubStage: (stage: VideoSubStage) => void;
  setAssetType: (assetType: AssetType) => void;
  setBrief: (brief: string) => void;
  setProjectName: (projectName: string) => void;
  setAudience: (audience: Audience) => void;
  setSpecialities: (specialities: string[]) => void;
  setGoal: (goal: string) => void;
  setTopics: (topics: string[]) => void;
  toggleTopic: (topic: string) => void;
  setVariations: (variations: string[]) => void;
  setIndications: (indications: string[]) => void;
  setTherapyAreas: (therapyAreas: string[]) => void;
  setMarket: (market: string) => void;
  setIntendedUse: (intendedUse: string) => void;
  setFormat: (format: string) => void;
  setDuration: (duration: string) => void;
  setLanguage: (language: string) => void;
  setPresentationMode: (presentationMode: PresentationMode) => void;
  setVoice: (voice: string) => void;
  setMusic: (music: string) => void;
  setPlanChoices: (choices: { characters: string[]; storyStructure: string }) => void;
  toggleSource: (sourceId: string) => void;
  setSelectedSourceIds: (sourceIds: string[]) => void;
  setDemoScenarioId: (scenarioId: string) => void;
  setDirectionId: (directionId: string) => void;
  setSelectedSceneId: (selectedSceneId: string) => void;
  setInspectorTab: (inspectorTab: InspectorTab) => void;
  setAuthView: (authView: AuthView) => void;
  setOnboardingBeat: (beat: OnboardingBeat) => void;
  setIsFirstRun: (isFirstRun: boolean) => void;
  setNavCollapsed: (collapsed: boolean) => void;
  setTeamDockOpen: (open: boolean) => void;
  toggleTeamDock: () => void;
  setPlanResearching: (researching: boolean) => void;
  setPlanPhase: (phase: PlanPhase) => void;
  setBriefAttachments: (attachments: BriefAttachment[]) => void;
  setBriefFromScenario: (fromScenario: boolean) => void;
  setCopilotPanelOpen: (open: boolean) => void;
  toggleCopilotPanel: () => void;
  setCopilotPanelWidth: (width: number) => void;
  setCopilotPanelResizing: (resizing: boolean) => void;
  setPageShape: (shape: "3:4" | "16:9" | "A4") => void;
  setInfographicPages: (pages: "1" | "2" | "3" | string) => void;
  setInfographicTemplate: (template: "stat-hero" | "trial-summary" | "bench-data" | "moa-scroll" | "burden-disease") => void;
  setInfographicLogoPlacement: (placement: "bottom-right" | "bottom-left" | "top-right" | "top-left" | "none") => void;
  setLogoMark: (patch: Partial<LogoMark>) => void;
  setVideoCaptions: (style: CaptionStyle) => void;
  setStudioEntry: (entry: StudioEntry) => void;
  setClonedFrom: (from: ClonedFrom | null) => void;
  setLibraryAssetId: (id: string | null) => void;
  setCloneJump: (jump: boolean) => void;
  setCreativeStep: (step: CreativeStep) => void;
  setInfographicActivePage: (page: number) => void;
  setDocumentType: (documentType: DocumentType) => void;
  setCongress: (
    congressId: string | null,
    posterType: "poster" | "tip" | "eposter" | "encore" | null,
    posterSizeIndex: number | null
  ) => void;
  setPosterType: (posterType: "poster" | "tip" | "eposter" | "encore") => void;
  setPosterSizeIndex: (posterSizeIndex: number) => void;
  setPosterFocus: (posterFocus: string) => void;
  setPendingRender: (pendingRender: PendingRender | null) => void;
  setPosterField: (id: string, value: string) => void;
  setAdKind: (adKind: AdKind) => void;
  setAdType: (adType: AdType) => void;
  setAdPlacements: (adPlacements: AdPlacement[]) => void;
  setAdFormats: (adFormats: AdFormatChoice) => void;
  setAdBanners: (adBanners: BannerChoice) => void;
  setAdSubject: (adSubject: AdSubject | null) => void;
  setAdCampaign: (adCampaign: AdCampaignSnapshot | null) => void;
  reset: () => void;
}

const initialState = {
  view: "home" as AppView,
  creationMode: "magic-reel" as CreationMode,
  sourceType: "dossier" as SourceSelectionType,
  sourcePayload: { dossierId: "velmora" },
  videoSubStage: "mode-select" as VideoSubStage,
  assetType: "video" as AssetType,
  projectName: "",
  brief: "Create a concise HCP launch video for dermatologists that explains the clinical need, mechanism, and pivotal evidence for DERMORA.",
  audience: "" as Audience,
  specialities: [] as string[],
  goal: "",
  topics: [] as string[],
  variations: [] as string[],
  indications: [] as string[],
  therapyAreas: [] as string[],
  market: "United States",
  intendedUse: "HCP meeting",
  format: "16:9",
  duration: "60 sec",
  language: "English",
  presentationMode: "narrated" as PresentationMode,
  voice: "Rohan · clear and measured",
  music: "No music",
  characters: [] as string[],
  storyStructure: "",
  selectedSourceIds: [],
  demoScenarioId: "hcp-launch",
  studioEntry: "create" as StudioEntry,
  clonedFrom: null as ClonedFrom | null,
  libraryAssetId: null as string | null,
  cloneJump: false,
  creativeStep: "brief" as CreativeStep,
  directionId: creativeDirections[0].id,
  selectedSceneId: "scene-3",
  inspectorTab: "edit" as InspectorTab,
  selectedQuality: "hd" as "hd" | "cinematic",
  chatMessages: [] as Array<ChatMessage>,
  authView: "signin" as AuthView,
  onboardingBeat: 1 as OnboardingBeat,
  isFirstRun: true,
  navCollapsed: false,
  teamDockOpen: false,
  copilotPanelOpen: true,
  planResearching: false,
  planPhase: "plan" as PlanPhase,
  briefAttachments: [] as BriefAttachment[],
  briefFromScenario: false,
  copilotPanelWidth: SIDE_PANEL_DEFAULT_WIDTH,
  copilotPanelResizing: false,
  pageShape: "3:4" as "3:4" | "16:9" | "A4",
  infographicPages: "1" as "1" | "2",
  infographicTemplate: "stat-hero" as "stat-hero" | "trial-summary" | "bench-data" | "moa-scroll" | "burden-disease",
  infographicLogoPlacement: "bottom-right" as "bottom-right" | "bottom-left" | "top-right" | "top-left" | "none",
  /* Bottom right by default because that is where the job code goes, and the
     mark is normally set beside it. */
  logoMark: {
    source: "brand-kit",
    name: "Meridian Therapeutics · primary mark",
    position: "bottom-right",
    scale: 0.085,
  } as LogoMark,
  unbrandedProject: false,
  videoCaptions: "standard" as CaptionStyle,
  infographicActivePage: 1 as 1 | 2,
  documentType: "infographic" as DocumentType,
  congressId: null as string | null,
  posterType: null as "poster" | "tip" | "eposter" | "encore" | null,
  posterSizeIndex: null as number | null,
  posterFocus: null as string | null,
  pendingRender: null as PendingRender | null,
  posterFields: {} as Record<string, string>,
  adKind: "scratch" as AdKind,
  adType: "product-claim" as AdType,
  adPlacements: ["youtube", "meta-feed", "meta-reels-stories", "google-display"] as AdPlacement[],
  adFormats: {} as AdFormatChoice,
  adBanners: {} as BannerChoice,
  adSubject: null as AdSubject | null,
  adCampaign: null as AdCampaignSnapshot | null,
};

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  ...initialState,
  setSelectedQuality: (selectedQuality) => set({ selectedQuality }),
  setChatMessages: (chatMessages) => set({ chatMessages }),
  addChatMessage: (message) => set((state) => ({ chatMessages: [...state.chatMessages, message] })),
  setView: (view) => {
    const documentWithTransitions = typeof document === "undefined" ? null : document as Document & { startViewTransition?: (update: () => void) => { ready?: Promise<unknown> } };
    const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (documentWithTransitions?.startViewTransition && !reduceMotion) {
      try {
        const transition = documentWithTransitions.startViewTransition(() => set({ view }));
        transition?.ready?.catch(() => {});
      } catch {
        set({ view });
      }
    } else {
      set({ view });
    }
  },
  setCreationMode: (creationMode) => set({ creationMode }),
  setSourceType: (sourceType) => set({ sourceType }),
  setSourcePayload: (sourcePayload) => set({ sourcePayload }),
  setVideoSubStage: (videoSubStage) => set({ videoSubStage }),
  setAssetType: (assetType) => set({ assetType }),
  setBrief: (brief) => set({ brief }),
  setProjectName: (projectName) => set({ projectName }),
  setAudience: (audience) => set({ audience }),
  setSpecialities: (specialities) => set({ specialities }),
  setGoal: (goal) => set({ goal }),
  setTopics: (topics) => set({ topics }),
  toggleTopic: (topic) =>
    set((state) => ({
      topics: state.topics.includes(topic)
        ? state.topics.filter((t) => t !== topic)
        : [...state.topics, topic],
    })),
  setVariations: (variations) => set({ variations }),
  setIndications: (indications) => set({ indications }),
  setTherapyAreas: (therapyAreas) => set({ therapyAreas }),
  setMarket: (market) => set({ market }),
  setIntendedUse: (intendedUse) => set({ intendedUse }),
  setFormat: (format) => set({ format }),
  setDuration: (duration) => set({ duration }),
  setLanguage: (language) => set({ language }),
  setPresentationMode: (presentationMode) => set({ presentationMode }),
  setVoice: (voice) => set({ voice }),
  setMusic: (music) => set({ music }),
  setPlanChoices: ({ characters, storyStructure }) => set({ characters, storyStructure }),
  toggleSource: (sourceId) => set((state) => ({ selectedSourceIds: state.selectedSourceIds.includes(sourceId) ? state.selectedSourceIds.filter((id) => id !== sourceId) : [...state.selectedSourceIds, sourceId] })),
  setSelectedSourceIds: (selectedSourceIds) => set({ selectedSourceIds }),
  setDemoScenarioId: (demoScenarioId) => set({ demoScenarioId }),
  setStudioEntry: (studioEntry) => set({ studioEntry }),
  setClonedFrom: (clonedFrom) => set({ clonedFrom }),
  setLibraryAssetId: (libraryAssetId) => set({ libraryAssetId }),
  setCloneJump: (cloneJump) => set({ cloneJump }),
  setCreativeStep: (creativeStep) => set({ creativeStep }),
  setDirectionId: (directionId) => set({ directionId }),
  setSelectedSceneId: (selectedSceneId) => set({ selectedSceneId }),
  setInspectorTab: (inspectorTab) => set({ inspectorTab }),
  setAuthView: (authView) => set({ authView }),
  setOnboardingBeat: (onboardingBeat) => set({ onboardingBeat }),
  setIsFirstRun: (isFirstRun) => set({ isFirstRun }),
  setNavCollapsed: (navCollapsed) => set({ navCollapsed }),
  setTeamDockOpen: (teamDockOpen) => set({ teamDockOpen }),
  toggleTeamDock: () => set((state) => ({ teamDockOpen: !state.teamDockOpen })),
  setPlanResearching: (planResearching) => set({ planResearching }),
  setPlanPhase: (planPhase) => set({ planPhase }),
  setBriefAttachments: (briefAttachments) => set({ briefAttachments }),
  setBriefFromScenario: (briefFromScenario) => set({ briefFromScenario }),
  setCopilotPanelOpen: (copilotPanelOpen) => set({ copilotPanelOpen }),
  toggleCopilotPanel: () => set((state) => ({ copilotPanelOpen: !state.copilotPanelOpen })),
  setCopilotPanelWidth: (copilotPanelWidth) => set({ copilotPanelWidth }),
  setCopilotPanelResizing: (copilotPanelResizing) => set({ copilotPanelResizing }),
  setPageShape: (pageShape) => set({ pageShape }),
  setInfographicPages: (infographicPages) => set({ infographicPages }),
  setInfographicTemplate: (infographicTemplate) => set({ infographicTemplate }),
  setInfographicLogoPlacement: (infographicLogoPlacement) => set({ infographicLogoPlacement }),
  setLogoMark: (patch) => set((state) => ({ logoMark: { ...state.logoMark, ...patch } })),
  setVideoCaptions: (videoCaptions) => set({ videoCaptions }),
  setInfographicActivePage: (infographicActivePage) => set({ infographicActivePage }),
  setDocumentType: (documentType) => set({ documentType }),
  setCongress: (congressId, posterType, posterSizeIndex) =>
    set({ congressId, posterType, posterSizeIndex, posterFocus: null, posterFields: {} }),
  /* A different type asks a different third question, so its answer goes. */
  setPosterType: (posterType) =>
    set((state) => (state.posterType === posterType ? {} : { posterType, posterFocus: null })),
  setPosterSizeIndex: (posterSizeIndex) => set({ posterSizeIndex }),
  setPosterFocus: (posterFocus) => set({ posterFocus }),
  setPendingRender: (pendingRender) => set({ pendingRender }),
  setPosterField: (id, value) => set((state) => ({ posterFields: { ...state.posterFields, [id]: value } })),
  setAdKind: (adKind) => set({ adKind }),
  setAdType: (adType) => set({ adType }),
  setAdPlacements: (adPlacements) => set({ adPlacements }),
  setAdFormats: (adFormats) => set({ adFormats }),
  setAdBanners: (adBanners) => set({ adBanners }),
  setAdSubject: (adSubject) => set({ adSubject }),
  setAdCampaign: (adCampaign) => set({ adCampaign }),
  reset: () => set(initialState),
}));

/**
 * Dev-only escape hatch for driving the app straight to a screen.
 *
 * Several screens — the studio in particular — sit behind gates that need a
 * real file upload, which makes them unreachable for automated visual checks
 * and slow to reach by hand. Exposing the store in development lets you jump
 * to any state from the console:
 *
 *   __swishxStore.setState({ view: "studio", videoSubStage: "studio" })
 *   __swishxStore.getState().reset()
 *
 * Stripped from production builds by the NODE_ENV check.
 */
if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
  (window as unknown as { __swishxStore?: typeof useWorkspaceStore }).__swishxStore =
    useWorkspaceStore;
}
