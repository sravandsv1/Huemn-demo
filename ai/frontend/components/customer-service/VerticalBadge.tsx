"use client";

import { getVerticalMeta } from "@/config/customerServiceConfig";

export default function VerticalBadge({
  vertical,
  size = "sm",
}: {
  vertical?: string | null;
  size?: "sm" | "md";
}) {
  const meta = getVerticalMeta(vertical);
  const pad = size === "md" ? "px-3 py-1.5 text-sm" : "px-2 py-0.5 text-[10px]";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold tracking-wide bg-gradient-to-r ${meta.color} ${pad}`}
    >
      <span>{meta.icon}</span>
      <span>{meta.shortLabel}</span>
    </span>
  );
}
