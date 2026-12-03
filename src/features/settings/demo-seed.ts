/**
 * The prototype's seeded demo: Velmora (two workspaces) and Brightwave Health
 * (two client workspaces). Their sample products, characters, team voices,
 * content and analytics belong to these workspaces only, so an account made
 * at sign-up, or a workspace made later, starts empty.
 *
 * Dependency-free so any store can ask without an import cycle.
 */
export const SEEDED_WORKSPACE_IDS = [
  "ws_velmora_7f3a91",
  "ws_velmora_eu_2c81",
  "ws_brightwave_4d27",
  "ws_brightwave_corvane",
] as const;

export function isSeededWorkspace(workspaceId: string): boolean {
  return (SEEDED_WORKSPACE_IDS as readonly string[]).includes(workspaceId);
}
