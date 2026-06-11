import { getHilPalette, HilNodeDef } from "./hilNodes";

export type NodeProfile = "full" | "gov_minimal" | "hil_corporate";

export const HIL_PLATFORM = {
  id: "hil",
  label: "HIL Corporate",
  description:
    "Huemn Intelligence Language — describe intent with a prompt; the platform builds a 9-node enterprise flow. Add API keys after design.",
  icon: "✦",
  templateId: "hil_corporate_starter",
  portalPath: "/hil",
} as const;

export function isHilCorporateAgent(settings?: Record<string, unknown> | null): boolean {
  if (!settings) return false;
  return (
    settings.node_profile === "hil_corporate" ||
    settings.hil_platform === true
  );
}

export function getAgentNodeProfile(settings?: Record<string, unknown> | null): NodeProfile {
  if (isHilCorporateAgent(settings)) return "hil_corporate";
  if (settings?.node_profile === "gov_minimal") return "gov_minimal";
  return "full";
}

export function getHilAgentSettings(): Record<string, unknown> {
  return {
    node_profile: "hil_corporate",
    hil_platform: true,
    hil_version: "1.0",
  };
}

export function getVisibleHilNodeTypes<T extends { type: string }>(
  allNodes: T[],
  profile: NodeProfile
): T[] | HilNodeDef[] {
  if (profile === "hil_corporate") {
    return getHilPalette();
  }
  return allNodes;
}
