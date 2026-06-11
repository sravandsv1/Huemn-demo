/**
 * HIL (Huemn Intelligence Language) — 9 unified enterprise nodes.
 * Each façade maps to an existing engine baseType; hil_node is the runtime discriminator.
 */

export type HilNodeId =
  | "hil_agent"
  | "hil_knowledge"
  | "hil_action"
  | "hil_interaction"
  | "hil_integration"
  | "hil_logic"
  | "hil_memory"
  | "hil_deployment"
  | "hil_control";

export interface HilNodeDef {
  type: HilNodeId | "start" | "end";
  label: string;
  icon: string;
  color: string;
  category: "flow" | "hil";
  baseType: string;
  description: string;
  defaultConfig: Record<string, unknown>;
  /** Legacy fragmented node types this HIL node replaces */
  replaces: string[];
}

export const HIL_FLOW_NODES: HilNodeDef[] = [
  {
    type: "start",
    label: "Flow Start",
    icon: "▶",
    color: "#10b981",
    category: "flow",
    baseType: "start",
    description: "Entry point — session begins here.",
    defaultConfig: { message: "Welcome. Describe your goal and I will orchestrate the workflow." },
    replaces: ["start"],
  },
  {
    type: "end",
    label: "Flow End",
    icon: "⏹️",
    color: "#ef4444",
    category: "flow",
    baseType: "end",
    description: "Terminate execution and return final state.",
    defaultConfig: { final_message: "Workflow complete." },
    replaces: ["end"],
  },
];

export const HIL_CORE_NODES: HilNodeDef[] = [
  {
    type: "hil_agent",
    label: "Agent",
    icon: "🧠",
    color: "#6366f1",
    category: "hil",
    baseType: "llm",
    description:
      "Unified AI: reasoning, vision, voice, planning, extraction, classification, and decisions. Mode selects capability.",
    replaces: [
      "llm",
      "entity",
      "intent",
      "ai_vision",
      "ai_voice",
      "ai_code",
      "ai_decision",
      "ai_function",
      "premium_voice_tts",
      "ivr_call",
    ],
    defaultConfig: {
      hil_node: "hil_agent",
      agent_mode: "chat",
      system_prompt:
        "You are an enterprise AI agent. Reason step-by-step, cite sources when available, and ask for missing inputs.",
      temperature: 0.35,
      model: "gpt-4o",
      requires_llm_key: true,
    },
  },
  {
    type: "hil_knowledge",
    label: "Knowledge",
    icon: "📚",
    color: "#06b6d4",
    category: "hil",
    baseType: "ai_rag",
    description:
      "RAG, OCR, Docling ingestion, embeddings, vector search, and document intelligence — one node.",
    replaces: [
      "ai_rag",
      "ai_embedding",
      "ai_vector_search",
      "document_processor",
      "file_processor",
      "kb_sync",
    ],
    defaultConfig: {
      hil_node: "hil_knowledge",
      knowledge_mode: "rag",
      query: "{{last_user_message}}",
      max_results: 5,
      use_docling: true,
      ocr_enabled: true,
      requires_llm_key: false,
    },
  },
  {
    type: "hil_action",
    label: "Action",
    icon: "⚙️",
    color: "#8b5cf6",
    category: "hil",
    baseType: "workflow_automation",
    description:
      "Browser, desktop, terminal, and hybrid automation. Deterministic first, agentic fallback.",
    replaces: ["workflow_automation", "web_scraper", "task_scheduler", "data_analysis"],
    defaultConfig: {
      hil_node: "hil_action",
      action_mode: "hybrid",
      browser_strategy: "deterministic_then_vision",
      playwright_headless: true,
      max_agentic_steps: 12,
      requires_llm_key: false,
    },
  },
  {
    type: "hil_interaction",
    label: "Interaction",
    icon: "🤝",
    color: "#f59e0b",
    category: "hil",
    baseType: "handoff_intelligence",
    description:
      "Human approval, live transfer, co-browse, escalation, and rich UI forms.",
    replaces: [
      "handoff",
      "handoff_intelligence",
      "rich_message",
      "response",
      "message",
      "voice_translation",
      "notification",
    ],
    defaultConfig: {
      hil_node: "hil_interaction",
      interaction_mode: "handoff",
      force_handoff: false,
      handoff_message: "Connecting you to Customer Service.",
      keywords: ["human", "agent", "supervisor", "help"],
      skills: ["support"],
      requires_llm_key: false,
    },
  },
  {
    type: "hil_integration",
    label: "Integration",
    icon: "🔌",
    color: "#3b82f6",
    category: "hil",
    baseType: "api",
    description: "APIs, webhooks, CRM, ticketing, SaaS connectors, and database operations.",
    replaces: ["api", "webhook", "connector", "service", "database", "agent_delegate"],
    defaultConfig: {
      hil_node: "hil_integration",
      integration_mode: "api",
      method: "POST",
      url: "",
      auth_type: "bearer_vault",
      requires_credentials: true,
      requires_llm_key: false,
    },
  },
  {
    type: "hil_logic",
    label: "Logic",
    icon: "⚡",
    color: "#eab308",
    category: "hil",
    baseType: "condition",
    description: "Branching, loops, parallel paths, intent routing, and fallback handling.",
    replaces: ["condition", "loop", "branch", "merge", "intent"],
    defaultConfig: {
      hil_node: "hil_logic",
      logic_mode: "branch",
      conditions: [],
      requires_llm_key: false,
    },
  },
  {
    type: "hil_memory",
    label: "Memory",
    icon: "💾",
    color: "#14b8a6",
    category: "hil",
    baseType: "ai_memory",
    description: "Session memory, context variables, conversation state, and long-term recall.",
    replaces: ["ai_memory", "variable", "session_state"],
    defaultConfig: {
      hil_node: "hil_memory",
      memory_mode: "session",
      retention: "conversation",
      output_variable: "context_snapshot",
      requires_llm_key: false,
    },
  },
  {
    type: "hil_deployment",
    label: "Deployment",
    icon: "🚀",
    color: "#ec4899",
    category: "hil",
    baseType: "service",
    description: "Publish, version, export WebSDK embeds, and assign runtime tiers.",
    replaces: ["streaming", "event_trigger"],
    defaultConfig: {
      hil_node: "hil_deployment",
      deployment_mode: "publish",
      runtime_tier: "standard",
      websdk_enabled: true,
      version_tag: "1.0.0",
      requires_llm_key: false,
    },
  },
  {
    type: "hil_control",
    label: "Control",
    icon: "🎛️",
    color: "#64748b",
    category: "hil",
    baseType: "delay",
    description: "Retry, wait, timeout, cache, schedules, concurrency, and throttling.",
    replaces: ["delay", "task_scheduler", "scheduler_cluster"],
    defaultConfig: {
      hil_node: "hil_control",
      control_mode: "wait",
      delay_seconds: 1,
      retry_max_attempts: 3,
      cache_ttl_seconds: 300,
      requires_llm_key: false,
    },
  },
];

export const ALL_HIL_NODE_DEFS: HilNodeDef[] = [...HIL_FLOW_NODES, ...HIL_CORE_NODES];

/** Maps legacy palette types → HIL node (for migration hints) */
export const LEGACY_TO_HIL: Record<string, HilNodeId> = {
  llm: "hil_agent",
  entity: "hil_agent",
  intent: "hil_logic",
  ai_vision: "hil_agent",
  ai_voice: "hil_agent",
  ai_code: "hil_agent",
  ai_decision: "hil_agent",
  ai_function: "hil_agent",
  ai_rag: "hil_knowledge",
  ai_embedding: "hil_knowledge",
  ai_vector_search: "hil_knowledge",
  document_processor: "hil_knowledge",
  workflow_automation: "hil_action",
  web_scraper: "hil_action",
  handoff_intelligence: "hil_interaction",
  handoff: "hil_interaction",
  rich_message: "hil_interaction",
  api: "hil_integration",
  webhook: "hil_integration",
  connector: "hil_integration",
  database: "hil_integration",
  condition: "hil_logic",
  loop: "hil_logic",
  branch: "hil_logic",
  merge: "hil_logic",
  ai_memory: "hil_memory",
  variable: "hil_memory",
  delay: "hil_control",
};

export function getHilPalette(): HilNodeDef[] {
  return ALL_HIL_NODE_DEFS;
}

export function lookupHilNodeDef(type: string): HilNodeDef | undefined {
  return ALL_HIL_NODE_DEFS.find((n) => n.type === type);
}

export function isHilNodeType(type: string): boolean {
  const def = lookupHilNodeDef(type);
  return Boolean(def && def.category === "hil");
}

export function resolveHilNodeForCreate(type: string): {
  baseType: string;
  label: string;
  config: Record<string, unknown>;
} {
  const def = lookupHilNodeDef(type);
  if (def) {
    return {
      baseType: def.baseType,
      label: def.label,
      config: { ...def.defaultConfig },
    };
  }
  return { baseType: type, label: type, config: {} };
}

export function getEffectiveHilNodeType(
  nodeType: string,
  config?: Record<string, unknown> | null
): string {
  if (config?.hil_node && typeof config.hil_node === "string") {
    return config.hil_node;
  }
  if (lookupHilNodeDef(nodeType)) return nodeType;
  return nodeType;
}

export function isHilFlowNodeType(type: string): boolean {
  return type === "start" || type === "end";
}
