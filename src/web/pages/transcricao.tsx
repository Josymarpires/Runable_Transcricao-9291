import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { Layout } from "../components/Layout";
import { TranscriptionViewer } from "../components/TranscriptionViewer";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { ArrowLeft, Clock, Globe, Users, Zap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TranscricaoPage() {
  const [, params] = useRoute("/transcricao/:id");
  const [, navigate] = useLocation();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const id = params?.id;

  useEffect(() => {
    if (!id) return;
    fetch(`/api/transcriptions/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => setError("Erro ao carregar"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (text: string) => {
    const res = await fetch(`/api/transcriptions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcriptionWithSpeakers: text }),
    });
    if (!res.ok) throw new Error("Erro ao salvar");
    setData((prev: any) => ({ ...prev, transcriptionWithSpeakers: text }));
    toast.success("Salvo com sucesso!");
  };

  const formatDuration = (s?: number) => {
    if (!s) return "—";
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m ${sec}s`;
  };

  return (
    <Layout>
      <Toaster theme="dark" toastOptions={{ style: { background: "#0f0f1a", border: "1px solid rgba(255,255,255,0.1)", color: "#f4f4f5" } }} />

      <div className="max-w-4xl mx-auto px-6 py-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/historico")}
          className="mb-6 text-xs"
          style={{ color: "#71717a" }}
        >
          <ArrowLeft size={13} className="mr-1.5" /> Voltar ao histórico
        </Button>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={28} className="animate-spin" style={{ color: "#d4a853" }} />
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <p style={{ color: "#ef4444" }}>{error}</p>
          </div>
        )}

        {data && (
          <div className="space-y-6 animate-fade-up">
            <div>
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
                {data.fileName}
              </h1>

              <div className="flex flex-wrap items-center gap-3 mt-2">
                {data.detectedLanguage && (
                  <span className="flex items-center gap-1 text-xs" style={{ color: "#71717a" }}>
                    <Globe size={12} /> {data.detectedLanguage}
                  </span>
                )}
                {data.speakerCount && (
                  <span className="flex items-center gap-1 text-xs" style={{ color: "#71717a" }}>
                    <Users size={12} /> {data.speakerCount} orador{data.speakerCount > 1 ? "es" : ""}
                  </span>
                )}
                {data.duration && (
                  <span className="flex items-center gap-1 text-xs" style={{ color: "#71717a" }}>
                    <Clock size={12} /> {formatDuration(data.duration)}
                  </span>
                )}
                <span className="flex items-center gap-1 text-xs" style={{ color: "#22c55e" }}>
                  <Zap size={12} /> Concluído
                </span>
              </div>
            </div>

            <TranscriptionViewer data={data} onSave={handleSave} />
          </div>
        )}
      </div>
    </Layout>
  );
}
