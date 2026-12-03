import { PRODUCTS } from "@/features/product-library/mock-products";

/**
 * Where a product's pages live.
 *
 * The app is a static export, so /product-library/[id] only has pages for the
 * seeded catalogue. A product someone creates this session has no page of its
 * own, so it opens through one pre-rendered stand-in, `created`, with its id in
 * the query, the same shape the Therapy Library uses for diseases. Seeded
 * products keep their own URLs.
 */
export const CREATED_PRODUCT_SLUG = "created";

const SEEDED = new Set(PRODUCTS.map((p) => p.id));

export function productPath(id: string, dossierType?: string): string {
  const seeded = SEEDED.has(id);
  const base = `/product-library/${seeded ? id : CREATED_PRODUCT_SLUG}`;
  const path = dossierType ? `${base}/dossier/${dossierType}` : base;
  return seeded ? path : `${path}?product=${encodeURIComponent(id)}`;
}
