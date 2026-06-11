"use client";

import { lookupHilNodeDef } from "@/config/hilNodes";
import KnowledgeSourcePicker from "./KnowledgeSourcePicker";
import FormFieldsEditor, { FormFieldDef } from "./FormFieldsEditor";

interface Props {
  nodeType: string;
  config: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-white/70 mb-1">{label}</label>
      {hint && <p className="text-[10px] text-white/45 mb-1">{hint}</p>}
      {children}
    </div>
  );
}

export default function HilNodeConfig({ nodeType, config, onChange }: Props) {
  const def = lookupHilNodeDef(nodeType);
  const set = (key: string, value: unknown) => onChange({ [key]: value });

  if (!def) return null;

  const panel = (
    <div className="p-3 bg-violet-500/10 rounded-lg border border-violet-500/25 space-y-2">
      <h4 className="text-sm font-semibold text-violet-100 flex items-center gap-2">
        <span>{def.icon}</span> {def.label}
      </h4>
      <p className="text-xs text-white/60 leading-relaxed">{def.description}</p>
      <p className="text-[10px] text-white/40">
        Replaces: {def.replaces.slice(0, 5).join(", ")}
        {def.replaces.length > 5 ? "…" : ""}
      </p>
      {config.requires_llm_key ? (
        <p className="text-[10px] text-amber-300/90">Requires LLM API key in Settings when this mode runs.</p>
      ) : (
        <p className="text-[10px] text-emerald-300/90">Runs without LLM key — configure integrations after build.</p>
      )}
    </div>
  );

  if (nodeType === "start") {
    return (
      <>
        {panel}
        <Field label="Welcome message">
          <textarea
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            rows={3}
            value={(config.message as string) || ""}
            onChange={(e) => set("message", e.target.value)}
          />
        </Field>
      </>
    );
  }

  if (nodeType === "end") {
    return (
      <>
        {panel}
        <Field label="Final message">
          <textarea
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            rows={2}
            value={(config.final_message as string) || ""}
            onChange={(e) => set("final_message", e.target.value)}
          />
        </Field>
      </>
    );
  }

  if (nodeType === "hil_agent") {
    const mode = (config.agent_mode as string) || "chat";
    return (
      <>
        {panel}
        <Field label="Agent mode" hint="Select capability — no separate Vision/Voice/OCR nodes needed.">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={mode}
            onChange={(e) => {
              const m = e.target.value;
              set("agent_mode", m);
              set("requires_llm_key", m !== "router");
            }}
          >
            <option value="router">Router / Intent (no LLM)</option>
            <option value="chat">Chat</option>
            <option value="vision">Vision</option>
            <option value="voice">Voice</option>
            <option value="planner">Planner</option>
            <option value="extractor">Extractor</option>
            <option value="decision">Decision</option>
            <option value="generator">Generator</option>
          </select>
        </Field>
        {mode === "router" && (
          <Field label="Intents (comma-separated)">
            <input
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
              value={((config.intents as string[]) || []).join(", ")}
              onChange={(e) =>
                set(
                  "intents",
                  e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                )
              }
            />
          </Field>
        )}
        {mode !== "router" && (
          <>
            <Field label="System prompt">
              <textarea
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                rows={4}
                value={(config.system_prompt as string) || ""}
                onChange={(e) => set("system_prompt", e.target.value)}
              />
            </Field>
            <Field label="Model">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.model as string) || "gpt-4o"}
                onChange={(e) => set("model", e.target.value)}
              />
            </Field>
          </>
        )}
      </>
    );
  }

  if (nodeType === "hil_knowledge") {
    return (
      <>
        {panel}
        <Field label="Knowledge mode">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={(config.knowledge_mode as string) || "rag"}
            onChange={(e) => set("knowledge_mode", e.target.value)}
          >
            <option value="rag">RAG retrieval</option>
            <option value="ocr">OCR / Docling</option>
            <option value="ingestion">Website ingestion</option>
            <option value="embeddings">Embeddings</option>
            <option value="vector_search">Vector search</option>
          </select>
        </Field>
        <KnowledgeSourcePicker
          selectedIds={(config.knowledge_source_ids as number[]) || []}
          onChange={(ids) => set("knowledge_source_ids", ids)}
          scopeHint={(config.scope as string) || "enterprise"}
        />
        <Field label="Query template">
          <input
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm font-mono"
            value={(config.query as string) || "{{last_user_message}}"}
            onChange={(e) => set("query", e.target.value)}
          />
        </Field>
      </>
    );
  }

  if (nodeType === "hil_action") {
    return (
      <>
        {panel}
        <Field label="Execution mode">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={(config.action_mode as string) || "hybrid"}
            onChange={(e) => set("action_mode", e.target.value)}
          >
            <option value="deterministic">Deterministic (selectors first)</option>
            <option value="agentic">Agentic (vision fallback)</option>
            <option value="hybrid">Hybrid (deterministic → semantic → vision)</option>
          </select>
        </Field>
        <Field label="Automation target">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={(config.automation_target as string) || "browser"}
            onChange={(e) => set("automation_target", e.target.value)}
          >
            <option value="browser">Browser / Playwright</option>
            <option value="desktop">Desktop</option>
            <option value="terminal">Terminal</option>
            <option value="filesystem">Filesystem</option>
          </select>
        </Field>
      </>
    );
  }

  if (nodeType === "hil_interaction") {
    const mode = (config.interaction_mode as string) || "handoff";
    return (
      <>
        {panel}
        <Field label="Interaction mode">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={mode}
            onChange={(e) => set("interaction_mode", e.target.value)}
          >
            <option value="handoff">Live handoff (Customer Service)</option>
            <option value="approval">Human approval gate</option>
            <option value="form">Rich form / UI</option>
            <option value="cobrowse">Co-browse session</option>
            <option value="escalation">Supervisor escalation</option>
          </select>
        </Field>
        {mode === "handoff" && (
          <>
            <Field label="Handoff message">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.handoff_message as string) || ""}
                onChange={(e) => set("handoff_message", e.target.value)}
              />
            </Field>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={Boolean(config.force_handoff)}
                onChange={(e) => set("force_handoff", e.target.checked)}
              />
              Always hand off when this node runs
            </label>
          </>
        )}
        {mode === "form" && (
          <FormFieldsEditor
            fields={(config.fields as FormFieldDef[]) || []}
            onChange={(fields) => set("fields", fields)}
          />
        )}
      </>
    );
  }

  if (nodeType === "hil_integration") {
    return (
      <>
        {panel}
        <Field label="Integration mode">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={(config.integration_mode as string) || "api"}
            onChange={(e) => set("integration_mode", e.target.value)}
          >
            <option value="api">REST API</option>
            <option value="webhook">Webhook</option>
            <option value="connector">SaaS connector</option>
            <option value="database">Database</option>
            <option value="crm">CRM / Ticketing</option>
          </select>
        </Field>
        <Field label="Endpoint URL" hint="Store secrets in Settings → vault after flow is built.">
          <input
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm font-mono"
            value={(config.url as string) || ""}
            onChange={(e) => set("url", e.target.value)}
            placeholder="https://api.example.com/v1/..."
          />
        </Field>
      </>
    );
  }

  if (nodeType === "hil_logic") {
    return (
      <>
        {panel}
        <Field label="Logic mode">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={(config.logic_mode as string) || "branch"}
            onChange={(e) => set("logic_mode", e.target.value)}
          >
            <option value="branch">Branch / condition</option>
            <option value="intent_route">Intent routing</option>
            <option value="loop">Loop</option>
            <option value="parallel">Parallel fan-out</option>
            <option value="fallback">Fallback handler</option>
          </select>
        </Field>
      </>
    );
  }

  if (nodeType === "hil_memory") {
    return (
      <>
        {panel}
        <Field label="Memory mode">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={(config.memory_mode as string) || "session"}
            onChange={(e) => set("memory_mode", e.target.value)}
          >
            <option value="session">Session context</option>
            <option value="variable">Runtime variables</option>
            <option value="long_term">Long-term memory</option>
          </select>
        </Field>
        <Field label="Output variable">
          <input
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm font-mono"
            value={(config.output_variable as string) || "context_snapshot"}
            onChange={(e) => set("output_variable", e.target.value)}
          />
        </Field>
      </>
    );
  }

  if (nodeType === "hil_deployment") {
    return (
      <>
        {panel}
        <Field label="Deployment mode">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={(config.deployment_mode as string) || "publish"}
            onChange={(e) => set("deployment_mode", e.target.value)}
          >
            <option value="publish">Publish bot</option>
            <option value="export">Export workflow</option>
            <option value="websdk">WebSDK embed</option>
            <option value="version">Version / rollback</option>
          </select>
        </Field>
        <Field label="Runtime tier">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={(config.runtime_tier as string) || "standard"}
            onChange={(e) => set("runtime_tier", e.target.value)}
          >
            <option value="starter">Starter (1 vCPU / 2 GB)</option>
            <option value="standard">Standard (2 vCPU / 4 GB)</option>
            <option value="pro">Pro (4 vCPU / 8 GB)</option>
            <option value="enterprise">Enterprise (8+ vCPU / 16+ GB)</option>
          </select>
        </Field>
      </>
    );
  }

  if (nodeType === "hil_control") {
    return (
      <>
        {panel}
        <Field label="Control mode">
          <select
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={(config.control_mode as string) || "wait"}
            onChange={(e) => set("control_mode", e.target.value)}
          >
            <option value="wait">Wait / delay</option>
            <option value="retry">Retry</option>
            <option value="timeout">Timeout</option>
            <option value="cache">Cache results</option>
            <option value="schedule">Schedule</option>
            <option value="throttle">Throttle concurrency</option>
          </select>
        </Field>
        <Field label="Delay (seconds)">
          <input
            type="number"
            min={0}
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
            value={Number(config.delay_seconds) || 1}
            onChange={(e) => set("delay_seconds", Number(e.target.value))}
          />
        </Field>
      </>
    );
  }

  return panel;
}
