"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Copy, ExternalLink, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Portal } from "@/components/ui/portal";
import { Chip } from "@/components/ui/chip";
import { cn } from "@/lib/cn";
import { scenes } from "@/features/workspace/mock-data";
import { StandaloneFilmPreview } from "@/features/workspace/film-preview";
import { AdCampaignGallery } from "@/features/workspace/ads-campaign-preview";
import { EmailPublishPreview } from "@/features/workspace/email-export";
import { useEmailProject } from "@/features/workspace/email-project";
import { DocProjectPreview } from "@/features/workspace/doc-canvas-page";
import { Modal } from "@/components/ui/modal";
import { Text } from "@/components/ui/text";
import { LIBRARY_ASSETS, editorStep, type AssetStatus, type LibraryAsset } from "@/features/content-library/content-library-data";
import { loadLibraryAsset } from "@/features/content-library/use-open-published-asset";
import { INITIAL_BRANDS } from "@/features/workspace/brand-modal-data";
import { useBrandName } from "@/features/workspace/brand-catalogue";
import { useWorkspaceStore, type ClonedFrom } from "@/features/workspace/workspace-store";

/**
 * Clone: a new project from one that has reached its editor.
 *
 * Decided with the user on 2026-12-18 (T-72). A clone lands on the prompt
 * screen with the original's brief and a "Cloned from" chip. From there,
 * Skip to Editor goes straight to the editor; a prompt goes through the flow,
 * all of it if the brand changed or the prompt is long, otherwise from the
 * step before the editor. The clone starts as a Draft with a fresh chat and
 * no comments, review or sharing: those stay with the original.
 */

/** A draft still before its editor has nothing to clone yet. Everything else can be cloned, archived included. */
export const isCloneable = (a: Pick<LibraryAsset, "status" | "step" | "kind">) =>
  a.status !== "Draft" || !a.step || a.step >= editorStep(a.kind);

/** A preview's status from its MLR review item: sent back is a Draft again. No item means it was approved and published. */
export const statusFromReview = (status?: "in_review" | "changes" | "approved"): AssetStatus =>
  status === "in_review" ? "In review" : status === "changes" ? "Draft" : "Approved";

/** Over this many characters, a clone's prompt is a rework, and goes through the whole flow. */
export const CLONE_LONG_PROMPT = 500;

export function useCloneProject() {
  const router = useRouter();
  const dossierId = useWorkspaceStore((s) => s.sourcePayload.dossierId);
  const currentBrandName = useBrandName(dossierId);
  const [pending, setPending] = useState<{ asset?: LibraryAsset; status: AssetStatus } | null>(null);

  const go = (asset: LibraryAsset | undefined, status: AssetStatus) => {
    const w = useWorkspaceStore.getState();
    const fromLibrary = asset ?? LIBRARY_ASSETS.find((a) => a.id === w.libraryAssetId);
    if (asset) {
      loadLibraryAsset(asset);
      /* Ground the clone in the original's brand, so a brand change on the prompt screen is a real change. */
      const brand = INITIAL_BRANDS.find((b) => b.name.toLowerCase() === asset.brand.toLowerCase());
      if (brand && !asset.ad && !asset.email) w.setSourcePayload({ dossierId: brand.id });
    }
    const s = useWorkspaceStore.getState();
    const title = asset?.title ?? (s.projectName.trim() || "Untitled project");
    const isAd = s.assetType === "ad";
    const from: ClonedFrom = {
      title,
      kind: s.assetType,
      status,
      libraryId: fromLibrary?.id,
      brandKey: isAd ? s.adSubject?.id ?? "" : s.sourcePayload.dossierId ?? "",
      brandName: asset?.ad?.subject.name ?? asset?.brand ?? (isAd ? s.adSubject?.name ?? currentBrandName : currentBrandName),
      audience: asset?.audience ?? fromLibrary?.audience,
      updated: asset?.updated ?? fromLibrary?.updated,
    };
    s.setClonedFrom(from);
    s.setLibraryAssetId(null);
    s.setProjectName(`${title.replace(/ \(Clone\)$/, "")} (Clone)`);
    /* A fresh project: its own chat, and nothing carried from the original's conversation. */
    s.setChatMessages([]);
    s.setBriefAttachments([]);
    s.setBriefFromScenario(false);
    s.setPlanResearching(false);
    s.setCloneJump(false);
    s.setStudioEntry("create");
    s.setVideoSubStage("source-select");
    s.setView("create");
    router.push("/create");
  };

  /** Clone a library asset, or (no argument) the project open now, which is `status`. */
  const clone = (asset?: LibraryAsset, status: AssetStatus = asset?.status ?? "Draft") => {
    const w = useWorkspaceStore.getState();
    const st = asset?.status ?? LIBRARY_ASSETS.find((a) => a.id === w.libraryAssetId)?.status ?? status;
    if (st === "Archived") setPending({ asset, status: st });
    else go(asset, st);
  };

  const dialog = pending ? (
    <Modal
      open
      onClose={() => setPending(null)}
      size="sm"
      title="Clone an archived project"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setPending(null)}>Cancel</Button>
          <Button onClick={() => { const p = pending; setPending(null); go(p.asset, p.status); }}>
            <Copy className="size-4" />Clone
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-control bg-subtle text-ink-3">
          <Archive className="size-4" />
        </span>
        <Text as="p" size="body-lg" tone="muted" className="leading-relaxed">
          The clone goes in as an active project, a new Draft you can edit and send for review. The archived original stays archived, with its comments and chat.
        </Text>
      </div>
    </Modal>
  ) : null;

  return { clone, dialog };
}

/** The Clone button beside Edit and Share on a project's preview. */
export function CloneButton({ status }: { status: AssetStatus }) {
  const { clone, dialog } = useCloneProject();
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => clone(undefined, status)} className="gap-1.5 px-3.5 font-bold">
        <Copy className="size-3.5" />
        Clone
      </Button>
      {dialog}
    </>
  );
}

/** The step a clone's short prompt skips ahead to: the last one before the editor. */
export const CLONE_JUMP_STEP: Record<"video" | "docs" | "ad" | "email", string> = {
  video: "Storyboard",
  docs: "Template",
  ad: "Campaign plan",
  email: "Email plan",
};
export const cloneJumpStep = (kind: ClonedFrom["kind"]) =>
  CLONE_JUMP_STEP[kind === "video" ? "video" : kind === "ad" ? "ad" : kind === "email" ? "email" : "docs"];

/**
 * Where a clone's history starts: the last entry in both Version History
 * windows, at every stage of the clone. View Original opens the same pop-up
 * as the tab on the prompt box. Nothing for a project that is not a clone.
 */
export function ClonedFromEntry({ className }: { className?: string }) {
  const from = useWorkspaceStore((s) => s.clonedFrom);
  const [open, setOpen] = useState(false);
  if (!from) return null;
  return (
    <div className={cn("rounded-control border border-dashed border-brand/30 bg-tint px-3 py-2.5", className)}>
      <div className="flex items-start gap-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-control bg-card text-brand shadow-hair">
          <Copy className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-micro font-bold uppercase tracking-wide text-brand/70">Cloned from</div>
          <div className="truncate text-label font-bold text-ink">{from.title}</div>
          <div className="text-caption text-ink-3">{[from.status, from.updated].filter(Boolean).join(" · ")}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="focus-ring mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-chip px-1.5 py-0.5 text-label font-bold text-brand transition hover:bg-card"
      >
        <ExternalLink className="size-3.5" />
        View Original
      </button>
      {open && <ClonedFromPreview from={from} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** The "Cloned from" chip on the prompt box. Opens the original in a preview. */
export function ClonedFromChip({ from }: { from: ClonedFrom }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* A tab tucked behind the prompt box's top-left corner: its lower edge sits under the box, so only the top peeks out. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="See the project this was cloned from"
        className="group absolute left-7 top-0 z-0 flex h-[68px] max-w-[340px] items-start gap-2.5 rounded-t-card border border-b-0 border-brand/20 bg-tint px-3 pt-2 text-left transition-colors hover:border-brand/40"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-control bg-card text-brand shadow-hair">
          <Copy className="size-3.5" />
        </span>
        <span className="min-w-0 pr-1">
          <span className="block text-micro font-bold uppercase tracking-wide text-brand/70">Cloned from</span>
          <span className="block truncate text-label font-bold leading-snug text-ink group-hover:text-brand">{from.title}</span>
        </span>
        <ExternalLink className="mt-1 size-3.5 shrink-0 text-brand/50 transition-colors group-hover:text-brand" />
      </button>
      {open && <ClonedFromPreview from={from} onClose={() => setOpen(false)} />}
    </>
  );
}

const KIND_NAME: Record<ClonedFrom["kind"], string> = { video: "Video", infographic: "Docs", visual: "Docs", carousel: "Docs", ad: "Ads", email: "Approved Email" };

/**
 * The original, in the same window Preview and Publish uses, so it can be
 * watched, paged through and opened ad by ad: the film plays, the document
 * pages turn, every ad in the campaign opens large, the email shows as sent.
 * The right side is the original's details instead of the MLR check.
 */
function ClonedFromPreview({ from, onClose }: { from: ClonedFrom; onClose: () => void }) {
  const portrait = useWorkspaceStore((s) => s.format) === "9:16";
  const email = useEmailProject();
  const kind = from.kind;
  const rows: Array<[string, string | undefined]> = [
    ["Type", KIND_NAME[kind]],
    ["Status", from.status],
    ["Brand", from.brandName],
    ["Audience", from.audience],
    ["Updated", from.updated],
  ];
  const preview =
    kind === "video" ? (
      <StandaloneFilmPreview sceneList={scenes} brandName={from.brandName} portrait={portrait} />
    ) : kind === "ad" ? (
      <AdCampaignGallery />
    ) : kind === "email" ? (
      <EmailPublishPreview p={email} />
    ) : (
      <DocProjectPreview />
    );

  return (
    <Portal>
      <div
        className="fixed inset-0 z-[10000] grid place-items-center bg-ink/55 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={`Cloned from ${from.title}`}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div className="rise-in flex h-[min(720px,90vh)] w-full max-w-[1120px] flex-col overflow-hidden rounded-card border border-white/50 bg-card shadow-float">
          <div className="flex items-center gap-3 border-b border-hair bg-canvas px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-caption font-extrabold uppercase tracking-[0.14em] text-brand">
                <Copy className="size-3.5" /> Cloned from
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <h2 className="truncate text-title font-[850] tracking-tight text-ink">{from.title}</h2>
                <Chip tone="brand" weight="bold">
                  {from.status}
                </Chip>
              </div>
            </div>
            <IconButton aria-label="Close" onClick={onClose}>
              <X className="size-4" />
            </IconButton>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
            <div className={cn("relative min-h-[280px] overflow-hidden", kind === "video" ? "bg-ink" : "bg-subtle")}>{preview}</div>

            <div className="flex min-h-0 flex-col border-t border-hair md:border-l md:border-t-0">
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                <div className="text-body-lg font-extrabold text-ink">The original project</div>
                <dl className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-2.5">
                  {rows.filter(([, v]) => !!v).map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-body text-ink-4">{k}</dt>
                      <dd className="text-body font-semibold text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="rounded-panel border border-dashed border-hair-2 px-3.5 py-3 text-body leading-relaxed text-ink-3">
                  The clone starts fresh: the original&rsquo;s chat, comments and review stay with it. Its content, brand and settings come across.
                </p>
              </div>
              <div className="flex justify-end border-t border-hair px-4 py-3.5">
                <Button variant="secondary" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}
