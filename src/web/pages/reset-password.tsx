import { useState } from "react";
import { useLocation, useSearch } from "wouter";
import { authClient } from "../lib/auth";
import { Mic2, Lock, Eye, EyeOff, ArrowRight, Loader2, AlertCircle, CheckCircle } from "lucide-react";

export default function ResetPassword() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const token = params.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) { setError("A senha deve ter pelo menos 8 caracteres."); return; }
    if (password !== confirmPw) { setError("As senhas não conferem."); return; }
    if (!token) { setError("Token inválido. Solicite um novo link."); return; }

    setLoading(true);
    try {
      const res = await authClient.resetPassword({ newPassword: password, token });
      if (res.error) setError(res.error.message || "Erro ao redefinir senha.");
      else setDone(true);
    } catch {
      setError("Erro ao redefinir senha.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "#08080f" }}>
      <div className="w-full max-w-md animate-fade-up">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #d4a853, #b8861f)" }}>
            <Mic2 size={20} color="#08080f" strokeWidth={2.5} />
          </div>
          <span className="text-xl font-bold" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>TranscreveAI</span>
        </div>

        <div className="gradient-border rounded-2xl p-8">
          {done ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)" }}>
                <CheckCircle size={28} style={{ color: "#22c55e" }} />
              </div>
              <h2 className="text-xl font-bold mb-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Senha redefinida!</h2>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Agora você pode entrar com sua nova senha.</p>
              <button onClick={() => navigate("/sign-in")} className="btn-gold px-8 py-2.5 rounded-xl font-bold text-sm">
                Ir para o login
              </button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Nova senha</h1>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Escolha uma senha forte para sua conta</p>

              {error && (
                <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 mb-4 text-sm" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#fca5a5" }}>
                  <AlertCircle size={14} />{error}
                </div>
              )}

              <form onSubmit={handleReset} className="space-y-3">
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "#71717a" }}><Lock size={15} /></div>
                  <input type={showPw ? "text" : "password"} placeholder="Nova senha" value={password} onChange={e => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-3 rounded-lg text-sm focus:outline-none"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#f4f4f5" }}
                    onFocus={e => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
                    onBlur={e => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100">
                    {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "#71717a" }}><Lock size={15} /></div>
                  <input type="password" placeholder="Confirmar senha" value={confirmPw} onChange={e => setConfirmPw(e.target.value)}
                    className="w-full pl-9 pr-4 py-3 rounded-lg text-sm focus:outline-none"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#f4f4f5" }}
                    onFocus={e => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
                    onBlur={e => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                  />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full btn-gold py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                  Redefinir senha
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
