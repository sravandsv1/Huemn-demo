"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import {
  getAgent,
  getAgents,
  generateFlowFromPrompt,
  getAgentTemplate,
  createNode,
  createConnection,
  getIntegrations,
  createAgentIntegration,
  deleteAgentIntegration,
  getAgentTree,
} from "@/services/api";
import AgentAvatar from "@/components/agents/AgentAvatar";
import AgentTreePanel, { AgentTreeNode } from "@/components/agents/AgentTreePanel";
import { isHilCorporateAgent, HIL_PLATFORM } from "@/config/hilPlatform";
import { getGovVerticalMeta } from "@/config/govPlatform";

type SetupPayload = {
  prompt?: string;
  templateId?: string | null;
  platformMode?: string;
};

export default function AgentHubPage() {
  const params = useParams();
  const router = useRouter();
  const agentId = Number(params.id);
  const { token, isAuthenticated } = useAuthStore();

  const [agent, setAgent] = useState<Record<string, unknown> | null>(null);
  const [tree, setTree] = useState<AgentTreeNode | null>(null);
  const [parentAgents, setParentAgents] = useState<{ id: number; name: string }[]>([]);
  const [setupStatus, setSetupStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [setupMessage, setSetupMessage] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [availableAgents, setAvailableAgents] = useState<Array<{ id: number; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const setupStarted = useRef(false);

  const loadTree = useCallback(async () => {
    if (!token) return;
    const res = await getAgentTree(agentId, token);
    if (!res.error && res.id) {
      setTree(res as AgentTreeNode);
      setParentAgents((res.parent_agents as { id: number; name: string }[]) || []);
    }
  }, [agentId, token]);

  const runSetup = useCallback(
    async (payload: SetupPayload) => {
      if (!token) return;
      setSetupStatus("running");
      try {
        if (payload.prompt?.trim()) {
          setSetupMessage("Generating flow from your prompt…");
          const flowResult = await generateFlowFromPrompt(agentId, payload.prompt.trim(), token);
          if (flowResult.error) throw new Error(flowResult.error);
        } else if (payload.templateId) {
          setSetupMessage("Applying starter template…");
          const template = await getAgentTemplate(payload.templateId);
          if (template.error) throw new Error(template.error);
          const nodeNameToId: Record<string, number> = {};
          for (const nodeTemplate of template.nodes || []) {
            const nodeResponse = await createNode(
              {
                agent_id: agentId,
                node_type: nodeTemplate.node_type,
                name: nodeTemplate.name,
                label: nodeTemplate.label,
                config: nodeTemplate.config,
                position_x: nodeTemplate.position_x,
                position_y: nodeTemplate.position_y,
              },
              token
            );
            if (nodeResponse?.id) nodeNameToId[nodeTemplate.name] = nodeResponse.id;
          }
          for (const conn of template.connections || []) {
            const sourceId = nodeNameToId[conn.source];
            const targetId = nodeNameToId[conn.target];
            if (sourceId && targetId) {
              await createConnection(
                {
                  agent_id: agentId,
                  source_node_id: sourceId,
                  target_node_id: targetId,
                  label: conn.label || "",
                  condition: conn.condition || {},
                  priority: conn.priority || 0,
                },
                token
              );
            }
          }
        }
        setSetupStatus("done");
        setSetupMessage("Your agent is ready. Click the bot to customize the flow.");
        sessionStorage.removeItem(`agent_setup_${agentId}`);
      } catch (e) {
        setSetupStatus("error");
        setSetupMessage(e instanceof Error ? e.message : "Setup failed");
      }
    },
    [agentId, token]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    if (!token) return;

    (async () => {
      setLoading(true);
      const res = await getAgent(agentId, token);
      if (res.error) {
        router.replace("/agents");
        return;
      }
      setAgent(res);
      await loadTree();

      if (!setupStarted.current) {
        setupStarted.current = true;
        const raw = sessionStorage.getItem(`agent_setup_${agentId}`);
        if (raw) {
          try {
            const payload = JSON.parse(raw) as SetupPayload;
            await runSetup(payload);
          } catch {
            setSetupStatus("error");
          }
        } else {
          setSetupStatus("done");
        }
      }
      setLoading(false);
    })();
  }, [agentId, token, isAuthenticated, router, loadTree, runSetup]);

  const openLinkModal = async () => {
    if (!token) return;
    const all = await getAgents(token);
    if (Array.isArray(all)) {
      const integrated = await getIntegrations(agentId, token);
      const linked = new Set(
        Array.isArray(integrated) ? integrated.map((i: { sub_agent_id: number }) => i.sub_agent_id) : []
      );
      setAvailableAgents(
        all.filter((a: { id: number }) => a.id !== agentId && !linked.has(a.id))
      );
    }
    setLinkOpen(true);
  };

  const linkChild = async (childId: number) => {
    if (!token) return;
    await createAgentIntegration(
      {
        master_agent_id: agentId,
        sub_agent_id: childId,
        name: `Child bot #${childId}`,
        pass_context: true,
        merge_response: true,
      },
      token
    );
    setLinkOpen(false);
    await loadTree();
  };

  const unlinkChild = async (integrationId: number) => {
    if (!token) return;
    await deleteAgentIntegration(integrationId, token);
    await loadTree();
  };

  if (loading || !agent) {
    return (
      <div className="min-h-screen text-white flex items-center justify-center">
        <p className="text-white/50">Loading agent workspace…</p>
      </div>
    );
  }

  const settings = (agent.settings as Record<string, unknown>) || {};
  const isHil = isHilCorporateAgent(settings);
  const govMeta = settings.gov_vertical
    ? getGovVerticalMeta(settings.gov_vertical as "ca" | "lawyer" | "police" | "school")
    : null;

  return (
    <div className="min-h-screen text-white p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link href="/agents" className="text-violet-400 hover:underline text-sm">
              ← All Agents
            </Link>
            <h1 className="text-3xl font-bold mt-2">{String(agent.name)}</h1>
            <p className="text-white/60 text-sm mt-1">
              Agent workspace — customize flow, link child bots, run tests
            </p>
            <div className="flex gap-2 mt-2 flex-wrap">
              {isHil && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-200 border border-violet-500/30">
                  {HIL_PLATFORM.icon} HIL
                </span>
              )}
              {govMeta && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-500/30">
                  {govMeta.icon} {govMeta.label}
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/agents/${agentId}/run`}
              className="px-4 py-2 text-sm bg-cyan-500/20 border border-cyan-500/30 rounded-lg text-cyan-100"
            >
              Run Flow
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-xl flex flex-col items-center justify-center min-h-[420px]">
            {setupStatus === "running" && (
              <p className="text-sm text-violet-200 mb-6 animate-pulse">{setupMessage}</p>
            )}
            {setupStatus === "error" && (
              <p className="text-sm text-red-300 mb-6">{setupMessage}</p>
            )}
            {setupStatus === "done" && !setupMessage.includes("Generating") && (
              <p className="text-sm text-white/50 mb-6 text-center max-w-md">
                {setupMessage || "Click your agent to open the flow builder and customize nodes."}
              </p>
            )}

            <AgentAvatar
              name={String(agent.name)}
              active={setupStatus !== "running"}
              size="lg"
              onClick={() => router.push(`/agents/${agentId}`)}
            />

            <p className="mt-6 text-lg font-medium text-white/90">{String(agent.name)}</p>
            <p className="text-sm text-white/45 mt-1">
              {(agent.node_count as number) || 0} flow nodes
            </p>

            <button
              type="button"
              onClick={() => router.push(`/agents/${agentId}`)}
              className="mt-8 px-6 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              Open Flow Builder
            </button>
          </div>

          <div className="space-y-4">
            {tree && <AgentTreePanel tree={tree} parentAgents={parentAgents} />}

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">
                Child Bots
              </h3>
              <button
                type="button"
                onClick={openLinkModal}
                className="w-full py-2 text-sm bg-violet-500/20 border border-violet-500/40 rounded-lg text-violet-100 hover:bg-violet-500/30"
              >
                + Link existing bot
              </button>
              {tree?.children?.map((child) => (
                <div
                  key={child.id}
                  className="mt-2 flex items-center justify-between text-xs bg-black/20 rounded-lg px-3 py-2"
                >
                  <span className="truncate">{child.name}</span>
                  {child.integration_id && (
                    <button
                      type="button"
                      className="text-red-300/80 hover:text-red-200 ml-2"
                      onClick={() => unlinkChild(child.integration_id!)}
                    >
                      Unlink
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {linkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-md w-full max-h-[70vh] overflow-y-auto">
            <h3 className="font-semibold mb-4">Link child bot</h3>
            {availableAgents.length === 0 ? (
              <p className="text-sm text-white/50 mb-4">No other agents available.</p>
            ) : (
              <ul className="space-y-2 mb-4">
                {availableAgents.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => linkChild(a.id)}
                      className="w-full text-left px-3 py-2 rounded-lg bg-white/5 hover:bg-violet-500/20 text-sm"
                    >
                      {a.name} <span className="text-white/40">#{a.id}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => setLinkOpen(false)}
              className="text-sm text-white/60 hover:text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
