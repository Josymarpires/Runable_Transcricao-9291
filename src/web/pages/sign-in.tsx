import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { authClient } from "../lib/auth";
import { useRedirectIfAuthed } from "../hooks/useAuth";
import { Mic2, Mail, Lock, Eye, EyeOff, Phone, ArrowRight, Loader2, AlertCircle, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

type Mode = "email" | "phone" | "phone-otp" | "forgot-password" | "forgot-sent" | "2fa";

export default function SignIn() {
  useRedirectIfAuthed();
  const [, navigate] = useLocation();

  const [mode, setMode] = useState<Mode>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [twoFaCode, setTwoFaCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [providers, setProviders] = useState({ google: false, microsoft: false, apple: false });

  useEffect(() => {
    fetch("/api/auth-providers").then(r => r.json()).then((d: any) => setProviders(d)).catch(() => {});
  }, []);

  const clear = () => { setError(""); };

  // ── Email sign-in ──────────────────────────────────────────────────────────
  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    clear();
    if (!email || !password) { setError("Preencha e-mail e senha."); return; }
    setLoading(true);
    try {
      const res = await authClient.signIn.email({ email, password });
      if (res.error) {
        if (res.error.code === "TWO_FACTOR_REQUIRED") { setMode("2fa"); return; }
        setError(friendlyError(res.error.message || ""));
      } else {
        navigate("/");
      }
    } catch {
      setError("Erro ao conectar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  // ── 2FA ───────────────────────────────────────────────────────────────────
  const handle2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    clear();
    if (!twoFaCode) { setError("Digite o código."); return; }
    setLoading(true);
    try {
      const res = await authClient.twoFactor.verifyTotp({ code: twoFaCode });
      if (res.error) setError("Código inválido ou expirado.");
      else navigate("/");
    } catch {
      setError("Erro ao verificar código.");
    } finally {
      setLoading(false);
    }
  };

  // ── Phone OTP ─────────────────────────────────────────────────────────────
  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    clear();
    if (!phone) { setError("Digite seu número de telefone."); return; }
    setLoading(true);
    try {
      const res = await authClient.phoneNumber.sendOtp({ phoneNumber: phone });
      if (res.error) setError(friendlyError(res.error.message || ""));
      else { setMode("phone-otp"); toast.success("Código enviado!"); }
    } catch {
      setError("Erro ao enviar código.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    clear();
    if (!otp) { setError("Digite o código."); return; }
    setLoading(true);
    try {
      const res = await authClient.phoneNumber.verify({ phoneNumber: phone, code: otp });
      if (res.error) setError("Código inválido ou expirado.");
      else navigate("/");
    } catch {
      setError("Erro ao verificar código.");
    } finally {
      setLoading(false);
    }
  };

  // ── Forgot password ───────────────────────────────────────────────────────
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clear();
    if (!email) { setError("Digite seu e-mail."); return; }
    setLoading(true);
    try {
      await authClient.forgetPassword({ email, redirectTo: "/reset-password" });
      setMode("forgot-sent");
    } catch {
      setError("Erro ao enviar e-mail.");
    } finally {
      setLoading(false);
    }
  };

  // ── Social ────────────────────────────────────────────────────────────────
  const handleSocial = async (provider: "google" | "microsoft" | "apple") => {
    clear();
    setLoading(true);
    try {
      await authClient.signIn.social({ provider, callbackURL: "/" });
    } catch {
      setError("Erro ao iniciar login social.");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "#08080f" }}
    >
      <Toaster theme="dark" toastOptions={{ style: { background: "#0f0f1a", border: "1px solid rgba(255,255,255,0.1)", color: "#f4f4f5" } }} />

      <div className="w-full max-w-md animate-fade-up">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #d4a853, #b8861f)" }}>
            <Mic2 size={20} color="#08080f" strokeWidth={2.5} />
          </div>
          <span className="text-xl font-bold" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>TranscreveAI</span>
        </div>

        {/* Card */}
        <div className="gradient-border rounded-2xl p-8">
          {/* ── Email mode ── */}
          {mode === "email" && (
            <>
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Bem-vindo de volta</h1>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Entre para acessar suas transcrições</p>

              {error && <ErrorBox msg={error} />}

              <form onSubmit={handleEmailSignIn} className="space-y-3 mb-4">
                <InputField icon={<Mail size={15} />} type="email" placeholder="E-mail" value={email} onChange={setEmail} />
                <div className="relative">
                  <InputField icon={<Lock size={15} />} type={showPw ? "text" : "password"} placeholder="Senha" value={password} onChange={setPassword} />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100">
                    {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <div className="flex justify-end">
                  <button type="button" onClick={() => { setMode("forgot-password"); clear(); }} className="text-xs text-gold hover:opacity-80 transition-opacity">
                    Esqueci minha senha
                  </button>
                </div>
                <SubmitBtn loading={loading} label="Entrar" />
              </form>

              <Divider />

              {/* Social */}
              <div className="space-y-2 mb-4">
                {providers.google && <SocialBtn icon="G" color="#4285F4" label="Continuar com Google" onClick={() => handleSocial("google")} disabled={loading} />}
                {providers.microsoft && <SocialBtn icon="M" color="#00A4EF" label="Continuar com Microsoft" onClick={() => handleSocial("microsoft")} disabled={loading} />}
                {providers.apple && <SocialBtn icon="A" color="#f4f4f5" label="Continuar com Apple" onClick={() => handleSocial("apple")} disabled={loading} dark />}
                {!providers.google && !providers.microsoft && !providers.apple && (
                  <p className="text-xs text-center py-2" style={{ color: "#71717a" }}>
                    Login social não configurado. <button onClick={() => navigate("/configuracoes")} className="text-gold hover:underline">Configurar →</button>
                  </p>
                )}
              </div>

              {/* Phone */}
              <button onClick={() => { setMode("phone"); clear(); }} className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm transition-all" style={{ border: "1px solid rgba(255,255,255,0.08)", color: "#71717a" }}>
                <Phone size={14} /> Entrar com telefone
              </button>

              <p className="text-center text-sm mt-5" style={{ color: "#71717a" }}>
                Não tem conta?{" "}
                <button onClick={() => navigate("/sign-up")} className="text-gold font-semibold hover:opacity-80 transition-opacity">
                  Criar conta
                </button>
              </p>
            </>
          )}

          {/* ── Phone mode ── */}
          {mode === "phone" && (
            <>
              <BackBtn onClick={() => { setMode("email"); clear(); }} />
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Login por telefone</h1>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Enviaremos um código de verificação</p>

              {error && <ErrorBox msg={error} />}

              <form onSubmit={handleSendOTP} className="space-y-3">
                <InputField icon={<Phone size={15} />} type="tel" placeholder="+55 11 99999-9999" value={phone} onChange={setPhone} />
                <SubmitBtn loading={loading} label="Enviar código" />
              </form>
            </>
          )}

          {/* ── Phone OTP mode ── */}
          {mode === "phone-otp" && (
            <>
              <BackBtn onClick={() => { setMode("phone"); clear(); }} />
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Verificar código</h1>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Código enviado para {phone}</p>

              {error && <ErrorBox msg={error} />}

              <form onSubmit={handleVerifyOTP} className="space-y-3">
                <OtpInput value={otp} onChange={setOtp} />
                <SubmitBtn loading={loading} label="Verificar" />
              </form>
              <button onClick={handleSendOTP} className="w-full mt-3 text-xs text-center hover:opacity-80 transition-opacity" style={{ color: "#71717a" }}>
                Reenviar código
              </button>
            </>
          )}

          {/* ── Forgot password ── */}
          {mode === "forgot-password" && (
            <>
              <BackBtn onClick={() => { setMode("email"); clear(); }} />
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Recuperar senha</h1>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Enviaremos um link para redefinir sua senha</p>

              {error && <ErrorBox msg={error} />}

              <form onSubmit={handleForgotPassword} className="space-y-3">
                <InputField icon={<Mail size={15} />} type="email" placeholder="Seu e-mail" value={email} onChange={setEmail} />
                <SubmitBtn loading={loading} label="Enviar link de recuperação" />
              </form>
            </>
          )}

          {/* ── Forgot sent ── */}
          {mode === "forgot-sent" && (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(212,168,83,0.1)", border: "1px solid rgba(212,168,83,0.3)" }}>
                <Mail size={28} style={{ color: "#d4a853" }} />
              </div>
              <h2 className="text-xl font-bold mb-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>E-mail enviado!</h2>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Verifique sua caixa de entrada e clique no link para redefinir a senha.</p>
              <Button onClick={() => { setMode("email"); clear(); }} className="btn-gold rounded-xl px-8">Voltar ao login</Button>
            </div>
          )}

          {/* ── 2FA ── */}
          {mode === "2fa" && (
            <>
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Verificação em 2 etapas</h1>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Digite o código do seu aplicativo autenticador ou e-mail</p>

              {error && <ErrorBox msg={error} />}

              <form onSubmit={handle2FA} className="space-y-3">
                <OtpInput value={twoFaCode} onChange={setTwoFaCode} placeholder="000000" />
                <SubmitBtn loading={loading} label="Verificar" />
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function InputField({ icon, type, placeholder, value, onChange }: any) {
  return (
    <div className="relative">
      <div className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "#71717a" }}>{icon}</div>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-9 pr-4 py-3 rounded-lg text-sm focus:outline-none transition-all"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#f4f4f5" }}
        onFocus={(e) => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
        onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
      />
    </div>
  );
}

function OtpInput({ value, onChange, placeholder = "123456" }: any) {
  return (
    <input
      type="text"
      inputMode="numeric"
      maxLength={6}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
      className="w-full px-4 py-4 rounded-lg text-center text-2xl font-bold tracking-widest focus:outline-none"
      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#f4f4f5", fontFamily: "JetBrains Mono", letterSpacing: "0.5em" }}
      onFocus={(e) => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
      onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
    />
  );
}

function SubmitBtn({ loading, label }: { loading: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full btn-gold py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
    >
      {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
      {label}
    </button>
  );
}

function SocialBtn({ icon, color, label, onClick, disabled, dark }: any) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full flex items-center gap-3 rounded-lg py-2.5 px-4 text-sm font-medium transition-all hover:opacity-90 disabled:opacity-50"
      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: dark ? "#08080f" : "#f4f4f5" }}
    >
      <span className="w-6 h-6 rounded flex items-center justify-center font-bold text-xs flex-shrink-0" style={{ background: color, color: dark ? "#f4f4f5" : "#fff" }}>{icon}</span>
      <span style={{ color: "#f4f4f5" }}>{label}</span>
    </button>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 my-5">
      <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.07)" }} />
      <span className="text-xs" style={{ color: "#71717a" }}>ou</span>
      <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.07)" }} />
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 mb-4 text-sm" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#fca5a5" }}>
      <AlertCircle size={14} className="flex-shrink-0" />
      {msg}
    </div>
  );
}

function BackBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1 text-sm mb-4 hover:opacity-80 transition-opacity" style={{ color: "#71717a" }}>
      <ChevronLeft size={15} /> Voltar
    </button>
  );
}

function friendlyError(msg: string): string {
  if (msg.includes("Invalid email or password") || msg.includes("INVALID_EMAIL_OR_PASSWORD")) return "E-mail ou senha incorretos.";
  if (msg.includes("email") && msg.includes("verified")) return "Verifique seu e-mail antes de entrar.";
  if (msg.includes("rate")) return "Muitas tentativas. Aguarde alguns minutos.";
  if (msg.includes("User not found") || msg.includes("USER_NOT_FOUND")) return "Usuário não encontrado.";
  return msg || "Erro desconhecido.";
}
