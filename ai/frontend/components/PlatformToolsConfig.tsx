"use client";

import { useState } from "react";
import Link from "next/link";
import ConnectorConfig from "@/components/ConnectorConfig";
import {
  PLATFORM_TOOLS_NAV,
  TOOL_DISPLAY_NAMES,
  getConnectorsForTool,
} from "@/config/platformCatalog";
import { TOOLS } from "@/config/tools";

const CONFIGURABLE_TOOLS = [
  { id: TOOLS.CUSTOMER_SERVICE, slug: "customer-service" },
  { id: TOOLS.KNOWLEDGE_AI, slug: "knowledge-ai" },
  { id: TOOLS.HR_SERVICES, slug: "hr-services" },
  { id: TOOLS.STATUS_UPDATER, slug: "status-updater" },
  { id: TOOLS.TICKET_ASSIGNER, slug: "ticket-assigner" },
  { id: TOOLS.TICKET_SOLVER, slug: "ticket-solver" },
  { id: TOOLS.ANALYTICS_DASHBOARD, slug: "analytics-dashboard" },
  { id: "agent_builder", slug: "agent-builder" },
  { id: "crm", slug: "crm" },
  { id: "voice_studio", slug: "voice" },
];

export default function PlatformToolsConfig() {
  const [activeTool, setActiveTool] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20">
        <h3 className="text-lg font-semibold text-white mb-1">Tools & Connector Mappings</h3>
        <p className="text-sm text-white/60">
          Each tool can run in <strong className="text-white/80">integrated</strong> mode (sync with external systems) or{" "}
          <strong className="text-white/80">independent</strong> mode. Configure credentials per tool below.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {CONFIGURABLE_TOOLS.map((tool) => {
          const connectors = getConnectorsForTool(tool.id);
          const nav = PLATFORM_TOOLS_NAV.find((t) => t.toolId === tool.id || t.id === tool.slug);
          return (
            <div
              key={tool.id}
              className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-colors"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h4 className="font-semibold text-white flex items-center gap-2">
                    <span>{nav?.icon || "🔧"}</span>
                    {TOOL_DISPLAY_NAMES[tool.id] || tool.id}
                  </h4>
                  {nav?.description && (
                    <p className="text-xs text-white/45 mt-1">{nav.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTool(tool.id)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shrink-0"
                >
                  Configure
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {connectors.slice(0, 6).map((c) => (
                  <span
                    key={c.value}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-white/50"
                  >
                    {c.icon} {c.label}
                  </span>
                ))}
                {connectors.length > 6 && (
                  <span className="text-[10px] text-white/40">+{connectors.length - 6} more</span>
                )}
              </div>
              {nav?.path && (
                <Link href={nav.path} className="text-[11px] text-indigo-400 hover:text-indigo-300 mt-3 inline-block">
                  Open tool →
                </Link>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-4 rounded-xl bg-white/5 border border-white/10">
        <h4 className="text-sm font-semibold text-white mb-3">Platform portals (no external connectors)</h4>
        <div className="flex flex-wrap gap-2">
          {PLATFORM_TOOLS_NAV.filter((t) => t.category === "platform").map((t) => (
            <Link
              key={t.id}
              href={t.path}
              className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white/80 hover:bg-white/10"
            >
              {t.icon} {t.name}
            </Link>
          ))}
        </div>
      </div>

      {activeTool && (
        <div className="rounded-xl border border-white/10 overflow-hidden">
          <ConnectorConfig currentTool={activeTool} onClose={() => setActiveTool(null)} />
        </div>
      )}
    </div>
  );
}
