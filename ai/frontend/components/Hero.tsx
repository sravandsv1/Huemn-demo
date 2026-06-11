"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import HomePlatformOrb from "./home/HomePlatformOrb";

export default function Hero() {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <section className="relative z-20 min-h-[88vh] flex items-center pt-28 md:pt-32 pb-16 overflow-hidden">
      <div className="home-hero-glow" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div
            className={`lg:col-span-6 text-center lg:text-left transition-all duration-700 ${
              isMounted
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-8"
            }`}
          >
            <div className="home-hero-badge inline-flex items-center gap-2.5 px-4 py-2 rounded-full mb-8 ultra-smooth">
              <span className="home-status-dot" />
              <span className="text-[10px] uppercase tracking-[0.26em] text-white/55 font-medium">
                Enterprise AI Operating System
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-[3.5rem] xl:text-7xl font-bold leading-[1.06] tracking-tight text-white mb-6">
              Command intelligence
              <br />
              <span className="home-text-chrome">at enterprise scale</span>
              <span className="inline-flex items-baseline ml-1">
                <span className="animate-rainbow-text">.A</span>
                <span className="relative animate-rainbow-text">
                  ı
                  <span
                    className="absolute top-0 sm:top-1 left-1/2 -translate-x-1/2 w-3 h-3 sm:w-4 sm:h-4 bg-white/80 animate-pulse z-10"
                    style={{
                      clipPath:
                        "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)",
                    }}
                  />
                </span>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-white/55 max-w-xl mx-auto lg:mx-0 leading-relaxed font-light mb-10">
              One governed console for agents, knowledge, support, CRM, and voice —
              engineered for regulated teams that cannot afford demo-grade AI.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <button
                onClick={() => router.push("/demo-request")}
                className="home-btn-primary px-9 py-4 rounded-full font-semibold text-sm tracking-wide ultra-smooth hover:scale-105 active:scale-95"
              >
                Request Enterprise Demo
              </button>
              <button
                onClick={() => router.push("/auth/login")}
                className="home-btn-secondary px-9 py-4 rounded-full font-semibold text-sm tracking-wide ultra-smooth hover:scale-105 active:scale-95"
              >
                Launch Console
              </button>
            </div>
          </div>

          <div
            className={`lg:col-span-6 relative transition-all duration-700 delay-200 ${
              isMounted
                ? "opacity-100 translate-x-0 scale-100"
                : "opacity-0 translate-x-8 scale-95"
            }`}
          >
            <div className="home-hologram-frame rounded-[2rem] p-6 md:p-8 relative ultra-smooth hover:scale-[1.01]">
              <div className="flex items-center justify-between mb-5 px-1">
                <span className="text-[9px] uppercase tracking-[0.3em] text-white/35 font-mono">
                  Platform Topology
                </span>
                <span className="flex items-center gap-2 text-[9px] uppercase tracking-[0.2em] text-emerald-400/80 font-mono">
                  <span className="home-status-dot scale-75" />
                  Live
                </span>
              </div>
              <HomePlatformOrb />
              <div className="home-hologram-reflection" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
