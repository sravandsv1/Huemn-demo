"""Seed four complex demo use-case agents for visual review in Agent Builder."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.session import SessionLocal
from app.db.models.agent import Agent, AgentNode, AgentConnection, NodeType
from app.db.models.subscription import UserAccount
from app.api.gov_templates import GOV_VERTICAL_TEMPLATES

DEV_EMAIL = "developer@huemn.local"

NODE_TYPE_MAP = {
    "start": NodeType.START,
    "end": NodeType.END,
    "intent": NodeType.INTENT,
    "llm": NodeType.LLM,
    "rich_message": NodeType.RICH_MESSAGE,
    "document_processor": NodeType.DOCUMENT_PROCESSOR,
    "database": NodeType.DATABASE,
    "handoff_intelligence": NodeType.HANDOFF_INTELLIGENCE,
    "notification": NodeType.NOTIFICATION,
    "ai_rag": NodeType.AI_RAG,
    "entity": NodeType.ENTITY,
    "condition": NodeType.CONDITION,
}


def seed():
    db = SessionLocal()
    try:
        user = db.query(UserAccount).filter(UserAccount.email == DEV_EMAIL).first()
        if not user:
            user = db.query(UserAccount).filter(UserAccount.role == "admin").first()
        if not user:
            print("No developer/admin user found. Log in via Developer Bypass first.")
            return

        print(f"Seeding demo agents for user: {user.email} (id={user.id})")

        for tpl in GOV_VERTICAL_TEMPLATES:
            existing = (
                db.query(Agent)
                .filter(Agent.user_id == user.id, Agent.name == tpl["name"])
                .first()
            )
            if existing:
                print(f"  Replacing existing: {tpl['name']} (id={existing.id})")
                existing.entry_node_id = None
                db.commit()
                db.query(AgentConnection).filter(AgentConnection.agent_id == existing.id).delete()
                db.query(AgentNode).filter(AgentNode.agent_id == existing.id).delete()
                db.delete(existing)
                db.commit()

            agent = Agent(
                name=tpl["name"],
                description=tpl["description"],
                agent_type=tpl.get("agent_type", "chatbot"),
                system_prompt=tpl.get("system_prompt", ""),
                welcome_message=tpl.get("welcome_message", ""),
                fallback_message=tpl.get("fallback_message", ""),
                settings=tpl.get("settings"),
                user_id=user.id,
                is_active=True,
            )
            db.add(agent)
            db.commit()
            db.refresh(agent)

            name_to_id = {}
            for n in tpl["nodes"]:
                nt = NODE_TYPE_MAP.get(n["node_type"])
                if not nt:
                    print(f"    Skip unknown type: {n['node_type']}")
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
                src = name_to_id.get(c["source"])
                tgt = name_to_id.get(c["target"])
                if not src or not tgt:
                    print(f"    Skip connection {c['source']} -> {c['target']}")
                    continue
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
            print(f"  Created: {agent.name} (id={agent.id}, nodes={len(name_to_id)}, entry={agent.entry_node_id})")

        print("Done. Open Agent Builder and click Edit Nodes on each [Demo] agent.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
