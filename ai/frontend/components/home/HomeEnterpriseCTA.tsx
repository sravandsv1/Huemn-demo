"use client";

import { useRouter } from "next/navigation";

export default function HomeEnterpriseCTA() {
  const router = useRouter();

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-16 md:py-24 relative z-20">
      <div className="home-glass-panel relative rounded-3xl overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(59,130,246,0.15),_transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_rgba(139,92,246,0.12),_transparent_50%)]" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

        <div className="relative z-10 px-8 py-12 md:px-16 md:py-16 flex flex-col md:flex-row md:items-center md:justify-between gap-10">
          <div className="max-w-xl">
            <span className="home-section-label">Get Started</span>
            <h2 className="mt-4 text-3xl md:text-4xl font-bold text-white tracking-tight leading-tight">
              Deploy your enterprise AI command center
            </h2>
            <p className="mt-4 text-white/55 text-base md:text-lg font-light leading-relaxed">
              Start with a guided demo or launch your workspace — full platform access with subscription-aware tooling.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 shrink-0">
            <button
              onClick={() => router.push("/demo-request")}
              className="home-btn-primary px-8 py-4 rounded-full font-semibold text-sm tracking-wide"
            >
              Request Demo
            </button>
            <button
              onClick={() => router.push("/auth/login")}
              className="home-btn-secondary px-8 py-4 rounded-full font-semibold text-sm tracking-wide"
            >
              Enter Console
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
