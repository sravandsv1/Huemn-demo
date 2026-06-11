"use client";

import Link from "next/link";
import VerticalBadge from "./VerticalBadge";
import { extractTicketVertical, getVerticalMeta } from "@/config/customerServiceConfig";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SessionContextPanelProps {
  sessionId?: string | null;
  queueContext?: Record<string, unknown> | null;
  ticketInfo?: {
    id?: number;
    title?: string;
    customer_info?: Record<string, unknown>;
    description?: string;
  } | null;
  onOpenTicket?: (ticketId: number) => void;
}

export default function SessionContextPanel({
  sessionId,
  queueContext,
  ticketInfo,
  onOpenTicket,
}: SessionContextPanelProps) {
  const info = ticketInfo?.customer_info || (queueContext as Record<string, unknown>) || {};
  const vertical =
    extractTicketVertical(info as Record<string, unknown>) ||
    (queueContext?.vertical as string) ||
    (queueContext?.gov_vertical as string);
  const meta = getVerticalMeta(vertical);
  const ticketId =
    ticketInfo?.id ||
    (info.handoff_ticket_id as number) ||
    (queueContext?.handoff_ticket_id as number);
  const agentId = info.agent_id as string | number | undefined;
  const reason =
    (info.handoff_reason as string) ||
    (queueContext?._handoff_reason as string) ||
    (queueContext?.last_user_message as string);
  const verticalNode =
    (info.vertical_node as string) || (queueContext?.vertical_node as string);

  return (
    <div className="space-y-4">
      <div className="p-4 bg-white/5 rounded-lg border border-white/10">
        <h4 className="text-sm font-semibold text-white/80 mb-3">Escalation Source</h4>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <VerticalBadge vertical={vertical} size="md" />
          {verticalNode && (
            <Badge variant="outline" className="border-white/10 text-white/60 text-[10px]">
              {verticalNode.replace(/_/g, " ")}
            </Badge>
          )}
        </div>
        <p className="text-sm text-white/60">{meta.label} handoff via agent flow</p>
      </div>

      {ticketId && (
        <div className="p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
          <h4 className="text-sm font-semibold text-purple-200 mb-2">Linked Ticket</h4>
          <p className="text-white font-mono text-lg mb-2">#{ticketId}</p>
          {ticketInfo?.title && (
            <p className="text-xs text-white/50 mb-3 line-clamp-2">{ticketInfo.title}</p>
          )}
          {onOpenTicket && (
            <Button
              size="sm"
              variant="outline"
              className="border-purple-500/30 text-purple-200 hover:bg-purple-500/20"
              onClick={() => onOpenTicket(Number(ticketId))}
            >
              Open in Ticket Console
            </Button>
          )}
        </div>
      )}

      {sessionId && (
        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
          <h4 className="text-sm font-semibold text-white/80 mb-2">Session</h4>
          <p className="text-xs font-mono text-white/50 break-all">{sessionId}</p>
        </div>
      )}

      {reason && (
        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
          <h4 className="text-sm font-semibold text-white/80 mb-2">Customer Context</h4>
          <p className="text-sm text-white/60 leading-relaxed line-clamp-4">{reason}</p>
        </div>
      )}

      {agentId && (
        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
          <h4 className="text-sm font-semibold text-white/80 mb-2">Source Bot</h4>
          <Link
            href={`/agents/${agentId}/hub`}
            className="text-sm text-indigo-400 hover:text-indigo-300"
          >
            View agent hub →
          </Link>
        </div>
      )}

      {!vertical && !ticketId && !reason && (
        <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center text-white/40 text-sm">
          Context will appear when a handoff or queued session is active.
        </div>
      )}
    </div>
  );
}
