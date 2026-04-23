import { useState, useRef, useEffect } from "react";
import { Edit3, Save, X, Download, FileText, FileJson, Film, FileImage } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { AudioPlayer } from "./AudioPlayer";
import { toast } from "sonner";

interface Segment {
  start: number;
  end: number;
  speaker: string;
  text: string;
  originalText?: string;
}

interface TranscriptionData {
  id: string;
  fileName: string;
  detectedLanguage?: string;
  detectedLanguageCode?: string;
  transcriptionWithSpeakers?: string;
  segments?: string;
  summaryShort?: string;
  summaryDetailed?: string;
  topics?: string;
  keywords?: string;
  speakerCount?: number;
  duration?: number;
}

interface TranscriptionViewerProps {
  data: TranscriptionData;
  onSave?: (text: string) => Promise<void>;
}

const SPEAKER_COLORS = [
  { text: "#22d3ee", bg: "rgba(34,211,238,0.1)", border: "rgba(34,211,238,0.3)" },
  { text: "#d4a853", bg: "rgba(212,168,83,0.1)", border: "rgba(212,168,83,0.3)" },
  { text: "#a78bfa", bg: "rgba(167,139,250,0.1)", border: "rgba(167,139,250,0.3)" },
  { text: "#34d399", bg: "rgba(52,211,153,0.1)", border: "rgba(52,211,153,0.3)" },
  { text: "#fb923c", bg: "rgba(251,146,60,0.1)", border: "rgba(251,146,60,0.3)" },
];

function getSpeakerColor(speaker: string) {
  const num = parseInt(speaker.replace(/\D/g, "")) || 0;
  return SPEAKER_COLORS[num % SPEAKER_COLORS.length];
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TranscriptionViewer({ data, onSave }: TranscriptionViewerProps) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(data.transcriptionWithSpeakers || "");
  const [saving, setSaving] = useState(false);
  const [seekTo, setSeekTo] = useState<number | undefined>();
  const [currentTime, setCurrentTime] = useState(0);
  const [activeSegmentIdx, setActiveSegmentIdx] = useState(-1);

  const segments: Segment[] = (() => {
    try {
      return JSON.parse(data.segments || "[]");
    } catch {
      return [];
    }
  })();

  const topics: string[] = (() => {
    try {
      return JSON.parse(data.topics || "[]");
    } catch {
      return [];
    }
  })();

  const keywords: string[] = (() => {
    try {
      return JSON.parse(data.keywords || "[]");
    } catch {
      return [];
    }
  })();

  // Update active segment based on playback time
  useEffect(() => {
    if (segments.length === 0) return;
    const idx = segments.findIndex((s) => currentTime >= s.start && currentTime <= s.end);
    setActiveSegmentIdx(idx);
  }, [currentTime, segments]);

  const handleSave = async () => {
    if (!onSave) return;
    setSaving(true);
    try {
      await onSave(editText);
      setEditing(false);
      toast.success("Transcrição salva com sucesso!");
    } catch {
      toast.error("Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  // Export functions
  const exportTxt = () => {
    const content = `TRANSCRIÇÃO - ${data.fileName}\n${"=".repeat(50)}\n\nIdioma detectado: ${data.detectedLanguage || "N/A"}\nOradores: ${data.speakerCount || 1}\n\n${"=".repeat(50)}\n\n${editText}\n\n${"=".repeat(50)}\n\nRESUMO\n\n${data.summaryShort || ""}\n\n${data.summaryDetailed || ""}`;
    download(content, `${data.fileName.replace(/\.[^.]+$/, "")}_transcricao.txt`, "text/plain");
  };

  const exportSrt = () => {
    const lines = segments.map((s, i) => {
      const startStr = srtTime(s.start);
      const endStr = srtTime(s.end);
      return `${i + 1}\n${startStr} --> ${endStr}\n${s.speaker}: ${s.text}\n`;
    });
    download(lines.join("\n"), `${data.fileName.replace(/\.[^.]+$/, "")}.srt`, "text/plain");
  };

  const exportJson = () => {
    const obj = {
      id: data.id,
      fileName: data.fileName,
      detectedLanguage: data.detectedLanguage,
      duration: data.duration,
      speakerCount: data.speakerCount,
      segments,
      topics,
      keywords,
      summaryShort: data.summaryShort,
      summaryDetailed: data.summaryDetailed,
    };
    download(JSON.stringify(obj, null, 2), `${data.fileName.replace(/\.[^.]+$/, "")}.json`, "application/json");
  };

  const exportPdf = () => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body { font-family: Georgia, serif; max-width: 800px; margin: 40px auto; color: #111; line-height: 1.6; }
      h1 { color: #333; border-bottom: 2px solid #d4a853; padding-bottom: 10px; }
      h2 { color: #555; margin-top: 30px; }
      .meta { color: #777; font-size: 14px; margin-bottom: 20px; }
      .segment { margin: 8px 0; }
      .speaker { font-weight: bold; color: #333; }
      .timestamp { color: #999; font-family: monospace; font-size: 12px; }
      .summary { background: #f9f5eb; border-left: 4px solid #d4a853; padding: 15px; margin: 15px 0; }
      .keyword { display: inline-block; background: #eee; padding: 2px 8px; border-radius: 20px; margin: 3px; font-size: 13px; }
      .topic { padding: 4px 0; border-bottom: 1px solid #eee; }
    </style></head><body>
      <h1>Transcrição: ${data.fileName}</h1>
      <div class="meta">Idioma: ${data.detectedLanguage || "N/A"} · Oradores: ${data.speakerCount || 1} · Duração: ${formatTime(data.duration || 0)}</div>
      ${data.summaryShort ? `<div class="summary"><strong>Resumo:</strong><br>${data.summaryShort}</div>` : ""}
      <h2>Transcrição Completa</h2>
      ${segments.map((s) => `<div class="segment"><span class="timestamp">[${formatTime(s.start)}]</span> <span class="speaker">${s.speaker}:</span> ${s.text}</div>`).join("")}
      ${topics.length ? `<h2>Tópicos</h2>${topics.map((t) => `<div class="topic">• ${t}</div>`).join("")}` : ""}
      ${keywords.length ? `<h2>Palavras-chave</h2>${keywords.map((k) => `<span class="keyword">${k}</span>`).join("")}` : ""}
      ${data.summaryDetailed ? `<h2>Resumo Detalhado</h2><p>${data.summaryDetailed}</p>` : ""}
    </body></html>`;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.fileName.replace(/\.[^.]+$/, "")}_transcricao.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exportado como HTML (abra e imprima como PDF)");
  };

  const download = (content: string, name: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const srtTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    const ms = Math.floor((s % 1) * 1000);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  };

  return (
    <div className="space-y-4">
      <Tabs defaultValue="transcricao">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <TabsList
            className="rounded-lg p-1"
            style={{ background: "rgba(22,22,37,0.8)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <TabsTrigger value="transcricao" className="text-xs">Transcrição</TabsTrigger>
            <TabsTrigger value="resumo" className="text-xs">Resumo & IA</TabsTrigger>
            <TabsTrigger value="exportar" className="text-xs">Exportar</TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            {data.detectedLanguage && (
              <Badge
                variant="outline"
                className="text-xs"
                style={{ borderColor: "rgba(34,211,238,0.3)", color: "#22d3ee" }}
              >
                🌐 {data.detectedLanguage}
              </Badge>
            )}
            {data.speakerCount && data.speakerCount > 0 && (
              <Badge
                variant="outline"
                className="text-xs"
                style={{ borderColor: "rgba(212,168,83,0.3)", color: "#d4a853" }}
              >
                👥 {data.speakerCount} orador{data.speakerCount > 1 ? "es" : ""}
              </Badge>
            )}
          </div>
        </div>

        {/* ── Transcription Tab ── */}
        <TabsContent value="transcricao">
          <div
            className="rounded-xl overflow-hidden"
            style={{ border: "1px solid rgba(255,255,255,0.07)" }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 py-3"
              style={{ background: "rgba(22,22,37,0.8)", borderBottom: "1px solid rgba(255,255,255,0.07)" }}
            >
              <span className="text-sm font-semibold" style={{ fontFamily: "Syne" }}>
                Transcrição com Timestamps
              </span>
              <div className="flex items-center gap-2">
                {editing ? (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => { setEditing(false); setEditText(data.transcriptionWithSpeakers || ""); }}
                      className="h-7 text-xs"
                      style={{ color: "#71717a" }}
                    >
                      <X size={13} className="mr-1" /> Cancelar
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSave}
                      disabled={saving}
                      className="h-7 text-xs btn-gold"
                    >
                      <Save size={13} className="mr-1" /> {saving ? "Salvando..." : "Salvar"}
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => { setEditing(true); setEditText(data.transcriptionWithSpeakers || ""); }}
                    className="h-7 text-xs"
                    style={{ color: "#71717a" }}
                  >
                    <Edit3 size={13} className="mr-1" /> Editar
                  </Button>
                )}
              </div>
            </div>

            {/* Content */}
            <div style={{ background: "rgba(8,8,15,0.6)", maxHeight: 420, overflowY: "auto" }} className="p-4">
              {editing ? (
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="w-full h-96 bg-transparent text-sm resize-none focus:outline-none"
                  style={{
                    color: "#f4f4f5",
                    fontFamily: "DM Sans, sans-serif",
                    lineHeight: "1.7",
                  }}
                />
              ) : segments.length > 0 ? (
                <div className="space-y-1">
                  {segments.map((seg, idx) => {
                    const color = getSpeakerColor(seg.speaker);
                    const isActive = idx === activeSegmentIdx;
                    return (
                      <div
                        key={idx}
                        className={`rounded-lg px-3 py-2 flex gap-3 transition-all cursor-pointer ${isActive ? "segment-active" : "hover:bg-white/5"}`}
                        onClick={() => setSeekTo(seg.start)}
                      >
                        <button
                          className="timestamp-chip flex-shrink-0 mt-0.5"
                          onClick={(e) => { e.stopPropagation(); setSeekTo(seg.start); }}
                        >
                          {formatTime(seg.start)}
                        </button>
                        <div className="flex-1">
                          <span
                            className="text-xs font-semibold mr-2"
                            style={{
                              color: color.text,
                              background: color.bg,
                              border: `1px solid ${color.border}`,
                              padding: "1px 7px",
                              borderRadius: "4px",
                            }}
                          >
                            {seg.speaker}
                          </span>
                          <span className="text-sm" style={{ color: isActive ? "#f4f4f5" : "#d1d1d6", lineHeight: 1.6 }}>
                            {seg.text}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <pre
                  className="text-sm whitespace-pre-wrap"
                  style={{ color: "#d1d1d6", lineHeight: 1.8, fontFamily: "DM Sans" }}
                >
                  {data.transcriptionWithSpeakers || "Nenhuma transcrição disponível"}
                </pre>
              )}
            </div>
          </div>

          {/* Note about player */}
          {segments.length > 0 && (
            <p className="text-xs mt-2" style={{ color: "#71717a" }}>
              💡 Clique em qualquer timestamp para ir ao momento no áudio
            </p>
          )}
        </TabsContent>

        {/* ── Summary Tab ── */}
        <TabsContent value="resumo">
          <div className="space-y-4">
            {/* Short summary */}
            {data.summaryShort && (
              <div
                className="gradient-border rounded-xl p-5"
              >
                <h3
                  className="text-sm font-bold mb-3 text-gold"
                  style={{ fontFamily: "Syne" }}
                >
                  ⚡ Resumo Rápido
                </h3>
                <p className="text-sm" style={{ color: "#d1d1d6", lineHeight: 1.7 }}>
                  {data.summaryShort}
                </p>
              </div>
            )}

            {/* Detailed summary */}
            {data.summaryDetailed && (
              <div
                className="rounded-xl p-5"
                style={{ background: "rgba(15,15,26,0.8)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                <h3
                  className="text-sm font-bold mb-3"
                  style={{ fontFamily: "Syne", color: "#f4f4f5" }}
                >
                  📋 Resumo Detalhado
                </h3>
                <p className="text-sm" style={{ color: "#d1d1d6", lineHeight: 1.8 }}>
                  {data.summaryDetailed}
                </p>
              </div>
            )}

            {/* Topics */}
            {topics.length > 0 && (
              <div
                className="rounded-xl p-5"
                style={{ background: "rgba(15,15,26,0.8)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                <h3
                  className="text-sm font-bold mb-3"
                  style={{ fontFamily: "Syne", color: "#f4f4f5" }}
                >
                  🗂 Tópicos Principais
                </h3>
                <ul className="space-y-2">
                  {topics.map((t, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm" style={{ color: "#d1d1d6" }}>
                      <span className="text-gold flex-shrink-0">→</span> {t}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Keywords */}
            {keywords.length > 0 && (
              <div
                className="rounded-xl p-5"
                style={{ background: "rgba(15,15,26,0.8)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                <h3
                  className="text-sm font-bold mb-3"
                  style={{ fontFamily: "Syne", color: "#f4f4f5" }}
                >
                  🔑 Palavras-chave
                </h3>
                <div className="flex flex-wrap gap-2">
                  {keywords.map((k, i) => (
                    <span
                      key={i}
                      className="text-xs px-3 py-1.5 rounded-full"
                      style={{
                        background: "rgba(34,211,238,0.08)",
                        border: "1px solid rgba(34,211,238,0.2)",
                        color: "#22d3ee",
                        fontFamily: "DM Sans",
                      }}
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Export Tab ── */}
        <TabsContent value="exportar">
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: <FileText size={22} />, label: ".TXT", desc: "Transcrição completa em texto plano", action: exportTxt, color: "#d4a853" },
              { icon: <Film size={22} />, label: ".SRT", desc: "Legendas com timestamps sincronizados", action: exportSrt, color: "#22d3ee" },
              { icon: <FileJson size={22} />, label: ".JSON", desc: "Dados estruturados (segmentos, metadados)", action: exportJson, color: "#a78bfa" },
              { icon: <FileImage size={22} />, label: ".PDF", desc: "Transcrição + resumo formatado (via HTML)", action: exportPdf, color: "#34d399" },
            ].map((item) => (
              <button
                key={item.label}
                onClick={item.action}
                className="glass glass-hover rounded-xl p-5 text-left flex items-start gap-4 transition-all group"
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-all"
                  style={{ background: `${item.color}15`, color: item.color }}
                >
                  {item.icon}
                </div>
                <div>
                  <div
                    className="text-sm font-bold mb-0.5"
                    style={{ fontFamily: "Syne", color: item.color }}
                  >
                    {item.label}
                  </div>
                  <div className="text-xs" style={{ color: "#71717a" }}>
                    {item.desc}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
