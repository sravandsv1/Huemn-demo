"use client";

import { useEffect, useState, useRef } from "react";
import { useAuthStore } from "@/store/authStore";
import { getKnowledgeSources, uploadKnowledgeDocument } from "@/services/api";

type Source = {
  id: number;
  name: string;
  source_type: string;
  crawl_status?: string;
  content_count?: number;
  is_active?: boolean;
};

interface Props {
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  scopeHint?: string;
}

export default function KnowledgeSourcePicker({ selectedIds, onChange, scopeHint }: Props) {
  const { token } = useAuthStore();
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadName, setUploadName] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    if (!token) return;
    setLoading(true);
    const res = await getKnowledgeSources(token);
    if (!res.error && res.sources) setSources(res.sources);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [token]);

  const toggle = (id: number) => {
    if (selectedIds.includes(id)) onChange(selectedIds.filter((x) => x !== id));
    else onChange([...selectedIds, id]);
  };

  const handleUpload = async (file: File) => {
    if (!token || !uploadName.trim()) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("name", uploadName.trim());
    fd.append("auto_crawl", "true");
    const res = await uploadKnowledgeDocument(fd, token);
    if (!res.error && res.source?.id) {
      onChange([...selectedIds, res.source.id]);
      setUploadName("");
      await load();
    }
    setUploading(false);
  };

  return (
    <div className="space-y-3 p-3 bg-cyan-500/10 border border-cyan-500/25 rounded-lg">
      <div>
        <p className="text-xs font-semibold text-cyan-100">Knowledge Base (RAG)</p>
        <p className="text-[11px] text-white/55 mt-1 leading-relaxed">
          Upload PDFs, DOCX, or TXT here. Files are chunked and embedded automatically.
          Select which sources this node searches at runtime{scopeHint ? ` (${scopeHint})` : ""}.
        </p>
      </div>

      {loading ? (
        <p className="text-xs text-white/40">Loading sources…</p>
      ) : sources.length === 0 ? (
        <p className="text-xs text-amber-200/80">No knowledge sources yet — upload a document below.</p>
      ) : (
        <div className="max-h-36 overflow-y-auto space-y-1">
          {sources.map((s) => (
            <label
              key={s.id}
              className="flex items-center gap-2 text-xs text-white/80 p-2 rounded bg-black/20 hover:bg-black/30 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selectedIds.includes(s.id)}
                onChange={() => toggle(s.id)}
              />
              <span className="flex-1 truncate">{s.name}</span>
              <span className="text-white/40">{s.source_type}</span>
              {typeof s.content_count === "number" && (
                <span className="text-white/30">{s.content_count} chunks</span>
              )}
            </label>
          ))}
        </div>
      )}

      <div className="pt-2 border-t border-white/10 space-y-2">
        <p className="text-[10px] text-white/50 uppercase tracking-wide">Upload training document</p>
        <input
          className="w-full px-2 py-1.5 bg-black/30 border border-white/10 rounded text-xs"
          placeholder="Source name (e.g. GST Circulars 2024)"
          value={uploadName}
          onChange={(e) => setUploadName(e.target.value)}
        />
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.docx,.doc,.txt,.md,.csv"
          className="text-xs text-white/60 w-full"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUpload(f);
          }}
        />
        {uploading && <p className="text-xs text-cyan-300">Processing document…</p>}
      </div>
    </div>
  );
}
