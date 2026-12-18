"use client";

import { productPath } from "@/features/product-library/product-path";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Package, Plus } from "lucide-react";
import { useCan } from "@/features/settings/view-as";
import { ProductArtwork } from "@/features/product-library/product-artwork";
import { useProductLibraryStore } from "@/features/product-library/product-library-store";
import { CreateBrandModal } from "@/features/product-library/create-brand-modal";
import { useCanAddToCatalogue } from "@/features/product-library/catalogue-adding";
import { DataList } from "@/components/patterns/data-list";
import { CardCounts, LibraryCard, LibraryGrid, tileDate } from "@/components/patterns/library-card";
import { LibraryToolbar, TotalsDot } from "@/components/patterns/library-toolbar";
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
  const [createOpen, setCreateOpen] = useState(false);
  const canCreate = canAddToCatalogue && canManageProducts;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => !q || p.name.toLowerCase().includes(q) || p.genericName.toLowerCase().includes(q));
  }, [products, query]);
  const verified = products.reduce((s, p) => s + p.dossiersVerified, 0);
  const claims = products.reduce((s, p) => s + p.claimsApproved, 0);

  return (
    <section className="page-enter w-full">
      <h1 className="sr-only">Product Library</h1>
      <CreateBrandModal open={createOpen} onClose={() => setCreateOpen(false)} />

      <LibraryToolbar
        query={query}
        onQuery={setQuery}
        placeholder="Search products or molecules…"
        view={view}
        onView={setView}
        actions={canCreate ? <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />Create a Brand</Button> : undefined}
        totals={
          <>
            <span><b>{products.length.toLocaleString()}</b> products</span>
            <TotalsDot />
            <span><b>{verified.toLocaleString()}</b> dossiers verified</span>
            <TotalsDot hideSmall />
            <span className="max-sm:hidden"><b>{claims.toLocaleString()}</b> approved scientific claims</span>
          </>
        }
      />

      {/* Every workspace starts with the sample catalogue, so this is rarely empty. */}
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
        <LibraryGrid>
          {filtered.map((p, i) => (
            <LibraryCard
              key={p.id}
              delayMs={Math.min(80 + i * 45, 600)}
              href={productPath(p.id)}
              onClick={() => router.push(productPath(p.id))}
              art={
                <span aria-hidden className="library-tint absolute inset-0" style={productTints(p.gradient)}>
                  {/* The platform's monogram size, which the type scale does not reach. */}
                  <span style={{ fontSize: 44 }} className="library-tint-ink absolute bottom-[13px] end-4 font-extrabold leading-[0.8] tracking-[-0.035em] transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-[1.03] motion-reduce:transition-none">
                    {p.name.replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase()}
                  </span>
                </span>
              }
              title={p.name}
              meta={[<span key="g" title={p.genericName}>{p.genericName}</span>, tileDate(p.updated)]}
              bars={Array.from({ length: Math.max(p.dossiersTotal, 1) }, (_, d) => (d < p.dossiersVerified ? "ok" : "todo"))}
              barLabel={`${p.dossiersVerified} of ${p.dossiersTotal} ${p.dossiersTotal === 1 ? "dossier" : "dossiers"}`}
              status={<CardCounts items={[p.claimsApproved > 0 && `${p.claimsApproved} claims`, p.views > 0 && `${p.views} ${p.views === 1 ? "view" : "views"}`]} />}
            />
          ))}
        </LibraryGrid>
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
        <p className="py-14 text-center text-body-lg text-ink-4">No products match &ldquo;{query}&rdquo;.</p>
      )}
    </section>
  );
}

/** The brand's gradient as the platform's three tints: the deepest inks the monogram. */
function productTints(gradient: string): React.CSSProperties {
  const [a = "#3a1e4d", b = "#63307a", c = "#a06bc4"] = gradient.match(/#[0-9a-f]{6}/gi) ?? [];
  return { ["--tint-a" as string]: a, ["--tint-b" as string]: b, ["--tint-c" as string]: c };
}
