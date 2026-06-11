"use client";

const METRICS = [
  { label: "Platform Tools", value: "11", suffix: "modules" },
  { label: "Agent Orchestration", value: "Multi", suffix: "pattern" },
  { label: "Gov Verticals", value: "4", suffix: "regulated" },
  { label: "Enterprise Connectors", value: "12+", suffix: "native" },
  { label: "HIL Workflows", value: "Built-in", suffix: "corporate" },
  { label: "Deployment", value: "Cloud", suffix: "or on-prem" },
];

export default function HomeMetricsStrip() {
  const items = [...METRICS, ...METRICS];

  return (
    <section className="home-metrics-strip relative z-20 py-6 border-y border-white/[0.06] bg-black/20 backdrop-blur-xl overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/[0.04] via-transparent to-indigo-500/[0.04] pointer-events-none" />
      <div className="home-marquee flex gap-12 whitespace-nowrap">
        {items.map((m, i) => (
          <div key={`${m.label}-${i}`} className="flex items-center gap-4 shrink-0 px-2">
            <div className="w-1 h-8 rounded-full bg-gradient-to-b from-blue-400/80 to-indigo-500/40 shadow-[0_0_12px_rgba(96,165,250,0.5)]" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-white/40 font-medium">{m.label}</p>
              <p className="text-sm font-semibold text-white/90">
                <span className="text-blue-200">{m.value}</span>
                <span className="text-white/40 font-normal ml-2 text-xs">{m.suffix}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );

}
