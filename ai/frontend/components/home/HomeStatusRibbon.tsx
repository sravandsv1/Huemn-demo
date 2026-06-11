"use client";

import { useState, useEffect } from "react";

const SIGNALS = [
  { key: "runtime", label: "Runtime", value: "Unified OS" },
  { key: "governance", label: "Governance", value: "RBAC + Audit" },
  { key: "models", label: "Intelligence", value: "Multi-LLM" },
  { key: "deploy", label: "Deployment", value: "Cloud / On-Prem" },
];

export default function HomeStatusRibbon() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <section className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 md:px-10 -mt-2 mb-4">
      <div className={`home-chrome-panel flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-5 py-4 md:px-8 md:py-5 transition-all duration-700 ultra-smooth ${isMounted ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95'}`}>
        <div className="flex items-center gap-3">
          <span className="home-status-dot" />
          <span className="text-[10px] uppercase tracking-[0.28em] text-white/45 font-medium">
            Enterprise Command Layer
          </span>
        </div>

        <div className="flex flex-wrap gap-x-8 gap-y-3">
          {SIGNALS.map((signal, index) => (
            <div 
              key={signal.key} 
              className="flex items-baseline gap-2.5 transition-all duration-500 ultra-smooth"
              style={{ transitionDelay: `${index * 50}ms`, opacity: isMounted ? 1 : 0, transform: isMounted ? 'translateY(0)' : 'translateY(4px)' }}
            >
              <span className="text-[9px] uppercase tracking-[0.2em] text-blue-300/50 font-semibold">
                {signal.label}
              </span>
              <span className="text-xs text-white/80 font-medium">{signal.value}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
