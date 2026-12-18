"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/features/workspace/app-shell";
import { ContentLibraryScreen, type StatusFilter } from "@/features/content-library/content-library-screen";
import { RenderingNotice } from "@/features/content-library/rendering-notice";

/* `?stage=archived` (or draft) opens with that status picked: where a closed project is sent. */
const FROM_STAGE: Record<string, StatusFilter> = { draft: "Draft", review: "In review", approved: "Approved", published: "Approved", archived: "Archived" };

function ContentLibraryContent() {
  const stage = useSearchParams().get("stage");
  const initialStage = (stage && FROM_STAGE[stage]) || null;
  return (
    <AppShell pageTitle="All Content">
      <ContentLibraryScreen key={initialStage ?? "all"} initialStatus={initialStage} />
      <RenderingNotice />
    </AppShell>
  );
}

export default function ContentLibraryPage() {
  return (
    <Suspense fallback={null}>
      <ContentLibraryContent />
    </Suspense>
  );
}
