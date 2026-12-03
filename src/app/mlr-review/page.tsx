"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/features/workspace/app-shell";
import { MlrReviewScreen } from "@/features/review/mlr-review-screen";
import { useIsTeamPlan } from "@/features/settings/settings-store";

export default function MlrReviewPage() {
  /* Team review is a Team and Enterprise feature; individual plans go Home. */
  const teamPlan = useIsTeamPlan();
  const router = useRouter();
  useEffect(() => {
    if (!teamPlan) router.replace("/");
  }, [teamPlan, router]);
  if (!teamPlan) return null;
  return (
    <AppShell pageTitle="MLR Review">
      <MlrReviewScreen />
    </AppShell>
  );
}
