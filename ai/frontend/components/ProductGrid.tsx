"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuthStore } from "@/store/authStore";
import ProductCard from "./ProductCard";
import { getSubscribedTools } from "@/services/api";
import TrialStatusBanner from "./TrialStatusBanner";
import { HOME_PLATFORM_TOOLS } from "@/config/platformCatalog";

export default function ProductGrid() {
  const { isAuthenticated, token, subscribedTools, setSubscribedTools, subscriptionStatus, trialDaysRemaining, user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const { checkAutoLogout } = useAuthStore.getState();
    if (checkAutoLogout()) return;

    if (isAuthenticated && token) {
      loadSubscribedTools();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, token]);

  const loadSubscribedTools = async () => {
    if (!token) return;
    try {
      const response = await getSubscribedTools(token);
      if (response?.success && response.tools) {
        setSubscribedTools(response.tools);
      }
    } catch (error) {
      console.error("Error loading subscribed tools:", error);
    } finally {
      setLoading(false);
    }
  };

  const subscribedToolNames = useMemo(
    () => new Set(subscribedTools.filter((t) => t.status !== "inactive").map((t) => t.tool_name)),
    [subscribedTools]
  );

  const visibleTools = isAuthenticated ? HOME_PLATFORM_TOOLS : [];

  if (loading && isAuthenticated) {
    return (
      <div className="home-glass-panel rounded-2xl p-12 text-center ultra-smooth">
        <div className="inline-flex items-center gap-3 text-white/50 text-sm">
          <span className="w-4 h-4 border-2 border-white/20 border-t-blue-400 rounded-full animate-spin" />
          Initializing workspace modules…
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {!isAuthenticated && (
        <div className={`home-glass-panel rounded-2xl p-8 md:p-10 mb-8 relative overflow-hidden transition-all duration-700 ultra-smooth ${isMounted ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.12),_transparent_60%)] pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
            <div className="max-w-lg">
              <span className="home-section-label">Authentication Required</span>
              <h3 className="mt-3 text-2xl font-bold text-white tracking-tight">Access the platform console</h3>
              <p className="mt-2 text-white/55 text-sm leading-relaxed">
                Sign in to launch agent builder, customer service, CRM, HR, and the full enterprise toolkit.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <a href="/auth/login" className="home-btn-primary px-7 py-3.5 rounded-full font-semibold text-sm text-center ultra-smooth hover:scale-105 active:scale-95">
                Sign In
              </a>
              <a href="/pricing" className="home-btn-secondary px-7 py-3.5 rounded-full font-semibold text-sm text-center ultra-smooth hover:scale-105 active:scale-95">
                View Plans
              </a>
            </div>
          </div>
        </div>
      )}

      {isAuthenticated && subscriptionStatus === "trial" && trialDaysRemaining !== null && (
        <TrialStatusBanner trialDaysRemaining={trialDaysRemaining} />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {visibleTools.map((tool, index) => {
          const isLocked =
      Boolean(tool.toolId) &&
      subscribedToolNames.size > 0 &&
      !subscribedToolNames.has(tool.toolId!) &&
      !(user?.email === "developer@huemn.local" || user?.role === "admin");

          return (
            <div
              key={tool.slug}
              style={{ transitionDelay: `${index * 100}ms` }}
              className={`transition-all duration-500 ${isMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
            >
              <ProductCard
                title={tool.title}
                desc={tool.desc}
                slug={tool.slug}
                isSettings={tool.isSettings}
                directPath={tool.directPath}
                toolId={tool.toolId}
                isLocked={isLocked}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
