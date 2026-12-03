import { useIsTeamPlan } from "@/features/settings/settings-store";

/**
 * Whether this workspace can add to the Product Library or the Disease Library.
 *
 * Team and Enterprise only (decided with the user 2026-12-03). Individual
 * plans (Free, Starter, Pro, Max) work from the sample products and diseases
 * every account starts with. It covers Create a Brand, New Brand Dossier,
 * Add a New Brand in the studio pickers, New Disease, and new versions of a
 * disease dossier. Each entry point also needs Manage Product Library.
 */
export function useCanAddToCatalogue(): boolean {
  return useIsTeamPlan();
}
