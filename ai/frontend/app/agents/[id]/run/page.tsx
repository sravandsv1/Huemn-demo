"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { getAgent } from "@/services/api";
import AgentRunConsole from "@/components/agents/AgentRunConsole";
import Link from "next/link";

export default function AgentRunPage() {
  const params = useParams();
  const router = useRouter();
  const agentId = parseInt(params.id as string, 10);
  const { isAuthenticated, token, user } = useAuthStore();
  const isDeveloper = user?.role === "admin" || process.env.NODE_ENV === "development";
  const [agent, setAgent] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    if (!token) return;
    getAgent(agentId, token).then((res) => {
      if (res.error) setError(res.error);
      else setAgent(res);
    });
  }, [agentId, token, isAuthenticated, router]);

  if (error) {
    return (
      <div className="min-h-screen text-white p-6">
        <p className="text-red-300">{error}</p>
        <Link href="/agents" className="text-blue-400 mt-4 inline-block">
          ← Back
        </Link>
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="min-h-screen text-white flex items-center justify-center">
        Loading flow...
      </div>
    );
  }

  return <AgentRunConsole agent={agent} developerMode={isDeveloper} />;
}
