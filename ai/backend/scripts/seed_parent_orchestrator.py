"""Create parent orchestrator agent linking all demo vertical + HIL child bots."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.session import SessionLocal
from app.db.models.agent import Agent, AgentIntegration, AgentNode, AgentConnection, NodeType
from app.db.models.subscription import UserAccount
from app.api.hil_templates import HIL_TEMPLATES

NODE_TYPE_MAP = {
    "start": NodeType.START,
    "end": NodeType.END,
    "intent": NodeType.INTENT,
    "llm": NodeType.LLM,
    "handoff_intelligence": NodeType.HANDOFF_INTELLIGENCE,
    "ai_rag": NodeType.AI_RAG,
    "workflow_automation": NodeType.WORKFLOW_AUTOMATION,
    "api": NodeType.API,
    "service": NodeType.SERVICE,
    "ai_memory": NodeType.AI_MEMORY,
    "delay": NodeType.DELAY,
    "condition": NodeType.CONDITION,
}


def apply_template(db, agent: Agent, tpl: dict):
    agent.entry_node_id = None
    db.query(AgentConnection).filter(AgentConnection.agent_id == agent.id).delete()
    db.query(AgentNode).filter(AgentNode.agent_id == agent.id).delete()
    db.commit()
    name_to_id = {}
    for n in tpl["nodes"]:
        nt = NODE_TYPE_MAP.get(n["node_type"])
        if not nt:
            continue
        node = AgentNode(
            agent_id=agent.id,
            node_type=nt,
            name=n["name"],
            label=n["label"],
            config=n.get("config") or {},
            position_x=n.get("position_x", 0),
            position_y=n.get("position_y", 0),
        )
        db.add(node)
        db.flush()
        name_to_id[n["name"]] = node.id
        if nt == NodeType.START:
            agent.entry_node_id = node.id
    for c in tpl.get("connections", []):
        src, tgt = name_to_id.get(c["source"]), name_to_id.get(c["target"])
        if src and tgt:
            db.add(
                AgentConnection(
                    agent_id=agent.id,
                    source_node_id=src,
                    target_node_id=tgt,
                    label=c.get("label") or "",
                    condition=c.get("condition") or {},
                    priority=c.get("priority") or 0,
                )
            )
    db.commit()
    print(f"  Applied template flow: {len(name_to_id)} nodes")


def seed():
    db = SessionLocal()
    try:
        demos = db.query(Agent).filter(Agent.name.like("[Demo]%")).all()
        if len(demos) < 4:
            print("Run seed_gov_demo_agents.py first.")
            return

        parent = db.query(Agent).filter(Agent.name == "[Orchestrator] Enterprise Parent Bot").first()
        if not parent:
            parent = Agent(
                name="[Orchestrator] Enterprise Parent Bot",
                description="Parent bot orchestrating CA, Legal, Police, School, and HIL child agents.",
                agent_type="chatbot",
                settings={"node_profile": "hil_corporate", "hil_platform": True, "is_orchestrator": True},
                welcome_message="I route you to the right specialist bot.",
                system_prompt="You are the parent orchestrator for enterprise use cases.",
                user_id=1,
            )
            db.add(parent)
            db.commit()
            db.refresh(parent)
            print(f"Created parent agent id={parent.id}")
        else:
            print(f"Parent exists id={parent.id}")

        if HIL_TEMPLATES:
            apply_template(db, parent, HIL_TEMPLATES[0])

        hil_demo = db.query(Agent).filter(Agent.name == "[Demo] HIL Corporate — Full Flow").first()
        if not hil_demo and HIL_TEMPLATES:
            hil_demo = Agent(
                name="[Demo] HIL Corporate — Full Flow",
                description=HIL_TEMPLATES[0]["description"],
                agent_type="chatbot",
                settings=HIL_TEMPLATES[0].get("settings"),
                user_id=1,
                is_active=True,
            )
            db.add(hil_demo)
            db.commit()
            db.refresh(hil_demo)
            apply_template(db, hil_demo, HIL_TEMPLATES[0])
            print(f"Created HIL demo id={hil_demo.id}")

        if hil_demo:
            existing_h = (
                db.query(AgentIntegration)
                .filter(
                    AgentIntegration.master_agent_id == parent.id,
                    AgentIntegration.sub_agent_id == hil_demo.id,
                )
                .first()
            )
            if not existing_h:
                db.add(
                    AgentIntegration(
                        master_agent_id=parent.id,
                        sub_agent_id=hil_demo.id,
                        name="HIL Corporate",
                        priority=20,
                    )
                )

        child_keywords = {
            "ca": "CA Tax",
            "lawyer": "Legal",
            "legal": "Legal",
            "police": "Police",
            "school": "School",
            "hil": "HIL",
        }
        linked = 0
        for demo in demos:
            n = demo.name.lower()
            role = None
            for key, label in child_keywords.items():
                if key in n:
                    role = label
                    break
            if not role:
                role = demo.name.replace("[Demo]", "").strip()[:40]

            existing = (
                db.query(AgentIntegration)
                .filter(
                    AgentIntegration.master_agent_id == parent.id,
                    AgentIntegration.sub_agent_id == demo.id,
                )
                .first()
            )
            if existing:
                continue
            db.add(
                AgentIntegration(
                    master_agent_id=parent.id,
                    sub_agent_id=demo.id,
                    name=role,
                    description=f"Routes to {demo.name}",
                    priority=10 - linked,
                    pass_context=True,
                    merge_response=True,
                )
            )
            linked += 1
            print(f"  Linked child: {demo.name} (id={demo.id}) as {role}")

        db.commit()
        print(f"Done. Parent hub: /agents/{parent.id}/hub")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
