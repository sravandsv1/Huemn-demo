"use client";

/** Animated human-style bot avatar for the agent workspace hub. */
export default function AgentAvatar({
  name,
  active = true,
  size = "lg",
  onClick,
}: {
  name: string;
  active?: boolean;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
}) {
  const dim =
    size === "sm" ? "w-16 h-20" : size === "md" ? "w-24 h-28" : "w-36 h-44";
  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`relative ${dim} mx-auto group ${onClick ? "cursor-pointer focus:outline-none focus:ring-2 focus:ring-violet-400/50 rounded-3xl" : ""}`}
      title={onClick ? `Open ${name} flow builder` : name}
    >
      <div
        className={`absolute inset-0 rounded-[2rem] blur-xl transition-opacity duration-700 ${
          active ? "bg-violet-500/30 opacity-100 animate-pulse" : "bg-white/5 opacity-40"
        }`}
      />
      <div
        className={`relative h-full flex flex-col items-center justify-end pb-2 agent-float ${
          active ? "" : "opacity-70 grayscale"
        }`}
      >
        {/* Head */}
        <div className="w-[55%] aspect-square rounded-full bg-gradient-to-b from-slate-200 to-slate-400 shadow-lg border-2 border-white/20 flex flex-col items-center justify-center gap-[12%]">
          <div className="flex gap-[18%] w-[50%] justify-center">
            <span className="w-[22%] aspect-square rounded-full bg-slate-800 agent-blink" />
            <span className="w-[22%] aspect-square rounded-full bg-slate-800 agent-blink agent-blink-delay" />
          </div>
          <span className="w-[30%] h-[8%] rounded-full bg-slate-600/80" />
        </div>
        {/* Body */}
        <div className="w-[70%] h-[38%] -mt-1 rounded-2xl bg-gradient-to-b from-indigo-500 to-violet-700 border border-white/15 shadow-inner" />
        {/* Arms */}
        <div className="absolute top-[42%] left-[8%] w-[12%] h-[28%] rounded-full bg-gradient-to-b from-indigo-400 to-violet-600 agent-wave-left origin-top" />
        <div className="absolute top-[42%] right-[8%] w-[12%] h-[28%] rounded-full bg-gradient-to-b from-indigo-400 to-violet-600 agent-wave-right origin-top" />
      </div>
      {onClick && (
        <p className="text-center text-xs text-violet-200/80 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
          Click to customize flow
        </p>
      )}
      <style jsx>{`
        .agent-float {
          animation: float 3.5s ease-in-out infinite;
        }
        .agent-blink {
          animation: blink 4s ease-in-out infinite;
        }
        .agent-blink-delay {
          animation-delay: 0.15s;
        }
        .agent-wave-left {
          animation: waveL 2.8s ease-in-out infinite;
        }
        .agent-wave-right {
          animation: waveR 2.8s ease-in-out infinite;
        }
        @keyframes float {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-8px);
          }
        }
        @keyframes blink {
          0%,
          45%,
          55%,
          100% {
            transform: scaleY(1);
          }
          50% {
            transform: scaleY(0.12);
          }
        }
        @keyframes waveL {
          0%,
          100% {
            transform: rotate(8deg);
          }
          50% {
            transform: rotate(-12deg);
          }
        }
        @keyframes waveR {
          0%,
          100% {
            transform: rotate(-8deg);
          }
          50% {
            transform: rotate(12deg);
          }
        }
      `}</style>
    </Tag>
  );
}
