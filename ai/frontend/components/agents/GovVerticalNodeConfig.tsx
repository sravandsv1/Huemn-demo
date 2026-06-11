"use client";

import { lookupNodeDef } from "@/config/verticalNodes";
import { GovVertical } from "@/config/govPlatform";
import KnowledgeSourcePicker from "./KnowledgeSourcePicker";
import FormFieldsEditor, { FormFieldDef } from "./FormFieldsEditor";

interface Props {
  nodeType: string;
  vertical: GovVertical;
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

function TagInput({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <Field label={label} hint={hint}>
      <input
        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
        value={value.join(", ")}
        onChange={(e) =>
          onChange(
            e.target.value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          )
        }
        placeholder="item_one, item_two"
      />
    </Field>
  );
}

function ReadOnlyAction({ label, action }: { label: string; action: string }) {
  return (
    <Field label={label} hint="This action is fixed for this node type.">
      <div className="px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-xs font-mono text-emerald-300">
        {action}
      </div>
    </Field>
  );
}

const RAG_NODES: Record<string, string> = {
  ca_tax_advisor: "Tax circulars & firm memos",
  legal_research_kb: "Statutes, precedents & firm memos",
  police_policy_rag: "Department policy & procedures",
  school_lesson_rag: "Textbooks & class materials",
};

export default function GovVerticalNodeConfig({ nodeType, vertical, config, onChange }: Props) {
  const def = lookupNodeDef(nodeType);
  const set = (key: string, value: unknown) => onChange({ [key]: value });

  if (!def) return null;

  const panel = (
    <div className="p-3 bg-amber-500/10 rounded-lg border border-amber-500/25 space-y-3">
      <h4 className="text-sm font-semibold text-amber-100 flex items-center gap-2">
        <span>{def.icon}</span> {def.label}
      </h4>
      <p className="text-xs text-white/60 leading-relaxed">{def.description}</p>
    </div>
  );

  // —— Flow control ——
  if (nodeType === "start") {
    return (
      <>
        {panel}
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg space-y-3">
          <Field label="Welcome message" hint="Shown when the end user starts the flow.">
            <textarea
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
              rows={3}
              value={(config.message as string) || ""}
              onChange={(e) => set("message", e.target.value)}
            />
          </Field>
        </div>
      </>
    );
  }

  if (nodeType === "end") {
    return (
      <>
        {panel}
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg space-y-3">
          <Field label="Closing message" hint="Shown when the flow reaches this node.">
            <textarea
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
              rows={3}
              value={(config.final_message as string) || ""}
              onChange={(e) => set("final_message", e.target.value)}
            />
          </Field>
        </div>
      </>
    );
  }

  if (nodeType === "condition") {
    return (
      <>
        {panel}
        <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg space-y-2">
          <p className="text-xs text-white/70 leading-relaxed">
            Connect this node to multiple targets. Add connection labels on the canvas to define branch
            conditions (e.g. intent = gst_filing). First matching path wins.
          </p>
        </div>
      </>
    );
  }

  if (def.category !== "vertical") return panel;

  const intents = (config.intents as string[]) || [];
  const keywords = (config.keywords as string[]) || [];
  const skills = (config.skills as string[]) || [];
  const entities = (config.entities as string[]) || [];
  const knowledgeIds = (config.knowledge_source_ids as number[]) || [];
  const fields = (config.fields as FormFieldDef[]) || [];

  const renderBody = () => {
    switch (nodeType) {
      // —— CA ——
      case "ca_service_router":
        return (
          <>
            <TagInput
              label="Service intents"
              hint="Each intent can connect to a different branch on the canvas."
              value={intents}
              onChange={(v) => set("intents", v)}
            />
            <Field label="Confidence threshold" hint="Minimum score (0–1) to accept a detected intent.">
              <input
                type="number"
                step="0.05"
                min="0"
                max="1"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.confidence_threshold as number) ?? 0.65}
                onChange={(e) => set("confidence_threshold", parseFloat(e.target.value))}
              />
            </Field>
          </>
        );

      case "ca_tax_knowledge":
        return (
          <>
            <Field label="Search query template">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm font-mono"
                value={(config.query as string) || "{{last_user_message}}"}
                onChange={(e) => set("query", e.target.value)}
              />
            </Field>
            <Field label="Max excerpts">
              <input
                type="number"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.max_results as number) || 5}
                onChange={(e) => set("max_results", parseInt(e.target.value, 10))}
              />
            </Field>
            <KnowledgeSourcePicker
              selectedIds={knowledgeIds}
              onChange={(ids) => set("knowledge_source_ids", ids)}
              scopeHint={RAG_NODES.ca_tax_advisor}
            />
          </>
        );

      case "ca_tax_advisor":
        return (
          <>
            <Field label="System prompt">
              <textarea
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                rows={4}
                value={(config.system_prompt as string) || ""}
                onChange={(e) => set("system_prompt", e.target.value)}
              />
            </Field>
            <Field label="Temperature">
              <input
                type="number"
                step="0.1"
                min="0"
                max="1"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.temperature as number) ?? 0.3}
                onChange={(e) => set("temperature", parseFloat(e.target.value))}
              />
            </Field>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.use_rag !== false}
                onChange={(e) => set("use_rag", e.target.checked)}
              />
              Use knowledge base context (connect a RAG node upstream for retrieval)
            </label>
            <KnowledgeSourcePicker
              selectedIds={knowledgeIds}
              onChange={(ids) => set("knowledge_source_ids", ids)}
              scopeHint={RAG_NODES.ca_tax_advisor}
            />
          </>
        );

      case "ca_tax_intake_form":
        return (
          <>
            <Field label="Form title">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.title as string) || ""}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <FormFieldsEditor fields={fields} onChange={(f) => set("fields", f)} />
          </>
        );

      case "ca_document_vault":
        return (
          <>
            <Field label="Accepted file types" hint="Comma-separated: pdf, image, xlsx">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.accept as string) || "pdf,image,xlsx"}
                onChange={(e) => set("accept", e.target.value)}
              />
            </Field>
            <Field label="Max files per session">
              <input
                type="number"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.max_files as number) || 20}
                onChange={(e) => set("max_files", parseInt(e.target.value, 10))}
              />
            </Field>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={Boolean(config.ocr_enabled)}
                onChange={(e) => set("ocr_enabled", e.target.checked)}
              />
              Run OCR on scanned documents
            </label>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.link_to_case !== false}
                onChange={(e) => set("link_to_case", e.target.checked)}
              />
              Attach uploads to the active gov case
            </label>
            <p className="text-[10px] text-white/45">
              At runtime, end users see an upload widget in the flow runner — not a chat-only prompt.
            </p>
          </>
        );

      case "ca_approval_gate":
        return (
          <>
            <ReadOnlyAction label="Case action" action="create_gov_case" />
            <Field label="Initial case status">
              <select
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.status as string) || "intake"}
                onChange={(e) => set("status", e.target.value)}
              >
                <option value="intake">intake</option>
                <option value="review">review</option>
                <option value="approved">approved</option>
                <option value="filed">filed</option>
              </select>
            </Field>
            <Field label="Reviewer role required" hint="Only users with this role can approve in admin.">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.require_role as string) || "ca"}
                onChange={(e) => set("require_role", e.target.value)}
              />
            </Field>
          </>
        );

      case "ca_live_handoff":
      case "legal_counsel_handoff":
      case "police_supervisor_escalation":
      case "school_teacher_handoff":
        return (
          <>
            <p className="text-[11px] text-cyan-200/80 leading-relaxed">
              Creates a ticket in Customer Service and routes to the live agent queue. No LLM key required.
            </p>
            <Field label="Handoff message">
              <textarea
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                rows={2}
                value={(config.handoff_message as string) || ""}
                onChange={(e) => set("handoff_message", e.target.value)}
              />
            </Field>
            <TagInput label="Escalation keywords" value={keywords} onChange={(v) => set("keywords", v)} />
            <TagInput label="Route to skills" hint="Live agent queue skills." value={skills} onChange={(v) => set("skills", v)} />
            <Field label="Priority">
              <select
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.priority as string) || "high"}
                onChange={(e) => set("priority", e.target.value)}
              >
                <option value="normal">normal</option>
                <option value="high">high</option>
                <option value="critical">critical</option>
              </select>
            </Field>
          </>
        );

      case "ca_client_notify":
        return (
          <>
            <TagInput
              label="Channels"
              value={(config.channels as string[]) || ["email"]}
              onChange={(v) => set("channels", v)}
            />
            <Field label="Approved message template">
              <textarea
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                rows={2}
                value={((config.templates as Record<string, string>) || {}).approved || ""}
                onChange={(e) =>
                  set("templates", { ...(config.templates as object), approved: e.target.value })
                }
              />
            </Field>
            <Field label="Filed message template">
              <textarea
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                rows={2}
                value={((config.templates as Record<string, string>) || {}).filed || ""}
                onChange={(e) =>
                  set("templates", { ...(config.templates as object), filed: e.target.value })
                }
              />
            </Field>
          </>
        );

      // —— Lawyer ——
      case "legal_practice_router":
        return (
          <TagInput
            label="Practice area intents"
            hint="e.g. criminal, civil, family — wire each to a branch."
            value={intents}
            onChange={(v) => set("intents", v)}
          />
        );

      case "legal_intake_ai":
        return (
          <>
            <Field label="Intake system prompt" hint="Must NOT give legal advice — facts only.">
              <textarea
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                rows={4}
                value={(config.system_prompt as string) || ""}
                onChange={(e) => set("system_prompt", e.target.value)}
              />
            </Field>
            <Field label="Temperature">
              <input
                type="number"
                step="0.1"
                min="0"
                max="1"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.temperature as number) ?? 0.2}
                onChange={(e) => set("temperature", parseFloat(e.target.value))}
              />
            </Field>
          </>
        );

      case "legal_matter_form":
        return (
          <>
            <Field label="Form title">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.title as string) || ""}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <FormFieldsEditor fields={fields} onChange={(f) => set("fields", f)} />
          </>
        );

      case "legal_evidence_collector":
        return (
          <>
            <Field label="Accepted evidence types">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.accept as string) || "pdf,image,video"}
                onChange={(e) => set("accept", e.target.value)}
              />
            </Field>
            <Field label="Max files">
              <input
                type="number"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.max_files as number) || 30}
                onChange={(e) => set("max_files", parseInt(e.target.value, 10))}
              />
            </Field>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.chain_of_custody !== false}
                onChange={(e) => set("chain_of_custody", e.target.checked)}
              />
              Record chain-of-custody metadata on each upload
            </label>
          </>
        );

      case "legal_research_kb":
        return (
          <>
            <Field label="Search query template" hint="Use {{last_user_message}} for the user's question.">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm font-mono"
                value={(config.query as string) || "{{last_user_message}}"}
                onChange={(e) => set("query", e.target.value)}
              />
            </Field>
            <Field label="Max chunks to retrieve">
              <input
                type="number"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.max_results as number) || 5}
                onChange={(e) => set("max_results", parseInt(e.target.value, 10))}
              />
            </Field>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.cite_sources !== false}
                onChange={(e) => set("cite_sources", e.target.checked)}
              />
              Cite sources in downstream LLM responses
            </label>
            <KnowledgeSourcePicker
              selectedIds={knowledgeIds}
              onChange={(ids) => set("knowledge_source_ids", ids)}
              scopeHint={RAG_NODES.legal_research_kb}
            />
          </>
        );

      case "legal_conflict_check":
        return (
          <>
            <Field label="Party field to check" hint="Form field ID used for conflict lookup.">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.check_field as string) || "opposing_party"}
                onChange={(e) => set("check_field", e.target.value)}
              />
            </Field>
            <Field label="If conflict found">
              <select
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.action_on_conflict as string) || "block_and_notify"}
                onChange={(e) => set("action_on_conflict", e.target.value)}
              >
                <option value="block_and_notify">Block flow & notify partner</option>
                <option value="warn_only">Warn but continue</option>
              </select>
            </Field>
          </>
        );

      case "legal_matter_record":
        return (
          <>
            <ReadOnlyAction label="Case action" action="create_gov_case" />
            <Field label="Matter status">
              <select
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.default_status as string) || "intake"}
                onChange={(e) => set("default_status", e.target.value)}
              >
                <option value="intake">intake</option>
                <option value="active">active</option>
                <option value="closed">closed</option>
              </select>
            </Field>
          </>
        );

      // —— Police ——
      case "police_subject_extract":
        return (
          <TagInput
            label="Entities to extract"
            hint="Parsed from officer message before lookup."
            value={entities}
            onChange={(v) => set("entities", v)}
          />
        );

      case "police_record_lookup":
        return (
          <>
            <ReadOnlyAction label="Lookup action" action="police_lookup" />
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.require_auth !== false}
                onChange={(e) => set("require_auth", e.target.checked)}
              />
              Require authorized officer session
            </label>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.audit_every_access !== false}
                onChange={(e) => set("audit_every_access", e.target.checked)}
              />
              Write audit log on every lookup
            </label>
          </>
        );

      case "police_record_brief":
        return (
          <>
            <Field label="Brief system prompt">
              <textarea
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                rows={4}
                value={(config.system_prompt as string) || ""}
                onChange={(e) => set("system_prompt", e.target.value)}
              />
            </Field>
            <Field label="Temperature">
              <input
                type="number"
                step="0.1"
                min="0"
                max="0.3"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.temperature as number) ?? 0.1}
                onChange={(e) => set("temperature", parseFloat(e.target.value))}
              />
            </Field>
          </>
        );

      case "police_policy_rag":
        return (
          <>
            <Field label="Search query template">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm font-mono"
                value={(config.query as string) || "{{last_user_message}}"}
                onChange={(e) => set("query", e.target.value)}
              />
            </Field>
            <Field label="Max policy excerpts">
              <input
                type="number"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.max_results as number) || 3}
                onChange={(e) => set("max_results", parseInt(e.target.value, 10))}
              />
            </Field>
            <KnowledgeSourcePicker
              selectedIds={knowledgeIds}
              onChange={(ids) => set("knowledge_source_ids", ids)}
              scopeHint={RAG_NODES.police_policy_rag}
            />
          </>
        );

      case "police_incident_attach":
        return (
          <>
            <Field label="Accepted attachments">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.accept as string) || "pdf,image"}
                onChange={(e) => set("accept", e.target.value)}
              />
            </Field>
            <Field label="Max attachments">
              <input
                type="number"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.max_files as number) || 5}
                onChange={(e) => set("max_files", parseInt(e.target.value, 10))}
              />
            </Field>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.chain_of_custody !== false}
                onChange={(e) => set("chain_of_custody", e.target.checked)}
              />
              Chain of custody logging
            </label>
          </>
        );

      case "police_supervisor_escalation":
        return (
          <>
            <TagInput label="Escalation triggers" value={keywords} onChange={(v) => set("keywords", v)} />
            <Field label="Priority">
              <select
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.priority as string) || "critical"}
                onChange={(e) => set("priority", e.target.value)}
              >
                <option value="high">high</option>
                <option value="critical">critical</option>
              </select>
            </Field>
          </>
        );

      case "police_case_record":
        return (
          <>
            <ReadOnlyAction label="Case action" action="create_gov_case" />
            <Field label="Initial status">
              <select
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.status as string) || "intake"}
                onChange={(e) => set("status", e.target.value)}
              >
                <option value="intake">intake</option>
                <option value="active">active</option>
                <option value="closed">closed</option>
              </select>
            </Field>
          </>
        );

      case "police_audit_trail":
        return <ReadOnlyAction label="Audit action" action="gov_audit_log" />;

      // —— School ——
      case "school_student_router":
        return (
          <TagInput
            label="Student intents"
            hint="learn, take_exam, attendance, view_results, etc."
            value={intents}
            onChange={(v) => set("intents", v)}
          />
        );

      case "school_lesson_rag":
        return (
          <>
            <Field label="Search query template">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm font-mono"
                value={(config.query as string) || "{{last_user_message}}"}
                onChange={(e) => set("query", e.target.value)}
              />
            </Field>
            <Field label="Class filter (optional)" hint="Context variable, e.g. {{student_class}}">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm font-mono"
                value={(config.class_filter as string) || ""}
                onChange={(e) => set("class_filter", e.target.value)}
              />
            </Field>
            <Field label="Max textbook excerpts">
              <input
                type="number"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.max_results as number) || 5}
                onChange={(e) => set("max_results", parseInt(e.target.value, 10))}
              />
            </Field>
            <KnowledgeSourcePicker
              selectedIds={knowledgeIds}
              onChange={(ids) => set("knowledge_source_ids", ids)}
              scopeHint={RAG_NODES.school_lesson_rag}
            />
          </>
        );

      case "school_ai_tutor":
        return (
          <>
            <Field label="Tutor system prompt">
              <textarea
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                rows={4}
                value={(config.system_prompt as string) || ""}
                onChange={(e) => set("system_prompt", e.target.value)}
              />
            </Field>
            <Field label="Temperature">
              <input
                type="number"
                step="0.1"
                min="0"
                max="1"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.temperature as number) ?? 0.4}
                onChange={(e) => set("temperature", parseFloat(e.target.value))}
              />
            </Field>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.use_rag_context !== false}
                onChange={(e) => set("use_rag_context", e.target.checked)}
              />
              Use upstream Textbook Knowledge (RAG) context only
            </label>
          </>
        );

      case "school_exam_engine":
        return (
          <>
            <Field label="Exam title">
              <input
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.title as string) || ""}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={Boolean(config.timed)}
                onChange={(e) => set("timed", e.target.checked)}
              />
              Timed exam
            </label>
            {Boolean(config.timed) && (
              <Field label="Duration (minutes)">
                <input
                  type="number"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                  value={(config.duration_minutes as number) || 60}
                  onChange={(e) => set("duration_minutes", parseInt(e.target.value, 10))}
                />
              </Field>
            )}
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={Boolean(config.auto_grade)}
                onChange={(e) => set("auto_grade", e.target.checked)}
              />
              Auto-grade objective answers
            </label>
            <FormFieldsEditor
              fields={fields.length ? fields : (config.questions as FormFieldDef[]) || []}
              onChange={(f) => {
                set("fields", f);
                set("questions", f);
              }}
            />
          </>
        );

      case "school_attendance_node":
        return (
          <>
            <ReadOnlyAction label="Attendance action" action="mark_attendance" />
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.notify_parent_on_absent !== false}
                onChange={(e) => set("notify_parent_on_absent", e.target.checked)}
              />
              Notify parent when status is absent
            </label>
          </>
        );

      case "school_results_node":
        return (
          <>
            <Field label="Results action">
              <select
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                value={(config.action as string) || "publish_results"}
                onChange={(e) => set("action", e.target.value)}
              >
                <option value="publish_results">Publish results to student</option>
                <option value="submit_school_exam">Record exam submission</option>
              </select>
            </Field>
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={config.show_to_student !== false}
                onChange={(e) => set("show_to_student", e.target.checked)}
              />
              Visible in student portal
            </label>
          </>
        );

      default:
        return (
          <p className="text-xs text-amber-200/80">
            No dedicated editor for this node yet. Vertical: {vertical}
          </p>
        );
    }
  };

  return (
    <div className="space-y-3">
      {panel}
      <div className="p-3 bg-white/5 border border-white/10 rounded-lg space-y-3">{renderBody()}</div>
      <p className="text-[10px] text-white/35 font-mono">
        Engine: {def.baseType} · ID: {nodeType}
      </p>
    </div>
  );
}
