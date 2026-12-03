"use client";

import { Suspense, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/features/workspace/app-shell";
import { TherapyDiseaseScreen } from "@/features/therapy-library/therapy-disease-screen";
import { useTherapyLibraryStore } from "@/features/therapy-library/therapy-library-store";

/*
 * A disease opens inside its therapy area's route (?disease=), so one made
 * this session needs no page of its own in the static build. The Disease
 * Library has no therapy-area pages, so the route alone goes back to the list.
 */
function Disease() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const diseaseId = params.get("disease");
  const disease = useTherapyLibraryStore((s) => s.dossiers.find((d) => d.id === diseaseId));
  useEffect(() => {
    if (!diseaseId) router.replace("/therapy-library");
  }, [diseaseId, router]);
  if (!diseaseId) return null;
  return (
    <AppShell pageTitle={disease?.disease ?? "Disease Library"}>
      <TherapyDiseaseScreen key={diseaseId} areaId={id} dossierId={diseaseId} initialTab={params.get("tab") ?? undefined} />
    </AppShell>
  );
}

export default function TherapyAreaClient() {
  return (
    <Suspense>
      <Disease />
    </Suspense>
  );
}
