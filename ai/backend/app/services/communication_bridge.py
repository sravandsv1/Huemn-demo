"""
Communication Bridge Service
Bridges communication between agents and customers across different channels (email, chat, etc.)
"""
import logging
import os
from typing import Dict, Optional, List
from datetime import datetime

import httpx

logger = logging.getLogger(__name__)


async def send_reply_to_customer(
    ticket_id: int,
    reply_text: str,
    customer_channel: str,
    customer_info: Dict,
    agent_name: str,
    attachments: Optional[List] = None,
) -> Dict:
    """
    Send agent reply to customer via their preferred communication channel.
    Performs real delivery (email via SMTP, phone via Twilio SMS, chat via
    configured webhook) and reports honest success/failure.
    """
    try:
        customer_email = customer_info.get("email")
        customer_phone = customer_info.get("phone")
        customer_chat_id = customer_info.get("chat_id")

        if customer_channel == "email" and customer_email:
            return await send_email_reply(ticket_id, reply_text, customer_email, agent_name)
        elif customer_channel == "chat" and customer_chat_id:
            return await send_chat_reply(ticket_id, reply_text, customer_chat_id, agent_name)
        elif customer_channel == "phone" and customer_phone:
            return await send_phone_reply(ticket_id, reply_text, customer_phone, agent_name)
        else:
            # No usable contact on file — log for manual follow-up (honest status)
            logger.info(
                f"Ticket {ticket_id}: Reply from {agent_name} via {customer_channel} "
                f"could not be auto-delivered (no contact on file)."
            )
            return {
                "success": False,
                "channel": customer_channel,
                "method": "logged",
                "message": "No customer contact on file. Reply saved; manual delivery required.",
                "timestamp": datetime.utcnow().isoformat(),
            }
    except Exception as e:
        logger.error(f"Error sending reply to customer for ticket {ticket_id}: {e}", exc_info=True)
        return {
            "success": False,
            "error": str(e),
            "message": "Failed to send reply. Please try again or contact support.",
        }


async def send_email_reply(ticket_id: int, reply_text: str, customer_email: str, agent_name: str) -> Dict:
    """Send reply via email through the SMTP email service."""
    try:
        from app.services.email_service import send_email
        subject = f"Re: Your support request (Ticket #{ticket_id})"
        body = f"{reply_text}\n\n— {agent_name}\nHUEMN.Ai Support"
        ok = await send_email(customer_email, subject, body)
        return {
            "success": ok,
            "channel": "email",
            "recipient": customer_email,
            "method": "email",
            "message": "Reply sent via email" if ok else "Email delivery failed",
            "timestamp": datetime.utcnow().isoformat(),
        }
    except Exception as e:
        logger.error(f"Error sending email reply: {e}", exc_info=True)
        return {"success": False, "error": str(e), "channel": "email"}


async def send_chat_reply(ticket_id: int, reply_text: str, customer_chat_id: str, agent_name: str) -> Dict:
    """Send reply via an outbound chat webhook (CHAT_REPLY_WEBHOOK_URL) if configured."""
    webhook_url = os.getenv("CHAT_REPLY_WEBHOOK_URL")
    if not webhook_url:
        logger.info(f"Ticket {ticket_id}: chat reply not delivered (CHAT_REPLY_WEBHOOK_URL unset)")
        return {
            "success": False,
            "channel": "chat",
            "recipient": customer_chat_id,
            "method": "chat",
            "message": "Chat webhook not configured; reply saved for manual delivery.",
            "timestamp": datetime.utcnow().isoformat(),
        }
    try:
        from app.utils.url_guard import validate_outbound_url
        validate_outbound_url(webhook_url)
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(webhook_url, json={
                "ticket_id": ticket_id,
                "chat_id": customer_chat_id,
                "agent_name": agent_name,
                "text": reply_text,
            })
        ok = 200 <= resp.status_code < 300
        return {
            "success": ok,
            "channel": "chat",
            "recipient": customer_chat_id,
            "method": "chat",
            "message": "Reply sent via chat" if ok else f"Chat webhook returned {resp.status_code}",
            "timestamp": datetime.utcnow().isoformat(),
        }
    except Exception as e:
        logger.error(f"Error sending chat reply: {e}", exc_info=True)
        return {"success": False, "error": str(e), "channel": "chat"}


async def send_phone_reply(ticket_id: int, reply_text: str, customer_phone: str, agent_name: str) -> Dict:
    """Send reply via Twilio SMS."""
    try:
        from app.services.telephony_service import telephony_service
        if not telephony_service.is_available():
            return {
                "success": False,
                "channel": "phone",
                "recipient": customer_phone,
                "method": "sms",
                "message": "Telephony (Twilio) not configured; reply saved for manual delivery.",
                "timestamp": datetime.utcnow().isoformat(),
            }
        res = await telephony_service.send_sms(
            to_number=customer_phone,
            message=f"{reply_text}\n— {agent_name}",
        )
        ok = bool(res.get("success"))
        return {
            "success": ok,
            "channel": "phone",
            "recipient": customer_phone,
            "method": "sms",
            "message": "Reply sent via SMS" if ok else res.get("error", "SMS delivery failed"),
            "timestamp": datetime.utcnow().isoformat(),
        }
    except Exception as e:
        logger.error(f"Error sending phone reply: {e}", exc_info=True)
        return {"success": False, "error": str(e), "channel": "phone"}


def detect_customer_channel(customer_info: Dict, message: str) -> str:
    """
    Detect customer's communication channel from their info and message.
    Returns: "email", "chat", "phone", etc.
    """
    # Check customer_info for explicit channel
    if customer_info.get("channel"):
        return customer_info["channel"]
    
    # Check for email address
    if customer_info.get("email"):
        return "email"
    
    # Check for chat ID
    if customer_info.get("chat_id"):
        return "chat"
    
    # Check for phone
    if customer_info.get("phone"):
        return "phone"
    
    # Default to email
    return "email"

