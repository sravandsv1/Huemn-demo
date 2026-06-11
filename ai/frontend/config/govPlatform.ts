import { getVerticalPalette, VerticalNodeDef } from "./verticalNodes";

export type NodeProfile = "full" | "gov_minimal" | "hil_corporate";
export type GovVertical = "ca" | "lawyer" | "police" | "school";

export const GOV_MINIMAL_NODE_TYPES: string[] = [
  "start",
  "intent",
  "llm",
  "rich_message",
  "document_processor",
  "ai_rag",
  "entity",
  "condition",
  "database",
  "handoff_intelligence",
  "response",
  "notification",
  "end",
];

/** Nodes used in gov flows but not in the default builder palette */
export const GOV_EXTRA_NODE_DEFS = [
  {
    type: "rich_message",
    label: "Form / Rich UI",
    icon: "📋",
    color: "#14b8a6",
    category: "communication",
    description: "Collect structured data via forms, cards, or buttons in the conversation.",
  },
  {
    type: "handoff_intelligence",
    label: "Live Agent Handoff",
    icon: "🧑‍💼",
    color: "#f59e0b",
    category: "communication",
    description: "Escalate to a live human agent based on intent, sentiment, or keywords.",
  },
];

export const GOV_VERTICALS: {
  id: GovVertical;
  label: string;
  description: string;
  icon: string;
  templateId: string;
  portalPath: string;
}[] = [
  {
    id: "ca",
    label: "CA & Tax",
    description: "GST, ITR intake, document upload, and CA approval workflows",
    icon: "📊",
    templateId: "gov_ca_intake",
    portalPath: "/verticals/ca",
  },
  {
    id: "lawyer",
    label: "Legal Services",
    description: "Lawyer intake, case filing, and evidence collection",
    icon: "⚖️",
    templateId: "gov_lawyer_intake",
    portalPath: "/verticals/lawyer",
  },
  {
    id: "police",
    label: "Police Lookup",
    description: "Authorized record lookup and incident documentation",
    icon: "🚔",
    templateId: "gov_police_lookup",
    portalPath: "/verticals/police",
  },
  {
    id: "school",
    label: "School Portal",
    description: "Learning, Q&A, exams, attendance, and results",
    icon: "🎓",
    templateId: "gov_school_portal",
    portalPath: "/verticals/school",
  },
];

export function getAgentNodeProfile(settings?: Record<string, unknown> | null): NodeProfile {
  const profile = settings?.node_profile;
  if (profile === "hil_corporate" || settings?.hil_platform) return "hil_corporate";
  return profile === "gov_minimal" ? "gov_minimal" : "full";
}

export function getAgentGovVertical(settings?: Record<string, unknown> | null): GovVertical | null {
  const vertical = settings?.gov_vertical;
  if (vertical === "ca" || vertical === "lawyer" || vertical === "police" || vertical === "school") {
    return vertical;
  }
  return null;
}

export function getVisibleNodeTypes<T extends { type: string }>(
  allNodes: T[],
  profile: NodeProfile,
  vertical?: GovVertical | null
): T[] | VerticalNodeDef[] {
  if (vertical) {
    return getVerticalPalette(vertical);
  }
  if (profile !== "gov_minimal") {
    return allNodes;
  }
  const allowed = new Set(GOV_MINIMAL_NODE_TYPES);
  const base = allNodes.filter((n) => allowed.has(n.type));
  const existing = new Set(base.map((n) => n.type));
  const extras = GOV_EXTRA_NODE_DEFS.filter((n) => allowed.has(n.type) && !existing.has(n.type));
  return [...base, ...extras] as T[];
}

export function getGovVerticalMeta(vertical: GovVertical | null) {
  if (!vertical) return null;
  return GOV_VERTICALS.find((v) => v.id === vertical) ?? null;
}
