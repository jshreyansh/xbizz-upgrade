"use client";

import { useRouter } from "next/navigation";
import { stepsFor, type LibraryAsset } from "@/features/content-library/content-library-data";
import { demoScenarios } from "@/features/workspace/demo-scenarios";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { useEmailStore } from "@/features/workspace/email-store";

/**
 * The way back into a published asset.
 *
 * Opening one does not show a picture of it: it rebuilds that project's real
 * state from the brief it was made with and lands on the shared review — the
 * same screen the link in the email opens.
 *
 * A hook rather than a copy in each screen, because the Content Library is no
 * longer the only place that lists published work: a claim's Usage tab lists
 * the assets that cite it, and two shelves that open the same asset by two
 * different routes would eventually open two different things.
 */
/**
 * Loads a library asset's project into the store: its brief and settings,
 * rebuilt from the scenario, campaign or email it was made with. Shared by
 * opening it and by cloning it.
 */
export function loadLibraryAsset(asset: LibraryAsset) {
  const w = useWorkspaceStore.getState();
  const scenario = demoScenarios.find((s) => s.id === asset.scenarioId);
  if (scenario) {
    w.setBrief(scenario.inputs.brief);
    w.setAudience(scenario.inputs.audience);
    w.setMarket(scenario.inputs.market);
    w.setIntendedUse(scenario.inputs.intendedUse);
    w.setSelectedSourceIds(scenario.inputs.selectedSourceIds);
    w.setDemoScenarioId(scenario.id);
  }
  /* An ad campaign is rebuilt from its own settings: the placements make the ads. */
  if (asset.ad) {
    w.setAudience(asset.ad.audience);
    w.setAdKind(asset.ad.kind);
    w.setAdType(asset.ad.type);
    w.setAdPlacements(asset.ad.placements);
    w.setAdFormats(asset.ad.formats ?? {});
    w.setAdSubject(asset.ad.subject);
    w.setAdCampaign(null);
  }
  /* An email is rebuilt from who it is for, who sends it and why, on its brand's dossier. */
  if (asset.email) {
    const { dossierId, ...about } = asset.email;
    w.setSourcePayload({ dossierId });
    useEmailStore.getState().start({ ...about, startPiece: null, attached: [], media: [] });
  }
  w.setProjectName(asset.title);
  w.setAssetType(asset.kind);
  w.setLibraryAssetId(asset.id);
  /* Opening something is not cloning it. */
  w.setClonedFrom(null);
}

export function useOpenPublishedAsset(): (asset: LibraryAsset) => void {
  const router = useRouter();

  return (asset: LibraryAsset) => {
    loadLibraryAsset(asset);
    const w = useWorkspaceStore.getState();
    /* A draft still being made opens where it stopped: the brief, the plan
       steps, or the editor. A finished draft opens in its editor; anything in
       review, approved or archived on its shared review. */
    const step = asset.step ? stepsFor(asset.kind)[asset.step - 1] : undefined;
    if (asset.status === "Draft") {
      w.setStudioEntry("create");
      if (step === "Brief") {
        w.setView("create");
        w.setVideoSubStage("source-select");
      } else if (step && !/editor|review/i.test(step)) {
        w.setBriefFromScenario(true);
        w.setPlanPhase("plan");
        w.setView("directions");
        w.setVideoSubStage("directions");
      } else {
        w.setVideoSubStage("studio");
        w.setView("studio");
      }
    } else {
      w.setStudioEntry("review");
      w.setVideoSubStage("studio");
      w.setView("studio");
    }
    router.push("/create");
  };
}
