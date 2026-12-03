"use client";

import { productPath } from "@/features/product-library/product-path";
import { PageHeading } from "@/components/patterns/page-heading";
import { PageTabs } from "@/components/patterns/page-tabs";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Grid3x3, List, ShieldCheck, Eye, Star, Package, Plus } from "lucide-react";
import { useCan } from "@/features/settings/view-as";
import { ProductArtwork } from "@/features/product-library/product-artwork";
import { useProductLibraryStore } from "@/features/product-library/product-library-store";
import { CreateBrandModal } from "@/features/product-library/create-brand-modal";
import { useCanAddToCatalogue } from "@/features/product-library/catalogue-adding";
import { Segmented, SegmentedButton } from "@/components/patterns/segmented";
import { DataList } from "@/components/patterns/data-list";
import { LibraryTile, TileOpen } from "@/components/patterns/library-tile";
import { Chip } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/patterns/empty-state";

export function ProductLibraryScreen() {
  const canAddToCatalogue = useCanAddToCatalogue();
  const canManageProducts = useCan().can("products");
  const router = useRouter();
  const products = useProductLibraryStore((s) => s.products);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  /* Drugs or devices. A device is its own product type; everything else is a drug. */
  const [kind, setKind] = useState<"all" | "drug" | "device">("all");
  const [createOpen, setCreateOpen] = useState(false);

  const STATS = useMemo(
    () => [
      { icon: Package, label: "products in the library", value: products.length, tint: "var(--tint)", color: "var(--brand-deep)" },
      { icon: Eye, label: "named product views", value: products.reduce((s, p) => s + p.views, 0), tint: "#eef1ff", color: "#3d3fce" },
      { icon: ShieldCheck, label: "dossiers verified", value: products.reduce((s, p) => s + p.dossiersVerified, 0), tint: "var(--ok-bg)", color: "var(--ok)" },
      { icon: Star, label: "approved claims", value: products.reduce((s, p) => s + p.claimsApproved, 0), tint: "#f4edff", color: "#7c3aed" },
    ],
    [products]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => kind === "all" || (kind === "device") === (p.type === "Device"))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.genericName.toLowerCase().includes(q));
  }, [products, query, kind]);
  const deviceCount = products.filter((p) => p.type === "Device").length;

  return (
    <div className="page-enter space-y-6">
      {/* Header */}
      <div>
        <PageHeading
          title="Product Library"
          description="Every brand you own, with its photography, dossiers and approved claims in one place."
          actions={canAddToCatalogue && canManageProducts ? <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />Create a Brand</Button> : undefined}
        />
      </div>

      <CreateBrandModal open={createOpen} onClose={() => setCreateOpen(false)} />

      {/* Search + view toggle */}
      <PageTabs
        ariaLabel="Drugs or devices"
        activeId={kind}
        onSelect={(id) => setKind(id as typeof kind)}
        items={[
          { id: "all", label: "All", count: products.length },
          { id: "drug", label: "Drugs", count: products.length - deviceCount },
          { id: "device", label: "Devices", count: deviceCount },
        ]}
      />

      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative", flex: 1, maxWidth: 420 }}>
          <Search size={15} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "var(--ink-4)" }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search drugs, devices or molecules…"
            style={{ width: "100%", padding: "10px 13px 10px 36px", borderRadius: "var(--r)", border: "1px solid var(--hair-2)", fontSize: 13.5, color: "var(--ink)", background: "#fff" }}
          />
        </div>
        <div style={{ flex: 1 }} />
        <Segmented aria-label="Grid or list">
          {(["grid", "list"] as const).map((v) => (
            <SegmentedButton key={v} active={view === v} onClick={() => setView(v)}>
              {v === "grid" ? <Grid3x3 size={13} /> : <List size={13} />}
              {v === "grid" ? "Grid" : "List"}
            </SegmentedButton>
          ))}
        </Segmented>
      </div>

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        {STATS.map((s, i) => (
          <div
            key={s.label}
            className="rise-in-stagger hover:-translate-y-0.5 hover:shadow-md transition-all"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 13,
              padding: "16px 18px",
              borderRadius: "var(--r-l)",
              background: "#fff",
              border: "1px solid var(--hair)",
              boxShadow: "var(--sh-1)",
              animationDelay: `${i * 60}ms`,
            }}
          >
            <span style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: "grid", placeItems: "center", background: s.tint, color: s.color }}>
              <s.icon size={18} />
            </span>
            <div>
              <b style={{ display: "block", fontSize: 22, fontWeight: 800, letterSpacing: "-.5px", color: "var(--ink)" }}>{s.value.toLocaleString()}</b>
              <span style={{ fontSize: 12, color: "var(--ink-3)" }}>{s.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Product grid. Every workspace starts with the sample catalogue, so this is rarely empty. */}
      {products.length === 0 ? (
        <EmptyState
          size="md"
          iconTone="brand"
          icon={<Package className="size-5" />}
          title="No products yet"
          hint={canAddToCatalogue ? "Add your first drug or device. Its dossiers and approved claims are what every studio writes from." : "Products appear here once your organisation has them. Their dossiers and approved claims are what every studio writes from."}
          action={canAddToCatalogue ? <Button onClick={() => setCreateOpen(true)}>Create a Brand</Button> : undefined}
        />
      ) : view === "grid" ? (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 18 }}>
        {filtered.map((p, i) => (
          <LibraryTile
            key={p.id}
            delayMs={80 + i * 45}
            onClick={() => router.push(productPath(p.id))}
            media={
              <div className="relative h-[168px] w-full overflow-hidden" style={{ background: p.gradient }}>
                {/* Soft pastel wash — lightens the brand gradient into the
                    airy, photography-forward card tone. */}
                <span aria-hidden className="pointer-events-none absolute inset-0 bg-white/60" />
                <span
                  aria-hidden
                  className="pointer-events-none absolute rounded-full"
                  style={{ width: "70%", height: "70%", right: "-10%", top: "-10%", background: "radial-gradient(circle,rgba(255,255,255,.5),transparent 70%)" }}
                />
                <span
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-0 group-hover:opacity-100 group-hover:[animation:shimmer-sweep_1.1s_ease-out]"
                  style={{ background: "linear-gradient(115deg,transparent 30%,rgba(255,255,255,.32) 50%,transparent 70%)" }}
                />
                <div className="absolute -bottom-3 right-[-8%] h-[85%] w-3/5 transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-[1.03]">
                  <ProductArtwork kind={p.type} photoUrl={p.referenceImageUrl} className="h-full w-full" />
                </div>
              </div>
            }
            mediaTopLeft={
              <span className="rounded-chip bg-black/45 px-2 py-0.5 text-micro font-extrabold uppercase tracking-[.04em] text-white/90">
                {p.type}
              </span>
            }
            title={p.name}
            subtitle={<span className="italic">{p.genericName}</span>}
            chips={
              <>
                <Chip tone={p.dossiersVerified === p.dossiersTotal ? "ok" : "brand"} weight="bold">
                  {p.dossiersVerified} dossiers
                </Chip>
                <Chip tone="neutral" weight="bold">{p.claimsApproved} claims</Chip>
              </>
            }
            footerLeft={p.updated}
            footerRight={<TileOpen />}
          />
        ))}
      </div>
      ) : (
        <DataList
          rows={filtered}
          rowKey={(p) => p.id}
          onRowClick={(p) => router.push(productPath(p.id))}
          emptyLabel={`No products match “${query}”.`}
          columns={[
            {
              id: "product",
              header: "Product",
              minWidth: 260,
              cell: (p) => (
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-chip"
                    style={{ background: p.gradient }}
                  >
                    <ProductArtwork kind={p.type} photoUrl={p.referenceImageUrl} className="h-7 w-7" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-body font-bold text-ink">{p.name}</span>
                    <span className="block truncate text-caption italic text-ink-3">{p.genericName}</span>
                  </span>
                </div>
              ),
            },
            {
              id: "type",
              header: "Type",
              width: 110,
              cell: (p) => (
                <Chip tone="neutral" weight="bold" className="uppercase tracking-[.03em]">{p.type}</Chip>
              ),
            },
            {
              id: "dossiers",
              header: "Dossiers",
              width: 120,
              cell: (p) => (
                <Chip tone={p.dossiersVerified === p.dossiersTotal ? "ok" : "brand"} weight="bold">
                  {p.dossiersVerified} of {p.dossiersTotal}
                </Chip>
              ),
            },
            {
              id: "claims",
              header: "Claims",
              width: 100,
              cell: (p) => (
                <span className="text-body font-bold tabular-nums text-ink-2">{p.claimsApproved}</span>
              ),
            },
            {
              id: "updated",
              header: "Updated",
              width: 130,
              cell: (p) => <span className="truncate text-caption text-ink-4">{p.updated}</span>,
            },
            {
              id: "open",
              header: "",
              width: 80,
              align: "right",
              hideHeader: true,
              cell: () => <span className="text-label font-bold text-brand">Open →</span>,
            },
          ]}
        />
      )}

      {view === "grid" && products.length > 0 && filtered.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--ink-4)", fontSize: 14 }}>
          No products match &ldquo;{query}&rdquo;.
        </div>
      )}
    </div>
  );
}
