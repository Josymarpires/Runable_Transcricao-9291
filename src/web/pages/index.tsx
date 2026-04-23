import { useState } from "react";
import { useRequireAuth } from "../hooks/useAuth";
import { Layout } from "../components/Layout";
import { UploadZone } from "../components/UploadZone";
import { ProcessingStatus } from "../components/ProcessingStatus";
import { TranscriptionViewer } from "../components/TranscriptionViewer";
import { Button } from "@/components/ui/button";
import { Zap, RotateCcw, Clock, Globe, Users, FileAudio } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";

type AppState = "idle" | "processing" | "done" | "error";

export default function Home() {
  useRequireAuth();
  const [state, setState] = useState<AppState>("idle");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeFileName, setActiveFileName] = useState("");
  const [transcriptionData, setTranscriptionData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleUploaded = (id: string, fileName: string) => {
    setActiveId(id);
    setActiveFileName(fileName);
    setState("processing");
  };

  const handleComplete = (data: any) => {
    setTranscriptionData(data);
    setState("done");
  };

  const handleError = (msg: string) => {
    setState("error");
    setErrorMsg(msg);
  };

  const handleReset = () => {
    setState("idle");
    setActiveId(null);
    setActiveFileName("");
    setTranscriptionData(null);
    setErrorMsg("");
  };

  const handleSaveEdit = async (text: string) => {
    if (!transcriptionData) return;
    const res = await fetch(`/api/transcriptions/${transcriptionData.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcriptionWithSpeakers: text }),
    });
    if (!res.ok) throw new Error("Erro ao salvar");
    setTranscriptionData((prev: any) => ({ ...prev, transcriptionWithSpeakers: text }));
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
      <Toaster
        theme="dark"
        toastOptions={{
          style: { background: "#0f0f1a", border: "1px solid rgba(255,255,255,0.1)", color: "#f4f4f5" },
        }}
      />

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8 animate-fade-up">
          <div className="flex items-center gap-2 mb-2">
            <span
              className="text-xs px-2.5 py-1 rounded-full"
              style={{
                background: "rgba(34,211,238,0.08)",
                border: "1px solid rgba(34,211,238,0.2)",
                color: "#22d3ee",
              }}
            >
              Whisper-1 · LLaMA 3.3 · Groq
            </span>
          </div>
          <h1
            className="text-3xl font-bold mb-2"
            style={{ fontFamily: "Syne, sans-serif", color: "#f4f4f5" }}
          >
            {state === "done" ? "Transcrição Concluída" : "Nova Transcrição"}
          </h1>
          <p className="text-sm" style={{ color: "#71717a" }}>
            {state === "done"
              ? `${transcriptionData?.fileName} · ${transcriptionData?.detectedLanguage || "—"} · ${transcriptionData?.speakerCount || 1} orador(es)`
              : state === "processing"
              ? `Processando: ${activeFileName}`
              : "Envie um arquivo de áudio — o processamento começa automaticamente"}
          </p>
        </div>

        {/* ── IDLE: Upload ── */}
        {state === "idle" && (
          <div className="space-y-6 animate-fade-up animate-delay-1">
            <UploadZone onUploaded={handleUploaded} />

            {/* Features */}
            <div className="grid grid-cols-3 gap-3 animate-fade-up animate-delay-2">
              {[
                { icon: <Globe size={14} />, label: "Detecção de idioma", desc: "100+ idiomas" },
                { icon: <Users size={14} />, label: "Separação de oradores", desc: "Diarização automática" },
                { icon: <Clock size={14} />, label: "Timestamps precisos", desc: "Por segmento" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg p-3 text-center"
                  style={{ background: "rgba(15,15,26,0.6)", border: "1px solid rgba(255,255,255,0.05)" }}
                >
                  <div className="flex justify-center mb-1.5" style={{ color: "#d4a853" }}>
                    {item.icon}
                  </div>
                  <div className="text-xs font-semibold" style={{ color: "#f4f4f5", fontFamily: "Syne" }}>
                    {item.label}
                  </div>
                  <div className="text-[11px]" style={{ color: "#71717a" }}>
                    {item.desc}
                  </div>
                </div>
              ))}
            </div>

            {/* Limit note */}
            <p className="text-xs text-center" style={{ color: "#71717a" }}>
              Limite: 25MB por arquivo · MP3, WAV, M4A, FLAC, OGG
            </p>
          </div>
        )}

        {/* ── PROCESSING ── */}
        {state === "processing" && activeId && (
          <div className="animate-fade-up">
            <ProcessingStatus
              transcriptionId={activeId}
              onComplete={handleComplete}
              onError={handleError}
            />
          </div>
        )}

        {/* ── ERROR ── */}
        {state === "error" && (
          <div className="animate-fade-up">
            <div
              className="rounded-2xl p-8 text-center"
              style={{ background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.2)" }}
            >
              <h3 className="text-lg font-bold mb-3" style={{ fontFamily: "Syne", color: "#ef4444" }}>
                Erro no processamento
              </h3>
              <p
                className="text-sm mb-6 px-4 py-3 rounded-lg"
                style={{ color: "#fca5a5", background: "rgba(239,68,68,0.08)", fontFamily: "JetBrains Mono", fontSize: "12px" }}
              >
                {errorMsg}
              </p>
              <Button className="btn-gold px-8 rounded-xl" onClick={handleReset}>
                Tentar novamente
              </Button>
            </div>
          </div>
        )}

        {/* ── DONE ── */}
        {state === "done" && transcriptionData && (
          <div className="space-y-4 animate-fade-up">
            {/* Stats */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { icon: <Clock size={14} />, label: "Duração", value: formatDuration(transcriptionData.duration) },
                { icon: <Globe size={14} />, label: "Idioma", value: transcriptionData.detectedLanguage || "—" },
                { icon: <Users size={14} />, label: "Oradores", value: String(transcriptionData.speakerCount || 1) },
                { icon: <Zap size={14} />, label: "Status", value: "Concluído" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg p-3"
                  style={{ background: "rgba(15,15,26,0.8)", border: "1px solid rgba(255,255,255,0.07)" }}
                >
                  <div className="flex items-center gap-1.5 mb-1" style={{ color: "#71717a" }}>
                    {stat.icon}
                    <span className="text-[11px]">{stat.label}</span>
                  </div>
                  <div className="text-sm font-bold" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <TranscriptionViewer data={transcriptionData} onSave={handleSaveEdit} />

            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                onClick={handleReset}
                className="rounded-xl text-sm"
                style={{ borderColor: "rgba(255,255,255,0.1)", color: "#71717a" }}
              >
                <RotateCcw size={14} className="mr-2" />
                Nova Transcrição
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
