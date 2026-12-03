"use client";

import { productPath } from "@/features/product-library/product-path";
import { useProductRouteId } from "@/features/product-library/use-product-route-id";
import { useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import { BackLink } from "@/components/patterns/back-link";
import { AppShell } from "@/features/workspace/app-shell";
// The summary screen this route used to render. Kept, not deleted: it is one
// import swap away if the master-document reader turns out to be too much
// for a six-row tab.
// import { DossierDetailScreen } from "@/features/product-library/dossier-detail-screen";
import { DossierReader } from "@/features/dossiers/dossier-reader";
import { dossierFor } from "@/features/dossiers/dossier-for";
import { useProductLibraryStore } from "@/features/product-library/product-library-store";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { DOSSIER_TYPES, type DossierTypeName } from "@/features/product-library/product-library-types";

// Client-rendered for the same reason the product detail page is: a brand
// created via "Create brand" only exists in the zustand store, so a static
// param list can't know its id at build time — this still works for it via
// client-side navigation, the same fine print as the parent page.
export default function DossierDetailClient() {
  const id = useProductRouteId();
  const { type } = useParams<{ type: string }>();
  const setNavCollapsed = useWorkspaceStore((s) => s.setNavCollapsed);

  /**
   * The rail closes itself on the way in.
   *
   * A master document is three columns of its own — the index, the section,
   * and the claims rail when a citation opens it — and 252px of navigation
   * beside them is 252px the section is not getting. It is a reading screen,
   * so it takes the width; leaving is one click on the rail, which is still
   * there as icons.
   *
   * Only on arrival, and only once: reopening it here and having it slam
   * shut again would be the screen arguing with you.
   */
  const collapsedOnArrival = useRef(false);
  useEffect(() => {
    if (collapsedOnArrival.current) return;
    collapsedOnArrival.current = true;
    setNavCollapsed(true);
  }, [setNavCollapsed]);
  const product = useProductLibraryStore((s) => s.products.find((p) => p.id === id));
  const activeType = (DOSSIER_TYPES as readonly string[]).includes(type) ? (type as DossierTypeName) : null;
  /* Each of the six types is a dossier in its own right — its own sections,
     its own claims — not a slice of one bigger document. */
  const dossier = useMemo(
    () => (product && activeType ? dossierFor(product.name, product.genericName, activeType) : null),
    [product, activeType]
  );

  if (!product || !dossier || !activeType) {
    return (
      <AppShell pageTitle="Product Library">
        <div className="page-enter flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
          <p className="text-title font-bold text-ink">Dossier Not Found</p>
          <p className="max-w-[40ch] text-body-lg text-ink-3">It may have been removed, or the link is out of date.</p>
          <BackLink href={product ? productPath(product.id) : "/product-library"}>
            {product ? `Back to ${product.name}` : "Back to Product Library"}
          </BackLink>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell pageTitle={`${activeType} Dossier, ${product.name}`}>
      <div className="page-enter space-y-6">
        <BackLink href={productPath(product.id)}>{product.name}</BackLink>
        <DossierReader dossier={dossier} />
      </div>
    </AppShell>
  );
}
