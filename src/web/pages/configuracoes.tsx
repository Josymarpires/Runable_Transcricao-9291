import { useState, useEffect } from "react";
import { Layout } from "../components/Layout";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Key, Save, Eye, EyeOff, Cpu, Globe, Info } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Configuracoes() {
  const [openaiKey, setOpenaiKey] = useState("");
  const [groqKey, setGroqKey] = useState("");
  const [showOpenai, setShowOpenai] = useState(false);
  const [showGroq, setShowGroq] = useState(false);

  useEffect(() => {
    // Load from localStorage (these are used as hints, actual keys are in .dev.vars)
    const ok = localStorage.getItem("openai_key_hint") || "";
    const gk = localStorage.getItem("groq_key_hint") || "";
    setOpenaiKey(ok);
    setGroqKey(gk);
  }, []);

  const handleSave = () => {
    if (openaiKey) localStorage.setItem("openai_key_hint", openaiKey);
    if (groqKey) localStorage.setItem("groq_key_hint", groqKey);
    toast.success("Configurações salvas! As chaves são aplicadas no servidor via .dev.vars");
  };

  return (
    <Layout>
      <Toaster theme="dark" toastOptions={{ style: { background: "#0f0f1a", border: "1px solid rgba(255,255,255,0.1)", color: "#f4f4f5" } }} />

      <div className="max-w-2xl mx-auto px-6 py-8">
        <div className="mb-8 animate-fade-up">
          <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
            Configurações
          </h1>
          <p className="text-sm" style={{ color: "#71717a" }}>
            Gerencie suas chaves de API e preferências
          </p>
        </div>

        {/* API Keys */}
        <div className="space-y-4 animate-fade-up animate-delay-1">
          <div
            className="rounded-xl p-5"
            style={{ background: "rgba(15,15,26,0.8)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <h2 className="text-sm font-bold mb-4 flex items-center gap-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
              <Key size={15} className="text-gold" /> Chaves de API
            </h2>

            <div
              className="flex items-start gap-3 rounded-lg p-3 mb-5"
              style={{ background: "rgba(34,211,238,0.05)", border: "1px solid rgba(34,211,238,0.15)" }}
            >
              <Info size={14} className="text-cyan mt-0.5 flex-shrink-0" />
              <p className="text-xs" style={{ color: "#71717a", lineHeight: 1.6 }}>
                As chaves de API são configuradas no arquivo <code className="text-cyan px-1 py-0.5 rounded" style={{ background: "rgba(34,211,238,0.1)", fontFamily: "JetBrains Mono" }}>.dev.vars</code> na raiz do projeto.
                Edite esse arquivo e adicione <code className="text-gold" style={{ fontFamily: "JetBrains Mono" }}>OPENAI_API_KEY</code> e <code className="text-gold" style={{ fontFamily: "JetBrains Mono" }}>GROQ_API_KEY</code>.
              </p>
            </div>

            {/* OpenAI */}
            <div className="mb-4">
              <label className="text-xs font-semibold mb-2 flex items-center gap-2" style={{ color: "#71717a", fontFamily: "Syne" }}>
                <div className="w-4 h-4 rounded flex items-center justify-center" style={{ background: "#000", border: "1px solid #333" }}>
                  <span style={{ fontSize: "9px", color: "#fff" }}>AI</span>
                </div>
                OpenAI API Key (Whisper-1)
              </label>
              <div className="relative">
                <input
                  type={showOpenai ? "text" : "password"}
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full px-4 py-3 pr-10 rounded-lg text-sm focus:outline-none"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    color: "#f4f4f5",
                    fontFamily: "JetBrains Mono",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                />
                <button
                  type="button"
                  onClick={() => setShowOpenai(!showOpenai)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100 transition-opacity"
                >
                  {showOpenai ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Groq */}
            <div>
              <label className="text-xs font-semibold mb-2 flex items-center gap-2" style={{ color: "#71717a", fontFamily: "Syne" }}>
                <div className="w-4 h-4 rounded flex items-center justify-center" style={{ background: "linear-gradient(135deg, #f55, #a55)" }}>
                  <span style={{ fontSize: "8px", color: "#fff", fontWeight: "bold" }}>G</span>
                </div>
                Groq API Key (LLaMA 3.3)
              </label>
              <div className="relative">
                <input
                  type={showGroq ? "text" : "password"}
                  value={groqKey}
                  onChange={(e) => setGroqKey(e.target.value)}
                  placeholder="gsk_..."
                  className="w-full px-4 py-3 pr-10 rounded-lg text-sm focus:outline-none"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    color: "#f4f4f5",
                    fontFamily: "JetBrains Mono",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                />
                <button
                  type="button"
                  onClick={() => setShowGroq(!showGroq)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100 transition-opacity"
                >
                  {showGroq ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          </div>

          {/* Models info */}
          <div
            className="rounded-xl p-5"
            style={{ background: "rgba(15,15,26,0.8)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <h2 className="text-sm font-bold mb-4 flex items-center gap-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
              <Cpu size={15} className="text-cyan" /> Modelos de IA Ativos
            </h2>

            <div className="space-y-3">
              {[
                {
                  name: "Whisper-1",
                  provider: "OpenAI",
                  desc: "Speech-to-text de alta precisão. Suporta 100+ idiomas com detecção automática.",
                  badge: "STT",
                  color: "#d4a853",
                },
                {
                  name: "LLaMA 3.3 70B",
                  provider: "Groq (gratuito)",
                  desc: "Separação de oradores, tradução para PT-BR e geração de resumo com IA.",
                  badge: "NLP",
                  color: "#22d3ee",
                },
              ].map((model) => (
                <div
                  key={model.name}
                  className="flex items-start gap-3 rounded-lg p-3"
                  style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}
                >
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 mt-0.5"
                    style={{
                      background: `${model.color}15`,
                      color: model.color,
                      border: `1px solid ${model.color}30`,
                      fontFamily: "JetBrains Mono",
                    }}
                  >
                    {model.badge}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
                        {model.name}
                      </span>
                      <span className="text-xs" style={{ color: "#71717a" }}>
                        · {model.provider}
                      </span>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "#71717a", lineHeight: 1.5 }}>
                      {model.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Features */}
          <div
            className="rounded-xl p-5"
            style={{ background: "rgba(15,15,26,0.8)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <h2 className="text-sm font-bold mb-4 flex items-center gap-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>
              <Globe size={15} className="text-gold" /> Recursos do Sistema
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {[
                "Upload múltiplo de áudios",
                "Detecção automática de idioma",
                "Tradução para português",
                "Separação de oradores",
                "Timestamps por segmento",
                "Resumo curto e detalhado",
                "Extração de tópicos",
                "Exportação TXT/SRT/JSON/PDF",
                "Edição manual da transcrição",
                "Histórico com busca",
                "Reprocessamento de arquivos",
                "Player interativo",
              ].map((f) => (
                <div key={f} className="flex items-center gap-2 text-xs" style={{ color: "#71717a" }}>
                  <div className="w-1 h-1 rounded-full bg-gold flex-shrink-0" />
                  {f}
                </div>
              ))}
            </div>
          </div>

          <Button
            className="w-full btn-gold h-11 rounded-xl"
            onClick={handleSave}
          >
            <Save size={15} className="mr-2" />
            Salvar Configurações
          </Button>
        </div>
      </div>
    </Layout>
  );
}
