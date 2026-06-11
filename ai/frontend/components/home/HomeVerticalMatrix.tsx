"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const VERTICALS = [
  {
    id: "financial",
    label: "Financial Services",
    headline: "Compliance-first customer operations",
    tools: ["Customer Service", "Analytics", "Knowledge AI"],
    gradient: "from-slate-400/20 to-blue-600/10",
  },
  {
    id: "healthcare",
    label: "Healthcare",
    headline: "Patient support & workforce automation",
    tools: ["HR Services", "Knowledge AI", "Ticket Solver"],
    gradient: "from-emerald-400/15 to-teal-600/10",
  },
  {
    id: "public",
    label: "Public Sector",
    headline: "Regulated gov vertical workflows",
    tools: ["Agent Builder", "CA / Legal / Police / School", "HIL Corporate"],
    gradient: "from-amber-400/15 to-orange-600/10",
  },
  {
    id: "enterprise",
    label: "Enterprise B2B",
    headline: "Full-stack AI operating system",
    tools: ["CRM", "HR Services", "Voice Studio", "Agent Builder"],
    gradient: "from-violet-400/15 to-indigo-600/10",
  },
];

export default function HomeVerticalMatrix() {
  const [active, setActive] = useState(VERTICALS[0].id);
  const router = useRouter();
  const current = VERTICALS.find((v) => v.id === active) ?? VERTICALS[0];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-16 md:py-20 relative z-20">
      <div className="text-center mb-10 md:mb-14">
        <span className="home-section-label">Industry Coverage</span>
        <h2 className="mt-4 text-3xl sm:text-4xl font-bold text-white tracking-tight">
          One platform, every vertical
        </h2>
      </div>

      <div className="home-glass-panel rounded-3xl p-6 md:p-10 overflow-hidden relative">
        <div className={`absolute inset-0 bg-gradient-to-br ${current.gradient} transition-all duration-700 pointer-events-none`} />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-4 flex flex-col gap-2">
            {VERTICALS.map((v) => (
              <button
                key={v.id}
                onClick={() => setActive(v.id)}
                className={`text-left px-5 py-4 rounded-xl border transition-all duration-300 ${
                  active === v.id
                    ? "bg-white/[0.08] border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_32px_rgba(0,0,0,0.2)]"
                    : "bg-transparent border-transparent text-white/50 hover:text-white/80 hover:bg-white/[0.03]"
                }`}
              >
                <span className="text-sm font-semibold tracking-wide">{v.label}</span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 flex flex-col justify-center">
            <p className="text-xs uppercase tracking-[0.25em] text-blue-300/60 mb-3">Recommended stack</p>
            <h3 className="text-2xl md:text-3xl font-bold text-white mb-6 tracking-tight">{current.headline}</h3>
            <ul className="space-y-3 mb-8">
              {current.tools.map((tool) => (
                <li key={tool} className="flex items-center gap-3 text-white/75">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]" />
                  <span className="text-sm md:text-base">{tool}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => router.push("/demo-request")}
              className="self-start px-6 py-3 rounded-full text-sm font-semibold bg-white/10 border border-white/20 text-white hover:bg-white/15 hover:border-white/30 transition-all backdrop-blur-md"
            >
              Discuss your vertical →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
