"use client";

import { useState } from "react";
import APIConfigManager from "@/components/APIConfigManager";
import PlatformToolsConfig from "@/components/PlatformToolsConfig";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PLATFORM_TOOLS_NAV } from "@/config/platformCatalog";
import { Settings, Key, Plug, LayoutGrid } from "lucide-react";

type SettingsTab = "api" | "tools" | "platform";

export default function SettingsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<SettingsTab>("api");

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/40 via-[#09090b] to-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Link
              href="/"
              className="text-white/60 hover:text-white transition-colors p-1.5 rounded-md hover:bg-white/10"
              title="Go to Home"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </Link>
            <span className="text-white/20">|</span>
            <button
              onClick={() => router.back()}
              className="text-white/60 hover:text-white text-sm transition-colors"
            >
              ← Back
            </button>
          </div>

          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-indigo-500/20 border border-indigo-500/30">
              <Settings className="h-6 w-6 text-indigo-300" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Settings & Configuration</h1>
              <p className="text-sm text-white/50">
                API providers, tool connectors, and platform access for the full Huemn build.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: "api" as const, label: "API Providers", icon: Key },
            { id: "tools" as const, label: "Tools & Connectors", icon: Plug },
            { id: "platform" as const, label: "Platform Access", icon: LayoutGrid },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                tab === id
                  ? "bg-white text-black border-white shadow-lg"
                  : "bg-white/5 text-white/70 border-white/10 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {tab === "api" && (
          <>
            <div className="mb-6 p-4 rounded-xl bg-blue-500/10 border border-blue-500/30">
              <h2 className="text-lg font-semibold text-white mb-2">API Configuration</h2>
              <p className="text-sm text-white/80">
                LLM, vector DB, speech, search, storage, and connector credentials. Data is encrypted at rest.
              </p>
            </div>
            <div className="w-full overflow-x-hidden rounded-xl border border-white/10 bg-black/20">
              <APIConfigManager />
            </div>
          </>
        )}

        {tab === "tools" && <PlatformToolsConfig />}

        {tab === "platform" && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <h3 className="text-lg font-semibold text-white mb-2">Platform tools</h3>
              <p className="text-sm text-white/50 mb-4">
                Quick access to Agent Builder, gov verticals, HIL Corporate, Customer Service Hub, and more.
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {PLATFORM_TOOLS_NAV.map((tool) => (
                  <Link
                    key={tool.id}
                    href={tool.path}
                    className="p-4 rounded-xl bg-black/30 border border-white/10 hover:border-indigo-500/30 hover:bg-white/5 transition-colors group"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-2xl">{tool.icon}</span>
                      <span className="font-medium text-white group-hover:text-indigo-200">{tool.name}</span>
                    </div>
                    {tool.description && (
                      <p className="text-xs text-white/45 line-clamp-2">{tool.description}</p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
