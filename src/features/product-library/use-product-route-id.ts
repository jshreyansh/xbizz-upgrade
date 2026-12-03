"use client";

import { useParams, useSearchParams } from "next/navigation";
import { CREATED_PRODUCT_SLUG } from "@/features/product-library/product-path";

/** The product id a detail route is showing, whichever of the two shapes it came in by. */
export function useProductRouteId(): string {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  return id === CREATED_PRODUCT_SLUG ? (searchParams.get("product") ?? "") : id;
}
