#!/usr/bin/env python3
"""Smoke tests for Customer Service & Agent Console APIs (gov/HIL handoff integration)."""
import asyncio
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import httpx

API = os.environ.get("API_URL", "http://localhost:8003")
PASS = 0
FAIL = 0


def ok(name: str, cond: bool, detail: str = ""):
    global PASS, FAIL
    if cond:
        PASS += 1
        print(f"  [OK] {name}")
    else:
        FAIL += 1
        print(f"  [FAIL] {name} -- {detail}")


async def main():
    print(f"\n=== Customer Service Console API Tests ({API}) ===\n")

    async with httpx.AsyncClient(base_url=API, timeout=30.0) as client:
        # Public health
        r = await client.get("/docs")
        ok("Backend docs reachable", r.status_code == 200, str(r.status_code))

        # Login as demo user if available
        token = None
        for creds in [
            {"email": "admin@example.com", "password": "admin123"},
            {"email": "agent@example.com", "password": "agent123"},
        ]:
            lr = await client.post("/api/auth/login", json=creds)
            if lr.status_code == 200:
                token = lr.json().get("access_token")
                break

        headers = {"Authorization": f"Bearer {token}"} if token else {}

        # Ticket list with vertical filter (agent console)
        if token:
            tr = await client.get(
                "/api/ticket-solver/tickets",
                params={"include_unassigned": True, "filter_vertical": "school"},
                headers=headers,
            )
            ok("Ticket solver list (vertical filter)", tr.status_code == 200, tr.text[:200])
            if tr.status_code == 200:
                tickets = tr.json().get("tickets", [])
                ok("Ticket solver returns array", isinstance(tickets, list))

            # Unassigned handoff ticket access
            all_tr = await client.get(
                "/api/ticket-solver/tickets",
                params={"include_unassigned": True},
                headers=headers,
            )
            handoff = None
            if all_tr.status_code == 200:
                for t in all_tr.json().get("tickets", []):
                    info = t.get("customer_info") or {}
                    if info.get("vertical") in ("ca", "lawyer", "police", "school", "hil_corporate"):
                        handoff = t
                        break
            if handoff:
                dr = await client.get(f"/api/ticket-solver/tickets/{handoff['id']}", headers=headers)
                ok(
                    f"Handoff ticket #{handoff['id']} detail accessible",
                    dr.status_code == 200,
                    dr.text[:200],
                )
                info = (dr.json().get("ticket") or {}).get("customer_info") or {}
                ok("Handoff ticket has vertical context", bool(info.get("vertical")))
            else:
                print("  · No gov handoff tickets in DB — skipping detail test")

        # Public ticket endpoint (customer deep link)
        if token:
            all_pub = await client.get("/api/tickets/1")
            ok("Public ticket endpoint", all_pub.status_code in (200, 404))

        # Routing queues (agent console voice tab)
        if token:
            qr = await client.get("/api/routing/queues/calls", headers=headers)
            ok("Routing queue endpoint", qr.status_code == 200, qr.text[:200])

        # CS chat handle
        cr = await client.post(
            "/api/chat/handle",
            json={
                "message": "I need to speak with a live agent",
                "session_id": "test-cs-console-smoke",
                "tool": "customer_service",
                "user_id": "test-user-cs-smoke",
            },
            headers=headers,
        )
        ok("CS chat handle", cr.status_code == 200, cr.text[:300])
        if cr.status_code == 200:
            body = cr.json()
            ok(
                "CS responds with typed payload",
                "type" in body or "message" in body,
                str(body.keys()),
            )

    print(f"\n=== Results: {PASS} passed, {FAIL} failed ===\n")
    return 0 if FAIL == 0 else 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
