"""Complex pre-built agent flows for regulated verticals (all vertical nodes + branches)."""

GOV_FLOW_START = {
    "node_type": "start",
    "name": "start",
    "label": "Flow Start",
    "position_x": 80,
    "position_y": 320,
    "config": {"message": "Welcome. How can I help you today?", "vertical_node": "start"},
}

GOV_FLOW_END = {
    "node_type": "end",
    "name": "end",
    "label": "Flow End",
    "position_x": 1900,
    "position_y": 320,
    "config": {"final_message": "Thank you. Your request has been recorded.", "vertical_node": "end"},
}


def _node(base_type: str, name: str, label: str, x: int, y: int, config: dict):
    cfg = {**config, "vertical_node": config.get("vertical_node", name)}
    return {
        "node_type": base_type,
        "name": name,
        "label": label,
        "position_x": x,
        "position_y": y,
        "config": cfg,
    }


def _intent_equals(value: str) -> dict:
    return {"field": "intent", "operator": "equals", "value": value}


_COMPOSITE_CONN_CONDITIONS = {
    "filing_intents": {
        "type": "group",
        "logic": "or",
        "conditions": [
            _intent_equals(v)
            for v in ("gst_filing", "itr_filing", "refund_claim", "tax_audit")
        ],
    },
    "escalation": _intent_equals("speak_to_ca"),
    "urgent": _intent_equals("speak_to_lawyer"),
    "clear": {"field": "conflict_detected", "operator": "equals", "value": False},
    "conflict": {"field": "conflict_detected", "operator": "equals", "value": True},
    "standard": {"field": "risk_level", "operator": "equals", "value": "standard"},
    "high_risk": {"field": "risk_level", "operator": "equals", "value": "high"},
    "needs_help": _intent_equals("speak_to_teacher"),
    "done": {"field": "tutor_complete", "operator": "equals", "value": True},
}


def _conn(source: str, target: str, label: str = "", priority: int = 0, condition=None):
    if condition is not None:
        cond = condition
    elif not label:
        cond = {}
    elif label in _COMPOSITE_CONN_CONDITIONS:
        cond = _COMPOSITE_CONN_CONDITIONS[label]
    else:
        cond = _intent_equals(label)
    return {"source": source, "target": target, "label": label, "priority": priority, "condition": cond}


def _ca_flow():
    """CA: router branches → filing pipeline, doc-only, live CA handoff."""
    return {
        "nodes": [
            {
                **GOV_FLOW_START,
                "config": {
                    "message": "Welcome to the CA desk. I can help with GST, ITR, refunds, audits, and document submission.",
                    "vertical_node": "start",
                },
            },
            _node("intent", "ca_service_router", "CA Service Router", 260, 320, {
                "vertical_node": "ca_service_router",
                "intents": [
                    "gst_filing", "itr_filing", "refund_claim", "tax_audit",
                    "document_upload", "speak_to_ca", "general_question",
                ],
                "confidence_threshold": 0.6,
            }),
            _node("condition", "ca_branch_filing", "Filing vs Handoff", 460, 320, {
                "vertical_node": "condition",
                "conditions": [],
                "default_node": None,
            }),
            _node("llm", "ca_tax_advisor", "CA Tax Advisor (AI)", 660, 140, {
                "vertical_node": "ca_tax_advisor",
                "system_prompt": (
                    "You are a senior CA assistant. Explain GST, ITR, TDS, and compliance steps clearly. "
                    "Cite only known rules; ask for missing PAN/GSTIN/period before advising filing steps."
                ),
                "use_rag": True,
                "temperature": 0.25,
                "query": "{{last_user_message}}",
            }),
            _node("ai_rag", "ca_tax_knowledge", "Tax Circulars (RAG)", 660, 280, {
                "vertical_node": "ca_tax_knowledge",
                "query": "{{last_user_message}}",
                "max_results": 5,
                "scope": "tax_circulars",
            }),
            _node("rich_message", "ca_tax_intake_form", "Tax Intake Form", 860, 140, {
                "vertical_node": "ca_tax_intake_form",
                "template_type": "form",
                "title": "Tax Filing Intake",
                "fields": [
                    {"id": "full_name", "label": "Client Name", "type": "text", "required": True},
                    {"id": "pan", "label": "PAN", "type": "text", "required": True},
                    {"id": "gstin", "label": "GSTIN", "type": "text"},
                    {"id": "filing_type", "label": "Filing Type", "type": "select", "options": ["GST", "ITR", "Both", "Refund"]},
                    {"id": "period", "label": "Period / FY", "type": "text", "required": True},
                    {"id": "turnover", "label": "Annual Turnover", "type": "text"},
                    {"id": "notes", "label": "Notes", "type": "textarea"},
                ],
            }),
            _node("document_processor", "ca_document_vault", "Document Vault", 1060, 140, {
                "vertical_node": "ca_document_vault",
                "accept": "pdf,image,xlsx",
                "max_files": 20,
                "ocr_enabled": True,
                "link_to_case": True,
                "title": "Upload Invoices, Bank Statements, Form 16",
            }),
            _node("database", "ca_approval_gate", "CA Approval Gate", 1260, 140, {
                "vertical_node": "ca_approval_gate",
                "action": "create_gov_case",
                "status": "intake",
                "require_role": "ca",
            }),
            _node("notification", "ca_client_notify", "Client Notification", 1460, 140, {
                "vertical_node": "ca_client_notify",
                "channels": ["email", "sms"],
                "templates": {
                    "approved": "Your filing package has been received and is under CA review.",
                    "filed": "Your return has been filed successfully.",
                },
            }),
            _node("document_processor", "ca_docs_only_vault", "Quick Document Upload", 660, 460, {
                "vertical_node": "ca_document_vault",
                "accept": "pdf,image",
                "max_files": 10,
                "link_to_case": True,
                "title": "Upload Supporting Documents",
            }),
            _node("database", "ca_docs_case", "Create Doc-Only Case", 860, 460, {
                "vertical_node": "ca_approval_gate",
                "action": "create_gov_case",
                "status": "intake",
            }),
            _node("handoff_intelligence", "ca_live_handoff", "Live CA Handoff", 660, 600, {
                "vertical_node": "ca_live_handoff",
                "force_handoff": True,
                "handoff_message": "Connecting you to a live CA via Customer Service.",
                "keywords": ["speak to ca", "human", "urgent", "complex", "callback"],
                "skills": ["chartered_accountant"],
                "priority": "high",
            }),
            {**GOV_FLOW_END, "position_x": 1700, "position_y": 320},
        ],
        "connections": [
            _conn("start", "ca_service_router"),
            _conn("ca_service_router", "ca_branch_filing"),
            _conn("ca_branch_filing", "ca_tax_knowledge", "general_question", 1),
            _conn("ca_tax_knowledge", "ca_tax_advisor"),
            _conn("ca_branch_filing", "ca_tax_advisor", "filing_intents", 0),
            _conn("ca_tax_advisor", "ca_tax_intake_form"),
            _conn("ca_tax_intake_form", "ca_document_vault"),
            _conn("ca_document_vault", "ca_approval_gate"),
            _conn("ca_approval_gate", "ca_client_notify"),
            _conn("ca_client_notify", "end"),
            _conn("ca_branch_filing", "ca_docs_only_vault", "document_upload", 2),
            _conn("ca_docs_only_vault", "ca_docs_case"),
            _conn("ca_docs_case", "ca_client_notify"),
            _conn("ca_branch_filing", "ca_live_handoff", "speak_to_ca", 3),
            _conn("ca_tax_advisor", "ca_live_handoff", "escalation"),
            _conn("ca_live_handoff", "end"),
        ],
    }


def _lawyer_flow():
    """Legal: practice routing → intake → conflict → research → evidence → matter record."""
    return {
        "nodes": [
            {
                **GOV_FLOW_START,
                "config": {
                    "message": "Legal intake desk. I will gather matter details — I cannot provide legal advice.",
                    "vertical_node": "start",
                },
            },
            _node("intent", "legal_practice_router", "Practice Area Router", 260, 320, {
                "vertical_node": "legal_practice_router",
                "intents": ["criminal", "civil", "family", "corporate", "property", "immigration", "speak_to_lawyer"],
            }),
            _node("llm", "legal_intake_ai", "Legal Intake AI", 460, 200, {
                "vertical_node": "legal_intake_ai",
                "system_prompt": (
                    "Legal intake assistant. Collect facts: parties, dates, jurisdiction, relief sought. "
                    "Never provide legal advice or predict outcomes."
                ),
                "temperature": 0.15,
            }),
            _node("rich_message", "legal_matter_form", "Matter Intake Form", 660, 200, {
                "vertical_node": "legal_matter_form",
                "template_type": "form",
                "title": "Legal Matter Intake",
                "fields": [
                    {"id": "client_name", "label": "Client Name", "type": "text", "required": True},
                    {"id": "opposing_party", "label": "Opposing Party", "type": "text"},
                    {"id": "jurisdiction", "label": "Jurisdiction / Court", "type": "text", "required": True},
                    {"id": "practice_area", "label": "Practice Area", "type": "select", "options": ["Criminal", "Civil", "Family", "Corporate", "Property"]},
                    {"id": "matter_summary", "label": "Matter Summary", "type": "textarea", "required": True},
                    {"id": "urgency", "label": "Urgency", "type": "select", "options": ["Low", "Medium", "High", "Emergency"]},
                ],
            }),
            _node("condition", "legal_conflict_check", "Conflict Check", 860, 200, {
                "vertical_node": "legal_conflict_check",
                "check_field": "opposing_party",
                "action_on_conflict": "block_and_notify",
            }),
            _node("ai_rag", "legal_research_kb", "Legal Research (RAG)", 1060, 120, {
                "vertical_node": "legal_research_kb",
                "query": "{{matter_summary}}",
                "max_results": 5,
                "cite_sources": True,
            }),
            _node("document_processor", "legal_evidence_collector", "Evidence Collector", 1060, 280, {
                "vertical_node": "legal_evidence_collector",
                "accept": "pdf,image,video",
                "max_files": 30,
                "chain_of_custody": True,
                "link_to_case": True,
                "title": "Upload Evidence & Contracts",
            }),
            _node("database", "legal_matter_record", "Matter Record (DB)", 1260, 200, {
                "vertical_node": "legal_matter_record",
                "action": "create_gov_case",
                "vertical": "lawyer",
                "default_status": "intake",
            }),
            _node("handoff_intelligence", "legal_counsel_handoff", "Counsel Handoff", 860, 480, {
                "vertical_node": "legal_counsel_handoff",
                "force_handoff": True,
                "handoff_message": "Connecting you to counsel via Customer Service.",
                "keywords": ["lawyer", "counsel", "attorney", "urgent", "emergency"],
                "skills": ["attorney"],
            }),
            _node("handoff_intelligence", "legal_conflict_handoff", "Conflict Escalation", 1060, 480, {
                "vertical_node": "legal_counsel_handoff",
                "force_handoff": True,
                "handoff_message": "Escalating conflict review to Customer Service.",
                "keywords": ["conflict", "blocked", "partner review"],
                "skills": ["managing_partner"],
                "priority": "high",
            }),
            {**GOV_FLOW_END, "position_x": 1500, "position_y": 320},
        ],
        "connections": [
            _conn("start", "legal_practice_router"),
            _conn("legal_practice_router", "legal_intake_ai"),
            _conn("legal_practice_router", "legal_counsel_handoff", "speak_to_lawyer"),
            _conn("legal_intake_ai", "legal_matter_form"),
            _conn("legal_intake_ai", "legal_counsel_handoff", "urgent"),
            _conn("legal_matter_form", "legal_conflict_check"),
            _conn("legal_conflict_check", "legal_research_kb", "clear"),
            _conn("legal_conflict_check", "legal_conflict_handoff", "conflict"),
            _conn("legal_research_kb", "legal_matter_record"),
            _conn("legal_matter_form", "legal_evidence_collector"),
            _conn("legal_evidence_collector", "legal_matter_record"),
            _conn("legal_matter_record", "end"),
            _conn("legal_counsel_handoff", "end"),
            _conn("legal_conflict_handoff", "end"),
        ],
    }


def _police_flow():
    """Police: extract → lookup → audit → policy RAG → brief → incident / supervisor paths."""
    return {
        "nodes": [
            {
                **GOV_FLOW_START,
                "config": {
                    "message": "Authorized session. Enter subject name, ID, or plate to begin lookup.",
                    "vertical_node": "start",
                },
            },
            _node("entity", "police_subject_extract", "Subject ID Extractor", 260, 320, {
                "vertical_node": "police_subject_extract",
                "entities": ["name", "id_number", "plate_number", "dob", "address"],
            }),
            _node("database", "police_record_lookup", "Record Lookup", 460, 320, {
                "vertical_node": "police_record_lookup",
                "action": "police_lookup",
                "require_auth": True,
                "audit_every_access": True,
            }),
            _node("database", "police_lookup_audit", "Lookup Audit Log", 660, 320, {
                "vertical_node": "police_audit_trail",
                "action": "gov_audit_log",
                "vertical": "police",
                "audit_action": "record_lookup",
            }),
            _node("ai_rag", "police_policy_rag", "Policy & Procedure RAG", 860, 200, {
                "vertical_node": "police_policy_rag",
                "query": "{{last_user_message}}",
                "max_results": 3,
            }),
            _node("llm", "police_record_brief", "Record Brief (AI)", 860, 400, {
                "vertical_node": "police_record_brief",
                "system_prompt": (
                    "Summarize authorized record data for law enforcement. Flag warrants, priors, BOLO alerts. "
                    "Facts only — no speculation. Include policy context if provided."
                ),
                "temperature": 0.1,
            }),
            _node("condition", "police_risk_branch", "Risk Branch", 1060, 320, {
                "vertical_node": "condition",
                "conditions": [],
            }),
            _node("handoff_intelligence", "police_supervisor_escalation", "Supervisor Escalation", 1260, 480, {
                "vertical_node": "police_supervisor_escalation",
                "force_handoff": True,
                "handoff_message": "Escalating to supervisor via Customer Service.",
                "keywords": ["supervisor", "backup", "high risk", "felony", "weapon"],
                "priority": "critical",
            }),
            _node("document_processor", "police_incident_attach", "Incident Documentation", 1260, 200, {
                "vertical_node": "police_incident_attach",
                "accept": "pdf,image",
                "max_files": 8,
                "chain_of_custody": True,
                "link_to_case": True,
                "title": "Attach Body Cam / Photos / Citations",
            }),
            _node("database", "police_incident_case", "Save Incident Case", 1460, 280, {
                "vertical_node": "police_case_record",
                "action": "create_gov_case",
                "vertical": "police",
                "status": "intake",
            }),
            _node("database", "police_final_audit", "Final Audit Trail", 1660, 320, {
                "vertical_node": "police_audit_trail",
                "action": "gov_audit_log",
                "audit_action": "incident_closed",
            }),
            {**GOV_FLOW_END, "position_x": 1860, "position_y": 320},
        ],
        "connections": [
            _conn("start", "police_subject_extract"),
            _conn("police_subject_extract", "police_record_lookup"),
            _conn("police_record_lookup", "police_lookup_audit"),
            _conn("police_lookup_audit", "police_policy_rag"),
            _conn("police_lookup_audit", "police_record_brief"),
            _conn("police_policy_rag", "police_record_brief"),
            _conn("police_record_brief", "police_risk_branch"),
            _conn("police_risk_branch", "police_incident_attach", "standard", 0),
            _conn("police_risk_branch", "police_supervisor_escalation", "high_risk", 1),
            _conn("police_incident_attach", "police_incident_case"),
            _conn("police_supervisor_escalation", "police_incident_case"),
            _conn("police_incident_case", "police_final_audit"),
            _conn("police_final_audit", "end"),
        ],
    }


def _school_flow():
    """School: router → learn / exam / attendance / results + teacher handoff."""
    return {
        "nodes": [
            {
                **GOV_FLOW_START,
                "config": {
                    "message": "Welcome to your school portal. You can learn, take exams, check attendance, or view results.",
                    "vertical_node": "start",
                },
            },
            _node("intent", "school_student_router", "Student Intent Router", 260, 320, {
                "vertical_node": "school_student_router",
                "intents": ["learn", "ask_question", "homework", "take_exam", "attendance", "view_results", "speak_to_teacher"],
            }),
            _node("ai_rag", "school_lesson_rag", "Textbook Knowledge", 460, 120, {
                "vertical_node": "school_lesson_rag",
                "query": "{{last_user_message}}",
                "max_results": 5,
                "class_filter": "{{student_class}}",
            }),
            _node("llm", "school_ai_tutor", "AI Tutor", 660, 120, {
                "vertical_node": "school_ai_tutor",
                "system_prompt": (
                    "Patient tutor for K-12 students. Teach step-by-step using ONLY retrieved class material. "
                    "Encourage understanding; never give exam answers directly during tests."
                ),
                "temperature": 0.35,
                "use_rag_context": True,
            }),
            _node("handoff_intelligence", "school_teacher_handoff", "Teacher Handoff", 860, 120, {
                "vertical_node": "school_teacher_handoff",
                "force_handoff": True,
                "handoff_message": "Connecting you to a live teacher via Customer Service.",
                "keywords": ["teacher", "help", "don't understand", "explain more"],
                "skills": ["teacher"],
            }),
            _node("rich_message", "school_exam_engine", "Internal Exam Engine", 460, 320, {
                "vertical_node": "school_exam_engine",
                "template_type": "form",
                "title": "Internal Examination",
                "timed": True,
                "duration_minutes": 45,
                "auto_grade": True,
                "fields": [
                    {"id": "student_id", "label": "Student ID", "type": "text", "required": True},
                    {"id": "student_name", "label": "Full Name", "type": "text", "required": True},
                    {"id": "class_name", "label": "Class", "type": "text", "required": True},
                    {"id": "q1", "label": "Q1: Solve 2x + 5 = 15", "type": "text", "required": True},
                    {"id": "q2", "label": "Q2: Define photosynthesis", "type": "textarea", "required": True},
                    {"id": "q3", "label": "Q3: Capital of France", "type": "text", "required": True},
                ],
            }),
            _node("database", "school_exam_submit", "Submit Exam Results", 660, 320, {
                "vertical_node": "school_results_node",
                "action": "submit_school_exam",
            }),
            _node("database", "school_attendance_node", "Attendance Tracker", 460, 520, {
                "vertical_node": "school_attendance_node",
                "action": "mark_attendance",
                "notify_parent_on_absent": True,
            }),
            _node("database", "school_results_view", "Results & Grades", 460, 700, {
                "vertical_node": "school_results_node",
                "action": "publish_results",
                "show_to_student": True,
            }),
            _node("condition", "school_path_merge", "Path Merge", 1060, 320, {
                "vertical_node": "condition",
            }),
            {**GOV_FLOW_END, "position_x": 1260, "position_y": 320},
        ],
        "connections": [
            _conn("start", "school_student_router"),
            _conn("school_student_router", "school_lesson_rag", "learn", 0),
            _conn("school_student_router", "school_lesson_rag", "ask_question", 0),
            _conn("school_student_router", "school_lesson_rag", "homework", 0),
            _conn("school_lesson_rag", "school_ai_tutor"),
            _conn("school_ai_tutor", "school_teacher_handoff", "needs_help"),
            _conn("school_ai_tutor", "school_path_merge", "done"),
            _conn("school_teacher_handoff", "school_path_merge"),
            _conn("school_student_router", "school_teacher_handoff", "speak_to_teacher", 4),
            _conn("school_student_router", "school_exam_engine", "take_exam", 1),
            _conn("school_exam_engine", "school_exam_submit"),
            _conn("school_exam_submit", "school_path_merge"),
            _conn("school_student_router", "school_attendance_node", "attendance", 2),
            _conn("school_attendance_node", "school_path_merge"),
            _conn("school_student_router", "school_results_view", "view_results", 3),
            _conn("school_results_view", "school_path_merge"),
            _conn("school_path_merge", "end"),
        ],
    }


GOV_VERTICAL_TEMPLATES = [
    {
        "id": "gov_ca_intake",
        "name": "[Demo] CA Tax & GST — Full Flow",
        "description": "Complex CA bot: service routing, RAG tax knowledge, intake form, document vault, approval, notifications, live handoff",
        "agent_type": "chatbot",
        "settings": {"node_profile": "gov_minimal", "gov_vertical": "ca"},
        "system_prompt": "You are a professional CA assistant for a regulated tax practice.",
        "welcome_message": "Welcome to the CA desk. GST, ITR, refunds, audits, and document upload.",
        "fallback_message": "Please tell me if you need GST filing, ITR, refund, audit support, or document upload.",
        **_ca_flow(),
    },
    {
        "id": "gov_lawyer_intake",
        "name": "[Demo] Legal Intake — Full Flow",
        "description": "Complex legal bot: practice routing, intake AI, matter form, conflict check, RAG research, evidence, counsel handoff",
        "agent_type": "chatbot",
        "settings": {"node_profile": "gov_minimal", "gov_vertical": "lawyer"},
        "system_prompt": "You are a legal intake assistant. Gather matter facts professionally.",
        "welcome_message": "Legal intake desk — I will collect matter details for counsel review.",
        "fallback_message": "Please describe your legal matter or practice area.",
        **_lawyer_flow(),
    },
    {
        "id": "gov_police_lookup",
        "name": "[Demo] Police Lookup — Full Flow",
        "description": "Complex police bot: ID extract, authorized lookup, audit, policy RAG, AI brief, incident docs, supervisor escalation",
        "agent_type": "chatbot",
        "settings": {"node_profile": "gov_minimal", "gov_vertical": "police"},
        "system_prompt": "You assist authorized officers with record lookup and incident documentation.",
        "welcome_message": "Authorized lookup session. Enter subject identifier.",
        "fallback_message": "Provide a valid name, ID, or plate number.",
        **_police_flow(),
    },
    {
        "id": "gov_school_portal",
        "name": "[Demo] School Portal — Full Flow",
        "description": "Complex school bot: student router, textbook RAG, AI tutor, exams, attendance, grades, teacher handoff",
        "agent_type": "chatbot",
        "settings": {"node_profile": "gov_minimal", "gov_vertical": "school"},
        "system_prompt": "You are a school learning assistant for students.",
        "welcome_message": "Welcome to your school portal.",
        "fallback_message": "Ask to learn, take an exam, mark attendance, or view results.",
        **_school_flow(),
    },
]
