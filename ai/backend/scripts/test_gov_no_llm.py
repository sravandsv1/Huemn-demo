"""Verify gov vertical nodes run without LLM API key configured."""
import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.session import SessionLocal
from app.db.models.agent import Agent, AgentConversation
from app.db.models.subscription import UserAccount  # noqa: F401 — register SQLAlchemy mappers
from app.services.agent_executor import AgentExecutor, rule_based_intent_detect, heuristic_entity_extract
from app.llm.registry import is_llm_configured


async def run_agent_message(agent_id: int, message: str):
    db = SessionLocal()
    try:
        agent = db.query(Agent).filter(Agent.id == agent_id).first()
        if not agent:
            return None, f"Agent {agent_id} not found"
        conv = AgentConversation(agent_id=agent.id, session_id=f"test-{agent_id}", context={})
        db.add(conv)
        db.commit()
        db.refresh(conv)
        executor = AgentExecutor(db)
        result = await executor.execute(agent, conv, message)
        return result, None
    finally:
        db.close()


async def main():
    print(f"LLM configured: {is_llm_configured()}")
    assert rule_based_intent_detect("I need GST filing help", ["gst_filing", "itr_filing"])[0] == "gst_filing"
    assert heuristic_entity_extract("John Smith", ["name"])["name"] == "John Smith"
    print("Rule-based intent + entity: OK")

    db = SessionLocal()
    all_agents = db.query(Agent).filter(Agent.name.like("[Demo]%")).all()
    by_keyword = {}
    for a in all_agents:
        n = a.name.lower()
        if "school" in n:
            by_keyword["school"] = a.id
        elif "police" in n:
            by_keyword["police"] = a.id
        elif "ca" in n:
            by_keyword["ca"] = a.id
    db.close()
    print(f"Demo agents: {by_keyword}")

    tests = [
        (by_keyword.get("school"), "mark attendance for student STU001"),
        (by_keyword.get("police"), "lookup subject ID 1234567890"),
        (by_keyword.get("ca"), "document upload please"),
    ]
    for agent_id, msg in tests:
        if not agent_id:
            print(f"Skip test — agent missing for {msg}")
            continue
        result, err = await run_agent_message(agent_id, msg)
        if err:
            print(f"Agent {agent_id}: FAIL — {err}")
            continue
        meta = result.get("metadata") or {}
        trace = result.get("debug_trace") or []
        node_types = [str(t.get("node_type")) for t in trace if t.get("node_id")]
        llm_errors = [
            t for t in trace
            if "API key not configured" in str(t.get("message", ""))
            or "API key not configured" in str(result.get("response", ""))
        ]
        if llm_errors and not meta.get("llm_skipped"):
            print(f"Agent {agent_id}: FAIL — LLM key error leaked: {result.get('response','')[:120]}")
        elif len(node_types) < 3:
            print(f"Agent {agent_id}: FAIL — flow too short ({len(node_types)} nodes): {node_types}")
        else:
            print(
                f"Agent {agent_id}: OK — response len={len(result.get('response') or '')}, "
                f"nodes={len(node_types)}, types={node_types[:6]}"
            )

    result, err = await run_agent_message(by_keyword.get("school"), "I need to speak to teacher")
    if err:
        print(f"Handoff test: FAIL — {err}")
    elif result.get("metadata", {}).get("handoff_initiated") or result.get("metadata", {}).get("ticket_id"):
        print(f"Handoff test: OK — ticket {result['metadata'].get('ticket_id')}")
    else:
        print(f"Handoff test: partial — {result.get('metadata')}")

    print("Done.")


if __name__ == "__main__":
    asyncio.run(main())
