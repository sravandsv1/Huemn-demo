"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { getAgents } from "@/services/api";
import Link from "next/link";
import { HIL_PLATFORM } from "@/config/hilPlatform";

/** Corporate HIL portal — finds or creates a HIL corporate agent. */
export default function HilPortalPage() {
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/auth/login?next=/hil");
      return;
    }
    if (!token) return;

    (async () => {
      const agents = await getAgents(token);
      if (!Array.isArray(agents)) {
        router.replace("/agents/new?hil=1");
        return;
      }
      const hilAgent = agents.find(
        (a: { settings?: { hil_platform?: boolean; node_profile?: string } }) =>
          a.settings?.hil_platform || a.settings?.node_profile === "hil_corporate"
      );
      if (hilAgent?.id) {
        router.replace(`/agents/${hilAgent.id}/run`);
      } else {
        router.replace("/agents/new?hil=1");
      }
    })();
  }, [isAuthenticated, token, router]);

  return (
    <div className="min-h-screen text-white flex items-center justify-center p-8">
      <div className="text-center max-w-md">
        <p className="text-4xl mb-4">{HIL_PLATFORM.icon}</p>
        <h1 className="text-2xl font-bold mb-2">{HIL_PLATFORM.label}</h1>
        <p className="text-white/60 text-sm mb-6">{HIL_PLATFORM.description}</p>
        <p className="text-white/40 text-xs">Loading your HIL workspace…</p>
        <Link href="/agents/new?hil=1" className="text-violet-400 hover:underline text-sm mt-4 inline-block">
          Create HIL agent
        </Link>
      </div>
    </div>
  );
}
