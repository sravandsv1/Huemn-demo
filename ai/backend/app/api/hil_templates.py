"""HIL (Huemn Intelligence Language) corporate starter flows — 9 unified nodes."""

HIL_FLOW_START = {
    "node_type": "start",
    "name": "start",
    "label": "Flow Start",
    "position_x": 80,
    "position_y": 320,
    "config": {
        "message": "Welcome. Describe your goal — I will orchestrate the enterprise workflow.",
        "hil_node": "start",
    },
}

HIL_FLOW_END = {
    "node_type": "end",
    "name": "end",
    "label": "Flow End",
    "position_x": 1600,
    "position_y": 320,
    "config": {
        "final_message": "Workflow complete. Review audit trail in the console.",
        "hil_node": "end",
    },
}


def _node(base_type: str, name: str, label: str, x: int, y: int, config: dict):
    cfg = {**config, "hil_node": config.get("hil_node", name)}
    return {
        "node_type": base_type,
        "name": name,
        "label": label,
        "position_x": x,
        "position_y": y,
        "config": cfg,
    }


def _conn(source: str, target: str, label: str = "", priority: int = 0, condition=None):
    if condition is not None:
        cond = condition
    elif label:
        cond = {"field": "intent", "operator": "equals", "value": label}
    else:
        cond = {}
    return {"source": source, "target": target, "label": label, "priority": priority, "condition": cond}


def _hil_corporate_starter_flow():
    """Reference HIL flow: router → knowledge → agent → integration → interaction handoff."""
    return {
        "nodes": [
            {**HIL_FLOW_START},
            _node("llm", "hil_router", "Intent Router (Agent)", 260, 320, {
                "hil_node": "hil_agent",
                "agent_mode": "router",
                "intents": [
                    "ask_question",
                    "run_automation",
                    "integrate_system",
                    "speak_to_human",
                    "deploy_bot",
                ],
                "requires_llm_key": False,
            }),
            _node("ai_rag", "hil_knowledge_base", "Enterprise Knowledge", 460, 180, {
                "hil_node": "hil_knowledge",
                "knowledge_mode": "rag",
                "query": "{{last_user_message}}",
                "max_results": 5,
                "use_docling": True,
            }),
            _node("llm", "hil_reasoning_core", "Reasoning Agent", 660, 180, {
                "hil_node": "hil_agent",
                "agent_mode": "chat",
                "system_prompt": (
                    "Enterprise AI assistant. Use retrieved knowledge only. "
                    "Plan actions clearly; never expose internal node names to users."
                ),
                "temperature": 0.3,
                "requires_llm_key": True,
            }),
            _node("workflow_automation", "hil_browser_action", "Browser Action", 460, 460, {
                "hil_node": "hil_action",
                "action_mode": "hybrid",
                "automation_target": "browser",
                "browser_strategy": "deterministic_then_vision",
            }),
            _node("api", "hil_crm_sync", "CRM / API Integration", 660, 460, {
                "hil_node": "hil_integration",
                "integration_mode": "api",
                "method": "POST",
                "auth_type": "bearer_vault",
                "requires_credentials": True,
            }),
            _node("handoff_intelligence", "hil_live_handoff", "Live Handoff", 860, 320, {
                "hil_node": "hil_interaction",
                "interaction_mode": "handoff",
                "force_handoff": True,
                "handoff_message": "Connecting you to Customer Service.",
                "skills": ["corporate_support"],
            }),
            _node("ai_memory", "hil_session_memory", "Session Memory", 1060, 320, {
                "hil_node": "hil_memory",
                "memory_mode": "session",
                "output_variable": "workflow_context",
            }),
            _node("service", "hil_publish", "Publish / WebSDK", 1260, 320, {
                "hil_node": "hil_deployment",
                "deployment_mode": "publish",
                "runtime_tier": "standard",
                "websdk_enabled": True,
            }),
            _node("delay", "hil_rate_limit", "Control / Throttle", 1460, 320, {
                "hil_node": "hil_control",
                "control_mode": "throttle",
                "delay_seconds": 0,
            }),
            {**HIL_FLOW_END, "position_x": 1600},
        ],
        "connections": [
            _conn("start", "hil_router"),
            _conn("hil_router", "hil_knowledge_base", "ask_question", 2),
            _conn("hil_knowledge_base", "hil_reasoning_core"),
            _conn("hil_router", "hil_browser_action", "run_automation", 1),
            _conn("hil_router", "hil_crm_sync", "integrate_system", 0),
            _conn("hil_router", "hil_live_handoff", "speak_to_human", 3),
            _conn("hil_reasoning_core", "hil_session_memory"),
            _conn("hil_browser_action", "hil_session_memory"),
            _conn("hil_crm_sync", "hil_session_memory"),
            _conn("hil_live_handoff", "hil_session_memory"),
            _conn("hil_session_memory", "hil_publish"),
            _conn("hil_publish", "hil_rate_limit"),
            _conn("hil_rate_limit", "end"),
        ],
    }


HIL_TEMPLATES = [
    {
        "id": "hil_corporate_starter",
        "name": "[HIL] Corporate Enterprise Starter",
        "description": (
            "9-node HIL reference flow: Agent router, Knowledge, Action, Integration, "
            "Interaction handoff, Logic paths, Memory, Deployment, Control"
        ),
        "agent_type": "chatbot",
        "settings": {"node_profile": "hil_corporate", "hil_platform": True, "hil_version": "1.0"},
        "system_prompt": "You are an enterprise HIL orchestration assistant.",
        "welcome_message": "Describe your business goal — I will route and execute the workflow.",
        "fallback_message": "Tell me if you need answers, automation, integrations, or a live agent.",
        **_hil_corporate_starter_flow(),
    },
]
