export type ToolType =
  | "customer_service"
  | "knowledge_ai"
  | "hr_services"
  | "ticket_assigner"
  | "status_updater"
  | "ticket_solver"
  | "analytics_dashboard";

export const TOOLS = {
  CUSTOMER_SERVICE: "customer_service",
  KNOWLEDGE_AI: "knowledge_ai",
  HR_SERVICES: "hr_services",
  TICKET_ASSIGNER: "ticket_assigner",
  STATUS_UPDATER: "status_updater",
  TICKET_SOLVER: "ticket_solver",
  ANALYTICS_DASHBOARD: "analytics_dashboard",
} as const;

export const TOOLS_LIST: { id: ToolType; label: string; description: string }[] = [
  {
    id: TOOLS.CUSTOMER_SERVICE,
    label: "Customer Service & Agent Console",
    description:
      "Unified hub for CA, Legal, Police, School, and HIL handoffs — live queues, ticket inbox, voice, and knowledge.",
  },
  {
    id: TOOLS.KNOWLEDGE_AI,
    label: "Knowledge AI",
    description:
      "RAG search across documents, tickets, and crawled sources. Routes to Customer Service when escalation is needed.",
  },
  {
    id: TOOLS.HR_SERVICES,
    label: "HR Services",
    description: "Employee lifecycle support, hiring, onboarding, and policy management.",
  },
  {
    id: TOOLS.TICKET_ASSIGNER,
    label: "Ticket Assigner",
    description: "Smart routing and assignment of tickets to the best available agent.",
  },
  {
    id: TOOLS.TICKET_SOLVER,
    label: "Ticket Solver",
    description: "Agent inbox for resolving assigned and handoff tickets.",
  },
  {
    id: TOOLS.STATUS_UPDATER,
    label: "Status Updater",
    description: "Automated status updates and availability tracking.",
  },
  {
    id: TOOLS.ANALYTICS_DASHBOARD,
    label: "Analytics Dashboard",
    description: "Insights across agents, tickets, verticals, and tool usage.",
  },
];
