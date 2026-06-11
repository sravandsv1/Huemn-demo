"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const SPECTRUM = [
  {
    id: "regulated",
    code: "REG",
    title: "Regulated Operations",
    subtitle: "Financial · Healthcare · Public Sector",
    detail:
      "Compliance-first workflows with audit trails, HIL corporate nodes, and governed agent orchestration for high-stakes environments.",
    modules: ["Customer Service", "Knowledge AI", "Gov Verticals"],
    hue: "home-spectrum--regulated",
  },
  {
    id: "workforce",
    code: "WFX",
    title: "Workforce Intelligence",
    subtitle: "HR · Internal Ops · Employee Support",
    detail:
      "Automate policy queries, onboarding, and internal service desks with context-aware agents tied to your knowledge layer.",
    modules: ["HR Services", "Ticket Solver", "Analytics"],
    hue: "home-spectrum--workforce",
  },
  {
    id: "revenue",
    code: "REV",
    title: "Revenue & Relationship",
    subtitle: "CRM · Voice · Customer Lifecycle",
    detail:
      "Unify CRM copilot, voice studio, and support intelligence into one cognitive surface for every customer touchpoint.",
    modules: ["CRM", "Voice Studio", "Agent Builder"],
    hue: "home-spectrum--revenue",
  },
];

export default function HomeSpectrumDeck() {
  const [active, setActive] = useState(SPECTRUM[0].id);
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();
  const current = SPECTRUM.find((s) => s.id === active) ?? SPECTRUM[0];

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-20 md:py-28 relative z-20">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 mb-12">
        <div className={`transition-all duration-700 ${isMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <span className="home-section-label">Operating Spectrum</span>
          <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-[1.1]">
            Configured for{" "}
            <span className="home-text-chrome">your mission profile</span>
          </h2>
        </div>
        <p className={`text-white/50 text-sm md:text-base max-w-md leading-relaxed font-light lg:text-right transition-all duration-700 delay-100 ${isMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          Select an enterprise operating mode. Each profile maps to a curated module stack — not a one-size template.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6">
        <div className={`lg:col-span-5 flex flex-col gap-3 transition-all duration-700 delay-200 ${isMounted ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'}`}>
          {SPECTRUM.map((item, index) => (
            <button
              key={item.id}
              onClick={() => setActive(item.id)}
              className={`home-spectrum-tab text-left px-5 py-5 rounded-2xl transition-all duration-150 ultra-smooth ${
                active === item.id ? "home-spectrum-tab--active" : ""
              }`}
              style={{ transitionDelay: `${index * 50}ms` }}
            >
              <div className="flex items-center justify-between gap-4 mb-2">
                <span className="text-[10px] font-mono tracking-[0.3em] text-blue-300/60">{item.code}</span>
                {active === item.id && <span className="home-status-dot scale-75" />}
              </div>
              <h3 className="text-base font-semibold text-white tracking-tight">{item.title}</h3>
              <p className="text-xs text-white/45 mt-1">{item.subtitle}</p>
            </button>
          ))}
        </div>

        <div className={`lg:col-span-7 home-spectrum-panel ${current.hue} rounded-3xl p-8 md:p-10 relative overflow-hidden transition-all duration-500 delay-300 ${isMounted ? 'opacity-100 scale-100 translate-x-0' : 'opacity-0 scale-95 translate-x-4'} ultra-smooth`}>
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
          <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-white/[0.03] blur-3xl pointer-events-none" />

          <div className="relative z-10">
            <p className="text-[10px] uppercase tracking-[0.28em] text-white/40 mb-4">Curated module stack</p>
            <h3 className="text-2xl md:text-3xl font-bold text-white mb-4 tracking-tight">{current.title}</h3>
            <p className="text-white/60 text-sm md:text-base leading-relaxed mb-8 max-w-xl">{current.detail}</p>

            <div className="flex flex-wrap gap-2.5 mb-10">
              {current.modules.map((mod, index) => (
                <span
                  key={mod}
                  className="px-4 py-2 rounded-full text-xs font-medium text-white/75 border border-white/10 bg-white/[0.04] backdrop-blur-md transition-all duration-150 ultra-smooth"
                  style={{ transitionDelay: `${index * 50}ms` }}
                >
                  {mod}
                </span>
              ))}
            </div>

            <button
              onClick={() => router.push("/demo-request")}
              className="home-btn-primary px-7 py-3.5 rounded-full text-sm font-semibold tracking-wide ultra-smooth hover:scale-105 active:scale-95"
            >
              Architect your deployment →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
