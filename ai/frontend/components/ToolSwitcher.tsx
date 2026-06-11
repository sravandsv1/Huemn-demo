"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Sparkles, LayoutGrid } from "lucide-react";
import { PLATFORM_TOOLS_NAV } from "@/config/platformCatalog";

interface ToolSwitcherProps {
  variant?: "default" | "minimal";
}

export default function ToolSwitcher({ variant = "default" }: ToolSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentTool = PLATFORM_TOOLS_NAV.find(
    (t) => pathname === t.path || pathname?.includes(t.id)
  );
  const label =
    variant === "minimal"
      ? currentTool?.name || "Knowledge AI"
      : currentTool?.name || "Platform Tools";

  const grouped = {
    core: PLATFORM_TOOLS_NAV.filter((t) => t.category === "core"),
    platform: PLATFORM_TOOLS_NAV.filter((t) => t.category === "platform"),
    operations: PLATFORM_TOOLS_NAV.filter((t) => t.category === "operations"),
    analytics: PLATFORM_TOOLS_NAV.filter((t) => t.category === "analytics"),
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors group ${
          variant === "minimal" ? "text-white/90" : "text-white/80"
        }`}
      >
        {variant === "minimal" ? (
          <>
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500/80 to-purple-600/80 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-medium text-base tracking-tight">{label}</span>
          </>
        ) : (
          <>
            <LayoutGrid className="w-4 h-4 text-white/60 group-hover:text-white" />
            <span className="text-sm font-medium">{label}</span>
          </>
        )}
        <ChevronDown
          className={`w-4 h-4 text-white/40 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-64 max-h-[70vh] overflow-y-auto bg-[#131722] border border-white/10 rounded-xl shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-200">
          {(
            [
              ["Core", grouped.core],
              ["Platforms", grouped.platform],
              ["Operations", grouped.operations],
              ["Analytics", grouped.analytics],
            ] as const
          ).map(([section, items]) =>
            items.length > 0 ? (
              <div key={section} className="p-2 border-b border-white/5 last:border-0">
                <p className="px-3 py-1 text-[10px] uppercase tracking-wider text-white/35 font-semibold">
                  {section}
                </p>
                <div className="space-y-0.5">
                  {items.map((tool) => (
                    <Link
                      key={tool.id}
                      href={tool.path}
                      onClick={() => setIsOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                        pathname === tool.path || pathname?.includes(tool.id)
                          ? "bg-blue-500/10 text-blue-300"
                          : "text-white/70 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <span className="text-lg">{tool.icon}</span>
                      <div className="min-w-0">
                        <span className="text-sm font-medium block truncate">{tool.name}</span>
                        {tool.description && (
                          <span className="text-[10px] text-white/40 line-clamp-1">{tool.description}</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
