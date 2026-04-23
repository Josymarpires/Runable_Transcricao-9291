import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface ProcessingStatusProps {
  transcriptionId: string;
  onComplete: (data: any) => void;
  onError: (msg: string) => void;
}

const STEPS = [
  { min: 0, max: 14, label: "Enviando para Whisper..." },
  { min: 15, max: 44, label: "Transcrevendo com IA..." },
  { min: 45, max: 54, label: "Identificando idioma..." },
  { min: 55, max: 69, label: "Separando oradores..." },
  { min: 70, max: 89, label: "Gerando resumo com LLaMA 3..." },
  { min: 90, max: 99, label: "Finalizando..." },
  { min: 100, max: 100, label: "Concluído!" },
];

export function ProcessingStatus({ transcriptionId, onComplete, onError }: ProcessingStatusProps) {
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState("Iniciando...");
  const [status, setStatus] = useState<"processing" | "completed" | "error">("processing");

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    const poll = async () => {
      try {
        const res = await fetch(`/api/transcriptions/${transcriptionId}`);
        const data = await res.json();

        setProgress(data.progress || 0);
        setStep(data.progressStep || "Processando...");
        setStatus(data.status);

        if (data.status === "completed") {
          clearInterval(interval);
          setTimeout(() => onComplete(data), 600);
        } else if (data.status === "error") {
          clearInterval(interval);
          onError(data.errorMessage || "Erro desconhecido");
        }
      } catch {
        // ignore network errors during polling
      }
    };

    interval = setInterval(poll, 1500);
    poll();

    return () => clearInterval(interval);
  }, [transcriptionId]);

  const currentStep = STEPS.find((s) => progress >= s.min && progress <= s.max) || STEPS[0];

  return (
    <div className="space-y-6">
      {/* Main status card */}
      <div
        className="rounded-2xl p-8 text-center"
        style={{
          background: "rgba(15,15,26,0.8)",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        {status === "processing" && (
          <>
            {/* Animated icon */}
            <div className="flex justify-center mb-6">
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center"
                style={{
                  background: "rgba(212,168,83,0.08)",
                  border: "1px solid rgba(212,168,83,0.2)",
                  boxShadow: "0 0 40px rgba(212,168,83,0.1)",
                }}
              >
                {/* Waveform animation */}
                <div className="flex items-center gap-1 h-8">
                  {[0, 0.15, 0.3, 0.45, 0.15, 0.3, 0].map((delay, i) => (
                    <div
                      key={i}
                      className="wave-bar w-1.5"
                      style={{
                        height: "100%",
                        animationDelay: `${delay}s`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <h3
              className="text-xl font-bold mb-2"
              style={{ fontFamily: "Syne", color: "#f4f4f5" }}
            >
              Processando seu áudio
            </h3>
            <p className="text-sm mb-6" style={{ color: "#71717a" }}>
              {step}
            </p>
          </>
        )}

        {status === "completed" && (
          <>
            <div className="flex justify-center mb-6">
              <CheckCircle size={56} style={{ color: "#22c55e" }} />
            </div>
            <h3 className="text-xl font-bold mb-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
              Processamento concluído!
            </h3>
            <p className="text-sm" style={{ color: "#22c55e" }}>
              Carregando resultados...
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="flex justify-center mb-6">
              <XCircle size={56} style={{ color: "#ef4444" }} />
            </div>
            <h3 className="text-xl font-bold mb-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
              Erro no processamento
            </h3>
          </>
        )}

        {/* Progress bar */}
        {status === "processing" && (
          <div className="space-y-2">
            <div
              className="h-2 rounded-full overflow-hidden"
              style={{ background: "rgba(255,255,255,0.08)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${progress}%`,
                  background: "linear-gradient(90deg, #b8861f, #d4a853, #e8c070)",
                }}
              />
            </div>
            <div className="flex justify-between">
              <span className="text-xs" style={{ color: "#71717a" }}>
                Progresso
              </span>
              <span
                className="text-xs font-bold text-gold"
                style={{ fontFamily: "JetBrains Mono" }}
              >
                {progress}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Steps */}
      {status === "processing" && (
        <div className="grid grid-cols-2 gap-2">
          {STEPS.slice(0, -1).map((s, i) => {
            const done = progress > s.max;
            const active = progress >= s.min && progress <= s.max;
            return (
              <div
                key={i}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5"
                style={{
                  background: done
                    ? "rgba(34,197,94,0.06)"
                    : active
                    ? "rgba(212,168,83,0.08)"
                    : "rgba(255,255,255,0.02)",
                  border: `1px solid ${done ? "rgba(34,197,94,0.2)" : active ? "rgba(212,168,83,0.2)" : "rgba(255,255,255,0.05)"}`,
                }}
              >
                <div className="flex-shrink-0">
                  {done ? (
                    <CheckCircle size={14} style={{ color: "#22c55e" }} />
                  ) : active ? (
                    <Loader2 size={14} className="animate-spin" style={{ color: "#d4a853" }} />
                  ) : (
                    <div
                      className="w-3.5 h-3.5 rounded-full border"
                      style={{ borderColor: "rgba(255,255,255,0.2)" }}
                    />
                  )}
                </div>
                <span
                  className="text-xs"
                  style={{
                    color: done ? "#22c55e" : active ? "#d4a853" : "#71717a",
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
