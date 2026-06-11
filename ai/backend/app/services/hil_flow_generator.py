"""
HIL prompt → 9-node enterprise flow generator.
Maps legacy capabilities to unified HIL nodes; works without LLM for topology when needed.
"""
from __future__ import annotations

import json
import logging
import re
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.orm import Session

from app.db.models.agent import Agent, AgentConnection, AgentNode, NodeType
from app.llm.registry import is_llm_configured
from app.services.flow_generator import FlowGenerator

logger = logging.getLogger(__name__)

# HIL node definitions: (engine base type, default config)
HIL_NODE_REGISTRY: Dict[str, Dict[str, Any]] = {
    "hil_agent": {
        "base": NodeType.LLM,
        "label": "Agent",
        "config": {
            "hil_node": "hil_agent",
            "agent_mode": "chat",
            "system_prompt": "Enterprise AI agent. Reason clearly and request missing inputs.",
            "temperature": 0.35,
            "requires_llm_key": True,
        },
    },
    "hil_agent_router": {
        "base": NodeType.LLM,
        "label": "Intent Router",
        "config": {
            "hil_node": "hil_agent",
            "agent_mode": "router",
            "intents": ["default", "question", "action", "integration", "human", "deploy"],
            "requires_llm_key": False,
        },
    },
    "hil_knowledge": {
        "base": NodeType.AI_RAG,
        "label": "Knowledge",
        "config": {
            "hil_node": "hil_knowledge",
            "knowledge_mode": "rag",
            "query": "{{last_user_message}}",
            "max_results": 5,
            "use_docling": True,
            "requires_llm_key": False,
        },
    },
    "hil_action": {
        "base": NodeType.WORKFLOW_AUTOMATION,
        "label": "Action",
        "config": {
            "hil_node": "hil_action",
            "action_mode": "hybrid",
            "automation_target": "browser",
            "requires_llm_key": False,
        },
    },
    "hil_interaction": {
        "base": NodeType.HANDOFF_INTELLIGENCE,
        "label": "Interaction",
        "config": {
            "hil_node": "hil_interaction",
            "interaction_mode": "handoff",
            "handoff_message": "Connecting you to Customer Service.",
            "requires_llm_key": False,
        },
    },
    "hil_integration": {
        "base": NodeType.API,
        "label": "Integration",
        "config": {
            "hil_node": "hil_integration",
            "integration_mode": "api",
            "method": "POST",
            "auth_type": "bearer_vault",
            "requires_credentials": True,
            "requires_llm_key": False,
        },
    },
    "hil_logic": {
        "base": NodeType.CONDITION,
        "label": "Logic",
        "config": {
            "hil_node": "hil_logic",
            "logic_mode": "branch",
            "conditions": [],
            "requires_llm_key": False,
        },
    },
    "hil_memory": {
        "base": NodeType.AI_MEMORY,
        "label": "Memory",
        "config": {
            "hil_node": "hil_memory",
            "memory_mode": "session",
            "output_variable": "workflow_context",
            "requires_llm_key": False,
        },
    },
    "hil_deployment": {
        "base": NodeType.SERVICE,
        "label": "Deployment",
        "config": {
            "hil_node": "hil_deployment",
            "deployment_mode": "publish",
            "runtime_tier": "standard",
            "requires_llm_key": False,
        },
    },
    "hil_control": {
        "base": NodeType.DELAY,
        "label": "Control",
        "config": {
            "hil_node": "hil_control",
            "control_mode": "wait",
            "delay_seconds": 1,
            "requires_llm_key": False,
        },
    },
}

# Legacy capability → HIL node id
CAPABILITY_TO_HIL: Dict[str, str] = {
    "reasoning": "hil_agent",
    "decision_making": "hil_agent",
    "entity_extraction": "hil_agent",
    "intent_detection": "hil_agent_router",
    "knowledge_lookup": "hil_knowledge",
    "document_processing": "hil_knowledge",
    "workflow_automation": "hil_action",
    "human_handoff": "hil_interaction",
    "notification": "hil_interaction",
    "external_api_call": "hil_integration",
    "logic_branching": "hil_logic",
    "session_state": "hil_memory",
    "scheduling": "hil_control",
    "authentication": "hil_integration",
    "multi_agent_orchestration": "hil_agent",
    "sentiment_analysis": "hil_interaction",
}

PROMPT_KEYWORDS: List[Tuple[str, List[str]]] = [
    ("hil_knowledge", ["knowledge", "document", "rag", "pdf", "ocr", "docling", "search", "faq"]),
    ("hil_action", ["browser", "automate", "playwright", "scrape", "click", "desktop", "run task"]),
    ("hil_integration", ["api", "webhook", "crm", "salesforce", "jira", "zendesk", "slack", "integrate", "database"]),
    ("hil_interaction", ["handoff", "human", "approval", "supervisor", "live agent", "escalat", "co-browse"]),
    ("hil_deployment", ["publish", "deploy", "embed", "websdk", "export", "version"]),
    ("hil_memory", ["memory", "context", "session", "remember", "variable"]),
    ("hil_control", ["retry", "schedule", "wait", "throttle", "cache", "timeout"]),
    ("hil_agent", ["analyze", "reason", "classify", "extract", "summarize", "plan", "decide", "chat"]),
]


class HilFlowGenerator:
    """Generate HIL corporate flows from natural language prompts."""

    def __init__(self, db: Session):
        self.db = db
        self._legacy = FlowGenerator(db)

    async def generate(self, agent: Agent, user_prompt: str) -> Dict[str, Any]:
        decomposition = await self._decompose(user_prompt)
        hil_nodes = self._select_hil_nodes(user_prompt, decomposition)
        topology = self._build_topology(user_prompt, hil_nodes, decomposition)
        topology = self._legacy._validate_flow_structure(topology)
        missing = self._collect_missing_configs(topology)
        result = await self._legacy._create_from_llm_json(agent, user_prompt, topology)
        result["hil_platform"] = True
        result["hil_nodes_used"] = [n.get("name") for n in topology.get("nodes", [])]
        if missing:
            result["missing_configurations"] = missing
        return result

    async def _decompose(self, user_prompt: str) -> Dict[str, Any]:
        if is_llm_configured():
            try:
                data = await self._legacy._decompose_use_case(user_prompt)
                if data.get("capabilities"):
                    return data
            except Exception as exc:
                logger.warning(f"HIL LLM decomposition failed, using rules: {exc}")
        return self._rule_decompose(user_prompt)

    def _rule_decompose(self, user_prompt: str) -> Dict[str, Any]:
        text = (user_prompt or "").lower()
        capabilities: List[str] = []
        for cap, hil_id in CAPABILITY_TO_HIL.items():
            for kw in PROMPT_KEYWORDS:
                if kw[0] == hil_id and any(k in text for k in kw[1]):
                    capabilities.append(cap)
                    break
        if not capabilities:
            capabilities = ["intent_detection", "reasoning"]
        if any(k in text for k in ["human", "handoff", "agent", "support"]):
            capabilities.append("human_handoff")
        if any(k in text for k in ["browser", "automate", "playwright"]):
            capabilities.append("workflow_automation")
        if any(k in text for k in ["knowledge", "document", "rag", "pdf"]):
            capabilities.append("knowledge_lookup")
        capabilities = list(dict.fromkeys(capabilities))
        return {
            "domain": "internal_enterprise",
            "capabilities": capabilities,
            "integrations": self._detect_integrations(text),
            "complexity": "medium" if len(capabilities) > 3 else "low",
            "requires_branching": len(capabilities) > 2,
            "requires_rag": "knowledge_lookup" in capabilities,
            "requires_sentiment_handoff": "human_handoff" in capabilities,
        }

    def _detect_integrations(self, text: str) -> List[str]:
        found = []
        for name in ("salesforce", "jira", "zendesk", "slack", "hubspot", "servicenow", "database"):
            if name in text:
                found.append(name)
        return found

    def _select_hil_nodes(self, user_prompt: str, decomposition: Dict[str, Any]) -> List[str]:
        selected: List[str] = ["hil_agent_router"]
        caps = decomposition.get("capabilities") or []
        for cap in caps:
            hil_id = CAPABILITY_TO_HIL.get(cap)
            if hil_id and hil_id not in selected:
                selected.append(hil_id)
        text = user_prompt.lower()
        for hil_id, keywords in PROMPT_KEYWORDS:
            if hil_id in selected:
                continue
            if any(k in text for k in keywords):
                selected.append(hil_id)
        if "hil_agent" not in selected and "hil_agent_router" in selected:
            selected.append("hil_agent")
        selected.extend(["hil_memory", "hil_control"])
        if any(k in text for k in ("publish", "deploy", "embed", "websdk")):
            if "hil_deployment" not in selected:
                selected.append("hil_deployment")
        return list(dict.fromkeys(selected))

    def _build_topology(
        self,
        user_prompt: str,
        hil_node_ids: List[str],
        decomposition: Dict[str, Any],
    ) -> Dict[str, Any]:
        nodes: List[Dict[str, Any]] = []
        y_base = 320
        x = 80

        def add_hil(node_key: str, name: str, x_pos: int, y_pos: int, extra: Optional[Dict] = None):
            reg = HIL_NODE_REGISTRY.get(node_key, HIL_NODE_REGISTRY["hil_agent"])
            cfg = {**reg["config"], **(extra or {})}
            nodes.append({
                "name": name,
                "node_type": reg["base"].value,
                "label": reg["label"],
                "config": cfg,
                "position_x": x_pos,
                "position_y": y_pos,
            })

        add_hil("hil_agent_router", "start", x, y_base, {
            "message": "Welcome. Describe your goal.",
        })
        # overwrite start as proper start node
        nodes[0] = {
            "name": "start",
            "node_type": NodeType.START.value,
            "label": "Flow Start",
            "config": {
                "message": "Welcome. Describe your enterprise goal — I will orchestrate the workflow.",
                "hil_node": "start",
            },
            "position_x": x,
            "position_y": y_base,
        }
        x += 180

        router_name = "hil_router"
        add_hil("hil_agent_router", router_name, x, y_base, {
            "intents": self._derive_intents(hil_node_ids),
        })
        x += 180

        branch_nodes: List[str] = []
        y_offset = 120
        idx = 0
        for hid in hil_node_ids:
            if hid in ("hil_agent_router",):
                continue
            if hid in ("hil_memory", "hil_control", "hil_deployment"):
                continue
            name = hid
            add_hil(hid, name, x, y_base - y_offset + (idx * 140), {
                "system_prompt": f"Execute {hid.replace('hil_', '')} step for: {user_prompt[:200]}",
            })
            branch_nodes.append(name)
            idx += 1

        mem_x = x + 180
        add_hil("hil_memory", "hil_memory", mem_x, y_base)
        dep_x = mem_x + 180
        if "hil_deployment" in hil_node_ids:
            add_hil("hil_deployment", "hil_deployment", dep_x, y_base)
            ctrl_x = dep_x + 180
        else:
            ctrl_x = dep_x
        add_hil("hil_control", "hil_control", ctrl_x, y_base)
        end_x = ctrl_x + 180
        nodes.append({
            "name": "end",
            "node_type": NodeType.END.value,
            "label": "Flow End",
            "config": {"final_message": "Workflow complete.", "hil_node": "end"},
            "position_x": end_x,
            "position_y": y_base,
        })

        connections: List[Dict[str, Any]] = [{"source": "start", "target": router_name, "condition": {}}]
        intent_map = {
            "hil_knowledge": "question",
            "hil_agent": "question",
            "hil_action": "action",
            "hil_integration": "integration",
            "hil_interaction": "human",
            "hil_logic": "default",
        }
        for bn in branch_nodes:
            intent = intent_map.get(bn, "default")
            connections.append({
                "source": router_name,
                "target": bn,
                "condition": {"field": "intent", "operator": "equals", "value": intent},
                "priority": 1,
            })
            connections.append({"source": bn, "target": "hil_memory", "condition": {}})
        if not branch_nodes:
            connections.append({"source": router_name, "target": "hil_memory", "condition": {}})
        if "hil_deployment" in hil_node_ids:
            connections.append({"source": "hil_memory", "target": "hil_deployment", "condition": {}})
            connections.append({"source": "hil_deployment", "target": "hil_control", "condition": {}})
        else:
            connections.append({"source": "hil_memory", "target": "hil_control", "condition": {}})
        connections.append({"source": "hil_control", "target": "end", "condition": {}})

        return {
            "nodes": nodes,
            "connections": connections,
            "entry_node": "start",
            "description": f"HIL enterprise flow: {user_prompt[:120]}",
            "system_prompt": (
                "You are a HIL enterprise orchestration agent. Route user goals through "
                "knowledge, action, integration, and human collaboration as needed."
            ),
        }

    def _derive_intents(self, hil_node_ids: List[str]) -> List[str]:
        intents = ["default"]
        if "hil_knowledge" in hil_node_ids or "hil_agent" in hil_node_ids:
            intents.append("question")
        if "hil_action" in hil_node_ids:
            intents.append("action")
        if "hil_integration" in hil_node_ids:
            intents.append("integration")
        if "hil_interaction" in hil_node_ids:
            intents.append("human")
        if "hil_deployment" in hil_node_ids:
            intents.append("deploy")
        return list(dict.fromkeys(intents))

    def _collect_missing_configs(self, topology: Dict[str, Any]) -> List[Dict[str, Any]]:
        missing = []
        for node in topology.get("nodes", []):
            cfg = node.get("config") or {}
            if cfg.get("requires_llm_key"):
                missing.append({
                    "node": node.get("name"),
                    "label": node.get("label"),
                    "required_fields": ["llm_api_key"],
                    "category": "llm",
                    "hint": "Add OpenAI/Azure/Anthropic key in Settings after flow design.",
                })
            if cfg.get("requires_credentials"):
                missing.append({
                    "node": node.get("name"),
                    "label": node.get("label"),
                    "required_fields": ["api_endpoint", "vault_secret"],
                    "category": "integration",
                    "hint": "Configure integration credentials in Settings vault.",
                })
        return missing
