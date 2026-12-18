"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Sparkles, Upload } from "lucide-react";
import { useCan } from "@/features/settings/view-as";
import { useCanAddToCatalogue } from "@/features/product-library/catalogue-adding";
import { Button } from "@/components/ui/button";
import { DataList } from "@/components/patterns/data-list";
import { LibraryCard, LibraryFlag, LibraryGrid, StatusLabel, tileDate } from "@/components/patterns/library-card";
import { LibraryToolbar, StatusMark, TotalsDot, TotalsToggle } from "@/components/patterns/library-toolbar";
import { CDC_DISEASES, DISEASE_THERAPY_AREAS } from "@/features/workspace/ad-options";
import { useTherapyLibraryStore } from "@/features/therapy-library/therapy-library-store";
import { TherapyAreaMark, areaMark } from "@/features/therapy-library/therapy-area-mark";
import { NewTherapyDossierModal } from "@/features/therapy-library/new-therapy-dossier-modal";
import { diseaseClaims } from "@/features/therapy-library/disease-extras";

/** One disease in the library, with or without a dossier. */
interface Item {
  key: string;
  diseaseId: string;
  areaId: string;
  name: string;
  /** Its therapy area: a label and a search term, not a level. */
  area: string;
  /** Absent: no dossier yet. */
  dossier?: { version: number; making: boolean; sources: number; claims: number; images: number; updated?: string; href: string };
}

/** The area's wash, as the platform's three tints: two for the gradient, a deeper one for the mark. */
function washTints(areaId: string): React.CSSProperties {
  const [a = "#eceff4", b = "#c9d1de"] = areaMark(areaId).wash.match(/#[0-9a-f]{6}/gi) ?? [];
  return { ["--tint-a" as string]: a, ["--tint-b" as string]: b, ["--tint-c" as string]: `color-mix(in srgb, ${b} 38%, #2a1420)` };
}

/**
 * The Disease Library: every disease, one dossier each where there is one,
 * for unbranded and awareness content. The Product Library holds brands; this
 * holds the conditions. Laid out like the platform's: a toolbar with the
 * totals, and a grid of tiles, diseases with a dossier first.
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
  const [onlyBuilt, setOnlyBuilt] = useState(false);
  /* Which disease the add dialog opens on: "" for none picked, undefined when closed. */
  const [adding, setAdding] = useState<string | undefined>();

  const items = useMemo<Item[]>(() => {
    const withDossier: Item[] = dossiers.map((d) => ({
      key: d.id,
      diseaseId: d.diseaseId,
      areaId: d.areaId,
      name: d.disease,
      area: DISEASE_THERAPY_AREAS.find((a) => a.id === d.areaId)?.name ?? "",
      dossier: {
        version: d.version,
        making: d.status === "making",
        sources: d.sources,
        claims: diseaseClaims(d).length,
        images: (images[d.areaId] ?? []).filter((i) => !i.dossierId || i.dossierId === d.id).length,
        updated: d.updated,
        href: `/therapy-library/${d.areaId}?disease=${d.id}`,
      },
    }));
    const built = new Set(dossiers.map((d) => d.diseaseId));
    const without: Item[] = CDC_DISEASES.filter((d) => !built.has(d.id)).flatMap((d) => {
      const area = DISEASE_THERAPY_AREAS.find((a) => a.groups.includes(d.group));
      return area ? [{ key: d.id, diseaseId: d.id, areaId: area.id, name: d.label, area: area.name }] : [];
    });
    const byName = (x: Item, y: Item) => x.name.localeCompare(y.name);
    return [...withDossier.sort(byName), ...without.sort(byName)];
  }, [dossiers, images]);

  const builtCount = items.filter((i) => i.dossier).length;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => !onlyBuilt || i.dossier)
      .filter((i) => !q || i.name.toLowerCase().includes(q) || i.area.toLowerCase().includes(q));
  }, [items, query, onlyBuilt]);

  /* A disease with a dossier opens it; one without starts one, for those who can add. */
  const open = (it: Item) => (it.dossier ? () => router.push(it.dossier!.href) : canManage ? () => setAdding(it.diseaseId) : undefined);
  const empty = dossiers.length === 0;

  return (
    <section className="page-enter w-full">
      <h1 className="sr-only">Disease Library</h1>
      <p className="mb-3 text-body-lg text-ink-3">
        One dossier per disease, with its claims, attachments, images and brand kit, for unbranded and awareness content.
      </p>

      {empty && (
        <div className="mb-6 flex flex-col items-center gap-4 rounded-card border border-dashed border-hair-2 bg-card px-6 py-14 text-center">
          <div className="flex -space-x-2">
            {["oncology", "cardiology", "neurology", "respiratory"].map((id) => (
              <TherapyAreaMark key={id} areaId={id} className="size-11 rounded-full border-2 border-card" />
            ))}
          </div>
          <div>
            <p className="text-subhead font-bold text-ink">{canManage ? "Start with a disease" : "No dossiers yet"}</p>
            <p className="mx-auto mt-1 max-w-[52ch] text-body text-ink-3">
              {canManage
                ? "Pick the disease, then upload a dossier you already have or have SwishX make one from cited sources. It stays read-only here, ready to ground unbranded content."
                : "Disease dossiers appear here once your organisation has them. They stay read-only, ready to ground unbranded content."}
            </p>
          </div>
          {canManage && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setAdding("")}><Sparkles className="size-4" />Make with SwishX</Button>
              <Button variant="secondary" onClick={() => setAdding("")}><Upload className="size-4" />Upload Your Own</Button>
            </div>
          )}
        </div>
      )}

      <LibraryToolbar
        query={query}
        onQuery={setQuery}
        placeholder="Search diseases or therapy areas…"
        view={view}
        onView={setView}
        actions={canManage && !empty ? <Button onClick={() => setAdding("")}><Plus className="size-4" />New Disease</Button> : undefined}
        totals={
          <>
            <span><b>{items.length.toLocaleString()}</b> diseases</span>
            <TotalsDot />
            <TotalsToggle on={onlyBuilt} onClick={() => setOnlyBuilt((v) => !v)} title="Show only diseases with a dossier">
              <b>{builtCount}</b> with a dossier
            </TotalsToggle>
          </>
        }
      />

      {view === "grid" ? (
        <LibraryGrid>
          {shown.map((it, i) => {
            const { icon: AreaIcon } = areaMark(it.areaId);
            const d = it.dossier;
            return (
              <LibraryCard
                key={it.key}
                delayMs={Math.min(80 + i * 45, 600)}
                href={d?.href}
                onClick={open(it)}
                art={
                  <span aria-hidden className="library-wash absolute inset-0 grid place-items-center" style={washTints(it.areaId)}>
                    <span className="library-wash-disc grid size-[60px] place-items-center rounded-full transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none">
                      <AreaIcon size={30} strokeWidth={1.75} />
                    </span>
                  </span>
                }
                flag={<LibraryFlag icon={<AreaIcon strokeWidth={2} />} label={it.area} />}
                title={it.name}
                meta={[tileDate(d?.updated)]}
                bars={[d ? (d.making ? "current" : "ok") : "todo"]}
                barLabel={d ? "1 dossier" : "0 dossiers"}
                status={
                  !d ? (
                    <StatusLabel icon={<StatusMark status="draft" />}>No dossier yet</StatusLabel>
                  ) : d.making ? (
                    <StatusLabel icon={<StatusMark status="review" />}>Being prepared</StatusLabel>
                  ) : (
                    <StatusLabel icon={<StatusMark status="approved" />}>Ready</StatusLabel>
                  )
                }
                detail={d && !d.making ? `${d.claims} claims` : undefined}
                cta={d ? "Open" : "Add"}
              />
            );
          })}
        </LibraryGrid>
      ) : (
        <DataList
          rows={shown}
          rowKey={(it) => it.key}
          onRowClick={(it) => open(it)?.()}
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
              width: 140,
              cell: (it) => (
                <span className="text-body font-bold tabular-nums text-ink-2">
                  {!it.dossier ? "No dossier yet" : it.dossier.making ? "Being prepared" : `v${it.dossier.version}`}
                </span>
              ),
            },
            { id: "sources", header: "Sources", width: 90, cell: (it) => <span className="text-body font-bold tabular-nums text-ink-2">{it.dossier?.sources ?? "—"}</span> },
            { id: "claims", header: "Claims", width: 90, cell: (it) => <span className="text-body font-bold tabular-nums text-ink-2">{it.dossier?.claims ?? "—"}</span> },
            { id: "images", header: "Images", width: 90, cell: (it) => <span className="text-body font-bold tabular-nums text-ink-2">{it.dossier?.images ?? "—"}</span> },
            { id: "updated", header: "Updated", width: 130, cell: (it) => <span className="truncate text-caption text-ink-4">{it.dossier?.updated ?? "—"}</span> },
            { id: "open", header: "", width: 80, align: "right", hideHeader: true, cell: (it) => (it.dossier || canManage ? <span className="text-label font-bold text-brand">{it.dossier ? "Open" : "Add"} →</span> : null) },
          ]}
        />
      )}
      {view === "grid" && shown.length === 0 && <p className="py-14 text-center text-body text-ink-4">Nothing matches &ldquo;{query}&rdquo;.</p>}

      {adding !== undefined && (
        <NewTherapyDossierModal
          key={adding}
          open
          diseaseId={adding || undefined}
          onClose={() => setAdding(undefined)}
          onAdded={(areaId, id) => { setAdding(undefined); router.push(`/therapy-library/${areaId}?disease=${id}`); }}
        />
      )}
    </section>
  );
}
