import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Layout } from "../components/Layout";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Search, Trash2, RotateCcw, FileAudio, CheckCircle, XCircle, Loader2, Clock, Globe, Users, ChevronRight, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TranscriptionItem {
  id: string;
  fileName: string;
  fileSize: number;
  status: string;
  progress: number;
  detectedLanguage?: string;
  speakerCount?: number;
  duration?: number;
  summaryShort?: string;
  createdAt: number;
}

export default function Historico() {
  const [, navigate] = useLocation();
  const [items, setItems] = useState<TranscriptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchItems = async (q?: string) => {
    const url = q ? `/api/transcriptions?q=${encodeURIComponent(q)}` : "/api/transcriptions";
    const res = await fetch(url);
    const data = await res.json();
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchItems(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleDelete = async (id: string) => {
    if (!confirm("Deletar esta transcrição?")) return;
    setDeleting(id);
    try {
      await fetch(`/api/transcriptions/${id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((i) => i.id !== id));
      toast.success("Transcrição deletada");
    } catch {
      toast.error("Erro ao deletar");
    } finally {
      setDeleting(null);
    }
  };

  const handleReprocess = async (id: string) => {
    await fetch(`/api/transcriptions/${id}/reprocess`, { method: "POST" });
    toast.info("Arquivo marcado para reprocessamento. Acesse-o em Nova Transcrição.");
  };

  const formatSize = (bytes: number) =>
    bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  const formatDuration = (s?: number) => {
    if (!s) return "—";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}m ${sec}s`;
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
  };

  const statusConfig: Record<string, { icon: JSX.Element; label: string; color: string }> = {
    completed: { icon: <CheckCircle size={13} />, label: "Concluído", color: "#22c55e" },
    processing: { icon: <Loader2 size={13} className="animate-spin" />, label: "Processando", color: "#d4a853" },
    error: { icon: <XCircle size={13} />, label: "Erro", color: "#ef4444" },
    pending: { icon: <AlertCircle size={13} />, label: "Pendente", color: "#71717a" },
  };

  return (
    <Layout>
      <Toaster theme="dark" toastOptions={{ style: { background: "#0f0f1a", border: "1px solid rgba(255,255,255,0.1)", color: "#f4f4f5" } }} />

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8 animate-fade-up">
          <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
            Histórico
          </h1>
          <p className="text-sm" style={{ color: "#71717a" }}>
            {items.length} transcrição{items.length !== 1 ? "ões" : ""} salva{items.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-6 animate-fade-up animate-delay-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: "#71717a" }}
          />
          <input
            type="text"
            placeholder="Buscar por nome, conteúdo ou resumo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl text-sm focus:outline-none transition-all"
            style={{
              background: "rgba(15,15,26,0.8)",
              border: "1px solid rgba(255,255,255,0.07)",
              color: "#f4f4f5",
            }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.07)")}
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={28} className="animate-spin" style={{ color: "#d4a853" }} />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 animate-fade-up">
            <FileAudio size={48} className="mx-auto mb-4 opacity-20" />
            <p className="text-sm" style={{ color: "#71717a" }}>
              {search ? "Nenhum resultado encontrado" : "Nenhuma transcrição ainda. Crie a primeira!"}
            </p>
          </div>
        ) : (
          <div className="space-y-3 animate-fade-up animate-delay-2">
            {items.map((item) => {
              const sc = statusConfig[item.status] || statusConfig.pending;
              return (
                <div
                  key={item.id}
                  className="glass glass-hover rounded-xl p-4 flex items-start gap-4"
                  style={{ cursor: item.status === "completed" ? "pointer" : "default" }}
                  onClick={() => item.status === "completed" && navigate(`/transcricao/${item.id}`)}
                >
                  {/* Icon */}
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ background: "rgba(212,168,83,0.08)", border: "1px solid rgba(212,168,83,0.15)" }}
                  >
                    <FileAudio size={18} style={{ color: "#d4a853" }} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div>
                        <span
                          className="text-sm font-semibold truncate block"
                          style={{ fontFamily: "Syne", color: "#f4f4f5", maxWidth: 360 }}
                        >
                          {item.fileName}
                        </span>
                        <span className="text-xs" style={{ color: "#71717a" }}>
                          {formatDate(item.createdAt)} · {formatSize(item.fileSize)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span
                          className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full"
                          style={{
                            color: sc.color,
                            background: `${sc.color}15`,
                            border: `1px solid ${sc.color}30`,
                          }}
                        >
                          {sc.icon} {sc.label}
                        </span>
                      </div>
                    </div>

                    {/* Meta */}
                    {item.status === "completed" && (
                      <div className="flex items-center gap-3 mb-2">
                        {item.detectedLanguage && (
                          <span className="flex items-center gap-1 text-[11px]" style={{ color: "#71717a" }}>
                            <Globe size={11} /> {item.detectedLanguage}
                          </span>
                        )}
                        {item.speakerCount && (
                          <span className="flex items-center gap-1 text-[11px]" style={{ color: "#71717a" }}>
                            <Users size={11} /> {item.speakerCount} orador{item.speakerCount > 1 ? "es" : ""}
                          </span>
                        )}
                        {item.duration && (
                          <span className="flex items-center gap-1 text-[11px]" style={{ color: "#71717a" }}>
                            <Clock size={11} /> {formatDuration(item.duration)}
                          </span>
                        )}
                      </div>
                    )}

                    {item.summaryShort && (
                      <p
                        className="text-xs line-clamp-1"
                        style={{ color: "#71717a" }}
                      >
                        {item.summaryShort}
                      </p>
                    )}

                    {item.status === "processing" && (
                      <div className="mt-2">
                        <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${item.progress}%`,
                              background: "linear-gradient(90deg, #b8861f, #d4a853)",
                            }}
                          />
                        </div>
                        <span className="text-[11px] mt-1" style={{ color: "#71717a" }}>
                          {item.progress}%
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {item.status === "error" && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleReprocess(item.id); }}
                        className="p-2 rounded-lg hover:bg-white/5 transition-colors"
                        title="Reprocessar"
                      >
                        <RotateCcw size={14} style={{ color: "#71717a" }} />
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }}
                      className="p-2 rounded-lg hover:bg-red-500/10 transition-colors"
                      disabled={deleting === item.id}
                      title="Deletar"
                    >
                      {deleting === item.id ? (
                        <Loader2 size={14} className="animate-spin" style={{ color: "#ef4444" }} />
                      ) : (
                        <Trash2 size={14} style={{ color: "#71717a" }} />
                      )}
                    </button>
                    {item.status === "completed" && (
                      <ChevronRight size={14} style={{ color: "#71717a" }} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
