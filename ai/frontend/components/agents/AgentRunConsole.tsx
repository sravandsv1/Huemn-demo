"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { processAgentMessage } from "@/services/api";
import { getGovVerticalMeta, GovVertical } from "@/config/govPlatform";
import { lookupNodeDef } from "@/config/verticalNodes";

interface AgentRunConsoleProps {
  agent: {
    id: number;
    name: string;
    description?: string;
    welcome_message?: string;
    settings?: { gov_vertical?: GovVertical };
  };
  developerMode?: boolean;
}

type FlowMessage = {
  role: string;
  content: string;
  metadata?: Record<string, unknown>;
  trace?: Array<Record<string, unknown>>;
};

type FormField = {
  id: string;
  label: string;
  type: string;
  required?: boolean;
  options?: string[];
};

function FlowForm({
  payload,
  onSubmit,
  disabled,
}: {
  payload: Record<string, unknown>;
  onSubmit: (data: Record<string, string>) => void;
  disabled: boolean;
}) {
  const fields = (payload.fields as FormField[]) || [];
  const [values, setValues] = useState<Record<string, string>>({});

  return (
    <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-4 space-y-3">
      <h4 className="text-sm font-semibold text-teal-100">{String(payload.title || "Form")}</h4>
      {fields.map((f) => (
        <div key={f.id}>
          <label className="text-xs text-white/70 block mb-1">
            {f.label}
            {f.required && <span className="text-red-300"> *</span>}
          </label>
          {f.type === "textarea" ? (
            <textarea
              className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-sm"
              rows={3}
              value={values[f.id] || ""}
              onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
            />
          ) : f.type === "select" ? (
            <select
              className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-sm"
              value={values[f.id] || ""}
              onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
            >
              <option value="">Select…</option>
              {(f.options || []).map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : (
            <input
              className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-sm"
              value={values[f.id] || ""}
              onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
            />
          )}
        </div>
      ))}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSubmit(values)}
        className="px-4 py-2 bg-teal-500/30 text-teal-100 rounded-lg text-sm border border-teal-500/40 hover:bg-teal-500/40 disabled:opacity-50"
      >
        Submit Form
      </button>
    </div>
  );
}

function FileUploadPanel({
  payload,
  onUpload,
  disabled,
}: {
  payload: Record<string, unknown>;
  onUpload: (files: FileList) => void;
  disabled: boolean;
}) {
  return (
    <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-4">
      <h4 className="text-sm font-semibold text-violet-100 mb-2">
        {String(payload.title || "Upload Documents")}
      </h4>
      <p className="text-xs text-white/50 mb-3">Accepted: {String(payload.accept || "pdf, image")}</p>
      <input
        type="file"
        multiple
        disabled={disabled}
        accept=".pdf,.png,.jpg,.jpeg,.xlsx,.doc,.docx"
        className="text-sm text-white/70"
        onChange={(e) => e.target.files && onUpload(e.target.files)}
      />
    </div>
  );
}

export default function AgentRunConsole({ agent, developerMode = false }: AgentRunConsoleProps) {
  const { token } = useAuthStore();
  const vertical = agent.settings?.gov_vertical;
  const meta = vertical ? getGovVerticalMeta(vertical) : null;
  const [messages, setMessages] = useState<FlowMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [activeTrace, setActiveTrace] = useState<Array<Record<string, unknown>>>([]);
  const [pendingForm, setPendingForm] = useState<Record<string, unknown> | null>(null);
  const [pendingUpload, setPendingUpload] = useState<Record<string, unknown> | null>(null);
  const started = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pendingForm, pendingUpload]);

  const applyResponse = useCallback((res: Record<string, unknown>, userText?: string) => {
    if (res.session_id) setSessionId(String(res.session_id));
    const meta = (res.metadata as Record<string, unknown>) || {};
    const payload = (meta.payload as Record<string, unknown>) || {};
    const trace = (res.debug_trace as Array<Record<string, unknown>>) || [];
    if (trace.length) setActiveTrace(trace);

    if (payload.type === "handoff" && payload.url) {
      setPendingForm(null);
      setPendingUpload(null);
    } else if (meta.awaiting_input === "form" && payload.type === "form") {
      setPendingForm(payload);
      setPendingUpload(null);
    } else if (meta.awaiting_input === "file_upload" && payload.type === "file_upload") {
      setPendingUpload(payload);
      setPendingForm(null);
    } else {
      setPendingForm(null);
      setPendingUpload(null);
    }

    const reply = String(res.response || res.message || res.content || "");
    if (reply || meta.rich_content) {
      setMessages((m) => [
        ...m,
        ...(userText ? [{ role: "user", content: userText }] : []),
        { role: "assistant", content: reply, metadata: meta, trace },
      ]);
    }
  }, []);

  const runMessage = useCallback(
    async (message: string, extraContext?: Record<string, unknown>) => {
      if (!token) return;
      setLoading(true);
      try {
        const res = await processAgentMessage(
          {
            agent_id: agent.id,
            message,
            session_id: sessionId,
            context: extraContext,
          },
          token
        );
        if (res.error) throw new Error(res.error);
        applyResponse(res, message && !extraContext?.form_submission ? message : undefined);
      } catch {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: "Flow execution failed. Check agent configuration." },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [agent.id, token, sessionId, applyResponse]
  );

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    runMessage("", { event: "session_start" });
  }, [token, runMessage]);

  const send = () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    runMessage(text);
  };

  const submitForm = (data: Record<string, string>) => {
    runMessage("Form submitted", { form_submission: data });
  };

  const handleUpload = async (files: FileList) => {
    const names = Array.from(files).map((f) => f.name);
    runMessage(`Uploaded: ${names.join(", ")}`, {
      uploaded_files: names.map((name) => ({ name, status: "received" })),
    });
  };

  const traceLabels = activeTrace.map((step) => {
    const vn = step.metadata && (step.metadata as Record<string, unknown>).vertical_node;
    const type = String(vn || step.node_type || step.node_name || "step");
    const def = lookupNodeDef(type);
    return {
      label: def?.label || String(step.node_name || type),
      icon: def?.icon || "•",
      status: String(step.status || "completed"),
    };
  });

  return (
    <div className="min-h-screen text-white">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            {developerMode ? (
              <Link href={`/agents/${agent.id}`} className="text-blue-400 hover:underline text-sm">
                ← Back to Flow Builder
              </Link>
            ) : (
              <Link href="/agents" className="text-blue-400 hover:underline text-sm">
                ← Back
              </Link>
            )}
            <h1 className="text-2xl font-bold mt-2 flex items-center gap-2">
              {meta?.icon} {agent.name}
            </h1>
            <p className="text-white/60 text-sm mt-1">
              {agent.description || "Interactive bot flow — forms, uploads, and routed steps"}
            </p>
          </div>
          {developerMode && (
            <Link
              href={`/agents/${agent.id}`}
              className="px-4 py-2 text-sm bg-purple-500/20 text-purple-200 rounded-lg border border-purple-500/30"
            >
              Edit Flow Nodes
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4">
          <aside className="bg-white/5 border border-white/10 rounded-2xl p-4 h-fit backdrop-blur-xl">
            <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">Flow Steps</h3>
            {traceLabels.length === 0 ? (
              <p className="text-xs text-white/40">Steps appear as the flow runs…</p>
            ) : (
              <ol className="space-y-2">
                {traceLabels.map((s, i) => (
                  <li
                    key={i}
                    className={`text-xs flex items-center gap-2 px-2 py-1.5 rounded-lg ${
                      s.status === "error" ? "bg-red-500/10 text-red-200" : "bg-white/5 text-white/70"
                    }`}
                  >
                    <span>{s.icon}</span>
                    <span className="truncate">{s.label}</span>
                  </li>
                ))}
              </ol>
            )}
          </aside>

          <div className="bg-white/5 border border-white/10 rounded-2xl backdrop-blur-xl flex flex-col min-h-[520px]">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && !loading && (
                <p className="text-white/50 text-sm">
                  {agent.welcome_message || "Starting your configured flow…"}
                </p>
              )}
              {messages.map((m, i) => (
                <div key={i}>
                  <div
                    className={`max-w-[90%] p-3 rounded-xl text-sm ${
                      m.role === "user"
                        ? "ml-auto bg-blue-500/25 border border-blue-500/30"
                        : "bg-white/5 border border-white/10"
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.metadata?.vertical_node && (
                    <p className="text-[10px] text-white/30 mt-1 font-mono">
                      node: {String(m.metadata.vertical_node)}
                    </p>
                  )}
                </div>
              ))}

              {pendingForm && (
                <FlowForm payload={pendingForm} onSubmit={submitForm} disabled={loading} />
              )}
              {pendingUpload && (
                <FileUploadPanel payload={pendingUpload} onUpload={handleUpload} disabled={loading} />
              )}
              {messages.map((m, i) => {
                const pl = m.metadata?.payload as Record<string, unknown> | undefined;
                if (pl?.type !== "handoff" || !pl.url) return null;
                return (
                  <a
                    key={`handoff-${i}`}
                    href={String(pl.url)}
                    className="inline-flex px-4 py-2 bg-orange-500/20 border border-orange-500/40 text-orange-100 rounded-lg text-sm hover:bg-orange-500/30"
                  >
                    {String(pl.label || "Open Customer Service")} (Ticket #{String(pl.ticket_id)})
                  </a>
                );
              })}
              <div ref={endRef} />
            </div>

            <div className="p-4 border-t border-white/10 flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !loading && send()}
                disabled={loading}
                className="flex-1 px-4 py-3 bg-black/30 border border-white/10 rounded-xl"
                placeholder="Message the flow (intents, questions, IDs)…"
              />
              <button
                onClick={send}
                disabled={loading || !input.trim()}
                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl font-medium disabled:opacity-50"
              >
                {loading ? "…" : "Send"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
