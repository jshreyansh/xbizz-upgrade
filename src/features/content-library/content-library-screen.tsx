"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Film, Image as ImageIcon, Mail, Megaphone, MessageSquare, Lock, Globe, MoreHorizontal, Users } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { isCloneable, useCloneProject } from "@/features/workspace/clone-project";
import { DataList } from "@/components/patterns/data-list";
import { LibraryCard, LibraryFlag, LibraryGrid, StatusLabel, stepBars, tileDate, type BarTone } from "@/components/patterns/library-card";
import { KindMark, LibraryToolbar, Seg, SegKey, ShelfTabs, StatusMark, type KindMarkKind, type StatusMarkKind } from "@/components/patterns/library-toolbar";
import { LIBRARY_ASSETS, editorStep, isPrivateStatus, stepsFor, type AssetStatus, type LibraryAsset } from "@/features/content-library/content-library-data";
import type { AssetType } from "@/types/content";
import { useWorkspaceReviewItems } from "@/features/review/review-store";
import { SEED_WORKSPACE_ID, useSettingsStore } from "@/features/settings/settings-store";
import { canSeeDraft, useSharingStore, visibilityLabel } from "@/features/workspace/project-sharing";
import { useOpenPublishedAsset } from "@/features/content-library/use-open-published-asset";
import { AssetVideo } from "@/features/workspace/asset-video";
import { AssetPreview, StatusChip } from "@/features/content-library/asset-preview";

/**
 * Published work, and the way back into it.
 *
 * Built to read like the Product Library because it is the same kind of
 * screen — a shelf of things you own — and two shelves that look different
 * teach the same person two layouts for one idea. No stat tiles and no create
 * button: nothing is authored here, and a count of assets is not a decision.
 *
 * Opening a row does not show a picture of the asset. It rebuilds that
 * project's real state from the brief it was made with and lands on its shared
 * review — the same screen the link in the email opens.
 */

type KindFilter = "all" | "video" | "infographic" | "ad" | "email";
export type StatusFilter = AssetStatus | null;
type Shelf = "all" | "mine";

const KIND_ICON: Record<AssetType, typeof Film> = { video: Film, infographic: ImageIcon, visual: ImageIcon, carousel: ImageIcon, ad: Megaphone, email: Mail };
const KIND_LABEL: Record<AssetType, string> = { video: "Video", infographic: "Docs", visual: "Docs", carousel: "Docs", ad: "Ads", email: "Approved Email" };
/** The platform's name for each kind, which picks its flag colour and mark. */
const KIND_MARK: Record<AssetType, KindMarkKind> = { video: "video", infographic: "docs", visual: "docs", carousel: "docs", ad: "ads", email: "approved-email" };
const STATUSES: Array<{ id: AssetStatus; mark: StatusMarkKind }> = [
  { id: "Draft", mark: "draft" },
  { id: "In review", mark: "review" },
  { id: "Approved", mark: "approved" },
  { id: "Archived", mark: "archived" },
];
/** A made asset's single bar, in its status's colour. */
const STATUS_BAR: Record<AssetStatus, BarTone> = { Draft: "muted", "In review": "info", Approved: "ok", Archived: "muted" };
/** The tile says what the reader has to do: a piece in review needs reviewing. */
const STATUS_WORD: Record<AssetStatus, string> = { Draft: "Draft", "In review": "Needs review", Approved: "Approved", Archived: "Archived" };

export function ContentLibraryScreen({ initialStatus = null }: { initialStatus?: StatusFilter }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [kind, setKind] = useState<KindFilter>("all");
  const [status, setStatus] = useState<StatusFilter>(initialStatus);
  const [shelf, setShelf] = useState<Shelf>("all");

  const openAsset = useOpenPublishedAsset();
  const { clone, dialog: cloneDialog } = useCloneProject();

  /* A sample's status follows its review: approving it or sending it back in MLR Review shows here. */
  const reviews = useWorkspaceReviewItems();
  /* Drafts and work in review are private to the owner unless shared, and Admin doesn't override that. */
  const me = useSettingsStore((st) => st.currentUserId);
  const members = useSettingsStore((st) => st.members);
  const sharing = useSharingStore((st) => st.projects);
  /* Content belongs to its workspace; a new one starts empty. */
  const workspaceId = useSettingsStore((st) => st.workspaceId);
  const workspaceName = useSettingsStore((st) => st.workspaceName);
  const assets = useMemo(
    () =>
      (workspaceId === SEED_WORKSPACE_ID ? LIBRARY_ASSETS : []).filter((a) => !isPrivateStatus(a.status) || canSeeDraft(sharing[`lib:${a.id}`], me)).map((a) => {
        const r = reviews.find((i) => i.libraryId === a.id);
        if (!r) return a;
        const next: AssetStatus = r.status === "approved" ? "Approved" : r.status === "changes" ? "Draft" : "In review";
        return { ...a, status: next };
      }),
    [reviews, sharing, me, workspaceId]
  );
  const draftSharing = (a: LibraryAsset) => (isPrivateStatus(a.status) ? sharing[`lib:${a.id}`] : undefined);
  const isMine = (a: LibraryAsset) => (sharing[`lib:${a.id}`]?.ownerId ?? a.ownerId) === me;

  /* Each control counts what the others leave, so a number is what picking it shows. */
  const q = query.trim().toLowerCase();
  const matchesQuery = (a: LibraryAsset) => !q || a.title.toLowerCase().includes(q) || a.brand.toLowerCase().includes(q) || a.audience.toLowerCase().includes(q);
  const inShelf = (a: LibraryAsset, s: Shelf) => s === "all" || isMine(a);
  const inKind = (a: LibraryAsset, k: KindFilter) => k === "all" || a.kind === k;
  /* Archived work stays out of the way until it is asked for. */
  const inStatus = (a: LibraryAsset, st: StatusFilter) => (st ? a.status === st : a.status !== "Archived");
  const shelfCount = (s: Shelf) => assets.filter((a) => inShelf(a, s) && inStatus(a, null)).length;
  const statusCount = (st: AssetStatus) => assets.filter((a) => inShelf(a, shelf) && inKind(a, kind) && matchesQuery(a) && a.status === st).length;

  const filtered = assets.filter((a) => inShelf(a, shelf) && inKind(a, kind) && inStatus(a, status) && matchesQuery(a));

  return (
    <section className="page-enter w-full">
      <h1 className="sr-only">All Content</h1>
      <ShelfTabs
        label="Whose assets"
        active={shelf}
        onSelect={setShelf}
        items={[
          { id: "all", label: "All assets", count: shelfCount("all") },
          { id: "mine", label: "My assets", count: shelfCount("mine") },
        ]}
      />

      <LibraryToolbar query={query} onQuery={setQuery} placeholder="Search content…" view={view} onView={setView}>
        <Seg look="pills" label="Type">
          <SegKey on={kind === "all"} onClick={() => setKind("all")} label="All" bare />
          {(["video", "infographic", "ad", "email"] as const).map((k) => (
            <SegKey key={k} on={kind === k} onClick={() => setKind(k)} label={KIND_LABEL[k]} icon={<KindMark kind={KIND_MARK[k]} />} compact />
          ))}
        </Seg>
        <div className="ms-7 flex min-w-0 max-w-full overflow-x-auto @max-[1020px]/seg-row:order-last @max-[1020px]/seg-row:ms-0 @max-[1020px]/seg-row:w-full">
          <Seg look="well" label="Status" toggles>
            {STATUSES.map((st) => (
              <SegKey
                key={st.id}
                on={status === st.id}
                onClick={() => setStatus((cur) => (cur === st.id ? null : st.id))}
                label={st.id}
                icon={<StatusMark status={st.mark} />}
                count={statusCount(st.id)}
                clearable
              />
            ))}
          </Seg>
        </div>
      </LibraryToolbar>

      {view === "grid" ? (
        <LibraryGrid>
          {filtered.map((a, i) => {
            const steps = stepsFor(a.kind);
            const step = a.step ? steps[a.step - 1] : undefined;
            /* Before the editor there is nothing to show yet, so the tile shows the kind's mark. */
            const noCover = !!a.step && a.step < editorStep(a.kind);
            const mine = isMine(a);
            return (
              <LibraryCard
                key={a.id}
                delayMs={Math.min(80 + i * 45, 600)}
                onClick={() => openAsset(a)}
                art={
                  noCover ? (
                    <div aria-hidden className="library-art" data-kind={KIND_MARK[a.kind]}>
                      <span className="library-art-tile"><KindMark kind={KIND_MARK[a.kind]} plain /></span>
                    </div>
                  ) : (
                    <div className="absolute inset-0 transition-transform duration-500 ease-swish group-hover:scale-[1.035] motion-reduce:transform-none">
                      <AssetPreview asset={a} className="h-full" />
                    </div>
                  )
                }
                flag={<LibraryFlag kind={KIND_MARK[a.kind]} icon={<KindMark kind={KIND_MARK[a.kind]} plain />} label={KIND_LABEL[a.kind]} />}
                title={a.title}
                meta={[a.audience, tileDate(a.updated)]}
                bars={a.step ? stepBars(steps.length, a.step, a.failed) : [a.failed ? "danger" : STATUS_BAR[a.status]]}
                barLabel={a.step ? `${a.step} of ${steps.length}` : undefined}
                barTitle={step}
                status={<StatusLabel icon={<StatusMark status={a.failed ? "failed" : STATUSES.find((s) => s.id === a.status)!.mark} />}>{STATUS_WORD[a.status]}</StatusLabel>}
                detail={step ?? <DraftVisibility entry={draftSharing(a)} me={me} ownerName={members.find((m) => m.id === a.ownerId)?.name} />}
                cta={a.failed && mine ? "Retry" : a.step ? (mine ? "Continue" : "View") : "Open"}
                actions={isCloneable(a) ? <TileMenu onClone={() => clone(a)} /> : undefined}
              />
            );
          })}
        </LibraryGrid>
      ) : (
        <DataList
          rows={filtered}
          rowKey={(a) => a.id}
          onRowClick={openAsset}
          emptyLabel={`No assets match “${query}”.`}
          columns={[
            {
              id: "asset",
              header: "Asset",
              minWidth: 280,
              cell: (a) => (
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="relative grid h-11 w-16 shrink-0 place-items-center overflow-hidden rounded-chip"
                    style={{ background: a.gradient }}
                  >
                    {a.videoSrc ? (
                      <AssetVideo src={a.videoSrc} className="h-full w-full object-cover" />
                    ) : (
                      <span className="px-1 text-center text-micro font-extrabold leading-tight text-white/80">
                        {a.badge}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-body font-bold text-ink">{a.title}</span>
                    <span className="block truncate text-caption text-ink-3">
                      {a.brand} · {a.audience}
                    </span>
                  </span>
                </div>
              ),
            },
            {
              id: "kind",
              header: "Kind",
              width: 110,
              cell: (a) => (
                <span className="inline-flex items-center gap-1.5 rounded-chip bg-subtle px-2 py-0.5 text-caption font-bold text-ink-3">
                  {(() => {
                    const Icon = KIND_ICON[a.kind];
                    return <Icon size={11} />;
                  })()}
                  {KIND_LABEL[a.kind]}
                </span>
              ),
            },
            {
              id: "status",
              header: "Status",
              width: 170,
              cell: (a) => {
                return (
                  <span className="flex items-center gap-1.5">
                    <StatusChip status={a.status} />
                    <DraftVisibility entry={draftSharing(a)} me={me} iconOnly />
                  </span>
                );
              },
            },
            {
              id: "spec",
              header: "Spec",
              width: 140,
              cell: (a) => <span className="truncate text-caption text-ink-3">{a.spec}</span>,
            },
            {
              id: "comments",
              header: "Comments",
              width: 110,
              cell: (a) =>
                a.comments > 0 ? (
                  <span className="inline-flex items-center gap-1 text-caption font-bold text-brand">
                    <MessageSquare size={12} /> {a.comments}
                  </span>
                ) : (
                  <span className="text-caption text-ink-4">—</span>
                ),
            },
            {
              id: "updated",
              header: "Updated",
              width: 150,
              cell: (a) => <span className="truncate text-caption text-ink-4">{a.updated}</span>,
            },
            {
              id: "open",
              header: "",
              width: 120,
              align: "right",
              hideHeader: true,
              cell: () => <span className="whitespace-nowrap text-label font-bold text-brand">Open Review →</span>,
            },
          ]}
        />
      )}

      {view === "grid" && filtered.length === 0 && (
        <p className="px-5 py-14 text-center text-body-lg text-ink-4">
          {assets.length === 0
            ? `Nothing in ${workspaceName} yet. What your team makes and publishes here shows up in this list.`
            : query ? <>No assets match &ldquo;{query}&rdquo;.</> : "Nothing here with these filters."}
        </p>
      )}
      {cloneDialog}
    </section>
  );
}

/** A tile's ⋯ menu. Clone is its one item: a new project from this one. */
function TileMenu({ onClone }: { onClone: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <IconButton
        aria-label="More options"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="bg-card/90 text-ink-2 shadow-soft backdrop-blur-sm hover:bg-card"
      >
        <MoreHorizontal className="size-4" />
      </IconButton>
      {open && (
        <div role="menu" className="absolute right-0 top-9 z-20 w-48 rounded-panel border border-hair-2 bg-card p-1.5 shadow-float">
          <button
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); onClone(); }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-control px-2.5 py-2 text-left text-body-lg font-semibold text-ink-2 transition-colors hover:bg-subtle hover:text-ink"
          >
            <Copy className="size-4 text-ink-3" />
            Clone
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * A still that moves when you point at it.
 *
 * Eight reels looping at once is a noisy wall and a lot of decoding for a
 * screen people scan — and the browser pauses background video anyway, so the
 * motion was never dependable. The first frame is what identifies the asset;
 * the motion is what confirms it, and that is worth exactly the moment you
 * hover.
 */

/** A draft's sharing at a glance: private, the workspace, or named people; and who shared it, if not you. */
function DraftVisibility({
  entry, me, ownerName, iconOnly,
}: {
  entry: ReturnType<typeof useSharingStore.getState>["projects"][string] | undefined;
  me: string;
  ownerName?: string;
  iconOnly?: boolean;
}) {
  if (!entry) return null;
  const Icon = entry.visibility.kind === "private" ? Lock : entry.visibility.kind === "workspace" ? Globe : Users;
  const label = entry.ownerId === me ? visibilityLabel(entry.visibility) : `Shared by ${ownerName ?? "a teammate"}`;
  return (
    <span title={label} className="inline-flex min-w-0 items-center gap-1 text-caption font-bold text-ink-3">
      <Icon size={12} className="shrink-0" />
      {!iconOnly && <span className="truncate">{label}</span>}
    </span>
  );
}
