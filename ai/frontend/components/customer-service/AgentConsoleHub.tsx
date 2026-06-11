"use client";

import Link from "next/link";
import {
  AGENT_CONSOLE_LINKS,
  CS_VERTICALS,
  getVerticalMeta,
} from "@/config/customerServiceConfig";
import VerticalBadge from "./VerticalBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Headphones,
  Ticket,
  Clock,
  ArrowRight,
  Layers,
  Radio,
} from "lucide-react";

interface QueuedCall {
  session_id: string;
  queue_name: string;
  priority: number;
  wait_time: number;
  context: Record<string, unknown>;
  required_skills: string[];
  timestamp: number;
}

interface AgentConsoleHubProps {
  queuedCalls: QueuedCall[];
  ticketCount?: number;
  openTicketCount?: number;
  status: string;
  onGoVoice: () => void;
  onGoTickets: (ticketId?: number) => void;
  onAcceptCall: (call: QueuedCall) => void;
  highlightTicketId?: number | null;
}

export default function AgentConsoleHub({
  queuedCalls,
  ticketCount = 0,
  openTicketCount = 0,
  status,
  onGoVoice,
  onGoTickets,
  onAcceptCall,
  highlightTicketId,
}: AgentConsoleHubProps) {
  const queueByVertical = queuedCalls.reduce<Record<string, QueuedCall[]>>((acc, call) => {
    const v =
      (call.context?.gov_vertical as string) ||
      (call.context?.vertical as string) ||
      call.queue_name ||
      "customer_service";
    const key = String(v).toLowerCase();
    if (!acc[key]) acc[key] = [];
    acc[key].push(call);
    return acc;
  }, {});

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="h-7 w-7 text-indigo-400" />
            Operations Hub
          </h2>
          <p className="text-white/50 mt-1 max-w-xl">
            Unified console for gov vertical handoffs, HIL enterprise escalations, and live agent queues.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {AGENT_CONSOLE_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-xs px-3 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white/80 hover:text-white transition-colors flex items-center gap-1.5"
            >
              <span>{link.icon}</span>
              {link.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-white/5 border-white/10 backdrop-blur-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/50 uppercase tracking-wider">In Queue</span>
              <Radio className={`h-4 w-4 ${queuedCalls.length ? "text-amber-400 animate-pulse" : "text-white/30"}`} />
            </div>
            <p className="text-3xl font-bold text-white mt-2">{queuedCalls.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10 backdrop-blur-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/50 uppercase tracking-wider">Open Tickets</span>
              <Ticket className="h-4 w-4 text-purple-400" />
            </div>
            <p className="text-3xl font-bold text-white mt-2">{openTicketCount}</p>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10 backdrop-blur-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/50 uppercase tracking-wider">All Tickets</span>
              <Ticket className="h-4 w-4 text-white/40" />
            </div>
            <p className="text-3xl font-bold text-white mt-2">{ticketCount}</p>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10 backdrop-blur-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/50 uppercase tracking-wider">Your Status</span>
              <Headphones className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="text-lg font-bold text-white mt-2 capitalize">{status}</p>
          </CardContent>
        </Card>
      </div>

      {highlightTicketId && (
        <Card className="bg-gradient-to-r from-purple-500/10 to-indigo-500/10 border-purple-500/30">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-purple-200">Handoff ticket linked</p>
              <p className="text-xs text-white/50">Opened from agent flow — Ticket #{highlightTicketId}</p>
            </div>
            <Button
              size="sm"
              className="bg-purple-600 hover:bg-purple-500"
              onClick={() => onGoTickets(highlightTicketId)}
            >
              Open Ticket <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Vertical queues */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="border-b border-white/10">
            <CardTitle className="text-white text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-400" />
              Live Queues by Use Case
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {Object.keys(CS_VERTICALS).map((key) => {
              const meta = CS_VERTICALS[key];
              const waiting = queueByVertical[key]?.length || 0;
              return (
                <div
                  key={key}
                  className="flex items-center justify-between p-3 rounded-xl bg-black/20 border border-white/5 hover:border-white/15 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{meta.icon}</span>
                    <div>
                      <p className="text-sm font-medium text-white">{meta.label}</p>
                      <p className="text-[10px] text-white/40">{meta.queueLabel}</p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      waiting > 0
                        ? "border-amber-500/40 text-amber-300 bg-amber-500/10"
                        : "border-white/10 text-white/40"
                    }
                  >
                    {waiting} waiting
                  </Badge>
                </div>
              );
            })}
            {queuedCalls.length > 0 && (
              <div className="pt-2 space-y-2 border-t border-white/10">
                <p className="text-xs text-white/40 uppercase tracking-wider font-semibold">Ready to accept</p>
                {queuedCalls.slice(0, 3).map((call) => {
                  const v =
                    (call.context?.vertical as string) ||
                    (call.context?.gov_vertical as string) ||
                    call.queue_name;
                  return (
                    <div
                      key={call.session_id}
                      className="flex items-center justify-between gap-2 p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <VerticalBadge vertical={v} />
                          <span className="text-[10px] text-white/40 font-mono truncate">
                            {call.session_id.slice(0, 10)}…
                          </span>
                        </div>
                        <p className="text-xs text-white/60">
                          Priority {call.priority} · {Math.floor(Date.now() / 1000 - call.timestamp)}s wait
                        </p>
                      </div>
                      <Button size="sm" onClick={() => onAcceptCall(call)}>
                        Accept
                      </Button>
                    </div>
                  );
                })}
                {queuedCalls.length > 3 && (
                  <Button variant="ghost" size="sm" className="w-full text-white/60" onClick={onGoVoice}>
                    View all {queuedCalls.length} in Voice Console
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Use case map */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="border-b border-white/10">
            <CardTitle className="text-white text-base">Escalation Paths</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {(["ca", "lawyer", "police", "school", "hil_corporate"] as const).map((key) => {
              const meta = getVerticalMeta(key);
              return (
                <div
                  key={key}
                  className="p-3 rounded-xl border border-white/10 bg-gradient-to-r from-white/[0.03] to-transparent"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span>{meta.icon}</span>
                      <div>
                        <p className="text-sm font-medium text-white">{meta.label}</p>
                        <p className="text-[11px] text-white/45 mt-0.5">
                          Bot handoff → Ticket + {meta.queueLabel}
                        </p>
                      </div>
                    </div>
                    {meta.portalPath && (
                      <Link
                        href={meta.portalPath}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
                      >
                        Portal →
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
            <p className="text-[11px] text-white/35 pt-2 leading-relaxed">
              Parent orchestrator bots route to these verticals; all live handoffs land here with ticket context.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
