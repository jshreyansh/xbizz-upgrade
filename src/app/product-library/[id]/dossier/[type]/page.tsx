import { Suspense } from "react";
import { PRODUCTS } from "@/features/product-library/mock-products";
import { CREATED_PRODUCT_SLUG } from "@/features/product-library/product-path";
import { DOSSIER_TYPES } from "@/features/product-library/product-library-types";
import DossierDetailClient from "./dossier-detail-client";

/**
 * A static export has to know its dynamic paths at build time — same as
 * the product detail page one level up, and for the same reason: enumerate
 * every seeded product against every dossier type. Brands created this
 * session go through the `created` stand-in, with their id in the query.
 */
export function generateStaticParams() {
  return [...PRODUCTS.map((p) => p.id), CREATED_PRODUCT_SLUG].flatMap((id) => DOSSIER_TYPES.map((type) => ({ id, type })));
}

export default function DossierDetailPage() {
  // The client reads ?product= (useSearchParams), which a static export must render inside Suspense.
  return (
    <Suspense>
      <DossierDetailClient />
    </Suspense>
  );
}
