"use client";

import { useState, useEffect } from "react";

const PILLARS = [
  {
    id: "orchestration",
    tag: "01",
    title: "Unified Agent Runtime",
    description:
      "Visual builder with parent/child flows, HIL corporate nodes, and regulated gov verticals — one governed runtime.",
    accent: "home-bento--blue",
    span: "lg:col-span-7",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
      </svg>
    ),
  },
  {
    id: "governance",
    tag: "02",
    title: "Enterprise Controls",
    description:
      "RBAC, audit trails, token governance, guardrails, and subscription-aware access for regulated environments.",
    accent: "home-bento--indigo",
    span: "lg:col-span-5",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
  {
    id: "intelligence",
    tag: "03",
    title: "Context-Aware AI",
    description:
      "Knowledge RAG, multi-LLM routing, voice studio, and ticket intelligence sharing one cognitive layer.",
    accent: "home-bento--violet",
    span: "lg:col-span-5",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    ),
  },
  {
    id: "deploy",
    tag: "04",
    title: "Deployment Flexibility",
    description:
      "Cloud-native with on-prem option. Enterprise connectors, API-first architecture, and sovereign data paths.",
    accent: "home-bento--cyan",
    span: "lg:col-span-7",
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
      </svg>
    ),
  },
];

export default function HomeEnterprisePillars() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-20 md:py-28 relative z-20">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 mb-14">
        <div className={`max-w-2xl transition-all duration-700 ${isMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <span className="home-section-label">Platform Architecture</span>
          <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-[1.1]">
            Engineered for{" "}
            <span className="home-text-chrome">production-grade AI</span>
          </h2>
        </div>
        <p className={`text-white/50 text-sm md:text-base max-w-sm leading-relaxed font-light lg:text-right transition-all duration-700 delay-100 ${isMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          Four architectural commitments that separate enterprise infrastructure from experimental tooling.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5">
        {PILLARS.map((pillar, index) => (
          <article
            key={pillar.id}
            className={`home-bento-card ${pillar.accent} ${pillar.span} group relative p-7 md:p-8 rounded-2xl overflow-hidden transition-all duration-500 ultra-smooth ${isMounted ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-95'}`}
            style={{ transitionDelay: `${index * 100}ms` }}
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            <div className="home-bento-shine" />

            <div className="relative z-10 flex flex-col h-full">
              <div className="flex items-start justify-between mb-6">
                <span className="text-[11px] font-mono tracking-[0.35em] text-blue-300/50">{pillar.tag}</span>
                <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-blue-200/90 group-hover:border-blue-400/30 group-hover:shadow-[0_0_28px_rgba(96,165,250,0.2)] transition-all duration-150">
                  {pillar.icon}
                </div>
              </div>
              <h3 className="text-xl md:text-2xl font-bold text-white mb-3 tracking-tight">{pillar.title}</h3>
              <p className="text-sm text-white/55 leading-relaxed group-hover:text-white/70 transition-colors duration-150 mt-auto">
                {pillar.description}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
