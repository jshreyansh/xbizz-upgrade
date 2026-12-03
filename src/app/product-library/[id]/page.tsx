import { PRODUCTS } from "@/features/product-library/mock-products";
import { CREATED_PRODUCT_SLUG } from "@/features/product-library/product-path";
import ProductDetailClient from "./product-detail-client";

/**
 * A static export has to know its dynamic paths at build time, so the seeded
 * catalogue is enumerated here. Brands created in-session live only in the
 * zustand store, so they share one stand-in page, `created`, and carry their
 * id in the query (see productPath).
 *
 * This file is a server component purely so it can export this; the screen
 * itself stays a client component, for the reason its own comment gives.
 */
export function generateStaticParams() {
  return [...PRODUCTS.map((product) => ({ id: product.id })), { id: CREATED_PRODUCT_SLUG }];
}

export default function ProductDetailPage() {
  return <ProductDetailClient />;
}
