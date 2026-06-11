/**
 * Single source of truth for platform tools, connectors, and navigation.
 * Import from here instead of duplicating arrays in components.
 */

import { TOOLS } from "./tools";

export interface PlatformConnector {
  value: string;
  label: string;
  icon: string;
  description: string;
}

export interface PlatformToolNav {
  id: string;
  toolId?: string;
  name: string;
  icon: string;
  path: string;
  category: "core" | "operations" | "platform" | "analytics";
  description?: string;
}

export const PLATFORM_CONNECTORS: PlatformConnector[] = [
  { value: "jira", label: "Jira", icon: "🔧", description: "Atlassian Jira issue tracking" },
  { value: "zendesk", label: "Zendesk", icon: "🎫", description: "Zendesk customer support" },
  { value: "salesforce", label: "Salesforce", icon: "☁️", description: "Salesforce CRM and cases" },
  { value: "servicenow", label: "ServiceNow", icon: "⚙️", description: "ServiceNow ITSM" },
  { value: "slack", label: "Slack", icon: "💬", description: "Slack workspace" },
  { value: "microsoft_teams", label: "Microsoft Teams", icon: "👥", description: "Teams collaboration" },
  { value: "github", label: "GitHub", icon: "🐙", description: "GitHub issues and PRs" },
  { value: "gitlab", label: "GitLab", icon: "🦊", description: "GitLab issues and MRs" },
  { value: "linear", label: "Linear", icon: "📊", description: "Linear issue tracking" },
  { value: "asana", label: "Asana", icon: "✅", description: "Asana projects" },
  { value: "monday", label: "Monday.com", icon: "📅", description: "Monday work management" },
  { value: "trello", label: "Trello", icon: "📋", description: "Trello boards" },
  { value: "notion", label: "Notion", icon: "📝", description: "Notion workspace" },
  { value: "clickup", label: "ClickUp", icon: "🚀", description: "ClickUp productivity" },
  { value: "freshdesk", label: "Freshdesk", icon: "🌿", description: "Freshdesk support" },
  { value: "intercom", label: "Intercom", icon: "💬", description: "Intercom messaging" },
  { value: "hubspot", label: "HubSpot", icon: "🎯", description: "HubSpot CRM" },
  { value: "pipedrive", label: "Pipedrive", icon: "📈", description: "Pipedrive sales CRM" },
  { value: "airtable", label: "Airtable", icon: "📊", description: "Airtable databases" },
  { value: "linkedin", label: "LinkedIn", icon: "💼", description: "LinkedIn recruiting" },
  { value: "greenhouse", label: "Greenhouse", icon: "🌱", description: "Greenhouse ATS" },
];

/** Connectors recommended per tool (API tool id keys) */
export const TOOL_CONNECTOR_MAP: Record<string, string[]> = {
  [TOOLS.CUSTOMER_SERVICE]: [
    "zendesk", "freshdesk", "intercom", "servicenow", "hubspot",
    "salesforce", "pipedrive", "jira", "linear", "github", "gitlab",
    "asana", "monday", "trello", "clickup",
  ],
  [TOOLS.KNOWLEDGE_AI]: [
    "zendesk", "jira", "salesforce", "servicenow", "freshdesk",
    "intercom", "github", "gitlab", "notion",
  ],
  [TOOLS.HR_SERVICES]: ["linkedin", "greenhouse", "asana", "monday", "notion"],
  [TOOLS.STATUS_UPDATER]: ["slack", "microsoft_teams", "notion"],
  [TOOLS.TICKET_ASSIGNER]: [
    "jira", "servicenow", "zendesk", "linear", "github", "gitlab", "asana", "monday", "trello", "clickup",
  ],
  [TOOLS.TICKET_SOLVER]: [
    "jira", "servicenow", "zendesk", "linear", "github", "gitlab", "asana", "monday", "trello", "clickup",
  ],
  [TOOLS.ANALYTICS_DASHBOARD]: ["zendesk", "jira", "salesforce", "hubspot"],
  agent_builder: ["jira", "zendesk", "salesforce", "servicenow", "slack", "github", "hubspot"],
  crm: ["salesforce", "hubspot", "pipedrive", "zendesk"],
  voice_studio: ["slack", "microsoft_teams", "zendesk"],
};

export const TOOL_DISPLAY_NAMES: Record<string, string> = {
  [TOOLS.CUSTOMER_SERVICE]: "Customer Service & Agent Console",
  [TOOLS.KNOWLEDGE_AI]: "Knowledge AI",
  [TOOLS.HR_SERVICES]: "HR Services",
  [TOOLS.STATUS_UPDATER]: "Status Updater",
  [TOOLS.TICKET_ASSIGNER]: "Ticket Assigner",
  [TOOLS.TICKET_SOLVER]: "Ticket Solver",
  [TOOLS.ANALYTICS_DASHBOARD]: "Analytics Dashboard",
  agent_builder: "Agent Builder",
  crm: "CRM",
  voice_studio: "Voice Studio",
  hil_corporate: "HIL Corporate",
  gov_platform: "Gov Verticals",
};

/** Navigation entries for ToolSwitcher and Knowledge AI */
export const PLATFORM_TOOLS_NAV: PlatformToolNav[] = [
  { id: "agent-builder", toolId: "agent_builder", name: "Agent Builder", icon: "🤖", path: "/agents", category: "core", description: "Visual flows, gov verticals, HIL corporate" },
  { id: "hil", name: "HIL Corporate", icon: "🏢", path: "/hil", category: "platform", description: "Enterprise HIL platform portal" },
  { id: "gov-verticals", name: "Gov Verticals", icon: "🏛️", path: "/verticals/ca", category: "platform", description: "CA, Legal, Police, School" },
  { id: "customer-service", toolId: TOOLS.CUSTOMER_SERVICE, name: "Customer Service Hub", icon: "🎧", path: "/chat/customer-service", category: "operations", description: "Live handoffs and agent console" },
  { id: "agent-console", name: "Agent Console", icon: "🎛️", path: "/customer-service/agent-console", category: "operations" },
  { id: "knowledge-ai", toolId: TOOLS.KNOWLEDGE_AI, name: "Knowledge AI", icon: "🧠", path: "/chat/knowledge-ai", category: "core", description: "RAG search across docs and tickets" },
  { id: "crm", toolId: "crm", name: "CRM", icon: "📇", path: "/crm", category: "core" },
  { id: "hr-services", toolId: TOOLS.HR_SERVICES, name: "HR Services", icon: "👥", path: "/chat/hr-services", category: "operations" },
  { id: "ticket-assigner", toolId: TOOLS.TICKET_ASSIGNER, name: "Ticket Assigner", icon: "📋", path: "/chat/ticket-assigner", category: "operations" },
  { id: "ticket-solver", toolId: TOOLS.TICKET_SOLVER, name: "Ticket Solver", icon: "✅", path: "/chat/ticket-solver", category: "operations" },
  { id: "status-updater", toolId: TOOLS.STATUS_UPDATER, name: "Status Updater", icon: "📢", path: "/chat/status-updater", category: "operations" },
  { id: "analytics-dashboard", toolId: TOOLS.ANALYTICS_DASHBOARD, name: "Analytics Dashboard", icon: "📊", path: "/chat/analytics-dashboard", category: "analytics" },
  { id: "voice", toolId: "voice_studio", name: "Voice Studio", icon: "🎙️", path: "/voice", category: "core" },
  { id: "settings", name: "Settings", icon: "⚙️", path: "/settings", category: "core", description: "API keys and connector configuration" },
];

export const KNOWLEDGE_QUICK_PROMPTS = [
  { label: "Gov CA filing SOP", query: "What is the SOP for CA tax filing handoffs?" },
  { label: "School attendance policy", query: "Summarize school attendance and teacher handoff policy" },
  { label: "HIL integration guide", query: "How does HIL corporate integrate with Customer Service?" },
  { label: "Live agent escalation", query: "When should Knowledge AI route to Customer Service?" },
  { label: "HR onboarding docs", query: "Find HR onboarding documentation" },
  { label: "Agent Builder handoff", query: "How do handoff nodes connect to the agent console?" },
];

export const PLATFORM_PRODUCTS = [
  { slug: "agent-builder", title: "Agent Builder", desc: "Visual agent flows with gov verticals, HIL corporate, and parent/child orchestration." },
  { slug: "customer-service", title: "Customer Service & Agent Console", desc: "Unified hub for CA, Legal, Police, School, and HIL handoffs with live queues and tickets." },
  { slug: "knowledge-ai", title: "Knowledge AI", desc: "RAG-powered search across documents, tickets, and crawled sources with smart CS routing." },
  { slug: "crm", title: "CRM", desc: "Customer relationship management integrated with agents and support." },
  { slug: "hr-services", title: "HR Services", desc: "Hiring, onboarding, policies, and employee lifecycle support." },
  { slug: "ticket-assigner", title: "Ticket Assigner", desc: "Smart routing and assignment of tickets to the best available agent." },
  { slug: "ticket-solver", title: "Ticket Solver", desc: "Agent inbox for resolving assigned and handoff tickets." },
  { slug: "status-updater", title: "Status Updater", desc: "Team availability and automated status broadcasts." },
  { slug: "analytics-dashboard", title: "Analytics Dashboard", desc: "Performance metrics across agents, tickets, and tools." },
  { slug: "voice", title: "Voice Studio", desc: "IVR, Twilio voice, and telephony for live agent bridging." },
  { slug: "hil", title: "HIL Corporate", desc: "Enterprise human-in-the-loop platform with unified node types." },
  { slug: "gov-verticals", title: "Gov Verticals", desc: "Regulated use cases: CA, Legal, Police, and School." },
];

/** Maps home-page slugs to backend subscription tool ids */
export const TOOL_SLUG_TO_ID: Record<string, string> = {
  "agent-builder": "agent_builder",
  "customer-service": "customer_service",
  "crm": "crm",
  "ticket-assigner": "ticket_assigner",
  "ticket-solver": "ticket_solver",
  "status-updater": "status_updater",
  "hr-services": "hr_services",
  "knowledge-ai": "knowledge_ai",
  "analytics-dashboard": "analytics_dashboard",
  "voice": "voice_studio",
};

export interface HomePlatformTool {
  slug: string;
  title: string;
  desc: string;
  toolId?: string;
  isSettings?: boolean;
  /** When set, launch navigates here instead of /chat/{slug} */
  directPath?: string;
}

/** Full catalog shown on the home page "Explore Our Tools" grid */
export const HOME_PLATFORM_TOOLS: HomePlatformTool[] = [
  {
    slug: "agent-builder",
    title: "Agent Builder",
    desc: "Build AI agents with visual flows — includes HIL Corporate nodes, Gov verticals (CA, Legal, Police, School), LLM integration, and API connections.",
    toolId: "agent_builder",
    directPath: "/agents",
  },
  {
    slug: "customer-service",
    title: "Customer Service & Agent Console",
    desc: "Unified platform for customer support and agent ticket resolution. Handles L1 analysis, auto-assignment, and ticket solving.",
    toolId: "customer_service",
  },
  {
    slug: "knowledge-ai",
    title: "Knowledge AI",
    desc: "Search and surface SOPs, documents, and internal knowledge effectively.",
    toolId: "knowledge_ai",
  },
  {
    slug: "crm",
    title: "CRM",
    desc: "Manage contacts, deals, pipeline stages, and AI-powered sales insights.",
    toolId: "crm",
    directPath: "/crm",
  },
  {
    slug: "hr-services",
    title: "HR Services",
    desc: "Employee lifecycle support: hiring, onboarding, policies, and HR queries.",
    toolId: "hr_services",
  },
  {
    slug: "ticket-assigner",
    title: "Ticket Assigner",
    desc: "Smart routing and assignment of tickets to the best available agent.",
    toolId: "ticket_assigner",
  },
  {
    slug: "ticket-solver",
    title: "Ticket Solver",
    desc: "Agent inbox for resolving assigned and handoff tickets.",
    toolId: "ticket_solver",
  },
  {
    slug: "status-updater",
    title: "Status Updater",
    desc: "Automated status updates and team availability tracking.",
    toolId: "status_updater",
  },
  {
    slug: "analytics-dashboard",
    title: "Analytics Dashboard",
    desc: "Track performance, ticket solving rate, SLA metrics, team workload, and comprehensive analytics.",
    toolId: "analytics_dashboard",
  },
  {
    slug: "voice",
    title: "Voice Studio",
    desc: "Manage AI voices, clone custom voices, and configure speech settings.",
    toolId: "voice_studio",
    directPath: "/voice",
  },
  {
    slug: "settings",
    title: "Settings & Configuration",
    desc: "Configure API keys, LLM providers, and integrations. Manage all your settings securely from one place.",
    isSettings: true,
    directPath: "/settings",
  },
];

export function getConnectorsForTool(toolId?: string): PlatformConnector[] {
  if (!toolId) return PLATFORM_CONNECTORS;
  const keys = TOOL_CONNECTOR_MAP[toolId] || [];
  if (keys.length === 0) return [];
  return PLATFORM_CONNECTORS.filter((c) => keys.includes(c.value));
}

export function getConnectorLabelsForTool(toolId: string): { key: string; label: string }[] {
  return getConnectorsForTool(toolId).map((c) => ({ key: c.value, label: c.label }));
}
