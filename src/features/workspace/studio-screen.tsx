"use client";

import { useMyName } from "@/features/settings/settings-store";
import {
  AlertCircle,
  ArrowLeft,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  ChevronUp,
  Download,
  Mail,
  Pencil,
  Expand,
  FileCheck2,
  Film,
  History,
  Image as ImageIcon,
  Layers,
  Stamp,
  Languages,
  Music,
  RectangleHorizontal,
  ListOrdered,
  Gauge,
  UserRound,
  LayoutPanelTop,
  Maximize2,
  ShieldCheck,  MessageCircle,
  MessageSquareQuote,
  MessageSquarePlus,
  Mic2,
  MoreHorizontal,
  Move,
  Music2,
  Package,
  PanelRight,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ScanLine,
  Share2,
  Sliders,
  SlidersHorizontal,
  Tag,
  Timer,
  Type,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useMemo, useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { RequestModal } from "@/components/patterns/request-modal";
import { SwishXMark } from "@/components/ui/swishx-mark";
import { scenes } from "@/features/workspace/mock-data";
import {
  DynamicSceneComposition,
  MasterVideoSequenceComposition,
} from "@/features/workspace/video-composition";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { ShareReviewModal } from "@/features/workspace/share-review-modal";
import { cn } from "@/lib/cn";
import { FormattedMessageText, ChatChips } from "@/features/workspace/chat-message";
import {
  listSuggestions,
  useSuggestionQueue,
  type Suggestion,
} from "@/features/workspace/suggestion-queue";
import { InspectorTabButton, InspectorTabStrip, ReadOnlyChatNote } from "@/components/patterns/inspector-tabs";
import { Modal } from "@/components/ui/modal";
import { ChapterScrubber } from "@/features/workspace/chapter-scrubber";
import { VersionChip, buildVersions } from "@/features/workspace/version-trail";
import { stamp, VersionHistoryButton, VIDEO_SESSIONS } from "@/features/workspace/version-history";
import { RenderStartedModal } from "@/features/workspace/render-started-modal";
import { ReviewStatusBanner, useAssetReview } from "@/features/review/asset-review";
import type { PendingRender } from "@/features/workspace/workspace-store";
import { useRouter } from "next/navigation";
import type { EvidenceState, InspectorTab, Scene, Shot } from "@/types/content";
import { SCRIPT_EDITING_ENABLED } from "@/features/workspace/script-scene-card";
import {
  FramePreview,
  RegenerateShotModal,
  ShotPreviewModal,
  ShotReference,
  StoryboardSceneTile,
  StoryboardSummary,
  storyShots,
  type StoryboardLayout,
} from "@/features/workspace/storyboard";
import { NarrationPlayer } from "@/features/workspace/narration-player";
import { useShotPreviews } from "@/features/workspace/use-shot-previews";
import { DevShapeMenuItems } from "@/features/workspace/dev-shape-menu";
import { ProjectMenu, ProjectTitle } from "@/features/workspace/project-title";
import { GenerationProgress, type GenerationStep } from "@/features/workspace/generation-progress";
import { APPROVED_CLAIMS, citationsFor, claimUsage } from "@/features/workspace/script-claims";
import { ClaimsPanel } from "@/features/workspace/claims-panel";
import { ChatComposer } from "@/components/patterns/chat-composer";
import { useBrandName } from "@/features/workspace/brand-catalogue";
import { ChatAttachmentRow, useChatAttachments } from "@/features/workspace/chat-attachments";
import { ShotGeneratingFrame } from "@/features/workspace/background-keyframes";
import { LOGO_CORNERS, LogoWatermark } from "@/features/workspace/logo-watermark";
import { VideoSettings, type VideoSettingRow } from "@/features/workspace/video-settings";
import { ComposerTray } from "@/components/patterns/composer-tray";
import { presenterImage } from "@/features/workspace/presenters";
import { SceneAvatarLayer } from "@/features/workspace/scene-avatar";
import {
  CommentsModal,
  ElementActionBar,
  ELEMENT_LABELS,
  sceneAnchor,
  type AssetComment,
} from "@/features/workspace/asset-comments";
import { ReviewComments } from "@/features/workspace/review-comments";
import { MediaPlaceholder } from "@/features/workspace/media-placeholder";
import { elementMotion, motionTransition } from "@/features/workspace/element-motion";
import { ShotCards } from "@/features/workspace/shot-cards";
import { sceneAssets, shotIdsOf } from "@/features/workspace/scene-generation";
import { SceneProgressStrip } from "@/features/workspace/scene-progress-strip";
import { SceneGraphLayer } from "@/features/workspace/scene-graph";
import { SubtitleStrip, SubtitleSyncPanel } from "@/features/workspace/subtitle-sync";
import { EditorToolbar, ToolButton } from "@/features/workspace/editor-toolbar";
import { CaptionsMenu, videoSelection } from "@/features/workspace/video-toolbar";
import { EMPTY_STYLE, textStyleCss, type TextStyle } from "@/features/workspace/canvas-text-toolbar";
import { ScreenHeader } from "@/components/patterns/screen-header";
import { useProjectExit } from "@/features/workspace/project-exit";
import { SaveOrDiscardDialog } from "@/components/patterns/save-or-discard-dialog";
import { LogoMark } from "@/components/ui/logo-mark";
import { ActionBar } from "@/components/patterns/action-bar";
import { WorkbenchLayout } from "@/components/patterns/workbench-layout";
import { PreviewPublishModal } from "@/features/workspace/preview-publish-modal";
import { useMlrReview } from "@/features/workspace/mlr-review";

import { Portal } from "@/components/ui/portal";
import { Toast, useToast } from "@/components/patterns/toast";

/**
 * The generation schedule, in milliseconds from the moment the editor opens.
 *
 * Structure lands across every scene inside the first ten seconds; the media
 * arrives in sequence between twenty and fifty. Real render durations rather
 * than a demo tempo: an image or a motion asset is tens of seconds of work,
 * and pretending otherwise would design the UI around a wait that does not
 * exist. Module scope because the scene strip reports against the same clock
 * the generator runs on, and two copies would drift.
 */
const STRUCTURE_BY = 10_000;
const MEDIA_FIRST = 20_000;
const MEDIA_LAST = 50_000;

const evidenceConfig: Record<EvidenceState, { label: string; className: string }> = {
  approved: { label: "Approved", className: "bg-[#e5f1e9] text-[#2d6749]" },
  supported: { label: "Supported", className: "bg-[#e8eef6] text-[#45617e]" },
  changed: { label: "Changed", className: "bg-warn-bg text-warn" },
  unsupported: { label: "Unsupported", className: "bg-[#danger-soft] text-danger" },
};

/**
 * Which later beats a change to one beat invalidates. Narration is not a list
 * of independent lines: rewrite the burden in the intro and the evidence and
 * dosing beats that reference it no longer follow. Editing one scene therefore
 * pulls its dependents in rather than leaving the script quietly inconsistent.
 */
/** What a rewritten beat gains. Enough to see the line actually changed. */
const REWRITE_CLAUSE_BY_TAG: Record<string, string> = {
  "Intro":         " Daily function and quality of life are affected alongside the visible signs.",
  "Clinical Need": " Many patients remain inadequately controlled on current therapy.",
  "Mechanism":     " Selective binding keeps activity to the intended pathway.",
  "Evidence":      " The primary endpoint was met at week 24 in the pivotal trial.",
  "Dosing":        " Once-daily dosing requires no titration.",
  "Safety":        " The adverse event profile was consistent with the approved label.",
  "Outro":         " Full prescribing information is available in the approved label.",
};

const TAG_DEPENDENTS: Record<string, string[]> = {
  "Intro":         ["Evidence", "Dosing"],
  "Clinical Need": ["Evidence", "Dosing"],
  "Mechanism":     ["Evidence"],
  "Evidence":      ["Outro"],
  "Dosing":        ["Safety", "Outro"],
  "Safety":        ["Outro"],
  "Outro":         [],
};

/* Storyboard → Video Editor, reported per scene. */
function editorOpenSteps(sceneCount: number): GenerationStep[] {
  const perScene: GenerationStep[] = [];
  for (let i = 1; i <= sceneCount; i += 1) {
    perScene.push({ label: `Laid out scene ${i} copy and element boxes`, seconds: 0.36 });
    perScene.push({ label: `Timed scene ${i} entrances and exits`, seconds: 0.26 });
  }
  return [
    { label: "Parsed the storyboard", seconds: 0.5 },
    { label: "Resolved frame size and safe areas", seconds: 0.4 },
    ...perScene,
    { label: "Placed the presenter avatar", seconds: 0.45 },
    { label: "Placed the brand mark and watermark", seconds: 0.4 },
    { label: "Reserved the fair balance band", seconds: 0.4 },
    { label: "Queued art layers for background render", seconds: 0.5 },
    { label: "Queued motion and voiceover jobs", seconds: 0.45 },
  ];
}

/* Video Editor → Share & Review, reported per scene. */
function masterRenderSteps(sceneCount: number, cinematic: boolean): GenerationStep[] {
  const perScene: GenerationStep[] = [];
  for (let i = 1; i <= sceneCount; i += 1) {
    perScene.push({ label: `Rendered scene ${i} visual kinematics`, seconds: 0.32 });
    perScene.push({ label: `Synced scene ${i} voiceover to frame`, seconds: 0.24 });
  }
  return [
    { label: "Parsed storyboard scenes and timing", seconds: 0.5 },
    { label: "Allocated cloud render workers", seconds: 0.45 },
    { label: `Set output profile, ${cinematic ? "Cinematic 4K" : "HD Motion"}`, seconds: 0.4 },
    ...perScene,
    { label: "Built 3D lighting and camera passes", seconds: 0.6 },
    { label: "Mixed the voiceover bed", seconds: 0.45 },
    { label: "Burned in subtitles and on-screen copy", seconds: 0.5 },
    { label: "Linked citations to FDA label §5.1", seconds: 0.45 },
    { label: "Verified fair balance across every scene", seconds: 0.5 },
    { label: "Encoded the final master", seconds: 0.8 },
  ];
}

export function StudioScreen() {
  const myName = useMyName();
  const {
    selectedSceneId,
    setSelectedSceneId,
    inspectorTab,
    setInspectorTab,
    setView,
    setVideoSubStage,
    creationMode,
    sourcePayload,
    copilotPanelOpen,
    copilotPanelWidth,
    copilotPanelResizing,
    setCopilotPanelWidth,
    setCopilotPanelResizing,
    setCopilotPanelOpen,
    toggleCopilotPanel,
    logoMark,
    setLogoMark,
    videoCaptions,
    setVideoCaptions,
  } = useWorkspaceStore();
  const exit = useProjectExit();

  /* Arriving from the Content Library means the asset is already published:
     it opens on its shared review, on the comments its reviewers left, with
     no walk through the wizard to get there. */
  const openedForReview = useWorkspaceStore.getState().studioEntry === "review";
  /* Back into a project whose MLR review is still running — after a refresh,
     or returning to it — lands on the editor with Preview and Publish open
     and frozen, not on the storyboard. */
  const openedForMlr = useWorkspaceStore.getState().studioEntry === "mlr-review";
  /* Either way it was fully rendered before it was reviewed, so Edit opens it built. */
  const restored = openedForMlr || openedForReview;
  const [studioMode, setStudioMode] = useState<"scenes" | "opening-editor" | "editor" | "generating" | "review">(
    openedForReview ? "review" : openedForMlr ? "editor" : "scenes"
  );
  const [activeTab, setActiveTab] = useState<"assistant" | "comments" | "evidence">(
    openedForReview ? "comments" : "assistant"
  );
  /* The selected scene's settings, shots and copy: a pop-up from the
     editor's toolbar, not a tab, so the panel stays Chat · Claims · Comments. */
  const [sceneConfigOpen, setSceneConfigOpen] = useState(false);

  const [generateVideoModalOpen, setGenerateVideoModalOpen] = useState(openedForMlr);
  const [preflightOpen, setPreflightOpen] = useState(false);
  const [relatedOpen, setRelatedOpen] = useState(false);
  /* Adding a scene asks what it should be about, then goes to the chat. */
  const [addSceneOpen, setAddSceneOpen] = useState(false);
  const selectedQuality = useWorkspaceStore((s) => s.selectedQuality);

  // Keyboard shortcut: ⌘\ or Ctrl+\ to toggle right panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        toggleCopilotPanel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleCopilotPanel]);

  /**
   * How far each scene has been generated.
   *
   *   0  nothing yet — a skeleton in the rail, not openable
   *   1  STRUCTURE: text, layout, transitions, subtitle/voiceover are real.
   *      Editing unlocks here. Media renders as a placeholder that already
   *      holds its position, its in/out timing and its transition.
   *   2  MEDIA: background, image and video have arrived.
   *
   * Keyed by scene rather than a flat "generated" list, because the old model
   * finished one scene entirely before starting the next — so scene 5 was
   * untouchable for twenty seconds while scene 1 was already idle.
   */
  const [scenePhase, setScenePhase] = useState<Record<string, 0 | 1 | 2>>(() =>
    restored ? Object.fromEntries(scenes.map((sc) => [sc.id, 2 as const])) : {}
  );
  /**
   * Where each SHOT's footage has got to.
   *
   * Separate from the phase because it no longer follows it. Phase 2 means
   * the image and the graph have arrived; the footage stops at its keyframes
   * and waits to be asked, because rendering it is the expensive, hard to
   * undo half of a scene and the moment before it is the moment to change
   * your mind.
   *
   * Keyed by shot, not scene. A scene is three or four shots and they are
   * separately worth keeping or recutting — rendering all of them to judge
   * one is the thing the keyframes exist to avoid. A scene is rendered when
   * every shot in it is.
   */
  const [shotRender, setShotRender] = useState<Record<string, "keyframes" | "generating" | "ready">>(() =>
    restored ? Object.fromEntries(scenes.flatMap((sc) => shotIdsOf(sc)).map((id) => [id, "ready" as const])) : {}
  );

  /**
   * When generation started, so a scene can report its own progress.
   *
   * The creative editor keeps one elapsed clock and derives everything from
   * it. The video kept a per-scene phase enum, which cannot produce a count,
   * a rolling label or a countdown — the three things that made the other
   * editor's strip readable. Same clock here.
   */
  const genStartRef = useRef(0);
  /* A restored project was fully rendered before its review started. */
  const [genElapsed, setGenElapsed] = useState(restored ? MEDIA_LAST : 0);

  const { message: toastMessage, open: toastOpen, tone: toastTone, showToast } = useToast();

  const [sceneList, setSceneList] = useState<Scene[]>(() =>
    // Every line of an approved script IS grounded — the badges are not a
    // reward for having edited it. Seeded here rather than in an effect so
    // the first paint already shows them.
    scenes.map((sc) => ({
      ...sc,
      citations: sc.citations ?? citationsFor(sc.narrativeTag ?? "Evidence", sc.narration),
    }))
  );
  const isScriptComplete = sceneList.length > 0 && sceneList.every((s) => s.narration && s.narration.trim().length > 0);

  /* The project's shape. Set on the brief; the header's dev-only menu can
     flip it so both shapes can be checked on the storyboard and the editor. */
  const format = useWorkspaceStore((s) => s.format);
  const isPortrait = format === "9:16";

  /* The whole video's choices, for the Edit tab's Video section. */
  const voice = useWorkspaceStore((s) => s.voice);
  const language = useWorkspaceStore((s) => s.language);
  const music = useWorkspaceStore((s) => s.music);
  const presentationMode = useWorkspaceStore((s) => s.presentationMode);
  const characters = useWorkspaceStore((s) => s.characters);
  const storyStructure = useWorkspaceStore((s) => s.storyStructure);

  /** Narration beside the shots, or above them. The marketer's choice. */
  const [storyLayout, setStoryLayout] = useState<StoryboardLayout>("side");
  /** The shot open in the large preview, if any. */
  const [previewAt, setPreviewAt] = useState<{ sceneId: string; shotId: string } | null>(null);
  /** The shot whose Regenerate window is open. */
  const [regenAt, setRegenAt] = useState<{ sceneId: string; shotId: string } | null>(null);
  /**
   * A regeneration SwishX has asked about and is waiting on: the next reply
   * in the chat answers its question, and the shot is redrawn.
   */
  const [regenAsk, setRegenAsk] = useState<{ shotId: string; name: string } | null>(null);
  /** A shot by reference, with its place in its scene. */
  const findShot = (ref: { sceneId: string; shotId: string }) => {
    const scene = sceneList.find((s) => s.id === ref.sceneId);
    const shots = scene ? storyShots(scene) : [];
    const index = shots.findIndex((x) => x.id === ref.shotId);
    return scene && index >= 0 ? { scene, shot: shots[index], number: index + 1 } : null;
  };
  const storyShotIds = useMemo(
    () => sceneList.flatMap((sc) => storyShots(sc).map((shot) => shot.id)),
    [sceneList]
  );
  const previews = useShotPreviews(storyShotIds);
  /** Create video waits for the last preview: the board is what gets approved. */
  const storyboardReady = isScriptComplete && previews.allReady && previews.drawingCount === 0;

  const [directorInput, setDirectorInput] = useState("");
  const chatMessages = useWorkspaceStore((s) => s.chatMessages);
  const setChatMessages = useWorkspaceStore((s) => s.setChatMessages);
  const addChatMessage = useWorkspaceStore((s) => s.addChatMessage);
  /** What the author has asked for and the agent has not done yet. */
  const suggestionQueue = useSuggestionQueue(addChatMessage);
  /* Files attached to the next chat message. */
  const chatFiles = useChatAttachments();
  const studioChatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    studioChatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const [timelineOpen, setTimelineOpen] = useState(false);

  const selectedScene = useMemo(
    () => sceneList.find((scene) => scene.id === selectedSceneId) ?? sceneList[0] ?? scenes[0],
    [sceneList, selectedSceneId]
  );
  /**
   * A scene's real in/out and transition for one element. Returns undefined
   * rather than inventing numbers — a placeholder with guessed timing would
   * move the frame when the asset arrived, and the placeholder exists
   * precisely so that cannot happen.
   */
  const timingFor = (scene: Scene, elementId: string) =>
    scene.timings?.find((entry) => entry.elementId === elementId);


  const phaseOf = (sceneId: string) => scenePhase[sceneId] ?? 0;
  const shotStateOf = (shotId: string) => shotRender[shotId] ?? "keyframes";

  /** Every shot in a scene, whether the scene declares them or is one shot. */
  const shotsOf = (scene: Scene) => shotIdsOf(scene);

  const sceneRenderState = (scene: Scene): "none" | "partial" | "full" => {
    const ids = shotsOf(scene);
    /* A scene with no footage has nothing to render, so it never holds up a
       count or a publish. */
    if (ids.length === 0) return "full";
    const ready = ids.filter((id) => shotStateOf(id) === "ready").length;
    if (ready === 0) return "none";
    return ready === ids.length ? "full" : "partial";
  };

  /**
   * Shots still at their keyframes.
   *
   * The whole film cannot be watched while any of it is two still frames —
   * playing it then shows a slideshow and calls it a preview, which is a
   * worse answer than not playing at all.
   */
  const shotsAwaitingFootage = sceneList.flatMap((sc) =>
    shotsOf(sc).filter((id) => shotStateOf(id) !== "ready")
  );
  const filmIsWatchable = shotsAwaitingFootage.length === 0;
  /** Publishing is the finished film, so it waits for the last shot. */
  const filmFullyRendered = filmIsWatchable;

  /**
   * Editing opens when every scene has its structure, not when everything has
   * finished. Waiting for the media would keep the user idle through the slow
   * half for no reason — nothing they can do at that point moves a pixel of it.
   */
  const structureReady = sceneList.length > 0 && sceneList.every((sc) => phaseOf(sc.id) >= 1);
  const selectedScenePhase = phaseOf(selectedScene.id);


  const isScenes = studioMode === "scenes";
  const isEditor = studioMode === "editor";
  const isGenerating = studioMode === "generating";
  const isOpeningEditor = studioMode === "opening-editor";

  const editorOpenStepList = useMemo(() => editorOpenSteps(sceneList.length), [sceneList.length]);
  const masterRenderStepList = useMemo(
    () => masterRenderSteps(sceneList.length, selectedQuality === "cinematic"),
    [sceneList.length, selectedQuality]
  );
  const isReview = studioMode === "review";
  const router = useRouter();
  const setPendingRender = useWorkspaceStore((s) => s.setPendingRender);
  /* The pop-up after Publish: what is rendering, and where to wait for it. */
  const [renderNotice, setRenderNotice] = useState<PendingRender | null>(null);
  /* When this session, and so this version, began. */
  const [sessionStart] = useState(() =>
    new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  );

  /* From the catalogue, not from a five-entry map that answered "Velmora" for
     every brand it had not heard of. */
  const brandName = useBrandName(sourcePayload?.dossierId);
  /* Seeding the transcript needs the brand's name, so it sits below it. */
  useEffect(() => {
    if (chatMessages.length === 0) {
      setChatMessages([
        { role: "user", text: `Create a concise ${brandName} HCP launch video explaining clinical need, mechanism, and pivotal risk reduction.`, seeded: true },
        { role: "swishx", text: `I've structured a 5-scene video plan grounded in the **${brandName}** dossier and approved claims.`, seeded: true },
        { role: "user", text: "Confirm plan and build script", seeded: true },
        { role: "swishx", text: `Script and storyboard scenes generated for **${brandName}**! You can review or edit script narration in-place on the left canvas, or chat with me to make adjustments.`, seeded: true },
      ]);
    }
  }, [chatMessages.length, brandName, setChatMessages]);

  /* The name the project was given wins over one derived from its brand —
     the Content Library opens published assets under the title they were
     published with, and the start modal lets you type one. */
  const storedProjectName = useWorkspaceStore((s) => s.projectName);
  const projectTitle = storedProjectName.trim() || `${brandName} HCP launch`;
  /* The review funnel for this film: the creator's chain, and its item once submitted. */
  const assetReview = useAssetReview(`video:${projectTitle}`);
  /* A stable reference for the render, the way the library would show it. */
  const renderId = `SX-VID-${String([...projectTitle].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9000, 7) + 1000)}`;

  const totalDurationSeconds = useMemo(
    () => sceneList.reduce((acc, sc) => acc + (sc.duration || 10), 0),
    [sceneList]
  );

  const chapters = useMemo(() => {
    let accumulated = 0;
    return sceneList.map((sc) => {
      const start = accumulated;
      const duration = sc.duration || 10;
      accumulated += duration;
      const end = accumulated;
      return {
        ...sc,
        start,
        end,
        duration,
      };
    });
  }, [sceneList]);

  /* The brand mark and the presenter are both a fraction of the frame, so the
     stage has to say how tall it actually is — a fixed px size would be right
     at one zoom and wrong at every other. */
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageHeight, setStageHeight] = useState(0);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setStageHeight(node.clientHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, [studioMode]);

  const [scenePlaying, setScenePlaying] = useState(false);
  /* The shot the scrubber last landed on, so the Edit tab can show which one
     you are looking at. Cleared when the scene changes. */
  const [highlightedShotId, setHighlightedShotId] = useState<string | null>(null);
  /* The editor's canvas shows one scene to edit, or the whole film to watch. */
  const [previewMode, setPreviewMode] = useState<"scene" | "full">("scene");
  const [sceneCurrentTime, setSceneCurrentTime] = useState(2.4);

  /**
   * The shot the playhead is in, which is the one the canvas is showing and
   * therefore the one its Generate button acts on.
   */
  const activeShot = (selectedScene.shots ?? []).find(
    (shot) => sceneCurrentTime >= shot.startAt && sceneCurrentTime < shot.endAt
  ) ?? (selectedScene.shots ?? [])[0];
  const activeShotId = activeShot?.id ?? `${selectedScene.id}-whole`;
  /** The shot under the playhead has its footage, not its still. */
  const activeShotReady = shotStateOf(activeShotId) === "ready";

  /* What this scene is making, on the film's own schedule. */
  const selectedSceneAssets = useMemo(() => {
    const index = sceneList.findIndex((sc) => sc.id === selectedScene.id);
    const count = Math.max(1, sceneList.length);
    const step = count > 1 ? (MEDIA_LAST - MEDIA_FIRST) / (count - 1) : 0;
    const to = MEDIA_FIRST + Math.max(0, index) * step;
    return sceneAssets(selectedScene, STRUCTURE_BY, to);
  }, [selectedScene, sceneList]);

  const sceneAssetsPending = genElapsed < (selectedSceneAssets[selectedSceneAssets.length - 1]?.readyAt ?? 0);
  /**
   * The in/out motion for the two media slots, shared by the generating
   * placeholder and the finished asset. One slot, two renderings — so the
   * transition the placeholder shows is the transition the asset performs.
   */
  const motionImage = elementMotion(timingFor(selectedScene, "image"), sceneCurrentTime);
  const motionVideoClip = elementMotion(timingFor(selectedScene, "video-clip"), sceneCurrentTime);
  // The text follows the timeline too: the headline leaves when its window
  // closes rather than sitting over the whole scene, which is what made the
  // declared timings decorative for everything except the media.
  const motionHeadline = elementMotion(timingFor(selectedScene, "headline"), sceneCurrentTime);
  const motionNarration = elementMotion(timingFor(selectedScene, "narration"), sceneCurrentTime);
  const motionBgVideo = elementMotion(timingFor(selectedScene, "bg-video"), sceneCurrentTime);
  const motionGraph = elementMotion(timingFor(selectedScene, "graph"), sceneCurrentTime);
  /** Progress through the graph's own window, which drives its bars. */
  const graphProgress = (() => {
    const timing = timingFor(selectedScene, "graph");
    if (!timing) return 1;
    const span = Math.max(0.1, timing.outAt - timing.inAt);
    return Math.max(0, Math.min(1, (sceneCurrentTime - timing.inAt) / span));
  })();
  const canvasVideoRef = useRef<HTMLVideoElement | null>(null);
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);

  /**
   * Which version of the editor this is.
   *
   * Version 1 is not a different editor — it is this one with capabilities
   * removed, which is why it is a flag over one component tree rather than a
   * second screen. Two trees would drift within a week and every addition
   * would have to be built twice.
   *
   * What V1 subtracts is one rule, not two features: you cannot manipulate
   * the canvas directly. Dragging goes, and so does the strip above a
   * selected element — most of which existed to serve dragging anyway (its
   * X/Y readout and Reset). What is left is review-and-direct: select a
   * thing, then say what should change.
   */
  const [editorVersion, setEditorVersion] = useState<"v1" | "future">("v1");
  const canDragElements = editorVersion === "future";
  const showElementToolbar = editorVersion === "future";
  /* The layer stack is the other thing V1 subtracts. Layers are for reaching
     past what is on top of what, which is a manipulation problem; in V1 you
     select a thing and say what should change, and the bar was a drawer that
     never had a reason to open. */
  const showProductionLayers = editorVersion === "future";

  /**
   * Sync canvas video element playback with scenePlaying.
   *
   * Keyed on the shot's footage landing as well: the clip element only
   * exists once its shot is ready, and one that mounted while the scene was
   * already playing sat paused on its first frame — "stuck on the preview"
   * — because nothing told it to play.
   */
  useEffect(() => {
    if (!canvasVideoRef.current) return;
    if (scenePlaying) {
      canvasVideoRef.current.play().catch(() => {});
    } else {
      canvasVideoRef.current.pause();
    }
  }, [scenePlaying, activeShotReady, selectedScenePhase]);

  /**
   * The footage background follows the play button like every other layer.
   * autoPlay alone left it at the browser's discretion — paused in a
   * backgrounded tab, and ignoring the scene's own transport entirely.
   */
  useEffect(() => {
    if (!bgVideoRef.current) return;
    if (scenePlaying) bgVideoRef.current.play().catch(() => {});
    else bgVideoRef.current.pause();
  }, [scenePlaying, selectedScene.bgVideoSrc, selectedScenePhase, activeShotReady]);

  // Sync canvas video element currentTime with scene scrubber
  useEffect(() => {
    if (!canvasVideoRef.current) return;
    if (Math.abs(canvasVideoRef.current.currentTime - sceneCurrentTime) > 0.35) {
      try {
        canvasVideoRef.current.currentTime = sceneCurrentTime;
      } catch {}
    }
  }, [sceneCurrentTime]);

  // Reset video and pause state when switching scenes
  useEffect(() => {
    setScenePlaying(false);
    setSceneCurrentTime(0);
    setHighlightedShotId(null);
    if (canvasVideoRef.current) {
      canvasVideoRef.current.pause();
      try {
        canvasVideoRef.current.currentTime = 0;
      } catch {}
    }
  }, [selectedScene.id]);
  const [selectedCanvasElementId, setSelectedCanvasElementId] = useState<string | null>("headline");
  const [hoveredCanvasElementId, setHoveredCanvasElementId] = useState<string | null>(null);

  interface AttachedChatContext {
    id: string;
    type: "element" | "scene" | "shot" | "file" | "dossier";
    label: string;
    detail?: string;
  }

  const [attachedContexts, setAttachedContexts] = useState<AttachedChatContext[]>([]);
  /** Cards being rewritten right now. Drives the shimmer. */
  const [pendingSceneIds, setPendingSceneIds] = useState<string[]>([]);
  /**
   * The credit story, which is a budget against an actual — not one number.
   *
   * The modal used to say "2,500 Credits deducted", which is the BUDGET agreed
   * at the start. By the time you reach it you have already spent credits
   * generating partials and re-running scenes, and the final render costs more
   * on top. Three different numbers were being shown as one, so the only
   * figure a user could act on — how much more this will cost — was missing.
   */
  /* Still accumulated — the toasts quote what each render spends — but no
     longer read back: the dialog shows the budget, not a running total. */
  const [, setCreditsUsed] = useState(0);
  const creditBudget = selectedQuality === "cinematic" ? 7500 : 2500;
  /** What the final render costs on top of what has already been spent. */
  const finalRenderCost = selectedQuality === "cinematic" ? 3000 : 1000;

  /** The claim a citation's Details action jumped to. Clears itself after 2s. */
  const [highlightedClaimId, setHighlightedClaimId] = useState<string | null>(null);

  const [comments, setComments] = useState<AssetComment[]>([]);
  /** Monotonic ids without reading the clock during render. */
  const commentSeq = useRef(0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  /**
   * Where the last canvas click landed, so the element actions appear next to
   * the thing they act on. Captured from the click rather than measured per
   * element — eight elements would otherwise each need their own anchor.
   */
  const [elementMenuAt, setElementMenuAt] = useState<{ x: number; y: number } | null>(null);
  /** Team comments only exist after a version has been published. */
  // A published asset already has a shared link, so its team comments are real
  // from the first frame — the same reason publishing unlocks them.
  const [teamCommentsUnlocked, setTeamCommentsUnlocked] = useState(openedForReview);
  /* How many versions have shipped, not merely whether any have — a boolean
     cannot tell version 1 from version 3. Opened from the library, one exists. */
  const [publishedCount, setPublishedCount] = useState(openedForReview ? 1 : 0);
  const draftVersion = publishedCount + 1;
  /* The trail, from what has actually happened: a version exists once the
     asset has been published, and it owns the comments it closed. */
  const assetVersions = useMemo(
    () => buildVersions(comments, publishedCount, isReview),
    [comments, publishedCount, isReview]
  );

  /**
   * Where the element actions should appear.
   *
   * A React listener on any ancestor cannot work: handlePointerDownElement
   * calls stopPropagation as its first statement (it has to, or the stage's
   * click-to-deselect fights the drag), so no ancestor ever sees an element's
   * pointerdown. A native listener on the document in the CAPTURE phase runs
   * before any of that and cannot be stopped by it — one listener, all eight
   * elements, no per-element wiring.
   */
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      // Clicking inside the actions themselves must not move them.
      if (target?.closest("[data-element-actions]")) return;
      /* The toolbar edits the selection, so using it must not clear it —
         nor its dropdowns, which open in a layer of their own. */
      if (target?.closest("[data-editor-toolbar]") || target?.closest('[role="listbox"]')) return;
      /* The player chrome sits INSIDE the stage, so pressing play or dragging
         the scrubber was reading as "you selected an element" and popping Add
         to chat over the controls. Driving the video is not selecting a thing
         in it. */
      if (target?.closest("[data-player-chrome]")) return;
      // Only a click on the canvas stage opens element actions. Without this
      // the listener is document-wide and selectedCanvasElementId defaults to
      // "headline", so the actions popped up on any click on any screen —
      // including the script view, which has no canvas at all.
      if (!target?.closest("[data-canvas-stage]")) {
        setElementMenuAt(null);
        setSelectedCanvasElementId(null);
        return;
      }
      setElementMenuAt({ x: e.clientX, y: e.clientY });
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, []);

  const openComments = comments.filter((c) => c.status === "open");

  /**
   * A suggestion about your own draft goes to the agent, not into the comment
   * list. It is an instruction, and the thing that carries instructions here
   * is the chat. Comments are somebody else's words on a published link —
   * they have to be answered, which is why they are kept and counted; a note
   * you wrote about your own work needs neither.
   */
  /**
   * A note goes to the list above the input, and nowhere else yet.
   *
   * Nothing is said to the agent until you send the batch. Marking up a canvas
   * is drafting: it should not cost a round of conversation per note, and the
   * five lines you have written should be in one place while you write them.
   */
  const addSuggestion = (elementId: string, text: string) => {
    const { label } = describeElement(elementId);
    setActiveTab("assistant");
    suggestionQueue.add(label, text);
    /* The note lands in a list above the chat input, which is somewhere you
       may not be looking — you were looking at the canvas. The toast says it
       arrived. */
    showToast(`Added to suggestions · ${label}`);
  };

  /**
   * A teammate's comment, taken into the same list your own notes go into.
   *
   * It used to go straight to the agent as its own message, which made a
   * reviewer's point a separate conversation from the change you were already
   * drafting — and they are usually the same change. In the list it can be
   * sent with whatever you mark up next, and resolved in one pass.
   */
  const addCommentAsSuggestion = (id: string) => {
    const comment = comments.find((c) => c.id === id);
    if (!comment) return;
    setComments((prev) => prev.map((c) => (c.id === id ? { ...c, sentToChat: true } : c)));
    setActiveTab("assistant");
    const label = `${comment.containerLabel} · ${comment.elementLabel}`;
    suggestionQueue.add(label, comment.text);
    showToast(`Added to suggestions · ${label}`);
  };

  /**
   * Handing the batch over: one message with every annotation in it, and the
   * strip empties because the list is in the chat now.
   *
   * The agent asks before it acts. A batch of notes is usually one change
   * rather than four, and the thing it cannot infer — whether they hold for
   * the other scenes — is asked once, here, rather than after every note.
   */
  const sendSuggestions = (note = "") => {
    const batch = suggestionQueue.submit();
    if (batch.length === 0) return;
    setActiveTab("assistant");
    const context = attachedContexts.map((c) => `[Context: ${c.label} - ${c.detail}]`);
    addChatMessage({
      role: "user",
      text: [...context, ...batch.map((s) => `[${s.elementLabel}] ${s.text}`), note.trim()].filter(Boolean).join("\n"),
    });
    setDirectorInput("");
    setAttachedContexts([]);
    setTimeout(() => {
      addChatMessage({
        role: "swishx",
        text:
          batch.length === 1
            ? `Got it. One change to **${batch[0].elementLabel}**: ${batch[0].text}\n\nShould it hold for the other scenes too, or just this one? Say the word and I'll run it.`
            : `Got ${batch.length}, here's what I'm holding:\n\n${listSuggestions(batch)}\n\nShould these hold for the other scenes too, or just the ones they were left on? Say the word and I'll work through them.`,
      });
    }, 700);
  };

  /**
   * What a typed reply means.
   *
   * The options used to be buttons under the message, which made a
   * conversation look like a form — and answered in the agent's words rather
   * than yours. It reads the sentence instead. Scope is checked before the
   * verb, because "apply across all scenes" is an answer to the scope
   * question, not an instruction to start.
   */
  const suggestionIntent = (input: string): "all" | "one" | "more" | "run" | null => {
    if (suggestionQueue.pendingCount === 0) return null;
    const t = input.toLowerCase();
    if (/\b(all|every|each|other)\b.*\bscenes?\b|\bacross all\b|\beverywhere\b/.test(t)) return "all";
    if (/\b(just|only)\b.*\b(this|that|these|those|one|them|it)\b|\bthis (scene|one) only\b/.test(t)) return "one";
    if (/\b(more|another|hold|wait|not yet)\b/.test(t)) return "more";
    if (/\b(run|resolve|apply|go ahead|do it|proceed|that's all|thats all|done adding)\b/.test(t)) return "run";
    return null;
  };

  const runSuggestionQueue = () =>
    suggestionQueue.resolveAll({
      start: (count, first) =>
        `Working through ${count === 1 ? "it" : `all ${count}`}. Starting with **${first.elementLabel}**.`,
      step: (item, left) =>
        `**${item.elementLabel}**, applied${item.scope === "all" ? " across every scene" : ""}. ${left} left.`,
      /* The lead-in to the recap: the queue appends the batch under it, which
         is the one place seeing all of them together earns the room. */
      finish: (count) =>
        `That's ${count === 1 ? "it" : `all ${count}`} applied. Every line still resolves to an approved source, and the source pill under a line says which. Here's what went in:`,
    });

  /**
   * Handing a comment to the agent. The agent then closes it itself: resolved
   * when it acted, rejected when the note is too thin to act on — and a
   * rejection carries its reason, or it is indistinguishable from being
   * ignored.
   */
  const sendCommentToAgent = (comment: AssetComment) => {
    setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, sentToChat: true } : c)));
    addChatMessage({
      role: "user",
      text: `[${comment.containerLabel} · ${comment.elementLabel}] ${comment.text}`,
    });

    const actionable = comment.text.trim().split(/\s+/).filter(Boolean).length >= 3;
    setTimeout(() => {
      if (actionable) {
        addChatMessage({
          role: "swishx",
          text: `Done, applied that to **${comment.containerLabel} · ${comment.elementLabel}** and marked the comment resolved. It stays in the list with my name against it, so you can check what I changed.`,
        });
        setComments((prev) =>
          prev.map((c) =>
            c.id === comment.id
              ? {
                  ...c,
                  status: "resolved" as const,
                  closedBy: "agent" as const,
                  closedInVersion: draftVersion,
                  // The agent writes its own note, for the same reason the
                  // owner has to: whoever raised it may only see the link.
                  closedReason: `Applied to ${comment.containerLabel} · ${comment.elementLabel}.`,
                }
              : c
          )
        );
      } else {
        addChatMessage({
          role: "swishx",
          text: `I can't act on **${comment.containerLabel} · ${comment.elementLabel}** from that. It doesn't say what should change. I've marked it rejected rather than guess; reopen it with more detail and I'll take another run.`,
        });
        setComments((prev) =>
          prev.map((c) =>
            c.id === comment.id
              ? { ...c, status: "rejected" as const, closedBy: "agent" as const, closedInVersion: draftVersion, closedReason: "SwishX could not tell what should change from this note." }
              : c
          )
        );
      }
    }, 1500);
  };

  const closeComment = (id: string, status: "resolved" | "rejected", reason: string) =>
    setComments((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              status,
              closedBy: "user" as const,
              // Stamped with the draft that closed it, so the version that
              // shipped afterwards owns it and no earlier one claims it.
              closedInVersion: draftVersion,
              // The note the modal collected. Required for a team comment,
              // because the reviewer who wrote it sees only the shared link.
              closedReason: reason || undefined,
            }
          : c
      )
    );

  const jumpToComment = (comment: AssetComment) => {
    setCommentsOpen(false);
    setSelectedSceneId(comment.containerId);
    setSelectedCanvasElementId(comment.elementId);
  };

  /**
   * The chat's scene scope lives in attachedContexts, so the canvas ticks and
   * the chat's attach menu are two views of ONE list. Selecting a card in the
   * canvas shows a chip in the chat, and attaching Scene 4 from the chat ticks
   * the card — without a second piece of state that can disagree.
   */
  const scopedSceneIds = attachedContexts
    .filter((c) => c.id.startsWith("scene-"))
    .map((c) => c.id.slice("scene-".length));

  /** Shot chips carry their scene's id, so a shot always travels with it. */
  const shotKey = (sceneId: string, shotId: string) => `shot-${sceneId}::${shotId}`;
  const scopedShots = attachedContexts
    .filter((c) => c.id.startsWith("shot-"))
    .map((c) => {
      const [sceneId, shotId] = c.id.slice("shot-".length).split("::");
      return { sceneId, shotId };
    });
  /** Removing a scene takes its shots with it — a shot has no meaning alone. */
  const withoutScene = (list: AttachedChatContext[], sceneId: string) =>
    list.filter((c) => c.id !== `scene-${sceneId}` && !c.id.startsWith(`shot-${sceneId}::`));

  const toggleSceneScope = (scene: Scene) => {
    const key = `scene-${scene.id}`;
    const attached = attachedContexts.some((c) => c.id === key);
    setAttachedContexts((prev) =>
      attached
        ? withoutScene(prev, scene.id)
        : [...prev, { id: key, type: "scene" as const, label: `Scene ${scene.number}`, detail: scene.title }]
    );
    showToast(
      attached
        ? `Scene ${scene.number} removed from the chat`
        : `Scene ${scene.number} added to the chat · ${scene.title}`,
      attached ? "undone" : "done"
    );
  };

  /**
   * A shot goes into the chat WITH its scene: two chips, the scene and the
   * shot. Clicking the shot again takes the shot out and leaves the scene,
   * so the next instruction falls back to the whole scene rather than to
   * nothing.
   */
  const toggleShotScope = (scene: Scene, shot: Shot) => {
    const key = shotKey(scene.id, shot.id);
    const number = storyShots(scene).findIndex((s) => s.id === shot.id) + 1;
    const attached = attachedContexts.some((c) => c.id === key);
    setAttachedContexts((prev) => {
      if (attached) return prev.filter((c) => c.id !== key);
      const next = prev.some((c) => c.id === `scene-${scene.id}`)
        ? prev
        : [...prev, { id: `scene-${scene.id}`, type: "scene" as const, label: `Scene ${scene.number}`, detail: scene.title }];
      return [...next, { id: key, type: "shot" as const, label: `Shot ${number}`, detail: shot.label }];
    });
    showToast(
      attached
        ? `Shot ${number} removed. Scene ${scene.number} stays in the chat`
        : `Scene ${scene.number} and its shot ${number} added to the chat`,
      attached ? "undone" : "done"
    );
  };

  /**
   * A citation is only useful if you can reach the claim behind it. Details
   * switches the panel to Claims and marks the card for two seconds — long
   * enough to find it in the list, short enough to leave no stuck state.
   */
  const handleCitationDetails = (claimId: string) => {
    setActiveTab("evidence");
    setHighlightedClaimId(claimId);
    window.setTimeout(() => setHighlightedClaimId(null), 2000);
  };
  const [chatContextMenuOpen, setChatContextMenuOpen] = useState(false);


  // Canvas Element Drag & Drop Positioning State
  const [elementOffsets, setElementOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const [draggingElementId, setDraggingElementId] = useState<string | null>(null);
  const dragStartRef = useRef<{ clientX: number; clientY: number; startX: number; startY: number } | null>(null);

  const handlePointerDownElement = (e: React.PointerEvent, elementId: string) => {
    e.stopPropagation();
    handleSelectCanvasElement(elementId);
    // V1 selects but does not move: the element actions still open, so the
    // element is still reachable — it just cannot be dragged.
    if (!canDragElements) return;
    setDraggingElementId(elementId);
    const currentOffset = elementOffsets[elementId] || { x: 0, y: 0 };
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: currentOffset.x,
      startY: currentOffset.y,
    };
    /**
     * Capture keeps the drag alive when the cursor outruns the element, but it
     * THROWS when the pointer id is not an active pointer — a released
     * pointer, or a synthetic pointerdown, which is how this surfaced. It is
     * an enhancement, not a requirement: the move and up handlers already
     * carry the drag, so a failure here must not take the interaction with it.
     */
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // No active pointer to capture. Drag proceeds without it.
    }
  };

  const handlePointerMoveElement = (e: React.PointerEvent, elementId: string) => {
    if (draggingElementId !== elementId || !dragStartRef.current) return;
    const { startX, startY, clientX, clientY } = dragStartRef.current;
    const dx = e.clientX - clientX;
    const dy = e.clientY - clientY;
    const nextX = Math.round(startX + dx);
    const nextY = Math.round(startY + dy);
    setElementOffsets((prev) => ({
      ...prev,
      [elementId]: {
        x: nextX,
        y: nextY,
      },
    }));
  };

  const handlePointerUpElement = (e: React.PointerEvent, elementId: string) => {
    if (draggingElementId === elementId) {
      setDraggingElementId(null);
      dragStartRef.current = null;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  const handleResetElementPosition = (elementId: string) => {
    setElementOffsets((prev) => {
      const next = { ...prev };
      delete next[elementId];
      return next;
    });
  };

  /** Label and detail for an element, shared by the chat attach and comments. */
  const describeElement = (elementId: string) => {
    let label = "Element";
    let detail = "";
    if (elementId === "headline") {
      label = `Scene ${selectedScene.number} · Headline`;
      detail = `"${selectedScene.title}"`;
    } else if (elementId === "narration") {
      label = `Scene ${selectedScene.number} · Voiceover Sync`;
      detail = `"${selectedScene.narration}"`;
    } else if (elementId === "image") {
      label = `Scene ${selectedScene.number} · Anatomical Heart Image`;
      detail = selectedScene.mediaImageSrc || "/anatomical-heart.png";
    } else if (elementId === "video-clip") {
      label = `Scene ${selectedScene.number} · 3D Video Clip`;
      detail = selectedScene.mediaVideoSrc || "/reel-moa.mp4";
    } else if (elementId === "moa") {
      label = `Scene ${selectedScene.number} · 3D MoA Target`;
      detail = selectedScene.visual || "3D kinematic target model";
    } else if (elementId === "tag") {
      label = `Scene ${selectedScene.number} · Tag`;
      detail = `(${selectedScene.narrativeTag || "Evidence"})`;
    } else if (elementId === "claim") {
      label = `Scene ${selectedScene.number} · Claim Badge`;
      detail = selectedScene.claim;
    }
    return { label, detail };
  };

  /**
   * Selecting an element only selects it. It used to attach itself to the chat
   * as a side effect, which meant you could not look at something without
   * aiming the agent at it — and left no room for the second thing you might
   * want to do with it, which is leave a note.
   */
  const handleSelectCanvasElement = (elementId: string) => {
    setSelectedCanvasElementId(elementId);
  };

  const totalCredits = Math.round((totalDurationSeconds / 60) * (selectedQuality === "cinematic" ? 7500 : 2500));
  const videoSettingRows: VideoSettingRow[] = [
    {
      id: "characters",
      icon: UserRound,
      label: "Characters",
      value: characters.length > 0 ? characters.join(", ") : "No on-screen character",
      avatars: characters.map(presenterImage).filter((src): src is string => !!src),
    },
    {
      id: "voice",
      icon: Mic2,
      label: "Voice",
      value: voice,
    },
    { id: "language", icon: Languages, label: "Language", value: language },
    { id: "music", icon: Music, label: "Background Music", value: music },
    {
      id: "treatment",
      icon: Clapperboard,
      label: "Creative Treatment",
      value:
        presentationMode === "presenter" ? "Presenter-led" : "Narrated visual story",
    },
    {
      id: "frame",
      icon: RectangleHorizontal,
      label: "Frame and Length",
      value: `${isPortrait ? "9:16 Portrait" : "16:9 Landscape"} · ${totalDurationSeconds} sec`,
    },
    {
      id: "structure",
      icon: ListOrdered,
      label: "Story Structure",
      value: `${storyStructure ? `${storyStructure} · ` : ""}${sceneList.length} scenes`,
    },
    {
      id: "brand-mark",
      icon: Stamp,
      label: "Brand Mark",
      value:
        logoMark.position === "none"
          ? "No logo"
          : `${LOGO_CORNERS.find((c) => c.id === logoMark.position)?.label ?? "Bottom right"} · ${logoMark.name}`,
    },
    {
      id: "quality",
      icon: Gauge,
      label: "Output Quality",
      value: `${selectedQuality === "cinematic" ? "Cinematic 4K" : "HD Motion"} · ${totalCredits.toLocaleString()} credits`,
    },
    {
      id: "sources",
      icon: ShieldCheck,
      label: "Sources",
      value: `${brandName} approved dossier · ${APPROVED_CLAIMS.length} claims`,
    },
  ];

  /**
   * Add one thing to the chat's tray.
   *
   * It adds; it does not replace. Each Add to chat used to clear whatever
   * element was already there, so building up a message from three places
   * on the Edit tab kept only the last — while suggestions stacked fine.
   * Adding the same thing twice keeps one row. The prompt is only started
   * when the field is empty, so a second add never wipes what you typed.
   */
  const addToChat = (ctx: { id: string; label: string; detail: string }, prompt?: string) => {
    setActiveTab("assistant");
    setAttachedContexts((prev) => [
      ...prev.filter((c) => c.id !== ctx.id),
      { ...ctx, type: "element" as const },
    ]);
    if (prompt) setDirectorInput((prev) => (prev.trim() ? prev : prompt));
    /* Adding to chat changes a panel you may not be looking at, so it says
       it landed. */
    showToast(`${ctx.label} added to the chat`);
  };

  /* Scene Configurations hands things to the chat: it gets out of the way
     and the panel opens on Chat, where the chip has just landed. */
  const closeSceneConfigToChat = () => {
    setSceneConfigOpen(false);
    setCopilotPanelOpen(true);
  };

  /* A video-wide choice handed to the chat, the way the scene's copy is:
     the context chip names it, and the prompt is started for you. */
  const attachVideoSettingToChat = (row: VideoSettingRow) =>
    addToChat(
      { id: `video-${row.id}`, label: `Video · ${row.label}`, detail: row.value },
      `Change the ${row.label.toLowerCase()} to `
    );

  const attachElementToChat = (elementId: string) => {
    const { label, detail } = describeElement(elementId);
    addToChat({ id: `element-${selectedScene.id}-${elementId}`, label, detail });
  };

  /* ── The toolbar: the Docs editor's, changing with the part selected ── */
  /** Text formatting per scene and part, "scene-3:headline". */
  const [videoTextStyles, setVideoTextStyles] = useState<Record<string, TextStyle>>({});
  const textStyleKey = (elementId: string) => `${selectedScene.id}:${elementId}`;
  const changeCaptions = (style: typeof videoCaptions) => {
    setVideoCaptions(style);
    showToast(style === "off" ? "Captions off. People watching muted won't hear the claims." : "Captions updated for the whole video");
  };
  const videoToolbarSelection =
    isEditor && previewMode === "scene" && selectedCanvasElementId
      ? videoSelection({
          elementId: selectedCanvasElementId,
          sceneId: selectedScene.id,
          sceneNumber: selectedScene.number,
          captions: videoCaptions,
          onCaptions: changeCaptions,
          textStyle: videoTextStyles[textStyleKey(selectedCanvasElementId)],
          onTextStyle: (patch) => {
            const key = textStyleKey(selectedCanvasElementId);
            setVideoTextStyles((prev) => ({ ...prev, [key]: { ...EMPTY_STYLE, ...prev[key], ...patch } }));
          },
          logo: logoMark,
          onLogo: (position) => setLogoMark({ position }),
          shotReady: activeShotReady,
          onRegenerateVideo: () => {
            const ref = { sceneId: selectedScene.id, shotId: activeShotId };
            if (findShot(ref)) setRegenAt(ref);
            else addToChat({ id: `element-${selectedScene.id}-${selectedCanvasElementId}`, ...describeElement(selectedCanvasElementId) }, "Regenerate this footage so that ");
          },
          ask: (prompt) => addToChat({ id: `element-${selectedScene.id}-${selectedCanvasElementId}`, ...describeElement(selectedCanvasElementId) }, prompt),
          onAddToChat: () => attachElementToChat(selectedCanvasElementId),
        })
      : null;


  useEffect(() => {
    if (!scenePlaying) return;
    const interval = setInterval(() => {
      setSceneCurrentTime((prev) => {
        const dur = selectedScene.duration || 10;
        if (prev >= dur) return 0;
        return Math.min(dur, +(prev + 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(interval);
  }, [scenePlaying, selectedScene.duration]);

  const [masterPlaying, setMasterPlaying] = useState(false);
  const [masterCurrentTime, setMasterCurrentTime] = useState(14.0);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!masterPlaying) return;
    const interval = setInterval(() => {
      setMasterCurrentTime((prev) => {
        if (prev >= totalDurationSeconds) {
          setMasterPlaying(false);
          return 0;
        }
        return Math.min(totalDurationSeconds, +(prev + 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(interval);
  }, [masterPlaying, totalDurationSeconds]);

  const activeMasterChapter = useMemo(() => {
    return chapters.find((c) => masterCurrentTime >= c.start && masterCurrentTime < c.end) || chapters[0];
  }, [chapters, masterCurrentTime]);



  /* The wait stands in front of the editor rather than inside it: the canvas
     used to open while it was still assembling itself. */
  const handleStartSceneEditor = () => {
    setStudioMode("opening-editor");
    setActiveTab("assistant");
    setScenePhase({});
  };

  const handleEditorReady = () => {
    setStudioMode("editor");
    /* One clock for the whole session, read from Date.now rather than
       counted in ticks: a background tab throttles its timers to about once
       a second and an accumulator quietly falls behind the wait it is
       describing. */
    genStartRef.current = Date.now();
    setActiveTab("assistant");
    showToast(`Video editor ready in ${selectedQuality === "hd" ? "HD" : "Cinematic"}`);

    /**
     * Two passes over every scene, not one pass per scene.
     *
     * Pass 1 lays down structure for all of them in quick succession, which is
     * what the user actually needs to start working: the words, where things
     * sit, when they appear. Pass 2 fills in the heavy assets behind that.
     *
     * The point is that pass 2 needs no layout decisions — the placeholder
     * already occupies the right box for the right seconds with the right
     * transition, so an arriving asset changes what is in the frame and
     * nothing about the frame.
     */
    /**
     * Structure lands across every scene inside the first ten seconds, then
     * the media arrives in sequence between twenty and fifty. Those are real
     * render durations rather than a demo tempo: an image or a motion asset is
     * tens of seconds of work, and pretending otherwise would design the UI
     * around a wait that does not exist.
     */
    /**
     * Generating the partials spends the budget MINUS the render reserve, so a
     * project with no edits lands exactly on its quote. Spending the whole
     * budget here made every project open "over budget" the moment the render
     * cost was added, and a warning that is always on says nothing.
     */
    setCreditsUsed(creditBudget - finalRenderCost);

    const count = sceneList.length;

    sceneList.forEach((sc, idx) => {
      setTimeout(() => {
        setScenePhase((prev) => ({ ...prev, [sc.id]: 1 }));
      }, Math.round(((idx + 1) / count) * STRUCTURE_BY));
    });

    const step = count > 1 ? (MEDIA_LAST - MEDIA_FIRST) / (count - 1) : 0;
    sceneList.forEach((sc, idx) => {
      const mediaAt = Math.round(MEDIA_FIRST + idx * step);
      setTimeout(() => {
        setScenePhase((prev) => ({ ...prev, [sc.id]: 2 }));
      }, mediaAt);

      /**
       * Then the shots, on their own. They were approved as stills on the
       * storyboard, so there is no second decision to wait for here — each
       * one starts once its scene's media is in, and swaps in as it lands.
       */
      shotsOf(sc).forEach((shotId, j) => {
        setTimeout(() => {
          setShotRender((prev) => (prev[shotId] === "ready" ? prev : { ...prev, [shotId]: "generating" }));
        }, mediaAt + j * 700);
        setTimeout(() => {
          setShotRender((prev) => ({ ...prev, [shotId]: "ready" }));
        }, mediaAt + 3600 + j * 1400);
      });
    });
  };

  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [mlrCheckResolved, setMlrCheckResolved] = useState(false);
  const [qaCheckResolved, setQaCheckResolved] = useState(false);

  const handleOpenGenerateVideoModal = () => setGenerateVideoModalOpen(true);

  /* Edits since the last MLR review: every instruction sent to the agent is
     one. A run records the count it saw, so a later edit marks it stale. */
  const editCount = chatMessages.filter((m) => m.role === "user" && !m.seeded).length;
  const mlrReview = useMlrReview(`video:${projectTitle}`, editCount);
  const videoChecks = [
    mlrCheckResolved
      ? { id: "mlr", source: "MLR", title: "24 verified claims cited", detail: "EMBRACE-3 §2.4 grounded (p < 0.001)" }
      : {
          id: "mlr",
          source: "MLR",
          severity: "blocker" as const,
          title: "Unverified comparative claim",
          detail: "Scene 3 claims superiority without citing a head-to-head trial comparator.",
        },
    qaCheckResolved
      ? { id: "qa", source: "Quality", title: "Script pacing and audio sync", detail: "Optimal 135 wpm speech cadence" }
      : {
          id: "qa",
          source: "Quality",
          severity: "warning" as const,
          title: "Narration density over 150 wpm",
          detail: "Scene 3 voiceover exceeds speech pacing limits with redundant words.",
        },
    videoCaptions === "off"
      ? {
          id: "captions",
          source: "Quality",
          severity: "warning" as const,
          title: "No captions",
          detail: "People watching with the sound off won't hear the claims. Most social video plays muted.",
          onFix: () => setVideoCaptions("standard"),
        }
      : { id: "captions", source: "Quality", title: "Captions burned in", detail: "Every word of the voiceover, on screen" },
    { id: "isi", source: "MLR", title: "Fair balance and ISI present", detail: "Contraindication footnotes verified" },
    { id: "terms", source: "Quality", title: "Medical terminology clear", detail: "Generic name and dosing accurate" },
    { id: "refs", source: "MLR", title: "Reference list complete", detail: "All citations resolve to approved sources" },
    { id: "sync", source: "Quality", title: "Scene timing within budget", detail: `${sceneList.length} scenes fit the runtime` },
  ];

  useEffect(() => {
    if (studioMode !== "editor" || genStartRef.current === 0) return;
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - genStartRef.current;
      setGenElapsed(elapsed);
      if (elapsed >= MEDIA_LAST) window.clearInterval(tick);
    }, 200);
    return () => window.clearInterval(tick);
  }, [studioMode]);

  const handleConfirmVideoGeneration = () => {
    setGenerateVideoModalOpen(false);
    /* Any scene still on its keyframes is rendered as part of the final
       render. Keyframes are a half-made preview, not an incomplete asset —
       so publishing is never blocked on having pressed a button five times. */
    setShotRender((prev) => {
      const next = { ...prev };
      sceneList.forEach((sc) => shotIdsOf(sc).forEach((id) => { next[id] = "ready"; }));
      return next;
    });
    setStudioMode("generating");
    setActiveTab("assistant");
    setRenderNotice({
      title: projectTitle,
      id: renderId,
      detail: `${sceneList.length} scenes · ${totalDurationSeconds}s · ${selectedQuality === "cinematic" ? "Cinematic 4K" : "HD Motion"}`,
      version: `Version ${draftVersion}`,
    });
    /* Credits were taken when the storyboard was built, not here. */
    addChatMessage({
      role: "swishx",
      text: `Assembling the final video in **${selectedQuality === "cinematic" ? "Cinematic 4K" : "HD Motion"}**. You'll get an email as soon as it's ready; carry on chatting with me in the meantime.`,
    });
  };

  const handleMasterRendered = () => {
    setPublishedCount((n) => n + 1);
    handleEnterReviewView();
    setTeamCommentsUnlocked(true);
    seedTeamComments();
    /* Into the creator's approval chain; with no chain it publishes as before. */
    const flags = videoChecks.filter((c) => "severity" in c && c.severity).length;
    const item = assetReview.submit({
      key: `video:${projectTitle}`,
      title: projectTitle,
      kind: "video",
      brand: brandName,
      spec: `${isPortrait ? "9:16" : "16:9"} · ${totalDurationSeconds} sec`,
      version: `Version ${draftVersion}`,
      ownerId: assetReview.me,
      preview: {
        gradient: "linear-gradient(150deg,#0f2d22,#14532d 55%,#1f7a4d)",
        videoSrc: sceneList.find((sc) => sc.bgVideoSrc)?.bgVideoSrc ?? "/reel-moa.mp4",
      },
      stages: assetReview.stages,
      check: {
        flags,
        summary: flags ? `${flags} ${flags === 1 ? "item" : "items"} flagged by SwishX before submission.` : "Every claim resolves to an approved source; fair balance present.",
      },
    });
    if (item.status === "in_review") showToast(`Submitted for review · ${item.stages[item.stageIndex]?.name} is next`);
  };

  /**
   * Publishing is what creates a shared link, and a shared link is what creates
   * team comments — so they are real from the moment one exists, whether this
   * session just published it or the Content Library reopened one that already
   * was. They arrive as somebody else's words: listed, and handed to the agent
   * only with Add to chat. Anyone with the link would otherwise be able to
   * drive the generator.
   */
  const seedTeamComments = () => {
        setComments((prev) =>
          // Idempotent: handleEnterReviewView runs from more than one path, and
          // these ids are fixed, so appending unconditionally duplicated
          // team-2 and team-3 and React reported the clashing keys.
          prev.some((c) => c.id === "team-1") ? prev : [
          ...prev,
          {
            id: "team-1", ...sceneAnchor(sceneList[2]?.id ?? sceneList[0].id, 3),
            elementId: "narration", elementLabel: ELEMENT_LABELS.narration,
            text: "Week 16 is the primary endpoint but the voiceover says it like a secondary finding. Can it lead the line?",
            author: "Dr. Anita Rao · Medical", source: "team", at: "2 min ago", status: "open", sentToChat: false,
          },
          {
            id: "team-2", ...sceneAnchor(sceneList[3]?.id ?? sceneList[0].id, 4),
            elementId: "headline", elementLabel: ELEMENT_LABELS.headline,
            text: "\u201cDesigned for practice\u201d reads promotional to me. Suggest \u201cDosing in practice\u201d.",
            author: "Sanjay Kulkarni · Legal", source: "team", at: "5 min ago", status: "open", sentToChat: false,
          },
          {
            id: "team-3", ...sceneAnchor(sceneList[0].id, 1),
            elementId: "background", elementLabel: ELEMENT_LABELS.background,
            text: "Opening background is very dark on a projector. Worth lifting.",
            author: "Priya Menon · Brand", source: "team", at: "8 min ago", status: "open", sentToChat: false,
          },
        ]
        );
  };

  // Opened from the Content Library: the asset already has a link, so its
  // reviewers' comments are already on it.
  const seededRef = useRef(false);
  useEffect(() => {
    if (!openedForReview || seededRef.current) return;
    seededRef.current = true;
    seedTeamComments();
    // Seeding once on mount; sceneList is settled by then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openedForReview]);

  const handleEnterReviewView = () => {
    setStudioMode("review");
    setActiveTab("comments");
    setMasterCurrentTime(0);
    setMasterPlaying(true);
    showToast("Final master video ready for review and comments");
  };

  const handleReturnToScript = () => { setStudioMode("scenes"); setActiveTab("assistant"); };
  const handleReturnToEditor = () => { setStudioMode("editor"); setActiveTab("assistant"); };

  const handleAddDirectScriptScene = () => {
    const nextNum = sceneList.length + 1;
    const defaultTag = nextNum === 1 ? "Intro" : nextNum >= 5 ? "Outro" : "Evidence";
    const newScene = {
      id: `scene-${Date.now()}`,
      number: nextNum,
      title: `Scene ${nextNum}: Clinical Message`,
      duration: 10,
      narration: "",
      visual: "High-clarity clinical anatomical visualisation with verified safety parameters.",
      claim: "Dossier §5.1 verified",
      evidenceState: "approved" as const,
      narrativeTag: defaultTag,
    };
    const updated = [...sceneList, newScene].map((s, idx) => ({ ...s, number: idx + 1 }));
    setSceneList(updated);
    setSelectedSceneId(newScene.id);
    showToast(`Added Script Scene ${nextNum} (${defaultTag})`);
  };



  const handleCreateSceneFromModal = (sceneData: {
    insertPosition: number;
    title: string;
    script: string;
    visualText: string;
    negativeVisual: string;
    category: "normal" | "intro" | "outro" | "product";
  }) => {
    const targetPos = Math.max(1, Math.min(sceneData.insertPosition, sceneList.length + 1));
    const tag = sceneData.category === "intro" ? "Intro" : sceneData.category === "outro" ? "Outro" : sceneData.category === "product" ? "Mechanism" : "Evidence";
    const newScene = {
      id: `scene-${Date.now()}`,
      number: targetPos,
      title: sceneData.title || `Scene ${targetPos}: ${sceneData.category === "intro" ? "Brand Introduction" : sceneData.category === "outro" ? "Clinical Summary and Outro" : sceneData.category === "product" ? "Product Profile" : "Clinical Statement"}`,
      duration: 10,
      narration: sceneData.script || "A balanced clinical statement aligned with verified label claims and dosing protocols.",
      visual: sceneData.visualText || "High-clarity clinical anatomical visualisation with verified safety parameters.",
      claim: "Dossier §5.1 verified",
      evidenceState: "approved" as const,
      narrativeTag: tag,
    };

    const updated = [...sceneList];
    updated.splice(targetPos - 1, 0, newScene);
    const renumbered = updated.map((s, idx) => ({ ...s, number: idx + 1 }));
    setSceneList(renumbered);
    setSelectedSceneId(newScene.id);
    showToast(`Scene ${targetPos} added (${tag})`);
  };





  const handleSendChatMessage = (presetText?: string) => {
    const attached = presetText ? [] : chatFiles.take();
    const rawInput = (presetText || directorInput).trim();
    /* Suggestions in the tray go with whatever was typed, as one message —
       the composer's send is the only send. */
    if (!presetText && attached.length === 0 && suggestionQueue.draftCount > 0) {
      sendSuggestions(rawInput);
      return;
    }
    if (!rawInput && attached.length === 0) return;

    /* In the editor there is no source list to file a document into, so the
       question is what the file is FOR rather than where it goes. */
    if (attached.length > 0) {
      addChatMessage({
        role: "user",
        text: [rawInput, ...attached.map((f) => `\u{1F4CE} ${f.name}`)].filter(Boolean).join("\n"),
      });
      setDirectorInput("");
      setTimeout(() => {
        addChatMessage({
          role: "swishx",
          text:
            attached.length === 1
              ? `Got **${attached[0].name}**. Is it replacing something in this scene, or reference for a change you want?`
              : `Got ${attached.length} files. Are they replacing media in the scenes, or reference for a change you want?`,
        });
      }, 600);
      return;
    }

    let fullPrompt = rawInput;
    if (!presetText && attachedContexts.length > 0) {
      const contextPrefix = attachedContexts
        .map((c) => `[Context: ${c.label} - ${c.detail}]`)
        .join("\n");
      fullPrompt = `${contextPrefix}\n\n${rawInput}`;
    }

    setDirectorInput("");
    setAttachedContexts([]);
    addChatMessage({ role: "user", text: fullPrompt });

    /* The answer to the question a regeneration asked: redraw the shot. */
    if (regenAsk) {
      const { shotId, name } = regenAsk;
      setRegenAsk(null);
      addChatMessage({ role: "swishx", text: `Redrawing **${name}**. The narration stays as it is.` });
      previews.redraw([shotId], () =>
        addChatMessage({
          role: "swishx",
          text: `Done. ${name.charAt(0).toUpperCase()}${name.slice(1)} is updated and marked on the storyboard. Nothing renders until you generate the video.`,
        })
      );
      return;
    }

    const isCommentIntent = rawInput.toLowerCase().includes("comment") || rawInput.toLowerCase().includes("note") || rawInput.toLowerCase().includes("feedback");
    /* Read before the scene-rewrite path can claim it: with suggestions open,
       "apply across all scenes" is an answer to the question the agent just
       asked, not a fresh instruction to rewrite the scenes you had selected. */
    const suggestionAnswer = suggestionIntent(rawInput);

    /**
     * An instruction aimed at specific scenes rewrites those scenes — and then
     * the beats that depend on them. The dependents are announced as a separate
     * step rather than folded into the first message, because the user asked
     * for the scenes they picked; the extra ones are the agent's call and it
     * should say so before changing them.
     */
    /**
     * A shot in scope aims the instruction at that shot. A change to what it
     * shows redraws only its preview. A change to what it SAYS is a change
     * to the scene's narration, which can change how the whole scene is cut,
     * so that falls through to the scene rewrite below — every preview in
     * the scene redraws with it.
     */
    const shotTargets = scopedShots
      .map(({ sceneId, shotId }) => {
        const scene = sceneList.find((s) => s.id === sceneId);
        const shot = scene ? storyShots(scene).find((x) => x.id === shotId) : undefined;
        return scene && shot ? { scene, shot, number: storyShots(scene).indexOf(shot) + 1 } : null;
      })
      .filter((t): t is { scene: Scene; shot: Shot; number: number } => t !== null);
    const narrationIntent = /narration|voice ?over|line|shorten|reword|rephrase|say|words|script/i.test(rawInput);
    if (shotTargets.length > 0 && !narrationIntent && !isCommentIntent && !suggestionAnswer) {
      const names = shotTargets.map((t) => `shot ${t.number} of scene ${t.scene.number}`);
      const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
      addChatMessage({ role: "swishx", text: `Redrawing **${list}**. The narration stays as it is.` });
      previews.redraw(shotTargets.map((t) => t.shot.id), () =>
        addChatMessage({
          role: "swishx",
          text: `Done. ${list.charAt(0).toUpperCase()}${list.slice(1)} ${shotTargets.length > 1 ? "are" : "is"} updated and marked on the storyboard. Nothing renders until you generate the video.`,
        })
      );
      return;
    }

    const targetIds = [
      ...new Set([
        ...scopedSceneIds,
        ...shotTargets.map((t) => t.scene.id),
      ]),
    ].filter((id) => sceneList.some((s) => s.id === id));
    if (targetIds.length > 0 && !isCommentIntent && !suggestionAnswer) {
      const targets = sceneList.filter((s) => targetIds.includes(s.id));
      const nameOf = (s: Scene) => `Scene ${s.number} · ${s.title}`;

      setPendingSceneIds(targetIds);
      addChatMessage({
        role: "swishx",
        text: `Rewriting **${targets.map(nameOf).join("**, **")}** against the approved sources…`,
      });

      setTimeout(() => {
        const dependentTags = new Set(
          targets.flatMap((s) => TAG_DEPENDENTS[s.narrativeTag || "Evidence"] ?? [])
        );
        const dependents = sceneList.filter(
          (s) => !targetIds.includes(s.id) && dependentTags.has(s.narrativeTag || "Evidence")
        );

        if (dependents.length > 0) {
          setPendingSceneIds((prev) => [...prev, ...dependents.map((d) => d.id)]);
          addChatMessage({
            role: "swishx",
            text: `That changes what follows, **${dependents.map(nameOf).join("**, **")}** ${dependents.length > 1 ? "both build" : "builds"} on it, so ${dependents.length > 1 ? "they are" : "it is"} being updated to stay consistent.`,
          });
        }

        const changedIds = [...targetIds, ...dependents.map((d) => d.id)];
        /* A new line changes what the scene's shots carry, so every preview
           in a rewritten scene is redrawn, not just the one that was aimed at. */
        previews.redraw(
          sceneList.filter((sc) => changedIds.includes(sc.id)).flatMap((sc) => storyShots(sc).map((shot) => shot.id))
        );
        setTimeout(() => {
          setSceneList((prev) =>
            prev.map((sc) => {
              if (!changedIds.includes(sc.id)) return sc;
              const tag = sc.narrativeTag || "Evidence";
              const clause = REWRITE_CLAUSE_BY_TAG[tag] ?? "";
              const added = !sc.narration.includes(clause.trim());
              const nextNarration = added ? `${sc.narration}${clause}` : sc.narration;
              /* The added words belong to the last shot that speaks, so the
                 shot that carries them says so on the storyboard. */
              const lastSpeaking = (sc.shots ?? []).map((shot) => !!shot.narrationFragment?.trim()).lastIndexOf(true);
              return {
                ...sc,
                narration: nextNarration,
                citations: citationsFor(tag, nextNarration),
                shots:
                  added && sc.shots && lastSpeaking >= 0
                    ? sc.shots.map((shot, i) =>
                        i === lastSpeaking ? { ...shot, narrationFragment: `${shot.narrationFragment}${clause}` } : shot
                      )
                    : sc.shots,
              };
            })
          );
          setPendingSceneIds([]);
          // Re-running a scene costs credits, which is how a project goes over
          // the budget it was quoted: 400 per scene touched.
          setCreditsUsed((prev) => prev + changedIds.length * 400);
          addChatMessage({
            role: "swishx",
            text: `Updated ${changedIds.length} scene${changedIds.length > 1 ? "s" : ""}. Every line resolves to an approved source, open the source pill under a line to see which.`,
          });
        }, 1500);
      }, 1100);
      return;
    }

    setTimeout(() => {
      if (rawInput.includes("Update other scenes")) {
        setSceneList((prev) =>
          prev.map((s) => ({
            ...s,
            visual: `${s.visual} (enhanced with 3D kinematic lighting and high-contrast clinical boundaries)`,
            negativeVisual: "Overly stylised cartoons, text overlays, harsh shadows, low quality rendering.",
          }))
        );
        addChatMessage({
          role: "swishx",
          text: `✓ Successfully propagated visual styling and pacing across all ${sceneList.length} scenes in the storyboard. All regulatory citations (§5.1, CLEARSKIN trial) remain grounded.`,
        });
      } else if (rawInput.includes("Keep remaining")) {
        addChatMessage({
          role: "swishx",
          text: `Understood! Preserving individual scene customisations. You can continue editing in the canvas or click **Create Video** when ready.`,
        });
      } else if (suggestionAnswer === "more") {
        /* Holding. The whole point of asking was to apply a batch once rather
           than re-edit after every note. */
        const open = suggestionQueue.queue.filter((sg) => sg.status !== "done");
        addChatMessage({
          role: "swishx",
          text: `Holding ${open.length > 1 ? `all ${open.length}` : "it"}. Keep marking up the canvas and send the next lot when you're ready, I'll run them together.`,
        });
      } else if (suggestionAnswer === "all" || suggestionAnswer === "one") {
        const open = suggestionQueue.scopeBatch(suggestionAnswer);
        addChatMessage({
          role: "swishx",
          text: open.length
            ? `Scoped ${open.length > 1 ? `all ${open.length}` : "it"} ${suggestionAnswer === "all" ? `to all ${sceneList.length} scenes` : "to the scene each was left on"}. Nothing is changed yet, tell me to run ${open.length > 1 ? "them" : "it"}.`
            : `Nothing queued to scope.`,
        });
      } else if (suggestionAnswer === "run") {
        runSuggestionQueue();
      } else if (isReview && isCommentIntent) {
        const timeMatch = rawInput.match(/0:\d{2}|\d{1,2}s|\d{1,2}\s*sec/i);
        const extractedSec = timeMatch ? parseInt(timeMatch[0].replace(/[^0-9]/g, ""), 10) : Math.floor(masterCurrentTime);
        const formatted = `0:${extractedSec.toString().padStart(2, "0")}`;
        const created: AssetComment = {
          id: `cm-${(commentSeq.current += 1)}`,
          ...sceneAnchor(selectedScene.id, activeMasterChapter?.number || 1),
          elementId: "narration",
          elementLabel: ELEMENT_LABELS.narration,
          text: rawInput.replace(/add\s+(a\s+)?comment(\s+at\s+\S+)?\s*(that|to|for|:)?\s*/i, "").trim() || rawInput,
          author: "You",
          source: "mine",
          at: "Just now",
          status: "open",
          sentToChat: true,
        };
        setComments((prev) => [created, ...prev]);
        addChatMessage({ role: "swishx", text: `✓ I've added a timestamped reviewer comment at **${formatted}** (${activeMasterChapter?.title}): *" ${created.text} "*` });
      } else if (rawInput.toLowerCase().includes("mlr") || rawInput.toLowerCase().includes("comparative") || rawInput.toLowerCase().includes("embrace-3")) {
        setMlrCheckResolved(true);
        setSceneList((prev) =>
          prev.map((s, idx) =>
            idx === 2
              ? {
                  ...s,
                  title: "Pivotal EMBRACE-3 PASI 90 Response",
                  headline: "Pivotal EMBRACE-3 PASI 90 Response",
                  narration: "In the EMBRACE-3 trial, 52% of patients achieved PASI 90 at Week 16 versus 18% with placebo (p < 0.001).",
                }
              : s
          )
        );
        addChatMessage({
          role: "swishx",
          text: `✓ **MLR Blocker Resolved**: Rephrased Scene 3 to cite verified EMBRACE-3 PASI 90 readout (52% vs 18% placebo, p < 0.001). Removed ungrounded superiority claims. MLR pre-flight clearance granted.`,
        });
      } else if (rawInput.toLowerCase().includes("quality") || rawInput.toLowerCase().includes("cadence") || rawInput.toLowerCase().includes("pacing") || rawInput.toLowerCase().includes("135 wpm")) {
        setQaCheckResolved(true);
        setSceneList((prev) =>
          prev.map((s, idx) =>
            idx === 2
              ? {
                  ...s,
                  narration: "52% of patients achieved PASI 90 at Week 16 versus 18% with placebo (p < 0.001), sustained through Week 52.",
                }
              : s
          )
        );
        addChatMessage({
          role: "swishx",
          text: `✓ **Quality Blocker Resolved**: Condensed Scene 3 narration script to 135 wpm speech cadence. Removed redundant descriptors. Audio-visual pacing verified.`,
        });
      } else if (isReview) {
        addChatMessage({ role: "swishx", text: `I've analysed your question against the **${brandName}** FDA prescribing information and PromoMats evidence library. All clinical claims are 100% grounded.` });
      } else {
        addChatMessage({ role: "swishx", text: `Applied direction across Scene ${selectedScene.number}. All visual boundaries and claim groundings have been refreshed.` });
      }
    }, 500);
  };

  /* The whole film, as Preview and Publish shows it; Version history shows a version the same way. */
  const renderFilmPreview = (frozen: boolean) => (
    /* The whole film, from the composition engine the published
       review plays, with its chapters to step through. */
    <div className="flex h-full items-center justify-center p-4">
      <div
        className={cn(
          "relative flex w-full flex-col justify-between overflow-hidden rounded-card bg-black shadow-on-dark ring-1 ring-white/10",
          /* Portrait fills the height and takes its width from it;
             sized by its contents it shrank to a thumbnail. */
          isPortrait ? "aspect-[9/16] h-full w-auto max-w-full" : "aspect-video"
        )}
      >
        <div className="absolute inset-0">
          <MasterVideoSequenceComposition
            sceneList={sceneList}
            activeScene={activeMasterChapter}
            brandName={brandName}
            isPlaying={masterPlaying && !frozen}
            sceneTime={Math.max(0, masterCurrentTime - (activeMasterChapter?.start ?? 0))}
          />
        </div>
        <div className="relative z-[40] flex items-center justify-between gap-3 bg-gradient-to-b from-black/80 to-transparent p-3 text-label text-white">
          <span className="min-w-0 truncate font-extrabold">
            {activeMasterChapter?.number}. {activeMasterChapter?.title}
          </span>
          <span className="shrink-0 font-semibold text-white/70">
            Chapter {activeMasterChapter?.number} of {chapters.length}
          </span>
        </div>
        <div className="relative z-[40] space-y-2.5 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-3 pt-8 text-white">
          <ChapterScrubber
            chapters={chapters}
            currentTime={masterCurrentTime}
            totalDuration={totalDurationSeconds}
            onSeek={setMasterCurrentTime}
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMasterPlaying(!masterPlaying)}
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-brand text-white shadow-md transition-transform hover:bg-brand-deep active:scale-95"
              aria-label={masterPlaying ? "Pause" : "Play"}
            >
              {masterPlaying ? <Pause className="size-4 fill-current" /> : <Play className="ml-0.5 size-4 fill-current" />}
            </button>
            <span className="font-mono text-label font-bold tabular-nums text-white/90">
              0:{Math.floor(masterCurrentTime).toString().padStart(2, "0")} / 0:{totalDurationSeconds}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <WorkbenchLayout
      className="bg-[#edf0ed]"
      panelOpen={copilotPanelOpen}
      onPanelOpenChange={setCopilotPanelOpen}
      panelWidth={copilotPanelWidth}
      onPanelWidthChange={setCopilotPanelWidth}
      onPanelResizingChange={setCopilotPanelResizing}
      panelStorageKey="swishx.copilotPanelWidth"
      /* Below 1024 there is not enough width for canvas + inspector:
         the panel closes once on the way down, and a deliberate
         re-open sticks. Tablet portrait is review-only by design. */
      autoCollapsePanelBelow="laptop"
      /* The editor and review modes put a fixed rail left of the canvas, so
         the canvas floor has to account for it or a full-width drag at tablet
         size leaves ~140px of canvas. */
      panelMinCanvas={isReview ? 240 + 360 : isEditor ? 220 + 360 : 360}
      header={
        <ScreenHeader onClose={() => (isReview ? exit.leave() : exit.requestExit())}>
          <SwishXMark compact />
          <div className="mx-3 h-5 w-px bg-hair" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ProjectTitle kind="video" fallback={`${brandName} HCP launch`} published={isReview} className="text-body font-[800]" />
            </div>
            <div className="mt-0.5 hidden text-micro text-ink-3 sm:block">Saved just now · {myName}</div>
          </div>


          <div className="ml-auto flex items-center gap-2">
            {/* DEV ONLY — remove before release. Landscape / portrait, so
                the storyboard and the editor can be checked in both shapes. */}
            {/* Rename, sharing and the dev tools belong to the flow, not the published preview. */}
            {!isReview && <ProjectMenu
              kind="video"
              fallback={`${brandName} HCP launch`}
              dev={(close) => (
                <DevShapeMenuItems
                  editorVersion={isEditor ? { value: editorVersion, onChange: setEditorVersion } : undefined}
                  onDone={close}
                />
              )}
            />}

            {/* Toggle Right Sidebar Panel Button (Icon Only) */}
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
              aria-label="Toggle sidebar"
            >
              <PanelRight className="size-4" />
            </button>

            {/* Before the editor (storyboard, rendering), the same version button the editor has. */}
            {!isEditor && !isReview && <VersionChip versions={assetVersions} variant="button" />}
            {isEditor && (
              <VersionHistoryButton
                publishedCount={publishedCount}
                sessionStart={sessionStart}
                editCount={chatMessages.filter((m) => m.role === "user" && !m.seeded).length}
                author="Maya Kapoor"
                samples={VIDEO_SESSIONS}
                preview={renderFilmPreview(false)}
                onClose={() => setMasterPlaying(false)}
                onRestore={(v) => {
                  showToast(`Restored ${v.label}`);
                  setCopilotPanelOpen(true);
                  setActiveTab("assistant");
                  addChatMessage({
                    role: "swishx",
                    text: `Restored **${v.label}** (${stamp(v)}). The session you were in is kept in Version history, so you can go back to it.`,
                  });
                }}
              />
            )}
            {isEditor && (
              <>
                {/* Publishing is the finished film, so it waits for the last
                    shot. Nothing needs pressing to get there: the shots were
                    approved on the storyboard and render on their own. */}
                <Button
                  size="sm"
                  onClick={handleOpenGenerateVideoModal}
                  disabled={!filmFullyRendered}
                  title={
                    filmFullyRendered
                      ? undefined
                      : `${shotsAwaitingFootage.length} shot${shotsAwaitingFootage.length === 1 ? "" : "s"} still rendering`
                  }
                  className="bg-brand hover:bg-brand-deep text-white font-bold px-4 cursor-pointer shadow-xs gap-1.5 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <LogoMark size={14} /> <span>Preview and Publish</span>
                </Button>
              </>
            )}
            {/* The published versions, where the editors keep Version history. */}
            {isReview && <VersionChip versions={assetVersions} variant="button" />}
            {/* A published film opens here from the library; Edit starts the next draft. */}
            {isReview && assetReview.canEdit && (
              <Button size="sm" variant="secondary" onClick={handleReturnToEditor} className="gap-1.5 px-3.5 font-bold">
                <Pencil className="size-3.5" />
                Edit
              </Button>
            )}
            {/* Without Create there's nothing to share from here: hidden, not greyed out. */}
            {isReview && assetReview.canEdit && (
              <Button
                size="sm"
                onClick={() => setShareModalOpen(true)}
                disabled={assetReview.shareLocked}
                title={assetReview.shareNote}
                className="bg-brand hover:bg-brand-deep text-white font-bold px-4 cursor-pointer shadow-xs gap-1.5"
              >
                <Share2 className="size-3.5" />
                <span>Share</span>
              </Button>
            )}
          </div>
        </ScreenHeader>
      }
      /* The Docs editor's toolbar, across the scene rail and the canvas the
         way the Ads editor has it; the chat keeps its full height. Always
         given and hidden outside the editor, so the rail and canvas keep one
         place in the tree and the storyboard ↔ editor cross-fade survives. */
      toolbar={
        <div hidden={!isEditor}>
              <EditorToolbar
                selection={videoToolbarSelection}
                menus={["text", "image"]}
                onInsert={(menu, option) => {
                  addToChat(
                    { id: `insert-${menu}-${option}`, label: `Insert ${option.toLowerCase()}`, detail: `In scene ${selectedScene.number}` },
                    `Add ${option.toLowerCase()} to scene ${selectedScene.number} `
                  );
                }}
                idle={<CaptionsMenu value={videoCaptions} onChange={changeCaptions} />}
                /* Always there, selection or not: it opens the whole scene, not the part that is selected. */
                trailing={
                  <ToolButton
                    icon={SlidersHorizontal}
                    label="Scene Configurations"
                    title={`Settings, shots and copy for scene ${selectedScene.number}`}
                    onClick={() => setSceneConfigOpen(true)}
                  />
                }
              />
        </div>
      }
      rail={
          <aside
            style={{
              /* The toolbar column holds the rail and canvas apart from the chat,
                 so the storyboard's full width is already what the chat leaves. */
              width: isReview ? 240 : isEditor ? 220 : "100%",
              minWidth: isReview ? 240 : isEditor ? 220 : "100%",
              maxWidth: isReview ? 240 : isEditor ? 220 : "100%",
              transition: copilotPanelResizing ? "none" : "all 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
            className={cn(
              "flex flex-col shrink-0 min-h-0 border-r border-hair overflow-hidden transition-colors duration-300",
              isGenerating ? "bg-[#eef1ed] p-4 sm:p-6 lg:p-7" : isReview ? "bg-canvas" : isEditor ? "bg-[#f8f9f7]" : "bg-[#eef1ed] p-4 sm:p-6 lg:p-7"
            )}
          >
            {isOpeningEditor ? (
              <GenerationProgress
                title="Opening the video editor…"
                subtitle={`Laying out ${sceneList.length} scenes, their timing and their on-screen copy, before the media starts arriving.`}
                steps={editorOpenStepList}
                onDone={handleEditorReady}
              />
            ) : isGenerating ? (
              <GenerationProgress
                title="Generating high-resolution video master…"
                subtitle={`Synthesising kinematic 3D scene models, rendering voiceover audio sync, and verifying fair balance across all ${sceneList.length} scenes.`}
                steps={masterRenderStepList}
                onDone={handleMasterRendered}
                footer={
                  /* The same promise as the pop-up after Publish, where it can be seen. */
                  <span className="inline-flex items-start gap-2.5 rounded-control border border-tint-line bg-tint px-4 py-3 text-left text-body text-ink-2">
                    <Mail className="mt-0.5 size-4 shrink-0 text-brand" />
                    <span>
                      <span className="font-bold text-ink">You can close this tab now.</span> We&rsquo;ll email you as soon as the video is
                      ready; the render carries on without it.
                    </span>
                  </span>
                }
              />
            ) : (
              <>
                {isReview || previewMode === "full" ? (
                  <div className="flex h-11 shrink-0 items-center justify-between border-b border-hair px-3.5 bg-card">
                    <span className="text-caption font-extrabold uppercase tracking-[0.12em] text-[#596660] flex items-center gap-1.5"><Film className="size-3.5 text-brand" /> <span>Video Chapters · {chapters.length}</span></span>
                    <span className="text-caption font-bold text-ink-3">{totalDurationSeconds}s</span>
                  </div>
                ) : isEditor ? (
                  <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-hair px-3 bg-card">
                    <span className="min-w-0 truncate text-micro font-bold uppercase tracking-[0.12em] text-[#77817c]">
                      Scenes · {totalDurationSeconds} sec
                    </span>
                    <button
                      type="button"
                      onClick={() => setAddSceneOpen(true)}
                      className="focus-ring shrink-0 cursor-pointer rounded-glyph p-1 text-brand transition-colors hover:bg-tint"
                      title="Add a Scene"
                      aria-label="Add a Scene"
                    >
                      <Plus className="size-4 stroke-[2.5]" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pb-3 shrink-0">
                    <div>
                      <h2 className="text-display font-[850] text-ink tracking-tight">
                        Storyboard
                      </h2>
                      <p className="text-body text-ink-3 mt-0.5 max-w-[62ch]">
                        Each scene, shot by shot, before anything is rendered. Select a scene or a shot to change it in the chat.
                      </p>
                    </div>
                    {SCRIPT_EDITING_ENABLED && (
                      <Button
                        type="button"
                        onClick={handleAddDirectScriptScene}
                        size="sm"
                        className="bg-card border border-hair text-ink hover:border-brand hover:bg-tint hover:text-brand-deep font-bold shadow-2xs transition-all gap-1.5 cursor-pointer shrink-0"
                      >
                        <Plus className="size-3.5 text-brand" />
                        <span>Add Script Scene</span>
                      </Button>
                    )}
                  </div>
                )}

                <div className={cn("flex-1 min-h-0 overflow-y-auto space-y-2.5", isReview || previewMode === "full" ? "p-2.5 space-y-2" : isEditor ? "p-2.5" : "p-1 pr-2 space-y-3")}>
                  {/* While the whole film is playing the list is the film's
                      chapters, not the scenes you were editing — the rail
                      should say where you are in what is on screen, and
                      clicking it should move the playhead there. */}
                  {isReview || previewMode === "full"
                    ? chapters.map((ch) => {
                        const isCurrent = activeMasterChapter?.id === ch.id;
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => {
                              setMasterCurrentTime(ch.start);
                              setMasterPlaying(true);
                            }}
                            className={cn(
                              "group relative flex w-full flex-col rounded-control border p-2.5 text-left transition-all cursor-pointer",
                              isCurrent
                                ? "border-brand bg-tint shadow-xs ring-2 ring-brand/15"
                                : "border-hair bg-card hover:border-hair-3 hover:bg-canvas"
                            )}
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span
                                className={cn(
                                  "rounded-glyph px-1.5 py-0.5 text-micro font-extrabold",
                                  isCurrent ? "bg-brand text-white" : "bg-black/5 text-ink-3"
                                )}
                              >
                                0:{ch.start.toString().padStart(2, "0")} – 0:{ch.end.toString().padStart(2, "0")}
                              </span>
                              <span className="text-micro text-ink-3 font-bold">{ch.duration}s</span>
                            </div>
                            <div className="text-label font-bold text-ink line-clamp-1 group-hover:text-brand-deep">
                              {ch.number}. {ch.title}
                            </div>
                            <div className="text-caption text-ink-3 line-clamp-1 mt-0.5">{ch.narration}</div>
                          </button>
                        );
                      })
                    : isEditor
                    ? sceneList.map((sc) => {
                        const isSelected = selectedScene.id === sc.id;
                        const phase = phaseOf(sc.id);
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            disabled={phase === 0}
                            onClick={() => {
                              setSelectedSceneId(sc.id);
                              setSelectedCanvasElementId("headline");
                              setSceneCurrentTime(0);
                              setScenePlaying(true);
                            }}
                            className={cn(
                              "group relative flex w-full flex-col rounded-control border p-2 text-left transition-all cursor-pointer",
                              phase === 0
                                ? "border-hair bg-card opacity-50 cursor-not-allowed"
                                : isSelected
                                ? "border-brand bg-card shadow-xs ring-2 ring-brand/15"
                                : "border-hair bg-card hover:border-hair-3"
                            )}
                          >
                            <div className="flex items-center justify-between gap-1 mb-1.5">
                              <span className="text-caption font-bold text-ink">
                                Scene {sc.number}
                              </span>
                              <div className="flex items-center gap-1">
                                {/* Three states: nothing, structure, done. The
                                    middle one is the whole point — a scene you
                                    can already work on while its media renders. */}
                                {phase === 2 ? (
                                  <span className="size-1.5 rounded-full bg-ok" title="Ready" />
                                ) : phase === 1 ? (
                                  <span className="size-1.5 rounded-full bg-brand" title="Editable · media still rendering" />
                                ) : (
                                  <LogoMark size={10} className="text-brand animate-spin" />
                                )}
                                <span className="text-micro text-ink-3 font-medium">{sc.duration}s</span>
                              </div>
                            </div>

                            {isPortrait ? (
                              /* A tall scene as a tall thumbnail. Full rail
                                 width at 9:16 would make each card taller than
                                 the screen, so it sits beside the title. */
                              <div className="flex items-start gap-2.5">
                                <div className="relative aspect-[9/16] w-16 shrink-0 overflow-hidden squircle rounded-[calc(var(--radius-control)_-_9px)] border border-hair-2 bg-[#173d31]">
                                  <FramePreview scene={sc} portrait brandName={brandName} />
                                </div>
                                <div className="min-w-0 pt-0.5">
                                  <div className="text-label font-semibold text-ink-2 line-clamp-3">{sc.title}</div>
                                  <div className="mt-1 text-micro font-bold uppercase tracking-wide text-ink-4">
                                    {sc.narrativeTag || "Evidence"}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <>
                                {/* Nested in the card: 14px − 8px padding − 1px border = 5px. */}
                                <div className="relative aspect-video w-full squircle rounded-[calc(var(--radius-control)_-_9px)] overflow-hidden border border-hair-2 bg-[#173d31]">
                                  {/* Stills. Five clips playing in a 100px rail
                                      is five decoders running to show nothing
                                      you can read. */}
                                  <DynamicSceneComposition scene={sc} compact isPlaying={false} />
                                </div>

                                <div className="mt-1.5 text-label font-semibold text-ink-2 line-clamp-1">
                                  {sc.title}
                                </div>
                              </>
                            )}
                          </button>
                        );
                      })
                    : (
                      /* The storyboard: a tile per scene, narration beside (or
                         above) a strip of shot previews. The container query
                         is on the list, not the window, because the chat
                         panel decides how wide this column is. */
                      <div className="pb-24">
                        <NarrationPlayer scenes={sceneList} voice={voice} />
                        <h3 className="pb-2.5 text-subhead font-[850] tracking-tight text-ink">Scenes</h3>
                        <StoryboardSummary
                          sceneCount={sceneList.length}
                          previews={previews}
                          grounded={isScriptComplete}
                          layout={storyLayout}
                          onLayout={setStoryLayout}
                        />
                        <div className="@container flex flex-col gap-3.5">
                          {sceneList.map((sc) => {
                            const shotInScope = scopedShots.find((x) => x.sceneId === sc.id);
                            return (
                              <StoryboardSceneTile
                                key={sc.id}
                                scene={sc}
                                brandName={brandName}
                                portrait={isPortrait}
                                layout={storyLayout}
                                previews={previews}
                                selected={scopedSceneIds.includes(sc.id) && !shotInScope}
                                selectedShotId={shotInScope?.shotId ?? null}
                                pending={pendingSceneIds.includes(sc.id)}
                                onToggleScene={() => toggleSceneScope(sc)}
                                onToggleShot={(shot) => toggleShotScope(sc, shot)}
                                onExpandShot={(shot) => setPreviewAt({ sceneId: sc.id, shotId: shot.id })}
                                onRegenerateShot={(shot) => setRegenAt({ sceneId: sc.id, shotId: shot.id })}
                                onCitationDetails={handleCitationDetails}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {!isEditor && SCRIPT_EDITING_ENABLED && (
                          <button
                            type="button"
                            onClick={handleAddDirectScriptScene}
                            className="flex w-full items-center justify-center gap-2 rounded-panel border-2 border-dashed border-hair-2 p-4 text-body font-bold text-ink-2 hover:border-brand hover:bg-tint/50 hover:text-brand-deep transition-all cursor-pointer shadow-2xs"
                          >
                            <Plus className="size-4 text-brand" />
                            <span>Add Script Scene</span>
                          </button>
                    )}
                </div>

                {!isEditor && !isReview && !isGenerating && (
                  <ActionBar
                    gutter={false}
                    icon={!previews.allReady || previews.drawingCount > 0
                      ? <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      : isScriptComplete
                      ? <CheckCircle2 className="size-4.5 text-ok-on-dark shrink-0" />
                      : <AlertCircle className="size-4.5 text-warn-on-dark shrink-0" />}
                    title={
                      previews.drawingCount > 0
                        ? `Redrawing ${previews.drawingCount} preview${previews.drawingCount === 1 ? "" : "s"}`
                        : !previews.allReady
                        ? "Drawing shot previews"
                        : isScriptComplete ? "Storyboard ready" : "Script incomplete"
                    }
                    description={
                      !previews.allReady || previews.drawingCount > 0
                        ? `${previews.readyCount} of ${previews.total} ready. You can read and change scenes meanwhile.`
                        : `Opens the editor · ${previews.total} shots · ${totalCredits.toLocaleString()} credits`
                    }
                    action={
                      <Button
                        onClick={handleStartSceneEditor}
                        disabled={!storyboardReady}
                        size="sm"
                        className={cn(
                          "h-9.5 px-5 rounded-control text-body-lg font-bold shadow-sm transition-all duration-200 shrink-0",
                          storyboardReady
                            ? "bg-brand hover:bg-brand-deep text-white hover:-translate-y-0.5 cursor-pointer"
                            : "bg-white/10 text-white/40 cursor-not-allowed border border-white/5"
                        )}
                      >
                        <LogoMark size={14} className="mr-1.5" /> <span>Create Video</span>
                      </Button>
                    }
                  />
                )}
              </>
            )}
          </aside>
      }
      main={
          <main
            style={{
              flex: isEditor || isReview ? 1 : "0 0 0px",
              width: isEditor || isReview ? "auto" : "0px",
              minWidth: 0,
              opacity: isEditor || isReview ? 1 : 0,
              transition: "all 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
            className={cn(
              "flex flex-col min-h-0 overflow-hidden",
              !isEditor && !isReview && "pointer-events-none"
            )}
          >
            {/* ══════════════════════════════════════════════════════════════════
                MODE 2: CANVA-STYLE SCENE CANVAS EDITOR (studioMode === "editor")
               ══════════════════════════════════════════════════════════════════ */}
            {isEditor && (
              <div className="relative flex min-h-0 flex-1 flex-col bg-[#e6e9e6]">
                {/* What this scene is still making, or what is left to render
                    once it has finished making it. One row, two states, in
                    the place the creative editor puts the same thing. */}
                {previewMode === "scene" && (
                  sceneAssetsPending ? (
                    <SceneProgressStrip assets={selectedSceneAssets} elapsed={genElapsed} />
                  ) : sceneRenderState(selectedScene) !== "full" ? (
                    /* Progress only. The shots were approved on the storyboard,
                       so there is nothing left to decide here — they render on
                       their own and swap in as each one lands. */
                    <div className="flex shrink-0 items-center gap-2.5 border-b border-tint-line bg-tint px-3 py-2 text-label text-ink-2 sm:px-4">
                      <LogoMark size={13} className="shrink-0 animate-spin text-brand" />
                      <span className="font-bold text-ink">Rendering scene {selectedScene.number}</span>
                      <span className="tabular-nums text-ink-3">
                        {shotsOf(selectedScene).filter((id) => shotStateOf(id) === "ready").length} of{" "}
                        {shotsOf(selectedScene).length} shots ready
                      </span>
                      <span className="ml-auto hidden text-ink-3 lg:inline">Keep editing. Each shot swaps in as it lands.</span>
                    </div>
                  ) : null
                )}

                {/* Sub-header */}
                <div className="flex h-11 shrink-0 items-center justify-between border-b border-hair-3/70 bg-white/60 px-4 backdrop-blur-sm">
                  <div className="flex items-center gap-2.5 text-label font-bold text-ink">
                    {previewMode === "scene" ? (
                      <>
                        <span className="rounded-glyph bg-card border border-hair-2 px-2 py-0.5 shadow-2xs font-extrabold">
                          Scene {selectedScene.number} of {sceneList.length}
                        </span>
                        <span>{selectedScene.title}</span>
                      </>
                    ) : (
                      /* One label and one way out, rather than a two-tab
                         switch that made watching and editing look like a
                         choice you have to keep making. */
                      <>
                        <button
                          type="button"
                          onClick={() => { setPreviewMode("scene"); setMasterPlaying(false); }}
                          aria-label="Back to Editing"
                          className="focus-ring grid size-6 cursor-pointer place-items-center rounded-full text-ink-3 transition hover:bg-black/5 hover:text-ink"
                        >
                          <ArrowLeft className="size-3.5" />
                        </button>
                        <span className="font-extrabold">Full Preview</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-label">
                    {/* Only once there is a whole film to watch. Over the
                        scene list it spent its life refusing clicks and
                        explaining why — a control whose normal state is
                        "no". It arrives here when Publish does, which is the
                        same moment and the same reason. */}
                    {previewMode === "scene" && filmFullyRendered && (
                      <button
                        type="button"
                        onClick={() => { setPreviewMode("full"); setScenePlaying(false); }}
                        className="focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-glyph border border-brand/30 bg-tint px-2.5 py-1 text-caption font-extrabold text-brand-deep shadow-2xs transition hover:border-brand hover:bg-brand hover:text-white"
                      >
                        <Play className="size-3 fill-current" />
                        Full Preview
                      </button>
                    )}
                    <span className="rounded-glyph bg-card border border-hair-2 px-2 py-0.5 text-caption font-bold text-[#64726b] shadow-2xs">
                      Fit {format}
                    </span>
                    <Button variant="ghost" size="icon" className="size-7" aria-label="Full Screen">
                      <Expand className="size-3.5" />
                    </Button>
                  </div>
                </div>

                {/* ── Canva-style Interactive Scene Workspace ── */}
                {previewMode === "full" ? (
                  /* The whole film, from the same composition engine the
                     published review plays — not a second renderer that could
                     disagree with it about what the video looks like. */
                  <div className="flex min-h-0 flex-1 items-center justify-center bg-[#0d1411] p-4 lg:p-8">
                    <div className={cn("relative flex w-full flex-col justify-between overflow-hidden rounded-card bg-black shadow-on-dark ring-1 ring-white/10", isPortrait ? "aspect-[9/16] max-w-[calc((100dvh-14rem)*9/16)]" : "aspect-video max-w-[860px]")}>
                      <div className="absolute inset-0">
                        <MasterVideoSequenceComposition
                          sceneList={sceneList}
                          activeScene={activeMasterChapter}
                          brandName={brandName}
                          isPlaying={masterPlaying}
                          sceneTime={Math.max(0, masterCurrentTime - (activeMasterChapter?.start ?? 0))}
                        />
                      </div>

                      <div className="relative z-[40] flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent p-4 text-label text-white">
                        <span className="font-extrabold">
                          {activeMasterChapter?.number}. {activeMasterChapter?.title}
                        </span>
                        <span className="font-semibold text-white/70">
                          Chapter {activeMasterChapter?.number} of {chapters.length}
                        </span>
                      </div>

                      {/* Above the brand mark, which the composition paints at
                          z-30 and which was sitting squarely on top of the way
                          out of here. Chrome is over the film by definition. */}
                      <div
                        data-player-chrome
                        className="relative z-[40] space-y-3 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-4 pt-8 text-white"
                      >
                        <ChapterScrubber
                          chapters={chapters}
                          currentTime={masterCurrentTime}
                          totalDuration={totalDurationSeconds}
                          onSeek={setMasterCurrentTime}
                        />
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setMasterPlaying(!masterPlaying)}
                            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-brand text-white shadow-md transition-transform active:scale-95 hover:bg-brand-deep"
                            aria-label={masterPlaying ? "Pause" : "Play"}
                          >
                            {masterPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current ml-0.5" />}
                          </button>
                          <span className="font-mono text-label font-bold tabular-nums text-white/90">
                            0:{Math.floor(masterCurrentTime).toString().padStart(2, "0")} / 0:{totalDurationSeconds}s
                          </span>
                          <button
                            type="button"
                            onClick={() => { setPreviewMode("scene"); setMasterPlaying(false); }}
                            className="ml-auto cursor-pointer rounded-glyph border border-white/20 px-2.5 py-1 text-caption font-bold text-white/80 transition hover:border-white/40 hover:text-white"
                          >
                            Back to Editing
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                <div
                  className="flex min-h-0 flex-1 items-center justify-center p-4 lg:p-6 overflow-hidden"
                >
                 {/* Landscape takes the width, so the subtitle track sits under
                     the frame. Portrait takes the height, so it sits beside it. */}
                 <div className={cn("flex w-full gap-3", isPortrait ? "h-full max-w-[60rem] flex-row items-stretch justify-center gap-4" : "max-w-[840px] flex-col items-start")}>
                  <div
                    /**
                     * Only a click on the stage ITSELF deselects. It used to
                     * deselect on any click inside it, so every element that
                     * does not stopPropagation — the subtitle, the image, the
                     * video — selected itself on pointerdown and was cleared by
                     * its own click a frame later. The headline only worked
                     * because it stops propagation explicitly.
                     */
                    onClick={(e) => {
                      if (e.target === e.currentTarget) setSelectedCanvasElementId(null);
                    }}
                    data-canvas-stage
                    ref={stageRef}
                    className={cn("relative rounded-panel bg-[#173d31] shadow-float ring-1 ring-black/20 overflow-hidden select-none", isPortrait ? "aspect-[9/16] h-full max-h-full w-auto shrink-0" : "aspect-video w-full")}
                  >
                    {/* The presenter, when this scene has one. A generated
                        layer like the rest, so it carries the scene's own in
                        and out — and only the scenes that want a person in
                        frame have one. */}
                    {selectedScene.avatar && (
                      <SceneAvatarLayer
                        avatar={selectedScene.avatar}
                        timing={timingFor(selectedScene, "avatar")}
                        currentTime={sceneCurrentTime}
                        frameHeight={stageHeight}
                        ready={selectedScenePhase >= 2}
                        selected={selectedCanvasElementId === "avatar"}
                        onSelect={() => handleSelectCanvasElement("avatar")}
                      />
                    )}

                    {/* The brand mark, over every scene and every shot. No
                        generating state: it is approved artwork that already
                        exists, so it is here in the first frame while
                        everything else is still a placeholder. Selecting it
                        edits the project, not this scene — which is why there
                        is one control for it and no per-scene drift. */}
                    <LogoWatermark
                      logo={logoMark}
                      frameHeight={stageHeight}
                      selected={selectedCanvasElementId === "logo"}
                      onSelect={() => handleSelectCanvasElement("logo")}
                    />

                    {/* Layer 1: Background Gradient Graphic */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectCanvasElement("background");
                      }}
                      onMouseEnter={() => setHoveredCanvasElementId("bg")}
                      onMouseLeave={() => setHoveredCanvasElementId(null)}
                      className={cn(
                        "absolute inset-0 transition-all",
                        selectedCanvasElementId === "background" && "ring-2 ring-ok"
                      )}
                    >
                      <div className="absolute inset-0 bg-radial from-[#1e4d3f] via-[#173d31] to-[#0f2820]" />
                    </div>

                    {/* Layer 1b: footage background, when the scene has one.
                        A DIRECT child of the stage and after the plate — two
                        things that both bit: nested inside the content wrapper
                        its inset-0 resolved to that padded box instead of the
                        frame, and placed before the plate the plate painted
                        straight over it. z-[1] keeps it under every content
                        layer. */}
                    {selectedScene.backgroundKind === "video" && (
                      selectedScene.bgVideoSrc && !activeShotReady ? (
                        /* The storyboard's still, dimmed and sweeping, until
                           the shot lands. Nothing to press: generating the
                           video renders every shot on its own. */
                        <>
                          <ShotGeneratingFrame
                            src={selectedScene.bgVideoSrc}
                            duration={selectedScene.duration || 10}
                            currentTime={sceneCurrentTime}
                            shots={selectedScene.shots}
                            label="corner"
                            className="z-[1]"
                          />
                          <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#06100d]/85 via-[#06100d]/55 to-[#06100d]/20" />
                        </>
                      ) : selectedScene.bgVideoSrc ? (
                        <>
                          <video
                            ref={bgVideoRef}
                            src={selectedScene.bgVideoSrc}
                            muted
                            loop
                            autoPlay
                            playsInline
                            className="pointer-events-none absolute inset-0 z-[1] h-full w-full object-cover"
                            style={{
                              opacity: motionBgVideo.opacity,
                              transform: motionBgVideo.transform || undefined,
                              ...motionTransition(motionBgVideo.durationMs),
                            }}
                          />
                          {/* Copy over footage needs a scrim a plate does not. */}
                          <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#06100d]/85 via-[#06100d]/55 to-[#06100d]/20" />
                        </>
                      ) : (
                        /* End to end, because the thing generating IS the whole
                           frame. Inset in a padded box read as one asset among
                           several, with the plate still showing around it. */
                        <MediaPlaceholder
                          kind="background"
                          label="Full-frame footage behind the copy"
                          timing={timingFor(selectedScene, "bg-video")}
                          currentTime={sceneCurrentTime}
                          selected={selectedCanvasElementId === "bg-video"}
                          onSelect={() => handleSelectCanvasElement("bg-video")}
                          className="absolute inset-0 z-[1] rounded-none border-0"
                        />
                      )
                    )}

                    {/* Layer 2: 3D Kinetic Anatomy / MoA Model */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectCanvasElement("moa");
                      }}
                      onMouseEnter={() => setHoveredCanvasElementId("visual-3d")}
                      onMouseLeave={() => setHoveredCanvasElementId(null)}
                      className={cn(
                        "absolute right-4 top-4 rounded-full transition-all cursor-pointer",
                        isPortrait ? "size-40" : "size-56 sm:size-72",
                        selectedCanvasElementId === "moa"
                          ? "border-2 border-dashed border-brand ring-4 ring-brand/20"
                          : hoveredCanvasElementId === "visual-3d"
                          ? "border border-dashed border-white/50"
                          : ""
                      )}
                    >
                      <div className="size-full rounded-full border border-white/15 animate-spin duration-15000 flex items-center justify-center">
                        <div className="size-3/4 rounded-full border border-lime-line/30 flex items-center justify-center">
                          <div className="size-6 rounded-full bg-lime-bg shadow-soft" />
                        </div>
                      </div>
                    </div>

                    {/* Structured Canvas Content Overlay */}
                    <div className={cn("relative z-10 flex h-full flex-col justify-between text-white pointer-events-none", isPortrait ? "p-5" : "p-6 sm:p-8")}>
                      {/* Top Narrative Pillar Tag */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectCanvasElement("tag");
                        }}
                        onMouseEnter={() => setHoveredCanvasElementId("tag")}
                        onMouseLeave={() => setHoveredCanvasElementId(null)}
                        className={cn(
                          "pointer-events-auto inline-flex items-center gap-2 text-label font-extrabold uppercase tracking-[0.16em] text-white/80 p-1.5 rounded-chip transition-all cursor-pointer w-fit",
                          selectedCanvasElementId === "tag"
                            ? "border-2 border-dashed border-brand bg-black/40 ring-2 ring-brand/15"
                            : hoveredCanvasElementId === "tag"
                            ? "border border-dashed border-white/60 bg-black/20"
                            : ""
                        )}
                      >
                        <span className="size-2 rounded-full bg-lime-bg" />
                        <span style={textStyleCss(videoTextStyles[textStyleKey("tag")])}>{selectedScene.narrativeTag || "PIVOTAL EVIDENCE"}</span>
                        <span className="text-micro font-bold text-white/50 lowercase ml-1 tabular-nums">
                          ({(timingFor(selectedScene, "narration")?.inAt ?? 0).toFixed(1)}s–
                          {(timingFor(selectedScene, "narration")?.outAt ?? selectedScene.duration).toFixed(1)}s)
                        </span>
                      </div>

                      {/* Right-Side Media Showcase (Draggable real Image and Video Clip Elements for ~60% of scenes) */}
                      {selectedScene.mediaType && selectedScene.mediaType !== "none" && (
                        <div className={cn("absolute flex flex-col gap-3 z-20 pointer-events-none", isPortrait ? "left-4 right-4 top-[40%] bottom-28" : "right-5 top-11 bottom-14 w-[40%]")}>
                          {/* Until phase 2, the media slots hold placeholders that
                              already know their box, their seconds and their
                              transition — so the layout is settled and the arriving
                              asset only changes what is inside it. */}
                          {selectedScenePhase < 2 && (
                            <>
                              {(selectedScene.mediaType === "image" || selectedScene.mediaType === "both") && (
                                <MediaPlaceholder
                                  kind="image"
                                  label={selectedScene.mediaLabel || "Clinical still"}
                                  timing={timingFor(selectedScene, "image")}
                                  currentTime={sceneCurrentTime}
                                  selected={selectedCanvasElementId === "image"}
                                  onSelect={() => handleSelectCanvasElement("image")}
                                  className="flex-1"
                                />
                              )}
                              {(selectedScene.mediaType === "video" || selectedScene.mediaType === "both") && (
                                <div
                                  onClick={(e) => { e.stopPropagation(); handleSelectCanvasElement("video-clip"); }}
                                  style={{
                                    opacity: motionVideoClip.opacity,
                                    transform: motionVideoClip.transform || undefined,
                                    ...motionTransition(motionVideoClip.durationMs),
                                  }}
                                  className={cn(
                                    "pointer-events-auto relative flex-1 cursor-pointer overflow-hidden rounded-panel border bg-black/70",
                                    selectedCanvasElementId === "video-clip" ? "border-2 border-dashed border-brand" : "border-white/20"
                                  )}
                                >
                                  <ShotGeneratingFrame
                                    src={selectedScene.mediaVideoSrc || "/reel-moa.mp4"}
                                    duration={selectedScene.duration || 10}
                                    currentTime={sceneCurrentTime}
                                    shots={selectedScene.shots}
                                  />
                                </div>
                              )}
                            </>
                          )}

                          {/* The chart layer: a generated asset like the
                              others, so it waits behind a placeholder and then
                              draws itself from the playhead. */}
                          {selectedScene.graph && (
                            selectedScenePhase >= 2 ? (
                              <div
                                className="pointer-events-auto"
                                style={{
                                  opacity: motionGraph.opacity,
                                  transform: motionGraph.transform || undefined,
                                  ...motionTransition(motionGraph.durationMs),
                                }}
                              >
                                <SceneGraphLayer graph={selectedScene.graph} progress={graphProgress} />
                              </div>
                            ) : (
                              <MediaPlaceholder
                                kind="graph"
                                label={selectedScene.graph.title}
                                timing={timingFor(selectedScene, "graph")}
                                currentTime={sceneCurrentTime}
                                selected={selectedCanvasElementId === "graph"}
                                onSelect={() => handleSelectCanvasElement("graph")}
                                className="flex-1"
                              />
                            )
                          )}

                          {/* Draggable Element 1: Real Anatomical Heart Image */}
                          {selectedScenePhase >= 2 && (selectedScene.mediaType === "image" || selectedScene.mediaType === "both") && (
                            <div
                              onPointerDown={(e) => handlePointerDownElement(e, "image")}
                              onPointerMove={(e) => handlePointerMoveElement(e, "image")}
                              onPointerUp={(e) => handlePointerUpElement(e, "image")}
                              onMouseEnter={() => setHoveredCanvasElementId("image")}
                              onMouseLeave={() => setHoveredCanvasElementId(null)}
                              style={{
                                /**
                                 * The drag offset composed with the element's
                                 * timing motion. Both write transform, so they
                                 * have to be composed rather than one winning —
                                 * and the timing has to be here at all, or the
                                 * asset ignores the window its own placeholder
                                 * just advertised and sits in frame start to end.
                                 */
                                transform: [
                                  `translate(${elementOffsets["image"]?.x || 0}px, ${elementOffsets["image"]?.y || 0}px)`,
                                  motionImage.transform,
                                ].filter(Boolean).join(" "),
                                opacity: motionImage.opacity,
                                pointerEvents: motionImage.onScreen ? undefined : "none",
                                ...motionTransition(motionImage.durationMs),
                              }}
                              className={cn(
                                "pointer-events-auto relative flex-1 rounded-panel p-3 bg-black/70 backdrop-blur-md border transition-shadow shadow-xl select-none flex items-center gap-3",
                                canDragElements && "cursor-grab active:cursor-grabbing",
                                selectedCanvasElementId === "image"
                                  ? "border-2 border-dashed border-brand ring-4 ring-brand/20 bg-black/85 shadow-2xl"
                                  : hoveredCanvasElementId === "image"
                                  ? "border border-dashed border-white/60 bg-black/75"
                                  : "border-white/20 hover:border-white/40"
                              )}
                            >
                              {/* Real Anatomical Heart Graphic */}
                              <div className="w-[72px] h-[82px] flex items-center justify-center shrink-0">
                                <img
                                  src={selectedScene.mediaImageSrc || "/anatomical-heart.png"}
                                  alt="Cardiac Anatomy"
                                  className="max-h-full max-w-full object-contain drop-shadow-on-dark pointer-events-none"
                                />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <span className="font-extrabold text-lime-ink text-micro uppercase tracking-wider bg-lime-bg/15 px-1.5 py-0.5 rounded-glyph border border-lime-line/30">
                                    Image Asset
                                  </span>
                                  {canDragElements && (
                                    <span className="text-white/60 text-micro font-semibold flex items-center gap-0.5">
                                      <Move className="size-2.5" /> Draggable
                                    </span>
                                  )}
                                </div>
                                <div className="text-label font-bold text-white leading-tight">
                                  {selectedScene.mediaLabel || "Cardiac and Vascular Structure"}
                                </div>
                                <div className="text-micro text-white/50 mt-1">
                                  FDA Prescribing Brief §4.2
                                </div>
                              </div>

                              {/* Floating Formatting Pill — future only. */}
                              {showElementToolbar && selectedCanvasElementId === "image" && (
                                <div className="absolute -top-8 right-0 z-30 flex items-center gap-1.5 rounded-chip bg-ink border border-white/20 px-2.5 py-1 text-caption font-bold text-white shadow-xl whitespace-nowrap">
                                  <ImageIcon className="size-3 text-brand" />
                                  <span>Image Layer</span>
                                  <span className="text-white/40">|</span>
                                  {elementOffsets["image"] && (
                                    <>
                                      <span className="text-warn-on-dark font-mono text-micro">
                                        X:{elementOffsets["image"].x > 0 ? `+${elementOffsets["image"].x}` : elementOffsets["image"].x} Y:{elementOffsets["image"].y > 0 ? `+${elementOffsets["image"].y}` : elementOffsets["image"].y}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleResetElementPosition("image");
                                        }}
                                        className="text-white/70 hover:text-white flex items-center gap-0.5 cursor-pointer ml-0.5"
                                      >
                                        <RotateCcw className="size-2.5" /> Reset
                                      </button>
                                      <span className="text-white/40">|</span>
                                    </>
                                  )}
                                  <span className="text-ok-on-dark">⏱ 0:02 – 0:12</span>
                                  <span className="text-white/40">|</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      showToast("Replaced with anatomical vascular model");
                                    }}
                                    className="text-brand hover:underline flex items-center gap-0.5 cursor-pointer"
                                  >
 Replace
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Draggable Element 2: Real Kinematic Video Clip */}
                          {selectedScenePhase >= 2 && (selectedScene.mediaType === "video" || selectedScene.mediaType === "both") && (
                            <div
                              onPointerDown={(e) => handlePointerDownElement(e, "video-clip")}
                              onPointerMove={(e) => handlePointerMoveElement(e, "video-clip")}
                              onPointerUp={(e) => handlePointerUpElement(e, "video-clip")}
                              onMouseEnter={() => setHoveredCanvasElementId("video-clip")}
                              onMouseLeave={() => setHoveredCanvasElementId(null)}
                              style={{
                                /**
                                 * The drag offset composed with the element's
                                 * timing motion. Both write transform, so they
                                 * have to be composed rather than one winning —
                                 * and the timing has to be here at all, or the
                                 * asset ignores the window its own placeholder
                                 * just advertised and sits in frame start to end.
                                 */
                                transform: [
                                  `translate(${elementOffsets["video-clip"]?.x || 0}px, ${elementOffsets["video-clip"]?.y || 0}px)`,
                                  motionVideoClip.transform,
                                ].filter(Boolean).join(" "),
                                opacity: motionVideoClip.opacity,
                                pointerEvents: motionVideoClip.onScreen ? undefined : "none",
                                ...motionTransition(motionVideoClip.durationMs),
                              }}
                              className={cn(
                                "pointer-events-auto relative flex-1 rounded-panel bg-black/70 backdrop-blur-md border transition-shadow shadow-xl select-none overflow-hidden",
                                canDragElements && "cursor-grab active:cursor-grabbing",
                                selectedCanvasElementId === "video-clip"
                                  ? "border-2 border-dashed border-brand ring-4 ring-brand/20 shadow-2xl"
                                  : hoveredCanvasElementId === "video-clip"
                                  ? "border border-dashed border-white/60"
                                  : "border-white/20 hover:border-white/40"
                              )}
                            >
                              {/* Footage is footage, wherever it sits. A clip
                                  stitched into the frame renders on the same
                                  terms as the background: the approved still
                                  holds its place until the shot lands. */}
                              {!activeShotReady ? (
                                <ShotGeneratingFrame
                                  src={selectedScene.mediaVideoSrc || "/reel-moa.mp4"}
                                  duration={selectedScene.duration || 10}
                                  currentTime={sceneCurrentTime}
                                  shots={selectedScene.shots}
                                />
                              ) : (
                                <video
                                  ref={canvasVideoRef}
                                  src={selectedScene.mediaVideoSrc || "/reel-moa.mp4"}
                                  loop
                                  muted
                                  playsInline
                                  className="size-full object-cover pointer-events-none opacity-90"
                                />
                              )}

                              <div className="absolute top-2 left-2 flex items-center gap-1 z-10">
                                <span className="text-micro font-extrabold text-info-on-dark uppercase tracking-wide bg-black/70 px-1.5 py-0.5 rounded-glyph border border-sky-400/40">
                                  Video Clip
                                </span>
                                {canDragElements && (
                                  <span className="text-micro text-white/80 bg-black/60 px-1 py-0.5 rounded-glyph flex items-center gap-0.5">
                                    <Move className="size-2" /> Draggable
                                  </span>
                                )}
                              </div>

                              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-2 pt-4">
                                <div className="text-caption font-bold text-white truncate">
                                  {selectedScene.mediaLabel || "3D Mechanism Kinematics"}
                                </div>
                              </div>

                              {/* Floating Formatting Pill — future only. */}
                              {showElementToolbar && selectedCanvasElementId === "video-clip" && (
                                <div className="absolute -top-8 right-0 z-30 flex items-center gap-1.5 rounded-chip bg-ink border border-white/20 px-2.5 py-1 text-caption font-bold text-white shadow-xl whitespace-nowrap">
                                  <Film className="size-3 text-brand" />
                                  <span>Video Clip</span>
                                  <span className="text-white/40">|</span>
                                  {elementOffsets["video-clip"] && (
                                    <>
                                      <span className="text-warn-on-dark font-mono text-micro">
                                        X:{elementOffsets["video-clip"].x > 0 ? `+${elementOffsets["video-clip"].x}` : elementOffsets["video-clip"].x} Y:{elementOffsets["video-clip"].y > 0 ? `+${elementOffsets["video-clip"].y}` : elementOffsets["video-clip"].y}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleResetElementPosition("video-clip");
                                        }}
                                        className="text-white/70 hover:text-white flex items-center gap-0.5 cursor-pointer ml-0.5"
                                      >
                                        <RotateCcw className="size-2.5" /> Reset
                                      </button>
                                      <span className="text-white/40">|</span>
                                    </>
                                  )}
                                  <span className="text-ok-on-dark">⏱ 0:04 – 0:14</span>
                                  <span className="text-white/40">|</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      showToast("Swapped to receptor binding 3D animation");
                                    }}
                                    className="text-brand hover:underline flex items-center gap-0.5 cursor-pointer"
                                  >
 Swap Clip
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Core Headline Overlay (Draggable) */}
                      <div
                        onClick={(e) => {
                          // Without this the click reached the stage's
                          // click-to-deselect and cleared the selection, so the
                          // title was the one element you could not select.
                          e.stopPropagation();
                          handleSelectCanvasElement("headline");
                        }}
                        onPointerDown={(e) => handlePointerDownElement(e, "headline")}
                        onPointerMove={(e) => handlePointerMoveElement(e, "headline")}
                        onPointerUp={(e) => handlePointerUpElement(e, "headline")}
                        onMouseEnter={() => setHoveredCanvasElementId("headline")}
                        onMouseLeave={() => setHoveredCanvasElementId(null)}
                        style={{
                          /* Drag offset composed with the element's timing
                             motion — both write transform, so they are joined
                             rather than one overwriting the other. */
                          transform: [
                            `translate(${elementOffsets["headline"]?.x || 0}px, ${elementOffsets["headline"]?.y || 0}px)`,
                            motionHeadline.transform,
                          ].filter(Boolean).join(" "),
                          opacity: motionHeadline.opacity,
                          pointerEvents: motionHeadline.onScreen ? undefined : "none",
                          ...motionTransition(motionHeadline.durationMs),
                        }}
                        className={cn(
                          "pointer-events-auto relative p-2.5 rounded-control transition-shadow",
                          canDragElements && "cursor-grab active:cursor-grabbing",
                          isPortrait
                            ? cn("max-w-full", selectedScene.mediaType && selectedScene.mediaType !== "none" && "mb-auto mt-3")
                            : selectedScene.mediaType && selectedScene.mediaType !== "none" ? "max-w-[54%]" : "max-w-[80%]",
                          selectedCanvasElementId === "headline"
                            ? "border-2 border-dashed border-brand bg-black/40 ring-4 ring-brand/20"
                            : hoveredCanvasElementId === "headline"
                            ? "border border-dashed border-white/60 bg-black/20"
                            : ""
                        )}
                      >
                        <h3
                          style={textStyleCss(videoTextStyles[textStyleKey("headline")])}
                          className={cn("font-[850] tracking-tight leading-tight text-white drop-shadow-md select-none", isPortrait ? "text-display" : "text-display sm:text-display-lg")}
                        >
                          {selectedScene.title}
                        </h3>

                        {/* Floating Inline Formatting Pill — future only. */}
                        {showElementToolbar && selectedCanvasElementId === "headline" && (
                          <div className="absolute -top-9 left-0 z-30 flex items-center gap-1.5 rounded-chip bg-ink border border-white/20 px-2.5 py-1 text-caption font-bold text-white shadow-xl whitespace-nowrap">
                            <Type className="size-3 text-brand" />
                            <span>Title Layer</span>
                            <span className="text-white/40">|</span>
                            {elementOffsets["headline"] && (
                              <>
                                <span className="text-warn-on-dark font-mono text-micro">
                                  X:{elementOffsets["headline"].x > 0 ? `+${elementOffsets["headline"].x}` : elementOffsets["headline"].x} Y:{elementOffsets["headline"].y > 0 ? `+${elementOffsets["headline"].y}` : elementOffsets["headline"].y}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleResetElementPosition("headline");
                                  }}
                                  className="text-white/70 hover:text-white flex items-center gap-0.5 cursor-pointer ml-0.5"
                                >
                                  <RotateCcw className="size-2.5" /> Reset
                                </button>
                                <span className="text-white/40">|</span>
                              </>
                            )}
                            {(() => {
                              const timing = timingFor(selectedScene, "headline");
                              return timing ? (
                                <>
                                  <span className="text-ok-on-dark tabular-nums">
                                    ⏱ {timing.inAt.toFixed(1)}s – {timing.outAt.toFixed(1)}s
                                  </span>
                                  <span className="text-white/40">|</span>
                                  <span className="text-white/70">{timing.transitionIn}</span>
                                </>
                              ) : null;
                            })()}
                            <span className="text-white/40">|</span>
                            <button
                              type="button"
                              onClick={() => {
                                showToast("Rephrased headline with clinical clarity");
                              }}
                              className="text-brand hover:underline flex items-center gap-0.5 cursor-pointer"
                            >
 Rephrase
                            </button>
                          </div>
                        )}
                      </div>

                      {/* The burned-in subtitle: a strip at the foot of the
                          frame, not a panel in the middle of it. A block
                          holding the whole paragraph is a script being
                          displayed rather than a video being subtitled — the
                          full track now lives under the player. */}
                      <div
                        onPointerDown={(e) => handlePointerDownElement(e, "narration")}
                        onPointerMove={(e) => handlePointerMoveElement(e, "narration")}
                        onPointerUp={(e) => handlePointerUpElement(e, "narration")}
                        onMouseEnter={() => setHoveredCanvasElementId("narration")}
                        onMouseLeave={() => setHoveredCanvasElementId(null)}
                        style={{
                          transform: [
                            `translate(${elementOffsets["narration"]?.x || 0}px, ${elementOffsets["narration"]?.y || 0}px)`,
                            motionNarration.transform,
                          ].filter(Boolean).join(" "),
                          opacity: motionNarration.opacity,
                          pointerEvents: motionNarration.onScreen ? undefined : "none",
                          ...motionTransition(motionNarration.durationMs),
                        }}
                        className={cn(
                          "pointer-events-auto absolute inset-x-0 bottom-14 z-20 flex justify-center",
                          canDragElements && "cursor-grab active:cursor-grabbing",
                        )}
                      >
                        <SubtitleStrip
                          scene={selectedScene}
                          currentTime={sceneCurrentTime}
                          captionStyle={videoCaptions}
                          className={cn(
                            "rounded-control transition-all",
                            selectedCanvasElementId === "narration"
                              ? "ring-2 ring-brand"
                              : hoveredCanvasElementId === "narration"
                              ? "ring-1 ring-white/50"
                              : ""
                          )}
                        />
                      </div>

                      {/* Bottom Grounding Badge */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectCanvasElement("claim");
                        }}
                        className={cn(
                          "pointer-events-auto flex flex-wrap items-center justify-between gap-1 pt-2 border-t border-white/10 text-caption text-white/60 cursor-pointer p-1 rounded-glyph transition-colors",
                          selectedCanvasElementId === "claim" && "ring-1 ring-ok bg-black/20"
                        )}
                      >
                        <span>{brandName}® · HCP Prescribing Brief</span>
                        <span className="rounded-glyph bg-emerald-950/80 border border-emerald-400/40 text-ok-on-dark px-2 py-0.5 font-bold">
                          {selectedScene.claim}
                        </span>
                      </div>
                    </div>

                    {/* ── Mini Scene Playback Controls & Scrubber (Scoped strictly to this scene) ── */}
                    <div
                      data-player-chrome
                      className="absolute inset-x-0 bottom-0 z-[50] bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3 pt-6"
                    >
                      <div className="flex items-center gap-3 text-white">
                        {/* Play/Pause Button */}
                        <button
                          type="button"
                          onClick={() => setScenePlaying(!scenePlaying)}
                          className="size-8 rounded-full bg-brand hover:bg-brand-deep flex items-center justify-center text-white shadow-md transition-transform active:scale-95 cursor-pointer shrink-0"
                        >
                          {scenePlaying ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current ml-0.5" />}
                        </button>

                        {/* Scene Timecode Display */}
                        <span className="text-label font-mono font-bold text-white/90 shrink-0">
                          0:{Math.floor(sceneCurrentTime).toString().padStart(2, "0")} / 0:{selectedScene.duration}s
                        </span>

                        {/**
                         * One continuous track with a cut at each shot
                         * boundary, not a bar per shot.
                         *
                         * A shot IS a cut inside a continuous take, so a line
                         * is the honest mark for it; the gaps this used to
                         * draw said "separate block", which is what a chapter
                         * is, and the chapter rail in the review keeps that
                         * shape for exactly that reason.
                         */}
                        <div
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const pct = (e.clientX - rect.left) / rect.width;
                            const at = +(pct * (selectedScene.duration || 10)).toFixed(1);
                            setSceneCurrentTime(at);
                            setScenePlaying(false);
                            /* Landing on a shot marks it, so Scene
                               Configurations opens on the shot under the
                               playhead — the other half of the link from its
                               shot cards out to the playhead. */
                            const hit = (selectedScene.shots ?? []).find(
                              (sh) => at >= sh.startAt && at < sh.endAt
                            );
                            if (hit) setHighlightedShotId(hit.id);
                          }}
                          className="relative flex h-3 flex-1 cursor-pointer items-center overflow-hidden rounded-full bg-white/20"
                        >
                          <div
                            style={{ width: `${(sceneCurrentTime / (selectedScene.duration || 10)) * 100}%` }}
                            className="h-full rounded-full bg-brand transition-all duration-75"
                          />
                          {(selectedScene.shots ?? []).slice(1).map((shot) => (
                            <span
                              key={shot.id}
                              aria-hidden
                              style={{ left: `${(shot.startAt / (selectedScene.duration || 10)) * 100}%` }}
                              className="pointer-events-none absolute inset-y-0 w-px bg-black/45"
                            />
                          ))}
                        </div>

                        <span className="text-caption text-white/60 font-bold hidden sm:inline shrink-0">
                          Scene {selectedScene.number} Scope
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* The voiceover track, under the player: it describes what
                      is playing rather than being part of the picture, the
                      same reason a transcript sits beside a video and not on
                      top of it. */}
                  <div className={cn(isPortrait ? "min-w-0 max-w-sm flex-1 self-start overflow-y-auto" : "w-full")}>
                    <SubtitleSyncPanel
                      scene={selectedScene}
                      currentTime={sceneCurrentTime}
                      playing={scenePlaying}
                      selected={selectedCanvasElementId === "narration"}
                      onSelect={() => handleSelectCanvasElement("narration")}
                    />
                  </div>

                 </div>
                </div>
                )}

                {/* ── Multi-Layer Production Timeline Bar (Collapsible) ── */}
                {showProductionLayers && (
                <div className="border-t border-hair bg-canvas text-ink shrink-0">
                  <div className="flex h-9 items-center justify-between px-4 border-b border-hair bg-card">
                    <div className="flex items-center gap-2.5 text-label font-bold text-ink">
                      <Layers className="size-3.5 text-brand" />
                      <span>Production Layers</span>
                      <span className="rounded-glyph bg-ok-bg px-2 py-0.5 text-micro font-semibold text-[#5a6660]">
                        Scene {selectedScene.number} · {selectedScene.duration}s
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTimelineOpen(!timelineOpen)}
                      className="flex items-center gap-1.5 text-label font-bold text-brand hover:text-brand-deep transition-colors cursor-pointer"
                    >
                      <span>{timelineOpen ? "Hide Layers" : "Show Layers"}</span>
                      {timelineOpen ? <ChevronDown className="size-3.5" /> : <ChevronUp className="size-3.5" />}
                    </button>
                  </div>

                  {timelineOpen && (
                    <div className="max-h-[200px] overflow-y-auto bg-card select-none flex flex-col text-label border-b border-hair">
                      <div className="h-6 shrink-0 flex items-center border-b border-hair bg-subtle text-micro text-ink-3 font-bold sticky top-0 z-10 px-3">
                        <div className="w-[160px] shrink-0 border-r border-hair pr-2 uppercase">Scene {selectedScene.number} Tracks</div>
                        <div className="flex-1 flex justify-between px-3">
                          <span>0:00</span>
                          <span>0:03</span>
                          <span>0:06</span>
                          <span>0:09</span>
                          <span>0:12</span>
                          <span>0:{selectedScene.duration}</span>
                        </div>
                      </div>

                      <div className="flex flex-col divide-y divide-hair">
                        {/* Track 1: Background */}
                        <div
                          onClick={() => handleSelectCanvasElement("moa")}
                          className={cn(
                            "h-8 flex items-center transition-colors cursor-pointer",
                            selectedCanvasElementId === "moa" ? "bg-tint/40" : "bg-canvas hover:bg-card"
                          )}
                        >
                          <div className="w-[160px] shrink-0 h-full flex items-center gap-2 px-3 border-r border-hair bg-card text-caption font-bold">
                            <ImageIcon className="size-3.5 text-ok" />
                            <span className="truncate">1. Bg Canvas</span>
                          </div>
                          <div className="flex-1 h-full p-1">
                            <div className="h-full rounded-glyph bg-ok-bg border border-ok-line flex items-center px-2 text-micro font-bold text-ok">
                              Bg_Emerald_Gradient.png [0:00 – 0:{selectedScene.duration}]
                            </div>
                          </div>
                        </div>

                        {/* Track 2: 3D MoA Model */}
                        <div
                          onClick={() => handleSelectCanvasElement("moa")}
                          className={cn(
                            "h-8 flex items-center transition-colors cursor-pointer",
                            selectedCanvasElementId === "moa" ? "bg-tint/40" : "bg-canvas hover:bg-card"
                          )}
                        >
                          <div className="w-[160px] shrink-0 h-full flex items-center gap-2 px-3 border-r border-hair bg-card text-caption font-bold">
                            <Film className="size-3.5 text-brand" />
                            <span className="truncate">2. 3D MoA Target</span>
                          </div>
                          <div className="flex-1 h-full p-1">
                            <div className="h-full rounded-glyph bg-tint border border-brand/20 flex items-center px-2 text-micro font-bold text-brand-deep">
                              3D_CLEARSKIN_Anatomy.mp4 [0:00 – 0:{selectedScene.duration}]
                            </div>
                          </div>
                        </div>

                        {/* Track 3: Clinical Chart Image Layer */}
                        <div
                          onClick={() => handleSelectCanvasElement("image")}
                          className={cn(
                            "h-8 flex items-center transition-colors cursor-pointer",
                            selectedCanvasElementId === "image" ? "bg-tint/40" : "bg-canvas hover:bg-card"
                          )}
                        >
                          <div className="w-[160px] shrink-0 h-full flex items-center gap-2 px-3 border-r border-hair bg-card text-caption font-bold">
                            <ImageIcon className="size-3.5 text-lime-ink" />
                            <span className="truncate">3. Chart Image</span>
                          </div>
                          <div className="flex-1 h-full p-1">
                            <div className="h-full w-[85%] rounded-glyph bg-lime-bg border border-lime-line flex items-center px-2 text-micro font-bold text-lime-ink truncate">
                              CLEARSKIN_Phase_III_ForestPlot.png [0:02 – 0:12]
                            </div>
                          </div>
                        </div>

                        {/* Track 4: 3D Video Clip Layer */}
                        <div
                          onClick={() => handleSelectCanvasElement("video-clip")}
                          className={cn(
                            "h-8 flex items-center transition-colors cursor-pointer",
                            selectedCanvasElementId === "video-clip" ? "bg-tint/40" : "bg-canvas hover:bg-card"
                          )}
                        >
                          <div className="w-[160px] shrink-0 h-full flex items-center gap-2 px-3 border-r border-hair bg-card text-caption font-bold">
                            <Film className="size-3.5 text-info-on-dark" />
                            <span className="truncate">4. B-Roll Video</span>
                          </div>
                          <div className="flex-1 h-full p-1">
                            <div className="h-full w-[75%] rounded-glyph bg-info-bg border border-info-line flex items-center px-2 text-micro font-bold text-info-on-dark truncate">
                              Cellular_Receptor_Binding_4K.mp4 [0:04 – 0:{selectedScene.duration}]
                            </div>
                          </div>
                        </div>

                        {/* Track 5: Headline Copy */}
                        <div
                          onClick={() => handleSelectCanvasElement("headline")}
                          className={cn(
                            "h-8 flex items-center transition-colors cursor-pointer",
                            selectedCanvasElementId === "headline" ? "bg-tint/40" : "bg-canvas hover:bg-card"
                          )}
                        >
                          <div className="w-[160px] shrink-0 h-full flex items-center gap-2 px-3 border-r border-hair bg-card text-caption font-bold">
                            <Type className="size-3.5 text-info-on-dark" />
                            <span className="truncate">5. Text Headline</span>
                          </div>
                          <div className="flex-1 h-full p-1">
                            <div className="h-full w-3/4 rounded-glyph bg-info-bg border border-info-line flex items-center px-2 text-micro font-bold text-info-on-dark truncate">
                              &quot;{selectedScene.title}&quot; [0:01 – 0:09]
                            </div>
                          </div>
                        </div>

                        {/* Track 6: Voiceover */}
                        <div
                          onClick={() => handleSelectCanvasElement("narration")}
                          className={cn(
                            "h-8 flex items-center transition-colors cursor-pointer",
                            selectedCanvasElementId === "narration" ? "bg-tint/40" : "bg-canvas hover:bg-card"
                          )}
                        >
                          <div className="w-[160px] shrink-0 h-full flex items-center gap-2 px-3 border-r border-hair bg-card text-caption font-bold">
                            <Mic2 className="size-3.5 text-warn" />
                            <span className="truncate">6. Voiceover</span>
                          </div>
                          <div className="flex-1 h-full p-1">
                            <div className="h-full w-4/5 rounded-glyph bg-warn-bg border border-warn-line flex items-center px-2 text-micro font-bold text-warn truncate">
                              Eleanor VO · Clinical narration [0:01 – 0:13]
                            </div>
                          </div>
                        </div>

                        {/* The presenter, when this scene has one. A generated
                            track like the media, with its own in and out. */}
                        {selectedScene.avatar && (
                          <div
                            onClick={() => handleSelectCanvasElement("avatar")}
                            className={cn(
                              "flex h-8 cursor-pointer items-center transition-colors",
                              selectedCanvasElementId === "avatar" ? "bg-tint/40" : "bg-canvas hover:bg-card"
                            )}
                          >
                            <div className="flex h-full w-[160px] shrink-0 items-center gap-2 border-r border-hair bg-card px-3 text-caption font-bold">
                              <UserRound className="size-3.5 text-brand" />
                              <span className="truncate">7. Presenter</span>
                            </div>
                            <div className="h-full flex-1 p-1">
                              <div className="flex h-full items-center truncate rounded-glyph border border-tint-line bg-tint px-2 text-micro font-bold text-brand-deep">
                                {selectedScene.avatar.name.split(" · ")[0]}
                                {(() => {
                                  const t = timingFor(selectedScene, "avatar");
                                  return t ? ` [${t.inAt}s – ${t.outAt}s]` : "";
                                })()}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* The brand mark. It spans the scene because it spans
                            the asset — there is nothing to schedule, which is
                            exactly what the full-width bar says. */}
                        <div
                          onClick={() => handleSelectCanvasElement("logo")}
                          className={cn(
                            "flex h-8 cursor-pointer items-center transition-colors",
                            selectedCanvasElementId === "logo" ? "bg-tint/40" : "bg-canvas hover:bg-card"
                          )}
                        >
                          <div className="flex h-full w-[160px] shrink-0 items-center gap-2 border-r border-hair bg-card px-3 text-caption font-bold">
                            <Stamp className="size-3.5 text-ink-2" />
                            <span className="truncate">Brand Mark</span>
                          </div>
                          <div className="h-full flex-1 p-1">
                            <div className="flex h-full items-center truncate rounded-glyph border border-hair-2 bg-subtle px-2 text-micro font-bold text-ink-3">
                              {logoMark.position === "none"
                                ? "No logo on this asset"
                                : `${logoMark.name} · every scene, no render needed`}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════════════════════════════
                MODE 3: FINAL SHARED REVIEW VIEW (Master Player with YouTube-Style Segmented Scrubber)
               ══════════════════════════════════════════════════════════════════════════════════ */}
            {isReview && assetReview.item && (
              <ReviewStatusBanner item={assetReview.item} onEdit={handleReturnToEditor} />
            )}
            {isReview && (
              <div className="relative flex min-h-0 flex-1 flex-col bg-[#0d1411]">
                {/* Master Video Container */}
                <div className="flex min-h-0 flex-1 items-center justify-center p-4 lg:p-8">
                  <div className={cn("relative w-full rounded-card bg-black shadow-on-dark ring-1 ring-white/10 overflow-hidden flex flex-col justify-between", isPortrait ? "aspect-[9/16] max-w-[calc((100dvh-12rem)*9/16)]" : "aspect-video max-w-[920px]")}>
                    {/* Master Video Canvas */}
                    <div className="absolute inset-0">
                      <MasterVideoSequenceComposition
                        sceneList={sceneList}
                        activeScene={activeMasterChapter}
                        brandName={brandName}
                        isPlaying={masterPlaying}
                        /* Scene-relative, so each element's in/out is measured
                           from its own scene rather than the whole video. */
                        sceneTime={Math.max(0, masterCurrentTime - (activeMasterChapter?.start ?? 0))}
                      />
                    </div>

                    {/* Top Bar Pill in Player */}
                    <div className="relative z-10 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent text-white text-label">
                      <div className="flex items-center gap-2 font-extrabold">
                        <span className="rounded-chip bg-ok/20 border border-emerald-400/30 px-2.5 py-0.5 text-ok-on-dark">
                          HD Master Render
                        </span>
                        <span>{brandName} HCP Master Video</span>
                      </div>
                      <div className="text-white/70 font-semibold">
                        Chapter {activeMasterChapter?.number} of {chapters.length}
                      </div>
                    </div>

                    {/* ── Bottom Master Video Controls with YouTube-Style Segmented Chapter Scrubber ── */}
                    <div className="relative z-10 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-4 pt-8 text-white space-y-3">
                      <ChapterScrubber
                        chapters={chapters}
                        currentTime={masterCurrentTime}
                        totalDuration={totalDurationSeconds}
                        onSeek={setMasterCurrentTime}
                      />

                      {/* Master Playback Controls Row */}
                      <div className="flex items-center justify-between text-white text-body">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setMasterPlaying(!masterPlaying)}
                            className="size-9 rounded-full bg-brand hover:bg-brand-deep flex items-center justify-center text-white shadow-md cursor-pointer transition-transform active:scale-95"
                          >
                            {masterPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current ml-0.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsMuted(!isMuted)}
                            className="text-white/80 hover:text-white cursor-pointer"
                          >
                            {isMuted ? <VolumeX className="size-4.5" /> : <Volume2 className="size-4.5" />}
                          </button>

                          <span className="font-mono font-bold text-body text-white">
                            0:{Math.floor(masterCurrentTime).toString().padStart(2, "0")} / 0:{totalDurationSeconds}s
                          </span>

                          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-chip bg-white/10 px-3 py-0.5 text-label font-bold text-white/90">
                            <span className="size-1.5 rounded-full bg-brand" />
                            <span>
                              Chapter {activeMasterChapter?.number}: {activeMasterChapter?.title}
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {videoCaptions !== "off" && (
                            <span title="Captions burned in" className="text-caption font-extrabold uppercase bg-white/10 px-2 py-0.5 rounded-glyph text-white/80">
                              CC
                            </span>
                          )}
                          <span className="text-caption font-extrabold text-brand bg-brand/15 px-2 py-0.5 rounded-glyph">
                            HD 1080p
                          </span>
                          <Button variant="ghost" size="icon" className="size-8 text-white hover:bg-white/10">
                            <Maximize2 className="size-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
      }
      panel={
        <>
          {/* Chat · Claims · Comments, the same three in every stage and in
              all four studios. Comments sit here rather than in the header:
              a reply from the agent resolves a reviewer's note, and the place
              to see that is the list the note was left in. They are for the
              people the video is shared with, so they turn on at Publish. */}
          <InspectorTabStrip>
            <InspectorTabButton
              tab="assistant"
              current={activeTab}
              onClick={setActiveTab}
              icon={MessageCircle}
              badge={<span className="size-1.5 shrink-0 rounded-full bg-ok" />}
            >
              Chat
            </InspectorTabButton>
            <InspectorTabButton
              tab="evidence"
              current={activeTab}
              onClick={setActiveTab}
              icon={ShieldCheck}
              count={APPROVED_CLAIMS.length}
            >
              Claims
            </InspectorTabButton>
            <InspectorTabButton
              tab="comments"
              current={activeTab}
              onClick={setActiveTab}
              icon={MessageSquareQuote}
              count={openComments.length}
              alwaysCount
              disabledHint={publishedCount > 0 || isReview ? undefined : "Comments turn on once it's published and shared"}
            >
              Comments
            </InspectorTabButton>
          </InspectorTabStrip>

          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            {/* ── TAB 1: PERSISTENT SWISHX CHAT ── */}
            {activeTab === "assistant" && (
              <div className="flex-1 flex flex-col min-h-0">
                {/* On the shared link the chat explains how the video was
                    made; changing it happens in the editor, behind Edit. */}
                {isReview ? (
                  <ReadOnlyChatNote />
                ) : (
                <div className="px-4 py-2 border-b border-hair bg-canvas flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-ok" />
                    <span className="text-label font-extrabold text-ink">Direct with SwishX · Online</span>
                  </div>
                  <span className="text-caption text-ink-3 font-semibold">Pharma-Compliant Copilot</span>
                </div>
                )}

                <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                  {chatMessages.map((msg, index) => (
                    <div
                      key={index}
                      className={cn(
                        "flex flex-col max-w-[88%] text-body-lg leading-relaxed transition-all",
                        msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                      )}
                    >
                      {msg.role === "swishx" && (
                        <div className="flex items-center gap-1.5 mb-1 text-label font-bold text-brand-deep">
                          <span className="flex size-4.5 items-center justify-center rounded-full bg-brand text-micro font-black text-white">
                            SX
                          </span>
                          <span>SwishX</span>
                        </div>
                      )}
                      <div
                        className={cn(
                          "rounded-panel px-3.5 py-2.5 text-body shadow-xs",
                          msg.role === "user"
                            ? "bg-brand text-white font-medium rounded-br-xs"
                            : "bg-card text-ink border border-hair rounded-bl-xs font-normal"
                        )}
                      >
                        {msg.shotRef && (() => {
                          const ref = findShot(msg.shotRef);
                          return ref ? <ShotReference {...ref} portrait={isPortrait} brandName={brandName} /> : null;
                        })()}
                        <FormattedMessageText text={msg.text} />
                        {!isReview && <ChatChips chips={msg.chips} onPick={(chip) => handleSendChatMessage(chip)} />}
                      </div>
                    </div>
                  ))}
                  <div ref={studioChatEndRef} />
                </div>

                {/* Chat Input Box with Attached Primary Action Bar */}
                {!isReview && (
                <div className="p-3 border-t border-hair bg-canvas space-y-2">
                  {/* Attached Primary Action Bar in Script Mode */}
                  {isScenes && (
                    <div className="rounded-panel border border-brand/20 bg-gradient-to-r from-tint via-white to-tint p-2 shadow-2xs flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="size-6 rounded-full bg-brand/15 text-brand grid place-items-center shrink-0">
                          <LogoMark size={14} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-label font-bold text-ink truncate">
                            {storyboardReady ? "Storyboard ready" : previews.allReady ? "Script in progress" : "Drawing shot previews"}
                          </div>
                          <div className="text-micro text-ink-3 truncate">
                            {sceneList.length} scenes · {previews.readyCount} of {previews.total} shot previews
                          </div>
                        </div>
                      </div>
                      <Button
                        type="button"
                        onClick={handleStartSceneEditor}
                        disabled={!storyboardReady}
                        size="sm"
                        className={cn(
                          "h-7.5 px-3 rounded-chip text-label font-bold shadow-xs transition-all shrink-0 cursor-pointer",
                          storyboardReady
                            ? "bg-brand hover:bg-brand-deep text-white hover:scale-[1.02]"
                            : "bg-black/10 text-black/40 cursor-not-allowed"
                        )}
                      >
                        <LogoMark size={12} className="mr-1" />
                        <span>Create Video</span>
                      </Button>
                    </div>
                  )}

                  <ChatComposer
                    value={directorInput}
                    onChange={setDirectorInput}
                    onSubmit={handleSendChatMessage}
                    canSendEmpty={suggestionQueue.draftCount > 0}
                    /**
                     * Held shut until every scene has its structure. There is
                     * nothing to direct before that: an instruction about copy
                     * or timing has no copy or timing to land on, and it would
                     * be silently dropped by the generation that overwrites it
                     * a second later. It opens the moment pass 1 finishes,
                     * while the media is still rendering.
                     */
                    disabled={isEditor && !structureReady}
                    placeholder={
                      isEditor && !structureReady
                        ? "Generating your scenes…"
                        : suggestionQueue.draftCount > 0
                        ? "Add a note, or send as is"
                        : "Direct SwishX to modify scenes, copy, or timing…"
                    }
                    attachControl={
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setChatContextMenuOpen(!chatContextMenuOpen)}
                          className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-chip border border-hair-2 bg-card text-brand shadow-2xs transition-colors hover:bg-tint hover:text-brand-deep"
                          title="Add context (Scenes, Files, Citations)"
                        >
                          <Plus className="size-3.5" />
                        </button>
                        {chatContextMenuOpen && (
                        <div className="absolute bottom-full left-0 mb-2 w-64 rounded-panel border border-hair-2 bg-card p-1.5 shadow-xl z-50 space-y-1">
                          <div className="px-2 py-1 text-micro font-extrabold uppercase tracking-wider text-ink-4">
                            Attach Context to Chat
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              /* The shared picker, so a packshot dropped
                                 in here gets the same thumbnail it gets on
                                 the brief screen. */
                              chatFiles.open();
                              setChatContextMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-body font-medium text-ink hover:bg-tint hover:text-brand-deep rounded-control transition text-left cursor-pointer"
                          >
                            <Paperclip className="size-3.5 text-brand" />
                            <span>Upload File from Computer</span>
                          </button>

                          <div className="border-t border-hair my-1" />
                          <div className="px-2 py-0.5 text-micro font-extrabold uppercase tracking-wider text-ink-4">
                            Attach Scene Scope
                          </div>
                          <div className="max-h-40 overflow-y-auto space-y-0.5">
                            {sceneList.map((sc) => {
                              const inScope = scopedSceneIds.includes(sc.id);
                              return (
                                <button
                                  key={sc.id}
                                  type="button"
                                  /* Toggles the same list the canvas ticks write to, and
                                     stays open so several scenes can be picked in one go. */
                                  onClick={() => toggleSceneScope(sc)}
                                  aria-pressed={inScope}
                                  className={cn(
                                    "w-full flex items-center gap-1.5 px-2.5 py-1 text-label font-medium rounded-chip transition text-left cursor-pointer",
                                    inScope ? "bg-tint text-brand-deep font-bold" : "text-ink-2 hover:bg-subtle"
                                  )}
                                >
                                  <span className={cn(
                                    "grid size-3.5 shrink-0 place-items-center rounded-full border transition-colors",
                                    inScope ? "border-brand bg-brand text-white" : "border-hair-3 text-transparent"
                                  )}>
                                    <Check className="size-2 stroke-[3]" />
                                  </span>
                                  <span className="truncate flex-1">Scene {sc.number}: {sc.title}</span>
                                  <span className="text-micro text-ink-4 font-bold shrink-0">({sc.narrativeTag || "Evidence"})</span>
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setAttachedContexts((prev) => [
                                ...prev,
                                {
                                  id: `all-scenes-${Date.now()}`,
                                  type: "scene",
                                  label: "All Scenes",
                                  detail: `All ${sceneList.length} storyboard scenes`,
                                },
                              ]);
                              setChatContextMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-label font-bold text-brand-deep bg-tint/70 hover:bg-tint rounded-control transition text-left cursor-pointer"
                          >
                            <Layers className="size-3 text-brand" />
                            <span>Attach All Scenes Scope</span>
                          </button>
                        </div>
                      )}
                      </div>
                    }
                  >
                    {/* Attached Context Chips */}
                    {/* The files on this message — the same chips the brief
                        screen uses, with previews for images and clips. */}
                    <ChatAttachmentRow attachments={chatFiles} />

                    {/* What goes with this message: elements added to the
                        chat and suggestions left on the canvas, in one list. */}
                    <ComposerTray
                      items={[
                        ...attachedContexts.map((ctx) => ({
                          id: ctx.id,
                          icon:
                            ctx.type === "element" ? (
                              <LogoMark size={12} className="text-brand" />
                            ) : ctx.type === "scene" ? (
                              <Film className="size-3" />
                            ) : ctx.type === "shot" ? (
                              <Clapperboard className="size-3" />
                            ) : ctx.type === "file" ? (
                              <Paperclip className="size-3" />
                            ) : (
                              <FileCheck2 className="size-3" />
                            ),
                          label: ctx.label,
                          detail: ctx.detail,
                        })),
                        ...suggestionQueue.drafts.map((sg) => ({
                          id: sg.id,
                          icon: <MessageSquareQuote className="size-3" />,
                          label: sg.elementLabel,
                          quote: sg.text,
                        })),
                      ]}
                      onRemove={(id) => {
                        if (suggestionQueue.drafts.some((sg) => sg.id === id)) {
                          suggestionQueue.remove(id);
                          return;
                        }
                        setAttachedContexts((prev) =>
                          id.startsWith("scene-")
                            ? withoutScene(prev, id.slice("scene-".length))
                            : prev.filter((c) => c.id !== id)
                        );
                      }}
                    />

                  </ChatComposer>
                </div>
                )}
              </div>
            )}

            {/* ── TAB 2: COMMENTS (what a reviewer sees on the shared link) ── */}
            {activeTab === "comments" && (
              <ReviewComments
                comments={comments}
                stampLabel={`${Math.floor(masterCurrentTime / 60)}:${Math.floor(masterCurrentTime % 60).toString().padStart(2, "0")}`}
                review={assetReview.item}
                canClose={!isReview}
                onAddAsSuggestion={isReview ? undefined : addCommentAsSuggestion}
                onResolve={(id, note) => closeComment(id, "resolved", note)}
                onReject={(id, note) => closeComment(id, "rejected", note)}
                onPost={(text) => {
                  /* A reviewer's comment enters the SAME list the owner works
                     in the editor. Two lists would mean the owner resolving
                     one record and the reviewer reading another. */
                  setComments((prev) => [
                    {
                      id: `cm-${(commentSeq.current += 1)}`,
                      ...sceneAnchor(selectedScene.id, selectedScene.number),
                      elementId: "narration",
                      elementLabel: ELEMENT_LABELS.narration,
                      text,
                      author: "Sarah Lin · Medical",
                      source: "team",
                      at: "Just now",
                      status: "open",
                      sentToChat: false,
                    },
                    ...prev,
                  ]);
                  showToast("Comment posted to the project owner");
                }}
              />
            )}
            {/* ── TAB 3: CLAIMS & EVIDENCE LIBRARY ── */}
            {activeTab === "evidence" && (
              <ClaimsPanel
                highlightedClaimId={highlightedClaimId}
                brandName={brandName}
                usage={claimUsage(sceneList)}
              />
            )}
          </div>
        </>
      }
      overlay={
        <>
        {selectedCanvasElementId && elementMenuAt && !commentsOpen && (
          <ElementActionBar
            at={elementMenuAt}
            elementLabel={ELEMENT_LABELS[selectedCanvasElementId] ?? "Element"}
            onSuggest={(text) => addSuggestion(selectedCanvasElementId, text)}
            onDismiss={() => setElementMenuAt(null)}
          />
        )}

        {commentsOpen && (
          <CommentsModal
            comments={comments}
            teamUnlocked={teamCommentsUnlocked}
            onResolve={(id, reason) => closeComment(id, "resolved", reason)}
            onReject={(id, reason) => closeComment(id, "rejected", reason)}
            onSendToChat={(id) => {
              const comment = comments.find((c) => c.id === id);
              if (comment) sendCommentToAgent(comment);
            }}
            onJump={jumpToComment}
            onClose={() => setCommentsOpen(false)}
          />
        )}

        {/* What the Edit tab held, behind the toolbar's Scene Configurations:
            the video's settings, then the selected scene's copy and shots.
            Anything sent to the chat from here closes it and opens Chat. */}
        <Modal
          open={sceneConfigOpen && isEditor}
          onClose={() => setSceneConfigOpen(false)}
          title="Scene Configurations"
          description={`Scene ${selectedScene.number} · ${selectedScene.title}`}
          size="md"
        >
              <div className="space-y-4">
                <VideoSettings
                  rows={videoSettingRows}
                  highlightId={selectedCanvasElementId === "logo" ? "brand-mark" : undefined}
                  onAddToChat={(row) => {
                    closeSceneConfigToChat();
                    attachVideoSettingToChat(row);
                  }}
                />

                {/* The selected scene. Its number lives here, on the scene's
                    own heading, not on the tab: the tab holds the whole video
                    as well. */}
                <div className="flex items-center justify-between gap-2 border-t border-hair pt-4">
                  <h3 className="flex min-w-0 items-center gap-2 text-subhead font-[850] text-ink">
                    <span className="shrink-0 rounded-chip border border-tint-line bg-tint px-2 py-0.5 text-caption font-extrabold text-brand-deep">
                      Scene {selectedScene.number}
                    </span>
                    <span className="truncate">{selectedScene.title}</span>
                  </h3>
                  <span className="shrink-0 rounded-chip border border-hair-2 bg-canvas px-2 py-0.5 text-caption font-bold text-ink-3">
                    {selectedScene.narrativeTag || "Evidence"}
                  </span>
                </div>

                <div className="space-y-3.5">
                  {/**
                   * Read-only, both of them. This tab stopped being a form: the
                   * scene's copy is shown so you can see what is there, and
                   * changing it goes through the chat like every other edit, so
                   * there is one route to a change rather than a form and a
                   * conversation that can disagree about which won.
                   */}
                  {([
                    { id: "headline", title: "Headline Text (Chapter Title)", meta: "On-screen header", body: selectedScene.title },
                    {
                      id: "narration",
                      title: "Narration Script",
                      meta: `${selectedScene.narration.split(" ").filter(Boolean).length} words`,
                      body: selectedScene.narration,
                    },
                  ] as const).map((field) => (
                    <div key={field.id}>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-label font-bold text-ink-2">{field.title}</span>
                        <span className="text-caption font-normal text-ink-4">{field.meta}</span>
                      </div>
                      <div className="rounded-control border border-hair-2 bg-canvas p-2.5">
                        <p className="text-body font-medium leading-relaxed text-ink">{field.body}</p>
                        <div className="mt-2 flex justify-end border-t border-hair pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              closeSceneConfigToChat();
                              attachElementToChat(field.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-glyph px-2 py-1 text-caption font-bold text-brand transition-colors hover:bg-tint cursor-pointer"
                          >
                            <MessageSquarePlus className="size-3" />
                            <span>Add to Chat</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Shots, between the scene's own copy above and the
                      scene-wide prompts below — a shot is smaller than the
                      scene and larger than one field. */}
                  <ShotCards
                    scene={selectedScene}
                    currentTime={sceneCurrentTime}
                    highlightedShotId={highlightedShotId}
                    shotState={shotStateOf}
                    onScrub={(seconds) => {
                      setSceneCurrentTime(seconds);
                      setScenePlaying(false);
                    }}
                    onAddToChat={(shot) => {
                      closeSceneConfigToChat();
                      addToChat(
                        {
                          id: `shot-${shot.id}`,
                          label: `Scene ${selectedScene.number} · Shot ${shot.index}`,
                          detail: `${shot.startAt.toFixed(1)}s–${shot.endAt.toFixed(1)}s · ${shot.label}`,
                        },
                        `In shot ${shot.index} of scene ${selectedScene.number}, `
                      );
                    }}
                    onReplaceMedia={(shot, elementId, kind) => {
                      closeSceneConfigToChat();
                      addToChat(
                        {
                          id: `shot-media-${shot.id}-${elementId}`,
                          label: `Scene ${selectedScene.number} · Shot ${shot.index} · ${kind === "video" ? "Video clip" : "Image"}`,
                          detail: selectedScene.mediaLabel || "Scene media",
                        },
                        kind === "video"
                          ? `Swap the video clip in shot ${shot.index} for `
                          : `Replace the image in shot ${shot.index} with `
                      );
                    }}
                  />

                </div>
              </div>
        </Modal>

        <Toast message={toastMessage} open={toastOpen} tone={toastTone} />
        {addSceneOpen && (() => {
          /* After the scene you are on, the way a slide is added after the current one. */
          const at = Math.max(0, sceneList.findIndex((sc) => sc.id === selectedScene?.id)) + 2;
          return (
            <RequestModal
              icon={Clapperboard}
              action="Add a Scene"
              subject={`Scene ${at}`}
              label="What should this scene be about?"
              hint={`It goes after scene ${at - 1}. SwishX writes the narration and visuals from the approved claims; you can change anything after.`}
              placeholder="e.g. Long-term safety at week 52, with the adverse event rates"
              submitLabel={`Add Scene ${at}`}
              required
              onClose={() => setAddSceneOpen(false)}
              onSubmit={(note) => {
                setAddSceneOpen(false);
                handleCreateSceneFromModal({
                  insertPosition: at,
                  title: `Scene ${at}: ${note.length > 48 ? `${note.slice(0, 45).trimEnd()}…` : note}`,
                  script: "",
                  visualText: note,
                  negativeVisual: "",
                  category: "normal",
                });
                setActiveTab("assistant");
                setCopilotPanelOpen(true);
                addChatMessage({ role: "user", text: `Add scene ${at}: ${note}` });
                setTimeout(() => {
                  addChatMessage({
                    role: "swishx",
                    text: `Added **Scene ${at}** after scene ${at - 1}. I'm writing its narration and visuals around that, from the approved claims. Tell me what to change.`,
                  });
                }, 700);
              }}
            />
          );
        })()}

        {regenAt && (() => {
          const ref = findShot(regenAt);
          if (!ref) return null;
          const { scene, number } = ref;
          return (
            <RegenerateShotModal
              {...ref}
              portrait={isPortrait}
              brandName={brandName}
              onClose={() => setRegenAt(null)}
              onSubmit={(note) => {
                /* It goes to the chat like anything else asked of SwishX,
                   with the frame attached, and SwishX checks one thing
                   before it redraws. */
                const name = `shot ${number} of scene ${scene.number}`;
                setRegenAt(null);
                setActiveTab("assistant");
                setCopilotPanelOpen(true);
                addChatMessage({
                  role: "user",
                  text: note ? `Regenerate scene ${scene.number} · shot ${number}: ${note}` : `Regenerate scene ${scene.number} · shot ${number}`,
                  shotRef: regenAt,
                });
                setRegenAsk({ shotId: regenAt.shotId, name });
                setTimeout(() => {
                  addChatMessage(
                    note
                      ? {
                          role: "swishx",
                          text: `Before I redraw **${name}**: should that change only what you described, keeping the headline, the claim and the presenter as they are, or can the whole frame change with it?`,
                          chips: ["Only that, keep the rest", "The whole frame can change"],
                        }
                      : {
                          role: "swishx",
                          text: `A fresh take on **${name}**, same direction and a new picture. Keep the headline, the claim and the presenter as they are?`,
                          chips: ["Yes, keep them", "Change the whole frame"],
                        }
                  );
                }, 600);
              }}
            />
          );
        })()}
        {previewAt && (
          <ShotPreviewModal
            scenes={sceneList}
            at={previewAt}
            portrait={isPortrait}
            brandName={brandName}
            onNavigate={setPreviewAt}
            onClose={() => setPreviewAt(null)}
          />
        )}
        <SaveOrDiscardDialog
          open={!!exit.pending}
          destinationLabel={exit.pending?.label}
          onSaveDraft={() => exit.resolve(true)}
          onDiscard={() => exit.resolve(false)}
          onCancel={exit.cancel}
        />

        {generateVideoModalOpen && (
          <PreviewPublishModal
            title={projectTitle}
            version={`Version ${draftVersion}`}
            kind="video"
            checks={videoChecks}
            submit={
              assetReview.stages.length
                ? {
                    label: assetReview.item?.status === "changes" ? "Resubmit for Review" : "Submit for Review",
                    route: assetReview.stages.map((st) => st.name),
                  }
                : undefined
            }
            review={{
              ...mlrReview,
              /* The film stops where it is: the review is of this frame on. */
              start: () => {
                setMasterPlaying(false);
                mlrReview.start();
              },
            }}
            onClose={() => setGenerateVideoModalOpen(false)}
            onPublish={handleConfirmVideoGeneration}
            preview={renderFilmPreview(mlrReview.status === "running")}
          />
        )}

        {/* Stays until answered: the demo render is quicker than reading this. */}
        {renderNotice && (
          <RenderStartedModal
            render={renderNotice}
            onStay={() => setRenderNotice(null)}
            onLibrary={() => {
              setPendingRender(renderNotice);
              setRenderNotice(null);
              router.push("/content-library");
            }}
          />
        )}

        {/* Share & Distribute Modal */}
        <ShareReviewModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          assetType="video"
          assetTitle={projectTitle}
          brandName={brandName}
          durationSeconds={totalDurationSeconds}
          captions={videoCaptions}
          onShowToast={(msg) => {
            showToast(msg);
          }}
        />
        </>
      }
    />
  );
}
