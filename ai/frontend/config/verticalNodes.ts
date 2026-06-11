import { GovVertical } from "./govPlatform";

export type VerticalNodeCategory = "flow" | "vertical";

export interface VerticalNodeDef {
  type: string;
  label: string;
  icon: string;
  color: string;
  category: VerticalNodeCategory;
  vertical: GovVertical | "all";
  baseType: string;
  description: string;
  defaultConfig: Record<string, unknown>;
}

const FLOW_NODES: VerticalNodeDef[] = [
  {
    type: "start",
    label: "Flow Start",
    icon: "▶",
    color: "#10b981",
    category: "flow",
    vertical: "all",
    baseType: "start",
    description: "Entry point — session begins here.",
    defaultConfig: { message: "Welcome. How can I help you?" },
  },
  {
    type: "end",
    label: "Flow End",
    icon: "⏹️",
    color: "#ef4444",
    category: "flow",
    vertical: "all",
    baseType: "end",
    description: "Terminate the flow and close the session.",
    defaultConfig: { final_message: "Thank you. Session complete." },
  },
  {
    type: "condition",
    label: "Branch Logic",
    icon: "⚡",
    color: "#f59e0b",
    category: "flow",
    vertical: "all",
    baseType: "condition",
    description: "Route the flow based on form completion, approval status, or intent.",
    defaultConfig: { conditions: [], default_node: null },
  },
];

const CA_NODES: VerticalNodeDef[] = [
  {
    type: "ca_service_router",
    label: "CA Service Router",
    icon: "📊",
    color: "#3b82f6",
    category: "vertical",
    vertical: "ca",
    baseType: "intent",
    description: "Route clients to GST filing, ITR, refund, audit, or document upload paths.",
    defaultConfig: {
      vertical_node: "ca_service_router",
      intents: ["gst_filing", "itr_filing", "refund_claim", "tax_audit", "document_upload", "speak_to_ca"],
      confidence_threshold: 0.65,
    },
  },
  {
    type: "ca_tax_knowledge",
    label: "Tax Circulars (RAG)",
    icon: "📚",
    color: "#06b6d4",
    category: "vertical",
    vertical: "ca",
    baseType: "ai_rag",
    description: "Search GST circulars, ITR rules, and firm compliance memos.",
    defaultConfig: {
      vertical_node: "ca_tax_knowledge",
      query: "{{last_user_message}}",
      max_results: 5,
      scope: "tax_circulars",
    },
  },
  {
    type: "ca_tax_advisor",
    label: "CA Tax Advisor (AI)",
    icon: "🧠",
    color: "#6366f1",
    category: "vertical",
    vertical: "ca",
    baseType: "llm",
    description: "Answer tax questions using firm knowledge base and compliance rules.",
    defaultConfig: {
      vertical_node: "ca_tax_advisor",
      system_prompt: "You are a CA assistant. Explain GST, ITR, and compliance clearly. Never invent filing deadlines.",
      use_rag: true,
      rag_scope: "tax_circulars",
      temperature: 0.3,
    },
  },
  {
    type: "ca_tax_intake_form",
    label: "Tax Intake Form",
    icon: "📋",
    color: "#14b8a6",
    category: "vertical",
    vertical: "ca",
    baseType: "rich_message",
    description: "Collect PAN, GSTIN, filing period, and client details via a customizable form.",
    defaultConfig: {
      vertical_node: "ca_tax_intake_form",
      template_type: "form",
      title: "Tax Filing Intake",
      fields: [
        { id: "full_name", label: "Client Name", type: "text", required: true },
        { id: "pan", label: "PAN", type: "text", required: true },
        { id: "gstin", label: "GSTIN (if applicable)", type: "text" },
        { id: "filing_type", label: "Filing Type", type: "select", options: ["GST", "ITR", "Both"] },
        { id: "period", label: "Period / FY", type: "text", required: true },
        { id: "notes", label: "Additional Notes", type: "textarea" },
      ],
    },
  },
  {
    type: "ca_document_vault",
    label: "Document Vault",
    icon: "📄",
    color: "#8b5cf6",
    category: "vertical",
    vertical: "ca",
    baseType: "document_processor",
    description: "Upload invoices, bank statements, Form 16, and supporting documents.",
    defaultConfig: {
      vertical_node: "ca_document_vault",
      accept: "pdf,image,xlsx",
      max_files: 20,
      ocr_enabled: true,
      link_to_case: true,
    },
  },
  {
    type: "ca_approval_gate",
    label: "CA Approval Gate",
    icon: "✅",
    color: "#22c55e",
    category: "vertical",
    vertical: "ca",
    baseType: "database",
    description: "Hold filing until CA reviews and approves (intake → review → approved).",
    defaultConfig: {
      vertical_node: "ca_approval_gate",
      action: "create_gov_case",
      status: "intake",
      status_flow: ["intake", "review", "approved", "filed"],
      require_role: "ca",
    },
  },
  {
    type: "ca_live_handoff",
    label: "Live CA Handoff",
    icon: "🧑‍💼",
    color: "#f59e0b",
    category: "vertical",
    vertical: "ca",
    baseType: "handoff_intelligence",
    description: "Escalate to a live CA for complex matters or client request.",
    defaultConfig: {
      vertical_node: "ca_live_handoff",
      force_handoff: true,
      keywords: ["speak to ca", "human", "urgent", "complex"],
      skills: ["chartered_accountant"],
      priority: "high",
      handoff_message: "Connecting you to a live CA via Customer Service.",
    },
  },
  {
    type: "ca_client_notify",
    label: "Client Notification",
    icon: "🔔",
    color: "#ec4899",
    category: "vertical",
    vertical: "ca",
    baseType: "notification",
    description: "Email/SMS client on approval, rejection, or filing completion.",
    defaultConfig: {
      vertical_node: "ca_client_notify",
      channels: ["email", "sms"],
      templates: { approved: "Your filing has been approved.", filed: "Your return has been filed." },
    },
  },
];

const LAWYER_NODES: VerticalNodeDef[] = [
  {
    type: "legal_practice_router",
    label: "Practice Area Router",
    icon: "⚖️",
    color: "#3b82f6",
    category: "vertical",
    vertical: "lawyer",
    baseType: "intent",
    description: "Route to criminal, civil, family, corporate, or property practice areas.",
    defaultConfig: {
      vertical_node: "legal_practice_router",
      intents: ["criminal", "civil", "family", "corporate", "property", "other"],
    },
  },
  {
    type: "legal_intake_ai",
    label: "Legal Intake AI",
    icon: "🧠",
    color: "#6366f1",
    category: "vertical",
    vertical: "lawyer",
    baseType: "llm",
    description: "Gather matter facts. Does not provide legal advice — intake only.",
    defaultConfig: {
      vertical_node: "legal_intake_ai",
      system_prompt: "Legal intake assistant. Collect facts, parties, jurisdiction, timeline. Do not give legal advice.",
      temperature: 0.2,
    },
  },
  {
    type: "legal_matter_form",
    label: "Matter Intake Form",
    icon: "📋",
    color: "#14b8a6",
    category: "vertical",
    vertical: "lawyer",
    baseType: "rich_message",
    description: "Structured matter details: parties, court, relief sought, urgency.",
    defaultConfig: {
      vertical_node: "legal_matter_form",
      template_type: "form",
      title: "Legal Matter Intake",
      fields: [
        { id: "client_name", label: "Client Name", type: "text", required: true },
        { id: "opposing_party", label: "Opposing Party", type: "text" },
        { id: "jurisdiction", label: "Jurisdiction", type: "text", required: true },
        { id: "matter_summary", label: "Matter Summary", type: "textarea", required: true },
        { id: "urgency", label: "Urgency", type: "select", options: ["Low", "Medium", "High", "Emergency"] },
      ],
    },
  },
  {
    type: "legal_evidence_collector",
    label: "Evidence Collector",
    icon: "📎",
    color: "#8b5cf6",
    category: "vertical",
    vertical: "lawyer",
    baseType: "document_processor",
    description: "Collect photos, videos, PDFs, and contracts as case evidence.",
    defaultConfig: {
      vertical_node: "legal_evidence_collector",
      accept: "pdf,image,video",
      max_files: 30,
      chain_of_custody: true,
      link_to_case: true,
    },
  },
  {
    type: "legal_research_kb",
    label: "Legal Research (RAG)",
    icon: "🔍",
    color: "#06b6d4",
    category: "vertical",
    vertical: "lawyer",
    baseType: "ai_rag",
    description: "Search firm precedents, statutes, and internal memos.",
    defaultConfig: {
      vertical_node: "legal_research_kb",
      scope: "legal_kb",
      max_results: 5,
      cite_sources: true,
    },
  },
  {
    type: "legal_conflict_check",
    label: "Conflict Check",
    icon: "🔒",
    color: "#f59e0b",
    category: "vertical",
    vertical: "lawyer",
    baseType: "condition",
    description: "Check for conflicts of interest before accepting matter.",
    defaultConfig: {
      vertical_node: "legal_conflict_check",
      check_field: "opposing_party",
      action_on_conflict: "block_and_notify",
    },
  },
  {
    type: "legal_counsel_handoff",
    label: "Counsel Handoff",
    icon: "🧑‍⚖️",
    color: "#f97316",
    category: "vertical",
    vertical: "lawyer",
    baseType: "handoff_intelligence",
    description: "Escalate to assigned lawyer with matter context.",
    defaultConfig: {
      vertical_node: "legal_counsel_handoff",
      force_handoff: true,
      keywords: ["lawyer", "counsel", "attorney", "urgent"],
      skills: ["attorney"],
      handoff_message: "Connecting you to counsel via Customer Service.",
    },
  },
  {
    type: "legal_matter_record",
    label: "Matter Record (DB)",
    icon: "🗄️",
    color: "#10b981",
    category: "vertical",
    vertical: "lawyer",
    baseType: "database",
    description: "Save matter to case database with status pipeline.",
    defaultConfig: {
      vertical_node: "legal_matter_record",
      action: "create_gov_case",
      vertical: "lawyer",
      default_status: "intake",
    },
  },
];

const POLICE_NODES: VerticalNodeDef[] = [
  {
    type: "police_subject_extract",
    label: "Subject ID Extractor",
    icon: "🏷️",
    color: "#8b5cf6",
    category: "vertical",
    vertical: "police",
    baseType: "entity",
    description: "Extract name, ID, plate number, DOB from officer input.",
    defaultConfig: {
      vertical_node: "police_subject_extract",
      entities: ["name", "id_number", "plate_number", "dob", "address"],
    },
  },
  {
    type: "police_record_lookup",
    label: "Record Lookup",
    icon: "🔎",
    color: "#3b82f6",
    category: "vertical",
    vertical: "police",
    baseType: "database",
    description: "Query authorized records database (CJIS-connected in production).",
    defaultConfig: {
      vertical_node: "police_record_lookup",
      action: "police_lookup",
      require_auth: true,
      audit_every_access: true,
    },
  },
  {
    type: "police_record_brief",
    label: "Record Brief (AI)",
    icon: "🧠",
    color: "#6366f1",
    category: "vertical",
    vertical: "police",
    baseType: "llm",
    description: "Summarize lookup results for officer — facts only, no speculation.",
    defaultConfig: {
      vertical_node: "police_record_brief",
      system_prompt: "Summarize authorized record data for law enforcement. Flag warrants, priors, alerts. No speculation.",
      temperature: 0.1,
    },
  },
  {
    type: "police_policy_rag",
    label: "Policy & Procedure RAG",
    icon: "📖",
    color: "#06b6d4",
    category: "vertical",
    vertical: "police",
    baseType: "ai_rag",
    description: "Search department policy, use-of-force guidelines, procedures.",
    defaultConfig: {
      vertical_node: "police_policy_rag",
      scope: "department_policy",
      max_results: 3,
    },
  },
  {
    type: "police_incident_attach",
    label: "Incident Documentation",
    icon: "📄",
    color: "#14b8a6",
    category: "vertical",
    vertical: "police",
    baseType: "document_processor",
    description: "Attach body cam refs, photos, citations to incident record.",
    defaultConfig: {
      vertical_node: "police_incident_attach",
      accept: "pdf,image",
      chain_of_custody: true,
      link_to_case: true,
    },
  },
  {
    type: "police_supervisor_escalation",
    label: "Supervisor Escalation",
    icon: "🚨",
    color: "#ef4444",
    category: "vertical",
    vertical: "police",
    baseType: "handoff_intelligence",
    description: "Escalate high-risk stops or supervisor approval requests.",
    defaultConfig: {
      vertical_node: "police_supervisor_escalation",
      force_handoff: true,
      keywords: ["supervisor", "backup", "high risk", "felony"],
      priority: "critical",
      handoff_message: "Escalating to supervisor via Customer Service.",
    },
  },
  {
    type: "police_case_record",
    label: "Incident Case Record",
    icon: "🗂️",
    color: "#10b981",
    category: "vertical",
    vertical: "police",
    baseType: "database",
    description: "Save incident and lookup session to the case database.",
    defaultConfig: {
      vertical_node: "police_case_record",
      action: "create_gov_case",
      vertical: "police",
      status: "intake",
    },
  },
  {
    type: "police_audit_trail",
    label: "Audit Trail Log",
    icon: "📜",
    color: "#64748b",
    category: "vertical",
    vertical: "police",
    baseType: "database",
    description: "Log every lookup and action for compliance audit.",
    defaultConfig: {
      vertical_node: "police_audit_trail",
      action: "gov_audit_log",
      vertical: "police",
      audit_action: "police_flow_step",
    },
  },
];

const SCHOOL_NODES: VerticalNodeDef[] = [
  {
    type: "school_student_router",
    label: "Student Intent Router",
    icon: "🎓",
    color: "#3b82f6",
    category: "vertical",
    vertical: "school",
    baseType: "intent",
    description: "Route to learn, ask, exam, attendance, or results.",
    defaultConfig: {
      vertical_node: "school_student_router",
      intents: ["learn", "ask_question", "take_exam", "attendance", "view_results", "homework"],
    },
  },
  {
    type: "school_lesson_rag",
    label: "Textbook Knowledge",
    icon: "📚",
    color: "#06b6d4",
    category: "vertical",
    vertical: "school",
    baseType: "ai_rag",
    description: "Search crawled textbooks, worksheets, and class materials.",
    defaultConfig: {
      vertical_node: "school_lesson_rag",
      scope: "textbooks",
      class_filter: "{{student_class}}",
      max_results: 5,
    },
  },
  {
    type: "school_ai_tutor",
    label: "AI Tutor",
    icon: "🧠",
    color: "#6366f1",
    category: "vertical",
    vertical: "school",
    baseType: "llm",
    description: "Teach and explain using only class materials (scoped RAG context).",
    defaultConfig: {
      vertical_node: "school_ai_tutor",
      system_prompt: "You are a patient tutor. Teach step-by-step using only provided class material.",
      temperature: 0.4,
      use_rag_context: true,
    },
  },
  {
    type: "school_exam_engine",
    label: "Internal Exam Engine",
    icon: "📝",
    color: "#14b8a6",
    category: "vertical",
    vertical: "school",
    baseType: "rich_message",
    description: "Timed internal exams with auto-grading for objective questions.",
    defaultConfig: {
      vertical_node: "school_exam_engine",
      template_type: "form",
      title: "Internal Examination",
      timed: true,
      duration_minutes: 60,
      auto_grade: true,
      questions: [],
    },
  },
  {
    type: "school_attendance_node",
    label: "Attendance Tracker",
    icon: "📅",
    color: "#22c55e",
    category: "vertical",
    vertical: "school",
    baseType: "database",
    description: "Mark and track student attendance by class and date.",
    defaultConfig: {
      vertical_node: "school_attendance_node",
      action: "mark_attendance",
      notify_parent_on_absent: true,
    },
  },
  {
    type: "school_results_node",
    label: "Results & Grades",
    icon: "📊",
    color: "#f59e0b",
    category: "vertical",
    vertical: "school",
    baseType: "database",
    description: "Publish exam results and report cards to student portal.",
    defaultConfig: {
      vertical_node: "school_results_node",
      action: "publish_results",
      show_to_student: true,
    },
  },
  {
    type: "school_teacher_handoff",
    label: "Teacher Handoff",
    icon: "👩‍🏫",
    color: "#ec4899",
    category: "vertical",
    vertical: "school",
    baseType: "handoff_intelligence",
    description: "Connect student to live teacher for doubt clearing.",
    defaultConfig: {
      vertical_node: "school_teacher_handoff",
      force_handoff: true,
      keywords: ["teacher", "help", "don't understand", "explain more"],
      skills: ["teacher"],
      handoff_message: "Connecting you to a live teacher via Customer Service.",
    },
  },
];

export const ALL_VERTICAL_NODE_DEFS: VerticalNodeDef[] = [
  ...FLOW_NODES,
  ...CA_NODES,
  ...LAWYER_NODES,
  ...POLICE_NODES,
  ...SCHOOL_NODES,
];

export function getVerticalPalette(vertical: GovVertical): VerticalNodeDef[] {
  return ALL_VERTICAL_NODE_DEFS.filter(
    (n) => n.vertical === "all" || n.vertical === vertical
  );
}

export function lookupNodeDef(type: string): VerticalNodeDef | undefined {
  return ALL_VERTICAL_NODE_DEFS.find((n) => n.type === type);
}

export function isVerticalNodeType(type: string): boolean {
  const def = lookupNodeDef(type);
  return Boolean(def && def.category === "vertical");
}

export function resolveNodeForCreate(type: string): {
  baseType: string;
  label: string;
  config: Record<string, unknown>;
} {
  const def = lookupNodeDef(type);
  if (def) {
    return {
      baseType: def.baseType,
      label: def.label,
      config: { ...def.defaultConfig },
    };
  }
  return { baseType: type, label: type, config: {} };
}

export function displayNodeType(nodeType: string, config?: Record<string, unknown> | null): string {
  return getEffectiveNodeType(nodeType, config);
}

/** Resolve vertical palette type even when backend stores base engine type (intent, llm, …). */
export function getEffectiveNodeType(
  nodeType: string,
  config?: Record<string, unknown> | null
): string {
  if (config?.vertical_node && typeof config.vertical_node === "string") {
    return config.vertical_node;
  }
  if (lookupNodeDef(nodeType)) return nodeType;
  return nodeType;
}

export function isGovFlowNodeType(type: string): boolean {
  return type === "start" || type === "end" || type === "condition";
}
