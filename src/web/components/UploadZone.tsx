import { useRef, useState, useCallback } from "react";
import { Upload, Mic, FileAudio, X, CheckCircle, AlertCircle } from "lucide-react";

interface UploadFile {
  file: File;
  id: string;
  status: "pending" | "uploading" | "processing" | "done" | "error";
  progress: number;
  label: string;
  uploadedId?: string;
  error?: string;
}

interface UploadZoneProps {
  onUploaded: (id: string, fileName: string) => void;
}

export function UploadZone({ onUploaded }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<UploadFile[]>([]);

  const updateFile = (id: string, patch: Partial<UploadFile>) =>
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const processFiles = useCallback(
    async (incoming: File[]) => {
      const valid = incoming.filter((f) => /\.(mp3|wav|m4a|flac|ogg|webm)$/i.test(f.name));
      if (!valid.length) return;

      const entries: UploadFile[] = valid.map((f) => ({
        file: f,
        id: Math.random().toString(36).slice(2),
        status: "pending",
        progress: 0,
        label: "Aguardando...",
      }));
      setFiles((prev) => [...prev, ...entries]);

      for (const entry of entries) {
        // ── Phase 1: lightweight upload to get ID ───────────────────────────
        updateFile(entry.id, { status: "uploading", progress: 20, label: "Enviando arquivo..." });

        try {
          // Validate size client-side first
          if (entry.file.size > 25 * 1024 * 1024) {
            throw new Error(`Arquivo muito grande (${(entry.file.size / 1024 / 1024).toFixed(1)}MB). Limite: 25MB`);
          }

          const fd1 = new FormData();
          fd1.append("audio", entry.file);

          const res1 = await fetch("/api/upload", { method: "POST", body: fd1 });
          const data1 = await res1.json() as any;

          if (!res1.ok || data1.error) throw new Error(data1.error || "Erro no upload");

          const uploadedId: string = data1.id;
          updateFile(entry.id, { progress: 50, label: "Iniciando transcrição..." });

          // ── Phase 2: send file again to /process ──────────────────────────
          // This request is long-running (calls Whisper + Groq)
          // We fire it and don't await the full response — polling handles the rest
          updateFile(entry.id, { status: "processing", progress: 60, label: "Processando com IA...", uploadedId });

          // Fire process request (non-blocking)
          const fd2 = new FormData();
          fd2.append("audio", entry.file);
          fetch(`/api/transcriptions/${uploadedId}/process`, { method: "POST", body: fd2 })
            .catch(() => {}); // errors will surface via polling

          updateFile(entry.id, { status: "done", progress: 100, label: "Em processamento..." });
          onUploaded(uploadedId, entry.file.name);

        } catch (err: any) {
          updateFile(entry.id, {
            status: "error",
            progress: 0,
            label: "",
            error: err.message || "Erro desconhecido",
          });
        }
      }
    },
    [onUploaded]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      processFiles(Array.from(e.dataTransfer.files));
    },
    [processFiles]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };

  const formatSize = (bytes: number) =>
    bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  return (
    <div>
      {/* Drop area */}
      <div
        className={`upload-zone rounded-xl p-10 text-center cursor-pointer transition-all ${dragging ? "drag-over" : ""}`}
        style={{ minHeight: 220 }}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(e) => { e.preventDefault(); setDragging(true); }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".mp3,.wav,.m4a,.flac,.ogg,.webm"
          className="hidden"
          onChange={handleChange}
        />

        <div className="flex flex-col items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{
              background: dragging ? "rgba(212,168,83,0.15)" : "rgba(212,168,83,0.07)",
              border: "1px solid rgba(212,168,83,0.2)",
              transition: "all 0.2s",
            }}
          >
            <Upload size={28} style={{ color: "#d4a853" }} />
          </div>

          <div>
            <p className="text-base font-semibold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
              {dragging ? "Solte o arquivo aqui" : "Arraste ou clique para enviar"}
            </p>
            <p className="text-sm" style={{ color: "#71717a" }}>
              MP3, WAV, M4A, FLAC, OGG · Até 25MB
            </p>
          </div>

          {!dragging && (
            <div className="flex items-center gap-2 mt-1">
              <Mic size={12} style={{ color: "#71717a" }} />
              <span className="text-xs" style={{ color: "#71717a" }}>
                Processamento automático após o envio
              </span>
            </div>
          )}
        </div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="mt-4 space-y-2">
          {files.map((f) => (
            <div key={f.id} className="glass rounded-lg px-4 py-3 flex items-center gap-3">
              <FileAudio
                size={18}
                style={{ color: f.status === "error" ? "#ef4444" : "#d4a853", flexShrink: 0 }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium truncate" style={{ color: "#f4f4f5", maxWidth: "60%" }}>
                    {f.file.name}
                  </span>
                  <span className="text-xs" style={{ color: "#71717a" }}>
                    {formatSize(f.file.size)}
                  </span>
                </div>

                {f.status === "uploading" || f.status === "processing" ? (
                  <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${f.progress}%`,
                        background: "linear-gradient(90deg, #b8861f, #d4a853)",
                      }}
                    />
                  </div>
                ) : f.status === "error" ? (
                  <p className="text-xs flex items-center gap-1" style={{ color: "#ef4444" }}>
                    <AlertCircle size={11} /> {f.error}
                  </p>
                ) : f.status === "done" ? (
                  <p className="text-xs" style={{ color: "#22c55e" }}>Processando com IA...</p>
                ) : (
                  <p className="text-xs" style={{ color: "#71717a" }}>Aguardando...</p>
                )}
              </div>

              {f.status === "done" && (
                <CheckCircle size={16} style={{ color: "#22c55e", flexShrink: 0 }} />
              )}
              {f.status === "error" && (
                <button
                  onClick={() => setFiles((prev) => prev.filter((x) => x.id !== f.id))}
                  className="p-1 rounded opacity-50 hover:opacity-100 transition-opacity"
                >
                  <X size={14} style={{ color: "#71717a" }} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
