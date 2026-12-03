"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Grid3x3, List, Plus, Sparkles, Upload } from "lucide-react";
import { useCan } from "@/features/settings/view-as";
import { useCanAddToCatalogue } from "@/features/product-library/catalogue-adding";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { PageHeading } from "@/components/patterns/page-heading";
import { CreateTile } from "@/components/patterns/create-tile";
import { LibraryTile, TileOpen } from "@/components/patterns/library-tile";
import { PickSearch } from "@/components/patterns/pick-list";
import { Segmented, SegmentedButton } from "@/components/patterns/segmented";
import { DataList } from "@/components/patterns/data-list";
import { DISEASE_THERAPY_AREAS } from "@/features/workspace/ad-options";
import { useTherapyLibraryStore } from "@/features/therapy-library/therapy-library-store";
import { TherapyAreaMark, areaMark } from "@/features/therapy-library/therapy-area-mark";
import { NewTherapyDossierModal } from "@/features/therapy-library/new-therapy-dossier-modal";
import { diseaseClaims } from "@/features/therapy-library/disease-extras";

/** One disease in the library. */
interface Item {
  key: string;
  areaId: string;
  name: string;
  /** Its therapy area: a label and a search term, not a level. */
  area: string;
  version: number;
  making: boolean;
  sources: number;
  claims: number;
  images: number;
  updated?: string;
  href: string;
}

/**
 * The Disease Library: one disease dossier per disease, for unbranded and
 * awareness content. The Product Library holds brands; this holds the
 * conditions, listed disease by disease in a grid or a list.
 */
export function TherapyLibraryScreen() {
  const canAddToCatalogue = useCanAddToCatalogue();
  const router = useRouter();
  const { can } = useCan();
  /* Managing the library includes adding to it, which is switched off for now. */
  const canManage = canAddToCatalogue && can("products");
  const dossiers = useTherapyLibraryStore((s) => s.dossiers);
  const images = useTherapyLibraryStore((s) => s.images);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [adding, setAdding] = useState(false);

  const items = useMemo<Item[]>(
    () =>
      dossiers
        .map((d) => ({
          key: d.id,
          areaId: d.areaId,
          name: d.disease,
          area: DISEASE_THERAPY_AREAS.find((a) => a.id === d.areaId)?.name ?? "",
          version: d.version,
          making: d.status === "making",
          sources: d.sources,
          claims: diseaseClaims(d).length,
          images: (images[d.areaId] ?? []).filter((i) => !i.dossierId || i.dossierId === d.id).length,
          updated: d.updated,
          href: `/therapy-library/${d.areaId}?disease=${d.id}`,
        }))
        .sort((x, y) => x.name.localeCompare(y.name)),
    [dossiers, images]
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => !q || i.name.toLowerCase().includes(q) || i.area.toLowerCase().includes(q));
  }, [items, query]);
  const empty = dossiers.length === 0;

  return (
    <div className="page-enter space-y-6">
      <PageHeading
        title="Disease Library"
        description="One dossier per disease, with its claims, attachments, images and brand kit, for unbranded and awareness content."
        actions={canManage && !empty ? <Button onClick={() => setAdding(true)}><Plus className="size-4" />New Disease</Button> : undefined}
      />

      {empty ? (
        <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-hair-2 bg-card px-6 py-14 text-center">
          <div className="flex -space-x-2">
            {["oncology", "cardiology", "neurology", "respiratory"].map((id) => (
              <TherapyAreaMark key={id} areaId={id} className="size-11 rounded-full border-2 border-card" />
            ))}
          </div>
          <div>
            <p className="text-subhead font-bold text-ink">{canManage ? "Start with a disease" : "No diseases yet"}</p>
            <p className="mx-auto mt-1 max-w-[52ch] text-body text-ink-3">
              {canManage
                ? "Pick the disease, then upload a dossier you already have or have SwishX make one from cited sources. It stays read-only here, ready to ground unbranded content."
                : "Disease dossiers appear here once your organisation has them. They stay read-only, ready to ground unbranded content."}
            </p>
          </div>
          {canManage && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setAdding(true)}><Sparkles className="size-4" />Make with SwishX</Button>
              <Button variant="secondary" onClick={() => setAdding(true)}><Upload className="size-4" />Upload Your Own</Button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="min-w-[240px] max-w-[420px] flex-1">
              <PickSearch value={query} onChange={setQuery} placeholder="Search diseases or therapy areas…" />
            </div>
            <Segmented aria-label="Grid or list">
              {(["grid", "list"] as const).map((v) => (
                <SegmentedButton key={v} active={view === v} onClick={() => setView(v)}>
                  {v === "grid" ? <Grid3x3 size={13} /> : <List size={13} />}
                  {v === "grid" ? "Grid" : "List"}
                </SegmentedButton>
              ))}
            </Segmented>
          </div>

          {view === "grid" ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[18px]">
              {canManage && !query.trim() && (
                <CreateTile
                  title="New Disease"
                  subtitle="Pick the disease, then upload a dossier or have SwishX make one."
                  delayMs={40}
                  onSelect={() => setAdding(true)}
                />
              )}
              {shown.map((it, i) => (
                <LibraryTile
                  key={it.key}
                  delayMs={80 + i * 45}
                  onClick={() => router.push(it.href)}
                  media={
                    <div className="relative grid h-[140px] w-full place-items-center overflow-hidden" style={{ background: areaMark(it.areaId).wash }}>
                      <TherapyAreaMark areaId={it.areaId} className="size-16 rounded-full bg-card/60" iconClassName="size-8" />
                    </div>
                  }
                  title={it.name}
                  subtitle={it.area}
                  chips={
                    <>
                      <Chip tone={it.making ? "brand" : "ok"} weight="bold">
                        {it.making ? "Being prepared" : `v${it.version} · ${it.sources} sources`}
                      </Chip>
                      <Chip tone="neutral" weight="bold">{it.claims} claims</Chip>
                    </>
                  }
                  footerLeft={it.updated ? `Updated ${it.updated}` : undefined}
                  footerRight={<TileOpen />}
                />
              ))}
            </div>
          ) : (
            <DataList
              rows={shown}
              rowKey={(it) => it.key}
              onRowClick={(it) => router.push(it.href)}
              emptyLabel={`Nothing matches “${query}”.`}
              columns={[
                {
                  id: "name",
                  header: "Name",
                  minWidth: 260,
                  cell: (it) => (
                    <div className="flex min-w-0 items-center gap-3">
                      <TherapyAreaMark areaId={it.areaId} className="size-10 shrink-0 rounded-chip" iconClassName="size-5" />
                      <span className="min-w-0">
                        <span className="block truncate text-body font-bold text-ink">{it.name}</span>
                        <span className="block truncate text-caption text-ink-3">{it.area}</span>
                      </span>
                    </div>
                  ),
                },
                {
                  id: "dossier",
                  header: "Dossier",
                  width: 130,
                  cell: (it) => (
                    <span className="text-body font-bold tabular-nums text-ink-2">
                      {it.making ? "Being prepared" : `v${it.version}`}
                    </span>
                  ),
                },
                { id: "sources", header: "Sources", width: 90, cell: (it) => <span className="text-body font-bold tabular-nums text-ink-2">{it.sources}</span> },
                { id: "claims", header: "Claims", width: 90, cell: (it) => <span className="text-body font-bold tabular-nums text-ink-2">{it.claims}</span> },
                { id: "images", header: "Images", width: 90, cell: (it) => <span className="text-body font-bold tabular-nums text-ink-2">{it.images}</span> },
                { id: "updated", header: "Updated", width: 130, cell: (it) => <span className="truncate text-caption text-ink-4">{it.updated ?? "—"}</span> },
                { id: "open", header: "", width: 80, align: "right", hideHeader: true, cell: () => <span className="text-label font-bold text-brand">Open →</span> },
              ]}
            />
          )}
          {view === "grid" && shown.length === 0 && <p className="py-14 text-center text-body text-ink-4">Nothing matches &ldquo;{query}&rdquo;.</p>}
        </>
      )}

      <NewTherapyDossierModal open={adding} onClose={() => setAdding(false)} onAdded={(areaId, id) => { setAdding(false); router.push(`/therapy-library/${areaId}?disease=${id}`); }} />
    </div>
  );
}
