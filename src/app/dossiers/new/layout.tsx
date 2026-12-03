"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/features/workspace/app-shell";
import { NoAccess, useCan } from "@/features/settings/view-as";
import { useCanAddToCatalogue } from "@/features/product-library/catalogue-adding";

/* A Brand Dossier is product source material: making one needs Manage Product & Claims Library. */
export default function NewDossierLayout({ children }: { children: ReactNode }) {
  const canAddToCatalogue = useCanAddToCatalogue();
  const router = useRouter();
  const { can } = useCan();
  /* Adding to the Product Library is Team and Enterprise only; on other plans an old link goes back to the dossiers. */
  useEffect(() => {
    if (!canAddToCatalogue) router.replace("/dossiers");
  }, [router, canAddToCatalogue]);
  if (!canAddToCatalogue) return null;
  if (!can("products")) {
    return (
      <AppShell pageTitle="Brand Dossiers">
        <NoAccess area="Creating a Brand Dossier" needs="products" instead="Existing dossiers stay open to read." />
      </AppShell>
    );
  }
  return <>{children}</>;
}
