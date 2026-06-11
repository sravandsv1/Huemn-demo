"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { getAgents } from "@/services/api";
import { GovVertical } from "@/config/govPlatform";

export default function VerticalRedirectPage() {
  const params = useParams();
  const vertical = params.vertical as GovVertical;
  const router = useRouter();
  const { token, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    if (!token) return;
    getAgents(token).then((res) => {
      if (Array.isArray(res)) {
        const agent = res.find((a: any) => a.settings?.gov_vertical === vertical);
        if (agent) {
          router.replace(`/agents/${agent.id}/run`);
        } else {
          router.replace(`/agents/new?vertical=${vertical}`);
        }
      }
    });
  }, [vertical, token, isAuthenticated, router]);

  return (
    <div className="min-h-screen text-white flex items-center justify-center">
      Opening {vertical} flow...
    </div>
  );
}
