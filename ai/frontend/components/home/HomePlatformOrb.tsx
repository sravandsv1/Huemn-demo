"use client";

/** Holographic platform topology — pure CSS, enterprise command-center aesthetic */
export default function HomePlatformOrb() {
  const nodes = [
    { label: "Agents", angle: 0, color: "#60a5fa" },
    { label: "Knowledge", angle: 51, color: "#818cf8" },
    { label: "CRM", angle: 103, color: "#a78bfa" },
    { label: "Support", angle: 154, color: "#22d3ee" },
    { label: "HR", angle: 206, color: "#c084fc" },
    { label: "Voice", angle: 257, color: "#38bdf8" },
    { label: "Analytics", angle: 309, color: "#34d399" },
  ];

  return (
    <div className="home-platform-orb relative w-full max-w-[420px] mx-auto aspect-square">
      <div className="absolute inset-[5%] rounded-full border border-white/[0.06] home-orb-spin-slow" />
      <div className="absolute inset-[12%] rounded-full border border-dashed border-white/[0.05] home-orb-spin-reverse" />
      <div className="absolute inset-[20%] rounded-full home-orb-ring-glow" />

      <svg className="absolute inset-[8%] w-[84%] h-[84%] home-orb-spin-slow opacity-20" viewBox="0 0 100 100">
        {nodes.map((node, i) => {
          const next = nodes[(i + 1) % nodes.length];
          const rad1 = ((node.angle - 90) * Math.PI) / 180;
          const rad2 = ((next.angle - 90) * Math.PI) / 180;
          const r = 42;
          const x1 = 50 + r * Math.cos(rad1);
          const y1 = 50 + r * Math.sin(rad1);
          const x2 = 50 + r * Math.cos(rad2);
          const y2 = 50 + r * Math.sin(rad2);
          return (
            <line
              key={`line-${node.label}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="url(#orbLineGrad)"
              strokeWidth="0.3"
            />
          );
        })}
        <defs>
          <linearGradient id="orbLineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.2" />
          </linearGradient>
        </defs>
      </svg>

      <div className="absolute inset-[32%] rounded-full home-orb-core home-orb-pulse flex items-center justify-center">
        <div className="text-center">
          <span className="block text-[9px] uppercase tracking-[0.35em] text-white/40 font-mono">Core</span>
          <span className="block text-xl font-bold text-white mt-1 tracking-tight">HUEMN</span>
        </div>
      </div>

      {nodes.map((node) => {
        const rad = (node.angle * Math.PI) / 180;
        const radius = 42;
        const x = 50 + radius * Math.cos(rad - Math.PI / 2);
        const y = 50 + radius * Math.sin(rad - Math.PI / 2);
        return (
          <div
            key={node.label}
            className="absolute home-orb-node"
            style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
          >
            <div
              className="w-2.5 h-2.5 rounded-full mx-auto mb-1.5"
              style={{
                backgroundColor: node.color,
                boxShadow: `0 0 14px ${node.color}, 0 0 28px ${node.color}40`,
              }}
            />
            <span className="text-[8px] uppercase tracking-[0.15em] text-white/45 whitespace-nowrap block text-center font-mono">
              {node.label}
            </span>
          </div>
        );
      })}

      <div className="absolute inset-[5%] rounded-full overflow-hidden pointer-events-none opacity-40">
        <div className="home-orb-scan absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent" />
      </div>
    </div>
  );
}
