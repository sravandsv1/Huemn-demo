"""
Aggressive batch test — all use cases, no-LLM paths, parent/child tree.
Run: python scripts/test_all_usecases_batch.py
"""
import asyncio
import json
import os
import sys
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.models.subscription import UserAccount  # noqa: F401
from app.db.session import SessionLocal
from app.db.models.agent import Agent, AgentConversation, AgentIntegration
from app.services.agent_executor import AgentExecutor, rule_based_intent_detect
from app.llm.registry import is_llm_configured


# Messages designed to hit non-LLM node paths only
NO_LLM_CASES = [
    ("school", "mark attendance for student STU042", ["intent", "database"], "attendance"),
    ("school", "I need to speak to teacher", ["handoff"], "handoff"),
    ("police", "lookup subject ID 9876543210", ["entity", "database"], "lookup"),
    ("ca", "document upload please", ["intent", "document"], "document"),
    ("lawyer", "speak to lawyer urgent", ["intent", "handoff"], "handoff"),
]

HIL_CASES = [
    ("integrate", "integrate with salesforce api", ["intent", "llm", "api"], None),
    ("automation", "run browser automation task", ["intent", "workflow"], None),
]


async def run_message(agent_id: int, message: str):
    db = SessionLocal()
    try:
        agent = db.query(Agent).filter(Agent.id == agent_id).first()
        if not agent:
            return {"ok": False, "error": "agent_not_found"}
        conv = AgentConversation(agent_id=agent.id, session_id=f"batch-{agent_id}-{hash(message)}", context={})
        db.add(conv)
        db.commit()
        db.refresh(conv)
        result = await AgentExecutor(db).execute(agent, conv, message)
        trace = result.get("debug_trace") or []
        types = [t.get("node_type") for t in trace if t.get("node_id")]
        cfg_types = []
        for t in trace:
            m = t.get("metadata") or {}
            if m.get("vertical_node"):
                cfg_types.append(m["vertical_node"])
            if m.get("hil_node"):
                cfg_types.append(m["hil_node"])
        resp = str(result.get("response") or "")
        llm_leak = "API key not configured" in resp and not (result.get("metadata") or {}).get("llm_skipped")
        meta = result.get("metadata") or {}
        return {
            "ok": not llm_leak and len(types) >= 3,
            "response_len": len(resp),
            "node_steps": len(types),
            "types": types[:12],
            "cfg_types": cfg_types[:8],
            "handoff": bool(meta.get("handoff_initiated")),
            "ticket": meta.get("ticket_id"),
            "llm_leak": llm_leak,
        }
    finally:
        db.close()


def find_agents(db):
    demos = {a.name.lower(): a.id for a in db.query(Agent).filter(Agent.name.like("[Demo]%")).all()}
    by_key = {}
    for name, aid in demos.items():
        if "school" in name:
            by_key["school"] = aid
        elif "police" in name:
            by_key["police"] = aid
        elif "legal" in name or "lawyer" in name:
            by_key["lawyer"] = aid
        elif "ca" in name:
            by_key["ca"] = aid
        elif "hil" in name and "orchestrator" not in name:
            by_key["hil"] = aid
        elif "orchestrator" in name:
            by_key["parent"] = aid
    parent = db.query(Agent).filter(Agent.name == "[Orchestrator] Enterprise Parent Bot").first()
    if parent:
        by_key["parent"] = parent.id
    return by_key


def test_tree(db, parent_id: int):
    integrations = db.query(AgentIntegration).filter(AgentIntegration.master_agent_id == parent_id).count()
    return {"parent_id": parent_id, "direct_children": integrations, "ok": integrations >= 4}


async def main():
    print("=" * 60)
    print(f"HUEMN BATCH TEST — {datetime.utcnow().isoformat()}Z")
    print(f"LLM configured: {is_llm_configured()}")
    print("=" * 60)

    assert rule_based_intent_detect("mark attendance", ["attendance", "exam"])[0] == "attendance"
    print("Rule-based intent: OK\n")

    db = SessionLocal()
    agents = find_agents(db)
    db.close()
    print(f"Agents: {agents}\n")

    results = []
    for key, msg, expect_substr, intent_check in NO_LLM_CASES:
        aid = agents.get(key)
        if not aid:
            results.append({"case": key, "ok": False, "error": "no_agent"})
            continue
        if intent_check:
            intents_map = {
                "attendance": ["attendance", "take_exam", "speak_to_teacher"],
                "handoff": ["speak_to_teacher", "speak_to_lawyer"],
                "lookup": ["learn"],
                "document": ["document_upload", "gst_filing"],
            }
            detected, _ = rule_based_intent_detect(msg, intents_map.get(intent_check, ["general"]))
            print(f"  intent pre-check {key}: {detected}")
        r = await run_message(aid, msg)
        r["case"] = key
        r["message"] = msg[:50]
        if expect_substr:
            r["expect_hit"] = any(
                any(s in str(t).lower() for s in expect_substr)
                for t in r.get("types", []) + r.get("cfg_types", [])
            )
            r["ok"] = r.get("ok") and r["expect_hit"]
        results.append(r)
        status = "PASS" if r.get("ok") else "FAIL"
        print(f"[{status}] {key}: steps={r.get('node_steps')} handoff={r.get('handoff')} types={r.get('types', [])[:5]}")

    for key, msg, expect_substr, _ in HIL_CASES:
        aid = agents.get("hil") or agents.get("parent")
        if not aid:
            results.append({"case": f"hil_{key}", "ok": False, "error": "no_hil_agent"})
            continue
        r = await run_message(aid, msg)
        r["case"] = f"hil_{key}"
        r["ok"] = r.get("ok") and r.get("node_steps", 0) >= 4
        if expect_substr:
            r["expect_hit"] = any(
                any(s in str(t).lower() for s in expect_substr)
                for t in r.get("types", []) + r.get("cfg_types", [])
            )
            r["ok"] = r.get("ok") and r.get("expect_hit", True)
        results.append(r)
        print(f"[{'PASS' if r.get('ok') else 'FAIL'}] hil/{key}: steps={r.get('node_steps')} types={r.get('types', [])[:6]}")

    db = SessionLocal()
    if agents.get("parent"):
        tree = test_tree(db, agents["parent"])
        tree["ok"] = tree["direct_children"] >= 4
        results.append({"case": "parent_tree", **tree})
        print(f"\n[{'PASS' if tree['ok'] else 'FAIL'}] Parent tree: {tree['direct_children']} children")
    db.close()

    passed = sum(1 for r in results if r.get("ok"))
    total = len(results)
    print("\n" + "=" * 60)
    print(f"BATCH RESULT: {passed}/{total} passed")
    print("=" * 60)
    if passed < total:
        print(json.dumps([r for r in results if not r.get("ok")], indent=2))
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
