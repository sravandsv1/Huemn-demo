"use client";

import Link from "next/link";
import AgentAvatar from "./AgentAvatar";

export interface AgentTreeNode {
  id: number;
  name: string;
  description?: string;
  settings?: Record<string, unknown>;
  node_count?: number;
  integration_id?: number;
  link_name?: string;
  children?: AgentTreeNode[];
}

function TreeNode({
  node,
  depth = 0,
  isRoot = false,
}: {
  node: AgentTreeNode;
  depth?: number;
  isRoot?: boolean;
}) {
  const settings = node.settings || {};
  const badge =
    settings.hil_platform || settings.node_profile === "hil_corporate"
      ? "HIL"
      : settings.gov_vertical
        ? String(settings.gov_vertical).toUpperCase()
        : null;

  return (
    <li className="relative">
      {depth > 0 && (
        <span
          className="absolute left-0 top-0 bottom-0 w-px bg-violet-500/30"
          style={{ marginLeft: `${(depth - 1) * 20 + 8}px` }}
        />
      )}
      <div
        className="flex items-start gap-3 py-2"
        style={{ paddingLeft: `${depth * 20}px` }}
      >
        <Link
          href={`/agents/${node.id}/hub`}
          className="shrink-0 rounded-xl hover:ring-2 hover:ring-violet-400/40 transition-all"
        >
          <AgentAvatar name={node.name} size="sm" active />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={isRoot ? `/agents/${node.id}` : `/agents/${node.id}`}
              className="font-medium text-sm text-white hover:text-violet-300 truncate"
            >
              {node.link_name || node.name}
            </Link>
            {badge && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/60">{badge}</span>
            )}
            <span className="text-[10px] text-white/35">#{node.id}</span>
          </div>
          {node.description && (
            <p className="text-[11px] text-white/45 line-clamp-1">{node.description}</p>
          )}
          <Link
            href={`/agents/${node.id}`}
            className="text-[10px] text-violet-400/90 hover:underline"
          >
            Edit flow →
          </Link>
        </div>
      </div>
      {node.children && node.children.length > 0 && (
        <ul className="border-l border-violet-500/20 ml-4">
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function AgentTreePanel({
  tree,
  parentAgents = [],
}: {
  tree: AgentTreeNode;
  parentAgents?: { id: number; name: string }[];
}) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-xl h-full">
      <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">
        Bot Family Tree
      </h3>
      {parentAgents.length > 0 && (
        <div className="mb-3 text-xs text-white/40">
          Parent:{" "}
          {parentAgents.map((p, i) => (
            <span key={p.id}>
              {i > 0 && " · "}
              <Link href={`/agents/${p.id}/hub`} className="text-violet-300 hover:underline">
                {p.name}
              </Link>
            </span>
          ))}
        </div>
      )}
      <ul>
        <TreeNode node={tree} isRoot />
      </ul>
      {(!tree.children || tree.children.length === 0) && (
        <p className="text-xs text-white/35 mt-4 text-center">
          Link child bots below to build a multi-agent tree.
        </p>
      )}
    </div>
  );
}
