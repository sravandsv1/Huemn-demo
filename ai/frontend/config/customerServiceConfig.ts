/** Shared metadata for Customer Service & Agent Console — gov verticals, HIL, orchestrator */

export type CsVerticalKey =
  | "ca"
  | "lawyer"
  | "police"
  | "school"
  | "hil_corporate"
  | "customer_service"
  | string;

export interface VerticalMeta {
  key: string;
  label: string;
  shortLabel: string;
  icon: string;
  color: string;
  queueLabel: string;
  portalPath?: string;
}

export const CS_VERTICALS: Record<string, VerticalMeta> = {
  ca: {
    key: "ca",
    label: "Chartered Accountant",
    shortLabel: "CA",
    icon: "📊",
    color: "from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300",
    queueLabel: "CA Queue",
    portalPath: "/verticals/ca",
  },
  lawyer: {
    key: "lawyer",
    label: "Legal Counsel",
    shortLabel: "Legal",
    icon: "⚖️",
    color: "from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-300",
    queueLabel: "Legal Queue",
    portalPath: "/verticals/lawyer",
  },
  police: {
    key: "police",
    label: "Police Services",
    shortLabel: "Police",
    icon: "🚔",
    color: "from-blue-500/20 to-indigo-500/10 border-blue-500/30 text-blue-300",
    queueLabel: "Police Queue",
    portalPath: "/verticals/police",
  },
  school: {
    key: "school",
    label: "School Administration",
    shortLabel: "School",
    icon: "🏫",
    color: "from-violet-500/20 to-purple-500/10 border-violet-500/30 text-violet-300",
    queueLabel: "School Queue",
    portalPath: "/verticals/school",
  },
  hil_corporate: {
    key: "hil_corporate",
    label: "HIL Corporate",
    shortLabel: "HIL",
    icon: "🏢",
    color: "from-pink-500/20 to-rose-500/10 border-pink-500/30 text-pink-300",
    queueLabel: "HIL Queue",
    portalPath: "/hil",
  },
  customer_service: {
    key: "customer_service",
    label: "General Support",
    shortLabel: "General",
    icon: "💬",
    color: "from-slate-500/20 to-zinc-500/10 border-slate-500/30 text-slate-300",
    queueLabel: "General Queue",
  },
};

export function getVerticalMeta(vertical?: string | null): VerticalMeta {
  if (!vertical) return CS_VERTICALS.customer_service;
  const key = vertical.toLowerCase().replace(/-/g, "_");
  return CS_VERTICALS[key] || {
    key,
    label: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    shortLabel: key.slice(0, 8),
    icon: "🔗",
    color: "from-indigo-500/20 to-purple-500/10 border-indigo-500/30 text-indigo-300",
    queueLabel: `${key} Queue`,
  };
}

export const CS_QUICK_TOPICS = [
  {
    label: "Live Agent",
    icon: "🎧",
    query: "I need to speak with a live agent",
    accent: "from-emerald-500/30 to-teal-500/20",
  },
  {
    label: "CA / Tax",
    icon: "📊",
    query: "I need help from a chartered accountant about tax filing",
    accent: "from-emerald-500/30 to-green-500/20",
    vertical: "ca",
  },
  {
    label: "Legal",
    icon: "⚖️",
    query: "I need legal counsel assistance",
    accent: "from-amber-500/30 to-orange-500/20",
    vertical: "lawyer",
  },
  {
    label: "Police",
    icon: "🚔",
    query: "I need to escalate to police supervisor",
    accent: "from-blue-500/30 to-indigo-500/20",
    vertical: "police",
  },
  {
    label: "School",
    icon: "🏫",
    query: "I need to speak with a teacher or school admin",
    accent: "from-violet-500/30 to-purple-500/20",
    vertical: "school",
  },
  {
    label: "HIL Enterprise",
    icon: "🏢",
    query: "I need enterprise support from HIL corporate",
    accent: "from-pink-500/30 to-rose-500/20",
    vertical: "hil_corporate",
  },
  {
    label: "Billing",
    icon: "💳",
    query: "I have a payment or billing question",
    accent: "from-cyan-500/30 to-blue-500/20",
  },
  {
    label: "Technical",
    icon: "⚠️",
    query: "Something is not working correctly",
    accent: "from-red-500/30 to-orange-500/20",
  },
];

export const AGENT_CONSOLE_LINKS = [
  { label: "Agent Builder", href: "/agents", icon: "🤖" },
  { label: "HIL Portal", href: "/hil", icon: "🏢" },
  { label: "Gov Verticals", href: "/verticals/ca", icon: "🏛️" },
  { label: "Customer Chat", href: "/chat/customer-service?view=customer", icon: "💬" },
];

export function extractTicketVertical(customerInfo?: Record<string, unknown> | null): string | null {
  if (!customerInfo) return null;
  const v = customerInfo.vertical ?? customerInfo.gov_vertical;
  return typeof v === "string" ? v : null;
}
