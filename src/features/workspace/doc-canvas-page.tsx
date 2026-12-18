"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { EditableCanvasText, type CanvasTextElement } from "@/features/workspace/canvas-text-toolbar";
import { blockStyleCss, type BlockStyle } from "@/features/workspace/editor-toolbar";
import { ArtSlot, PageBackgroundArt } from "@/features/workspace/page-art-layers";
import { PageTurner } from "@/features/workspace/doc-page-preview";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { FREE_ITEM_PRESETS, FreeTextItem, offsetStyle, type FreeItem, type Offset } from "@/features/workspace/canvas-free-items";

/**
 * A Docs page, drawn the one way it is drawn everywhere.
 *
 * The editor draws it with its bindings (selection, dragging, the layout and
 * art passes arriving); anything else draws it read-only and finished, the
 * way it goes out. One drawing, so a preview cannot disagree with the editor
 * about what the page says or how it looks.
 */

/**
 * One piece of art on a page.
 *
 * The box and the z-order are declared before the art exists, which is what
 * makes the two-pass generation safe: the layout pass settles where everything
 * sits, and the art pass only changes what is inside a box that has already
 * been placed. An arriving render cannot reflow the page.
 */
export interface PageArtLayer {
  id: string;
  label: string;
  kind: "image" | "graph" | "background";
  /** Which block reserves room for it — see page-art-layers. */
  slot: "header" | "heroStat" | "moa" | "chart" | "page";
  z: number;
  /** Milliseconds from the start of generation when this art lands. */
  readyAt: number;
  /** Read aloud by screen readers and kept in the export. */
  alt?: string;
  /** An uploaded image, cropped to the slot, in place of the generated art. */
  imageUrl?: string;
}

/**
 * The page's real dimensions, per shape.
 *
 * A page was being drawn at one width with `aspect-video` bolted on, so a
 * landscape page was a short letterbox with a tall column of blocks inside it
 * and `overflow-hidden` quietly eating the bottom half. The shape has to
 * decide the size AND the composition: a landscape page puts its body in two
 * columns because that is the only way a wide short box holds this much.
 */
export const PAGE_GEOMETRY: Record<string, { width: number; height: number; columns: 1 | 2; label: string }> = {
  "16:9": { width: 1040, height: 585, columns: 2, label: "16:9 Landscape" },
  "9:16": { width: 520, height: 924, columns: 1, label: "9:16 Portrait" },
  "1:1": { width: 780, height: 780, columns: 1, label: "1:1 Square" },
  "3:4": { width: 720, height: 960, columns: 1, label: "3:4 Tablet" },
  A4: { width: 700, height: 990, columns: 1, label: "A4 Print" },
};

/* Layout first, across every page; then the art, one piece at a time. The
   same shape as the video flow's two passes, and the same reason — you can
   keep working on a composed page while the expensive part arrives. */
export const ART_FIRST = 20_000;
export const ART_LAST = 50_000;

/** Art lands spread evenly between the first and last slot. */
export function artSchedule(count: number): number[] {
  if (count <= 1) return [ART_FIRST];
  const step = (ART_LAST - ART_FIRST) / (count - 1);
  return Array.from({ length: count }, (_, i) => Math.round(ART_FIRST + i * step));
}

/** The blocks between the header and the safety band, which can be reordered or removed. */
export type BodyBlockId = "heroStat" | "moa" | "chart";
export const DEFAULT_BODY: BodyBlockId[] = ["heroStat", "moa", "chart"];

export interface InfographicPageData {
  id: number;
  name: string;
  subtitle: string;
  /** Art layers, back to front. */
  art: PageArtLayer[];
  /** The body blocks in reading order; a deleted one is left out. */
  bodyOrder?: BodyBlockId[];
  /** Text added from Insert › Text, placed anywhere on the page. */
  freeItems?: FreeItem[];
  /** Where blocks, art and runs have been dragged to, from their place in the layout. */
  offsets?: Record<string, Offset>;
  /** Each block's own fill, border, corners and shadow, over the template's. */
  blockStyles?: Record<string, BlockStyle>;
  /** The page's own background, and whether its generated background art shows. */
  pageStyle?: { fill: string | null; art: boolean };
  header: {
    title: string;
    subtitle: string;
    badge: string;
    approvalTag: string;
  };
  heroStat: {
    category: string;
    metric: string;
    comparison: string;
    detail: string;
    citation: string;
  };
  moa: {
    title: string;
    detail: string;
    steps: [string, string, string];
  };
  chart: {
    title: string;
    cohort: string;
    arm1Label: string;
    arm1Val: number;
    arm2Label: string;
    arm2Val: number;
  };
  isi: {
    title: string;
    content: string;
    citation: string;
  };
}

const PAGE_1_ART: PageArtLayer[] = [
  { id: "p1-bg", label: "Dermal tissue wash", kind: "background", slot: "page", z: 0, readyAt: 0 },
  { id: "p1-moa", label: "Cellular cascade render", kind: "image", slot: "moa", z: 2, readyAt: 0 },
  { id: "p1-chart", label: "EMBRACE-3 response curve", kind: "graph", slot: "chart", z: 2, readyAt: 0 },
  { id: "p1-pack", label: "200mg pack shot", kind: "image", slot: "header", z: 3, readyAt: 0 },
];

export const DEFAULT_PAGE_1: InfographicPageData = {
  id: 1,
  name: "Page 1: Front Summary",
  art: PAGE_1_ART.map((layer, i) => ({ ...layer, readyAt: artSchedule(PAGE_1_ART.length)[i] })),
  subtitle: "Executive Readout & MoA",
  header: {
    title: "VELMORA™ (tirzelamide) · 200mg",
    subtitle: "First-in-Class Dual Mechanism Kinase Inhibitor for Moderate-to-Severe Plaque Psoriasis",
    badge: "HCP Clinical Brief",
    approvalTag: "FDA Approved · 2026",
  },
  heroStat: {
    category: "Primary Efficacy Endpoint · Week 16",
    metric: "52% PASI 90",
    comparison: "vs 18% Placebo (p < 0.001)",
    detail: "Over half of patients achieved clear or almost clear skin by Week 16 vs 18% in placebo cohort.",
    citation: "Verified §2.4 · EMBRACE-3",
  },
  moa: {
    title: "Dual-Action Cellular Mechanism",
    detail: "Selectively inhibits kinase phosphorylation cascades, suppressing inflammatory cytokines while preserving peripheral microvascular perfusion.",
    steps: ["1. Receptor Binding", "2. Kinase Blockade", "3. Plaque Reduction"],
  },
  chart: {
    title: "Pivotal EMBRACE-3 Trial Results",
    cohort: "N=613 Patients",
    arm1Label: "Velmora 200mg",
    arm1Val: 52,
    arm2Label: "Placebo Control",
    arm2Val: 18,
  },
  isi: {
    title: "Important Safety Information (ISI)",
    content: "Contraindicated in patients with severe hepatic impairment. Most common adverse events include mild nausea (6.2%) and headache (5.1%). Please review full Prescribing Information before administration.",
    citation: "FDA Prescribing Information §5.2",
  },
};

const PAGE_2_ART: PageArtLayer[] = [
  { id: "p2-bg", label: "Clinical gradient field", kind: "background", slot: "page", z: 0, readyAt: 0 },
  { id: "p2-durability", label: "52-week durability curve", kind: "graph", slot: "chart", z: 2, readyAt: 0 },
  { id: "p2-renal", label: "Renal clearance schematic", kind: "image", slot: "moa", z: 2, readyAt: 0 },
];

export const DEFAULT_PAGE_2: InfographicPageData = {
  id: 2,
  name: "Page 2: Evidence and Tolerability",
  art: PAGE_2_ART.map((layer, i) => ({ ...layer, readyAt: artSchedule(PAGE_2_ART.length)[i] })),
  subtitle: "52-Week Durability & Renal Boundary",
  header: {
    title: "VELMORA™ · Clinical Evidence & Safety",
    subtitle: "Long-Term Extension Cohorts, Organ Safety & Prescribing Thresholds",
    badge: "Clinical Evidence Spread",
    approvalTag: "FDA Label §2.1 & §5.2",
  },
  heroStat: {
    category: "52-Week Open-Label Extension",
    metric: "84.6% Durability",
    comparison: "Maintained Clear Skin (Week 52)",
    detail: "High rate of sustained cutaneous response through 1-year follow-up without microvascular toxicity.",
    citation: "EMBRACE-3 Long-Term Study §4.2",
  },
  moa: {
    title: "Renal Safety & Dosing Threshold",
    detail: "Clearance profile validated across mild-to-moderate renal impairment cohorts without dosage adjustment above eGFR 25.",
    steps: ["1. eGFR ≥25 Standard", "2. Once-Daily 200mg", "3. Hepatic Caution §5.2"],
  },
  chart: {
    title: "52-Week Maintained PASI 90 Response",
    cohort: "N=492 Responders",
    arm1Label: "Week 52 Extension",
    arm1Val: 85,
    arm2Label: "Discontinuation Arm",
    arm2Val: 24,
  },
  isi: {
    title: "Important Safety Information & Precautions",
    content: "Initiation is not recommended in patients with eGFR < 25 mL/min/1.73m². Co-administration with strong CYP3A4 inhibitors should be monitored. Consult the full Prescribing Information.",
    citation: "Package Insert §2.1 & §5.2",
  },
};

/** The most pages a document can be planned at — the plan screen's ceiling too. */
export const MAX_PAGES = 12;

/** Page n, after the first: the evidence layout, numbered and named for its place. */
export function evidencePage(n: number): InfographicPageData {
  return n === 2
    ? DEFAULT_PAGE_2
    : { ...DEFAULT_PAGE_2, id: n, name: `Page ${n}: Clinical Evidence and Tolerability` };
}

export function docTextElements(currentPage: InfographicPageData): Record<string, CanvasTextElement> {
  return ({
      "header.badge": { id: "header.badge", blockId: "header", label: "Eyebrow", baseSize: 9, baseWeight: 800 },
      "header.approvalTag": { id: "header.approvalTag", blockId: "header", label: "Reference", baseSize: 10, baseWeight: 400, citation: currentPage.header.approvalTag },
      "header.title": { id: "header.title", blockId: "header", label: "Headline", baseSize: 24, baseWeight: 850 },
      "header.subtitle": { id: "header.subtitle", blockId: "header", label: "Subhead", baseSize: 12, baseWeight: 500, multiline: true },
      "heroStat.category": { id: "heroStat.category", blockId: "heroStat", label: "Stat label", baseSize: 10, baseWeight: 800 },
      "heroStat.metric": { id: "heroStat.metric", blockId: "heroStat", label: "Hero metric", baseSize: 30, baseWeight: 900, citation: currentPage.heroStat.citation },
      "heroStat.comparison": { id: "heroStat.comparison", blockId: "heroStat", label: "Comparator", baseSize: 13, baseWeight: 700, citation: currentPage.heroStat.citation },
      "heroStat.detail": { id: "heroStat.detail", blockId: "heroStat", label: "Supporting copy", baseSize: 12, baseWeight: 500, multiline: true },
      "moa.title": { id: "moa.title", blockId: "moa", label: "Section title", baseSize: 13, baseWeight: 850 },
      "moa.detail": { id: "moa.detail", blockId: "moa", label: "Section copy", baseSize: 12, baseWeight: 500, multiline: true },
      "isi.title": { id: "isi.title", blockId: "isi", label: "Safety heading", baseSize: 11, baseWeight: 800 },
      "isi.content": { id: "isi.content", blockId: "isi", label: "Safety copy", baseSize: 10, baseWeight: 400, multiline: true, citation: currentPage.isi.citation },
      /* Added text formats like any other run; it has no claim behind it. */
      ...Object.fromEntries(
        (currentPage.freeItems ?? []).map((item) => {
          const preset = FREE_ITEM_PRESETS[item.kind];
          return [
            `free.${item.id}`,
            { id: `free.${item.id}`, blockId: "free", label: preset.label, baseSize: preset.size, baseWeight: preset.weight, multiline: true },
          ];
        })
      ),
    });
}

export function docRunValue(currentPage: InfographicPageData, id: string): string {
    if (id.startsWith("free.")) return currentPage.freeItems?.find((f) => `free.${f.id}` === id)?.text ?? "";
    const [blockId, field] = id.split(".");
    const block = (currentPage as unknown as Record<string, Record<string, unknown>>)[blockId] ?? {};
    return String(block[field] ?? "");
  }


const noop = () => {};

/** What the editor wires into the page. Absent, the page is a finished, read-only asset. */
export interface DocCanvasEditor {
  /** The editor is in editing mode (not opening, generating or review). */
  editing: boolean;
  /** One text run, with the editor's selection and styles. */
  run: (id: string, className: string, as?: "span" | "h1" | "p" | "div") => ReactNode;
  startMove: (key: string, pick?: () => void) => (e: ReactPointerEvent<HTMLElement>) => void;
  selectBlock: (id: "header" | "heroStat" | "moa" | "chart" | "isi") => void;
  selectedBlockId: string;
  blockFocused: boolean;
  pageFocused: boolean;
  blockLanded: (id: "header" | "heroStat" | "moa" | "chart" | "isi") => boolean;
  /** Milliseconds since generation began; art lands as it passes each layer's time. */
  genElapsed: number;
  selectedArtId: string | null;
  /** Art picked up to drag. */
  pickArt: (id: string) => void;
  /** Art clicked. */
  selectArt: (id: string) => void;
  onPageClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  renderFreeItem: (item: FreeItem) => ReactNode;
}

export function DocCanvasPage({
  page,
  geometry,
  scale,
  canvasRef,
  editor,
  onCompositionHeight,
}: {
  page: InfographicPageData;
  geometry: { width: number; height: number; columns: 1 | 2 };
  /** The page is drawn at its true size and scaled by this. */
  scale: number;
  /** The page element at its true size, for Preview and Publish to mirror. */
  canvasRef?: Ref<HTMLDivElement>;
  editor?: DocCanvasEditor;
  /** The composition's natural height, as measured. */
  onCompositionHeight?: (height: number) => void;
}) {
  const editing = !!editor?.editing;
  const textElements = docTextElements(page);
  const run =
    editor?.run ??
    ((id: string, className: string, as: "span" | "h1" | "p" | "div" = "span") => (
      <EditableCanvasText
        as={as}
        element={textElements[id]}
        value={docRunValue(page, id)}
        className={className}
        locked
        selected={false}
        onSelect={noop}
        offset={page.offsets?.[`run:${id}`]}
      />
    ));
  const blockCss = (id: string): React.CSSProperties => ({
    ...blockStyleCss(page.blockStyles?.[id]),
    ...offsetStyle(page.offsets?.[`block:${id}`]),
  });
  const artFor = (slot: PageArtLayer["slot"]) => page.art.find((a) => a.slot === slot);
  const offsetOf = (key: string) => page.offsets?.[key];
  const startMove = (key: string, pick?: () => void) => editor?.startMove(key, pick);
  const handleSelectBlock = editor?.selectBlock ?? noop;
  const selectedBlockId = editor?.selectedBlockId;
  const blockFocused = !!editor?.blockFocused;
  const pageFocused = !!editor?.pageFocused;
  const blockLanded = editor?.blockLanded ?? (() => true);
  /* Read-only is the finished page: every piece of art has landed. */
  const genElapsed = editor?.genElapsed ?? Number.MAX_SAFE_INTEGER;
  const selectedArtId = editor?.selectedArtId ?? null;
  const pickArt = editor?.pickArt ?? noop;
  const selectArt = editor?.selectArt ?? noop;
  const bodyOrder = page.bodyOrder ?? DEFAULT_BODY;
  const pageStyle = page.pageStyle ?? { fill: null, art: true };

  /* ── The composition fits the page, always ──
     A page is a fixed canvas, so a composition taller than it is a clipped
     page, and the bottom of a clipped page is where fair balance lives. The
     natural height is measured (a transform does not change layout, so the
     scale cannot feed back into it) and the composition scaled to fit. */
  const compositionRef = useRef<HTMLDivElement | null>(null);
  const [compositionHeight, setCompositionHeight] = useState(0);
  const reportRef = useRef(onCompositionHeight);
  useEffect(() => {
    reportRef.current = onCompositionHeight;
  });
  useEffect(() => {
    const node = compositionRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => {
      setCompositionHeight(node.scrollHeight);
      reportRef.current?.(node.scrollHeight);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const compositionFit = compositionHeight > geometry.height ? geometry.height / compositionHeight : 1;

  return (
      <div
        style={{
          width: geometry.width * scale,
          height: geometry.height * scale,
        }}
        className="relative shrink-0"
      >
        <div
          ref={canvasRef}
          onClick={editor?.onPageClick}
          style={{
            width: geometry.width,
            height: geometry.height,
            ...(pageStyle.fill ? { backgroundColor: pageStyle.fill } : {}),
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
          className={cn(
            "absolute left-0 top-0 flex select-none flex-col overflow-hidden rounded-card border border-hair-2 bg-card text-left shadow-2xl transition-transform duration-150",
            pageFocused && editing && "ring-3 ring-brand ring-offset-4 ring-offset-transparent"
          )}
        >
          {/* The one true overlay: it sits behind everything rather than
              taking space from anything. */}
          {pageStyle.art && <PageBackgroundArt layer={artFor("page")} elapsed={genElapsed} />}

          <div
            ref={compositionRef}
            style={{
              transform: compositionFit < 1 ? `scale(${compositionFit})` : undefined,
              transformOrigin: "top center",
            }}
            className="relative z-[1] flex min-h-0 flex-1 flex-col"
          >

          {/* 1. Header Band */}
          <div
            onClick={() => editing && handleSelectBlock("header")}
              data-block={"header"}
              style={blockCss("header")}
              onPointerDown={startMove("block:header", () => handleSelectBlock("header"))}
            className={cn(
              "relative z-[1] p-6 pb-5 bg-gradient-to-r from-[#0c1524] via-[#14233c] to-[#1e3458] text-white transition group",
              editing && "cursor-pointer",
              selectedBlockId === "header" && blockFocused && editing
                ? "ring-3 ring-inset ring-brand shadow-inner"
                : "hover:brightness-105"
            )}
          >
            {!blockLanded("header") && (
              <span aria-hidden className="shimmer absolute inset-0 z-[2] rounded-[inherit] bg-[#0e1a16]/[0.06]" />
            )}
            <div className="flex items-start gap-4">
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex items-center justify-between gap-2">
                  {run("header.badge", "rounded-chip bg-white/15 px-2.5 py-0.5 text-micro font-extrabold uppercase tracking-wider text-white border border-white/20")}
                  {run("header.approvalTag", "text-caption font-mono text-white/70")}
                </div>
                {run("header.title", "text-display-lg font-[850] text-white tracking-tight leading-tight", "h1")}
                {run("header.subtitle", "text-body text-white/80 font-medium mt-1 block", "p")}
              </div>

              {/* Reserved before the render exists, which is why the
                  headline never has to move when it arrives. */}
              {artFor("header") && (
                <ArtSlot
                  layer={artFor("header")!}
                  style={offsetStyle(offsetOf(`art:${artFor("header")!.id}`))}
                  onPointerDown={startMove(`art:${artFor("header")!.id}`, () => pickArt(artFor("header")!.id))}
                  elapsed={genElapsed}
                  selected={selectedArtId === artFor("header")!.id}
                  onSelect={selectArt}
                  interactive={editing}
                  className="h-[74px] w-[108px] shrink-0"
                />
              )}
            </div>
          </div>

          {/* Infographic Body Blocks */}
          <div
            className={cn(
              "relative z-[1] min-h-0 flex-1 gap-3 p-5",
              geometry.columns === 2
                ? "grid grid-cols-2 content-start"
                : "flex flex-col"
            )}
          >
            {/* 2–4. The body blocks, in the page's order: the stat hero,
                the mechanism and the chart can be moved or removed. */}
            {bodyOrder.map((bodyId) =>
              bodyId === "heroStat" ? (
            <div key="heroStat"
              onClick={() => editing && handleSelectBlock("heroStat")}
              data-block={"heroStat"}
              style={blockCss("heroStat")}
              onPointerDown={startMove("block:heroStat", () => handleSelectBlock("heroStat"))}
              className={cn(
                "p-4 rounded-panel bg-[#fff7f4] border border-tint-line shadow-2xs transition relative group",
                editing && "cursor-pointer",
                selectedBlockId === "heroStat" && blockFocused && editing
                  ? "ring-2 ring-brand/15 shadow-sm bg-card"
                  : "hover:border-brand"
              )}
            >
            {/* The layout pass is what settles this block's place. Until
                it lands the frame is already correct underneath — the
                sheet only covers copy that has not arrived. */}
            {!blockLanded("heroStat") && (
              <span aria-hidden className="shimmer absolute inset-0 z-[2] rounded-[inherit] bg-[#0e1a16]/[0.06]" />
            )}
              <div className="flex items-center justify-between mb-1">
                {run("heroStat.category", "text-caption font-extrabold uppercase tracking-wider text-brand-deep")}
                <span className="inline-flex items-center gap-1 rounded-glyph bg-ok-bg text-ok px-1.5 py-0.2 text-micro font-bold">
                  <Check className="size-2.5 stroke-[3]" />
                  {page.heroStat.citation}
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                {run("heroStat.metric", "text-hero font-[900] leading-tight tracking-tight text-brand", "div")}
                {run("heroStat.comparison", "text-body-lg font-bold text-ink-2")}
              </div>
              {run("heroStat.detail", "text-body text-ink-2 font-medium mt-0.5 leading-relaxed block", "p")}
            </div>
              ) : bodyId === "moa" ? (
            <div key="moa"
              onClick={() => editing && handleSelectBlock("moa")}
              data-block={"moa"}
              style={blockCss("moa")}
              onPointerDown={startMove("block:moa", () => handleSelectBlock("moa"))}
              className={cn(
                "p-4 rounded-panel bg-subtle border border-hair shadow-2xs transition relative group",
                editing && "cursor-pointer",
                selectedBlockId === "moa" && blockFocused && editing
                  ? "ring-2 ring-brand/15 shadow-sm bg-card"
                  : "hover:border-hair-3"
              )}
            >
            {/* The layout pass is what settles this block's place. Until
                it lands the frame is already correct underneath — the
                sheet only covers copy that has not arrived. */}
            {!blockLanded("moa") && (
              <span aria-hidden className="shimmer absolute inset-0 z-[2] rounded-[inherit] bg-[#0e1a16]/[0.06]" />
            )}
              {run("moa.title", "text-caption font-extrabold uppercase tracking-wider text-ink-3 block mb-1")}
              {run("moa.detail", "text-body text-ink-2 leading-relaxed mb-2.5 block", "p")}

              {artFor("moa") && (
                <ArtSlot
                  layer={artFor("moa")!}
                  style={offsetStyle(offsetOf(`art:${artFor("moa")!.id}`))}
                  onPointerDown={startMove(`art:${artFor("moa")!.id}`, () => pickArt(artFor("moa")!.id))}
                  elapsed={genElapsed}
                  selected={selectedArtId === artFor("moa")!.id}
                  onSelect={selectArt}
                  interactive={editing}
                  className="mb-2.5 h-[96px] w-full"
                />
              )}

              <div className="grid grid-cols-3 gap-2">
                {page.moa.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="rounded-control border border-hair bg-card p-1.5 text-center shadow-2xs"
                  >
                    <span className="block text-label font-extrabold leading-tight text-ink">{step}</span>
                    <span className="block text-micro text-ink-3">Cellular Target</span>
                  </div>
                ))}
              </div>
            </div>
              ) : (
            <div key="chart"
              onClick={() => editing && handleSelectBlock("chart")}
              data-block={"chart"}
              style={blockCss("chart")}
              onPointerDown={startMove("block:chart", () => handleSelectBlock("chart"))}
              className={cn(
                "p-4 rounded-panel bg-card border border-hair shadow-2xs transition relative group",
                editing && "cursor-pointer",
                selectedBlockId === "chart" && blockFocused && editing
                  ? "ring-2 ring-brand/15 shadow-sm"
                  : "hover:border-hair-3"
              )}
            >
            {/* The layout pass is what settles this block's place. Until
                it lands the frame is already correct underneath — the
                sheet only covers copy that has not arrived. */}
            {!blockLanded("chart") && (
              <span aria-hidden className="shimmer absolute inset-0 z-[2] rounded-[inherit] bg-[#0e1a16]/[0.06]" />
            )}
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="truncate text-body font-bold text-ink">{page.chart.title}</span>
                <span className="shrink-0 text-caption font-mono text-ink-3">
                  {page.chart.cohort}
                </span>
              </div>

              {/* The rendered figure sits above the bars rather than
                  replacing them: the bars are the numbers, the render is
                  the picture, and a reviewer wants both. */}
              {artFor("chart") && (
                <ArtSlot
                  layer={artFor("chart")!}
                  style={offsetStyle(offsetOf(`art:${artFor("chart")!.id}`))}
                  onPointerDown={startMove(`art:${artFor("chart")!.id}`, () => pickArt(artFor("chart")!.id))}
                  elapsed={genElapsed}
                  selected={selectedArtId === artFor("chart")!.id}
                  onSelect={selectArt}
                  interactive={editing}
                  className="mb-2.5 h-[96px] w-full"
                />
              )}

              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-label font-bold mb-1">
                    <span>{page.chart.arm1Label}</span>
                    <span className="text-brand">{page.chart.arm1Val}%</span>
                  </div>
                  <div className="h-2.5 w-full bg-black/5 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${page.chart.arm1Val}%` }}
                      className="h-full bg-brand rounded-full transition-all duration-300"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-label font-semibold text-ink-3 mb-1">
                    <span>{page.chart.arm2Label}</span>
                    <span>{page.chart.arm2Val}%</span>
                  </div>
                  <div className="h-2.5 w-full bg-black/5 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${page.chart.arm2Val}%` }}
                      className="h-full bg-black/25 rounded-full transition-all duration-300"
                    />
                  </div>
                </div>
              </div>
            </div>
              )
            )}

            {/* 5. ISI / Fair Balance Footnote */}
            <div
              onClick={() => editing && handleSelectBlock("isi")}
              data-block={"isi"}
              style={blockCss("isi")}
              onPointerDown={startMove("block:isi", () => handleSelectBlock("isi"))}
              className={cn(
                "p-3.5 rounded-panel bg-[#fafafa] border border-hair mt-auto transition relative group",
                editing && "cursor-pointer",
                selectedBlockId === "isi" && blockFocused && editing
                  ? "ring-2 ring-brand/15 shadow-sm bg-card"
                  : "hover:border-hair-3"
              )}
            >
            {/* The layout pass is what settles this block's place. Until
                it lands the frame is already correct underneath — the
                sheet only covers copy that has not arrived. */}
            {!blockLanded("isi") && (
              <span aria-hidden className="shimmer absolute inset-0 z-[2] rounded-[inherit] bg-[#0e1a16]/[0.06]" />
            )}
              <div className="mb-1 flex items-baseline text-micro font-bold text-ink-3">
                {run("isi.title", "text-micro font-bold text-ink-3")}
                <span>:</span>
              </div>
              {run("isi.content", "text-caption text-ink-3 leading-normal block", "p")}
            </div>
          </div>
          </div>

          {/* Added text, over the layout, wherever it was put. */}
          {(page.freeItems ?? []).map((item) =>
            editor ? (
              editor.renderFreeItem(item)
            ) : (
              <FreeTextItem
                key={item.id}
                item={item}
                selected={false}
                editing={false}
                locked
                scale={scale}
                onSelect={noop}
                onEdit={noop}
                onCommit={noop}
                onMoveStart={noop}
                onMoveEnd={noop}
              />
            )
          )}
        </div>
      </div>
  );
}

/**
 * A Docs project, read-only, the way Preview and Publish shows it: each page
 * centred and scaled to fit, the page turner under them. The pages also sit
 * one under another, so they can be scrolled through as well as turned.
 *
 * Built the way the editor seeds a document: the front summary, then the
 * evidence layout up to the planned page count, at the planned page shape,
 * read from the workspace store.
 */
export function DocProjectPreview({ className }: { className?: string }) {
  const pageShape = useWorkspaceStore((s) => s.pageShape);
  const planned = useWorkspaceStore((s) => s.infographicPages);
  const count = Math.min(MAX_PAGES, Math.max(1, Number(planned) || 1));
  const pages = [DEFAULT_PAGE_1, ...Array.from({ length: count - 1 }, (_, i) => evidencePage(i + 2))];
  const geometry = PAGE_GEOMETRY[pageShape] ?? PAGE_GEOMETRY["3:4"];

  const scrollRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [active, setActive] = useState(1);

  /* Fit to the room, re-measured as the window resizes. */
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const ro = new ResizeObserver(() => setBox({ width: node.clientWidth - 40, height: node.clientHeight - 40 }));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  const scale = box.width > 0 ? Math.min(1, box.width / geometry.width, box.height / geometry.height) * 0.94 : 0;

  /* The page most in view is the one the turner names. */
  const onScroll = () => {
    const node = scrollRef.current;
    if (!node) return;
    const mid = node.scrollTop + node.clientHeight / 2;
    const at = [...node.querySelectorAll<HTMLElement>("[data-doc-page]")].find((el) => el.offsetTop + el.offsetHeight >= mid);
    const id = Number(at?.dataset.docPage);
    if (id && id !== active) setActive(id);
  };
  const turnTo = (id: number) => {
    setActive(id);
    scrollRef.current
      ?.querySelector<HTMLElement>(`[data-doc-page="${id}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div ref={scrollRef} onScroll={onScroll} className="relative min-h-0 flex-1 overflow-y-auto p-5">
        {scale > 0 && (
          <div className="flex flex-col items-center gap-6">
            {pages.map((pg) => (
              <div
                key={pg.id}
                data-doc-page={pg.id}
                className="overflow-hidden rounded-card shadow-float"
                style={{ width: geometry.width * scale, height: geometry.height * scale }}
              >
                <DocCanvasPage page={pg} geometry={geometry} scale={scale} />
              </div>
            ))}
          </div>
        )}
      </div>
      {pages.length > 1 && (
        <PageTurner
          pages={pages.map((pg) => ({ id: pg.id, name: pg.name }))}
          activePage={active}
          onSelectPage={turnTo}
          frozen={false}
        />
      )}
    </div>
  );
}
