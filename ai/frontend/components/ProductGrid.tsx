"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuthStore } from "@/store/authStore";
import ProductCard from "./ProductCard";
import { getSubscribedTools } from "@/services/api";
import TrialStatusBanner from "./TrialStatusBanner";
import { HOME_PLATFORM_TOOLS } from "@/config/platformCatalog";

export default function ProductGrid() {
  const { isAuthenticated, token, subscribedTools, setSubscribedTools, subscriptionStatus, trialDaysRemaining } = useAuthStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { checkAutoLogout } = useAuthStore.getState();
    if (checkAutoLogout()) {
      return;
    }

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
      if (response && response.success && response.tools) {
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

  // Show the full platform catalog when authenticated. Tools not included in the
  // user's plan appear with a lock badge; launch still works but routes to pricing.
  const visibleTools = isAuthenticated ? HOME_PLATFORM_TOOLS : [];

  if (loading && isAuthenticated) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-0">
        <div className="text-center text-white/60 py-8">Loading your tools...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {!isAuthenticated && (
        <div className="mb-8 px-4 sm:px-0">
          <div className="relative overflow-hidden rounded-3xl bg-white/10 border border-white/20 p-8 text-center backdrop-blur-xl shadow-[0_0_50px_rgba(59,130,246,0.15)]">
            <div className="absolute top-0 left-0 w-full h-full bg-[url('/grid.svg')] opacity-10" />
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-500/30 rounded-full blur-[80px]" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-purple-500/30 rounded-full blur-[80px]" />

            <div className="relative z-10">
              <h3 className="text-3xl font-bold text-white mb-3 tracking-tight drop-shadow-md">Unlock the Future of Work</h3>
              <p className="text-blue-100 text-lg mb-8 max-w-2xl mx-auto font-light">
                Access our complete suite of AI-powered tools. Automate workflows, enhance productivity, and scale your business with intelligent agents.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a href="/auth/login" className="px-8 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.4)]">
                  Login to Console
                </a>
                <a href="/pricing" className="px-8 py-3 border border-white/30 bg-white/10 text-white font-bold rounded-full hover:bg-white/20 transition-colors backdrop-blur-md">
                  Start 14-Day Free Trial
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
      {isAuthenticated && subscriptionStatus === "trial" && trialDaysRemaining !== null && (
        <TrialStatusBanner trialDaysRemaining={trialDaysRemaining} />
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 px-4 sm:px-0">
        {visibleTools.map((tool) => {
          const isLocked =
            Boolean(tool.toolId) &&
            subscribedToolNames.size > 0 &&
            !subscribedToolNames.has(tool.toolId!);

          return (
            <ProductCard
              key={tool.slug}
              title={tool.title}
              desc={tool.desc}
              slug={tool.slug}
              isSettings={tool.isSettings}
              directPath={tool.directPath}
              toolId={tool.toolId}
              isLocked={isLocked}
            />
          );
        })}
      </div>
    </div>
  );
}
