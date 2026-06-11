"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { createAgent, getAgentTemplates, getAgentTemplate } from "@/services/api";
import Link from "next/link";
import { GOV_VERTICALS, GovVertical } from "@/config/govPlatform";
import { HIL_PLATFORM, getHilAgentSettings } from "@/config/hilPlatform";

const VALID_VERTICALS: GovVertical[] = ["ca", "lawyer", "police", "school"];

function NewAgentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, token } = useAuthStore();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    agent_type: "chatbot",
    system_prompt: "",
    welcome_message: "",
    fallback_message: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [designMode, setDesignMode] = useState<"prompt" | "manual">("prompt");
  const [prompt, setPrompt] = useState("");
  const [platformMode, setPlatformMode] = useState<"standard" | "gov" | "hil">("standard");
  const [selectedGovVertical, setSelectedGovVertical] = useState<GovVertical | null>(null);

  useEffect(() => {
    loadTemplates();
  }, []);

  useEffect(() => {
    const v = searchParams.get("vertical");
    if (v && VALID_VERTICALS.includes(v as GovVertical)) {
      setPlatformMode("gov");
      setSelectedGovVertical(v as GovVertical);
    }
    if (searchParams.get("hil") === "1" || v === "hil") {
      setPlatformMode("hil");
      setDesignMode("prompt");
      setFormData((prev) => ({
        ...prev,
        name: prev.name || "HIL Corporate Agent",
        description: HIL_PLATFORM.description,
      }));
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/auth/login");
    }
  }, [isAuthenticated, router]);

  const loadTemplates = async () => {
    try {
      const response = await getAgentTemplates();
      if (!response.error && Array.isArray(response)) {
        setTemplates(response);
      }
    } catch (err) {
      console.error("Failed to load templates:", err);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  const handleTemplateSelect = async (templateId: string) => {
    if (!token) return;
    setSelectedTemplate(templateId);
    setLoading(true);

    try {
      const template = await getAgentTemplate(templateId);
      if (template.error) {
        alert("Failed to load template");
        return;
      }

      setFormData({
        name: template.name,
        description: template.description,
        agent_type: template.agent_type,
        system_prompt: template.system_prompt || "",
        welcome_message: template.welcome_message || "",
        fallback_message: template.fallback_message || "",
      });

      setShowTemplates(false);
    } catch (err) {
      alert("Failed to load template");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    if (platformMode === "gov" && !selectedGovVertical) {
      setError("Please select a Gov vertical (CA, Legal, Police, or School).");
      return;
    }

    if (platformMode === "hil" && designMode === "prompt" && !prompt.trim()) {
      setError("Describe your enterprise goal in the prompt — HIL will generate the 9-node flow.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const govTemplate = selectedGovVertical
        ? GOV_VERTICALS.find((v) => v.id === selectedGovVertical)
        : null;

      const payload = {
        ...formData,
        settings:
          platformMode === "gov" && selectedGovVertical
            ? { node_profile: "gov_minimal", gov_vertical: selectedGovVertical }
            : platformMode === "hil"
              ? getHilAgentSettings()
              : undefined,
      };

      const response = await createAgent(payload, token);
      if (response.error) {
        setError(response.error);
        return;
      }

      if (!response.id) return;

      const templateIdToApply =
        platformMode === "hil" && designMode === "prompt"
          ? null
          : selectedTemplate ||
            (platformMode === "gov" && govTemplate ? govTemplate.templateId : null) ||
            (platformMode === "hil" && designMode === "manual" ? HIL_PLATFORM.templateId : null);

      sessionStorage.setItem(
        `agent_setup_${response.id}`,
        JSON.stringify({
          prompt: designMode === "prompt" ? prompt.trim() : "",
          templateId: templateIdToApply,
          platformMode,
        })
      );

      router.push(`/agents/${response.id}/hub`);
    } catch (err) {
      setError("Failed to create agent");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen text-white relative">
      <div className="relative z-10 p-6 min-h-screen">
        <div className="max-w-3xl mx-auto">
          <Link href="/agents" className="text-blue-400 hover:underline mb-4 inline-block">
            ← Back to Agents
          </Link>

          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold mb-2">Create New Agent</h1>
              <p className="text-white/70">
                Create your agent first — flow design happens in the workspace after you click the bot.
              </p>
            </div>
            {templates.length > 0 && (
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="px-4 py-2 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors"
              >
                {showTemplates ? "Hide Templates" : "Use Template"}
              </button>
            )}
          </div>

          <div className="mb-6 p-4 bg-white/5 border border-white/10 rounded-lg">
            <h3 className="font-semibold mb-3">Platform Type</h3>
            <div className="flex flex-col md:flex-row gap-4 mb-4">
              <button
                type="button"
                onClick={() => {
                  setPlatformMode("standard");
                  setSelectedGovVertical(null);
                }}
                className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all ${
                  platformMode === "standard"
                    ? "border-blue-500 bg-blue-500/20 text-blue-300"
                    : "border-white/10 bg-white/5 text-white/70 hover:border-white/20"
                }`}
              >
                <div className="font-semibold">Standard Agent</div>
                <div className="text-xs mt-1">Full node library (existing builder)</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlatformMode("hil");
                  setDesignMode("prompt");
                  setSelectedGovVertical(null);
                  setFormData((prev) => ({
                    ...prev,
                    name: prev.name || "HIL Corporate Agent",
                    description: HIL_PLATFORM.description,
                  }));
                }}
                className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all ${
                  platformMode === "hil"
                    ? "border-violet-500 bg-violet-500/20 text-violet-200"
                    : "border-white/10 bg-white/5 text-white/70 hover:border-white/20"
                }`}
              >
                <div className="font-semibold">{HIL_PLATFORM.icon} HIL Corporate</div>
                <div className="text-xs mt-1">9 unified nodes — prompt-first, keys after design</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlatformMode("gov");
                  setDesignMode("manual");
                }}
                className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all ${
                  platformMode === "gov"
                    ? "border-amber-500 bg-amber-500/20 text-amber-200"
                    : "border-white/10 bg-white/5 text-white/70 hover:border-white/20"
                }`}
              >
                <div className="font-semibold">Use Case Agent</div>
                <div className="text-xs mt-1">Regulated verticals (CA, Legal, Police, School)</div>
              </button>
            </div>
            {platformMode === "hil" && (
              <p className="text-xs text-violet-200/80 mb-2">
                After create you&apos;ll see your animated agent workspace. Click the bot to open the flow builder.
              </p>
            )}
            {platformMode === "gov" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {GOV_VERTICALS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedGovVertical(v.id);
                      setFormData((prev) => ({
                        ...prev,
                        name: prev.name || `${v.label} Agent`,
                        description: v.description,
                      }));
                    }}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      selectedGovVertical === v.id
                        ? "border-amber-500 bg-amber-500/20"
                        : "border-white/10 bg-white/5 hover:border-white/20"
                    }`}
                  >
                    <div className="font-semibold">
                      {v.icon} {v.label}
                    </div>
                    <p className="text-sm text-white/60 mt-1">{v.description}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {platformMode !== "gov" && (
            <div className="mb-6 p-4 bg-white/5 border border-white/10 rounded-lg">
              <h3 className="font-semibold mb-3">Choose Design Method</h3>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setDesignMode("prompt")}
                  className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all ${
                    designMode === "prompt"
                      ? "border-blue-500 bg-blue-500/20 text-blue-300"
                      : "border-white/10 bg-white/5 text-white/70 hover:border-white/20"
                  }`}
                >
                  <div className="text-lg mb-1">✨</div>
                  <div className="font-semibold">Prompt-Based</div>
                  <div className="text-xs mt-1">Flow builds in workspace after create</div>
                </button>
                <button
                  type="button"
                  onClick={() => setDesignMode("manual")}
                  className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all ${
                    designMode === "manual"
                      ? "border-purple-500 bg-purple-500/20 text-purple-300"
                      : "border-white/10 bg-white/5 text-white/70 hover:border-white/20"
                  }`}
                >
                  <div className="text-lg mb-1">🎨</div>
                  <div className="font-semibold">Manual Design</div>
                  <div className="text-xs mt-1">Start from template in workspace</div>
                </button>
              </div>
            </div>
          )}

          {(designMode === "prompt" || platformMode === "hil") && platformMode !== "gov" && (
            <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg">
              <label className="block text-sm font-semibold text-white mb-2">
                Describe Your Agent (What should it do?)
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                rows={4}
                placeholder={
                  platformMode === "hil"
                    ? "Example: Enterprise onboarding agent with knowledge base, browser automation, Salesforce sync, and Customer Service handoff."
                    : "Example: Customer support bot with FAQs, tickets, and human escalation."
                }
              />
            </div>
          )}

          {showTemplates && templates.length > 0 && (
            <div className="mb-6 p-4 bg-white/5 border border-white/10 rounded-lg">
              <h3 className="font-semibold mb-3">Choose a Template</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {templates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleTemplateSelect(template.id)}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      selectedTemplate === template.id
                        ? "border-purple-500 bg-purple-500/20"
                        : "border-white/10 bg-white/5 hover:border-white/20"
                    }`}
                  >
                    <h4 className="font-semibold mb-1">{template.name}</h4>
                    <p className="text-sm text-white/60">{template.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Agent Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                placeholder="My Agent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                rows={3}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">Agent Type</label>
              <select
                value={formData.agent_type}
                onChange={(e) => setFormData({ ...formData, agent_type: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
              >
                <option value="chatbot">Chatbot</option>
                <option value="ivr">IVR</option>
                <option value="voice">Voice</option>
                <option value="email">Email</option>
                <option value="api">API</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg hover:from-blue-600 hover:to-purple-600 transition-all font-semibold disabled:opacity-50"
              >
                {loading ? "Creating..." : "Create Agent"}
              </button>
              <Link
                href="/agents"
                className="px-6 py-3 border border-white/20 text-white rounded-lg hover:bg-white/5 transition-colors"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function NewAgentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen text-white p-6">Loading...</div>}>
      <NewAgentContent />
    </Suspense>
  );
}
