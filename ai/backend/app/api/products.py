from fastapi import APIRouter, HTTPException

router = APIRouter()

PRODUCTS = [
    {
        "slug": "agent-builder",
        "title": "Agent Builder",
        "desc": "Visual agent flows with gov verticals, HIL corporate, parent/child orchestration, and handoff nodes.",
    },
    {
        "slug": "customer-service",
        "title": "Customer Service & Agent Console",
        "desc": "Unified hub for CA, Legal, Police, School, and HIL handoffs with live queues, tickets, and voice.",
    },
    {
        "slug": "knowledge-ai",
        "title": "Knowledge AI",
        "desc": "RAG search across documents, tickets, and crawled sources with smart Customer Service routing.",
    },
    {
        "slug": "crm",
        "title": "CRM",
        "desc": "Customer relationship management integrated with agents and support workflows.",
    },
    {
        "slug": "hr-services",
        "title": "HR Services",
        "desc": "Employee lifecycle support: hiring, onboarding, policies, and HR queries.",
    },
    {
        "slug": "status-updater",
        "title": "Status Updater",
        "desc": "Automated status updates for requests, incidents, and team availability.",
    },
    {
        "slug": "analytics-dashboard",
        "title": "Analytics Dashboard",
        "desc": "Performance insights across agents, tickets, verticals, and platform tools.",
    },
    {
        "slug": "voice",
        "title": "Voice Studio",
        "desc": "IVR, Twilio voice, and telephony bridging for live agent handoffs.",
    },
    {
        "slug": "hil",
        "title": "HIL Corporate",
        "desc": "Enterprise human-in-the-loop platform with nine unified node types.",
    },
    {
        "slug": "gov-verticals",
        "title": "Gov Verticals",
        "desc": "Regulated use cases: Chartered Accountant, Legal, Police, and School.",
    },
]


@router.get("/")
async def list_products():
    return PRODUCTS


@router.get("/{slug}")
async def get_product(slug: str):
    for p in PRODUCTS:
        if p["slug"] == slug:
            return p
    raise HTTPException(status_code=404, detail="Product not found")
