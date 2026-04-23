import { useState } from "react";
import { useLocation } from "wouter";
import { authClient } from "../lib/auth";
import { useRedirectIfAuthed } from "../hooks/useAuth";
import { Mic2, Mail, Lock, Eye, EyeOff, User, Phone, ArrowRight, Loader2, AlertCircle, CheckCircle, ChevronLeft } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

type Mode = "email" | "phone" | "phone-otp" | "verify-email";

export default function SignUp() {
  useRedirectIfAuthed();
  const [, navigate] = useLocation();

  const [mode, setMode] = useState<Mode>("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const clear = () => setError("");

  const validatePassword = (pw: string) => {
    if (pw.length < 8) return "A senha deve ter pelo menos 8 caracteres.";
    if (!/[A-Z]/.test(pw)) return "A senha deve conter pelo menos uma letra maiúscula.";
    if (!/[0-9]/.test(pw)) return "A senha deve conter pelo menos um número.";
    return null;
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    clear();
    if (!name.trim()) { setError("Digite seu nome."); return; }
    if (!email) { setError("Digite seu e-mail."); return; }
    const pwErr = validatePassword(password);
    if (pwErr) { setError(pwErr); return; }
    if (password !== confirmPw) { setError("As senhas não conferem."); return; }

    setLoading(true);
    try {
      const res = await authClient.signUp.email({ email, password, name });
      if (res.error) {
        setError(friendlyError(res.error.message || ""));
      } else {
        setMode("verify-email");
        toast.success("Conta criada! Verifique seu e-mail.");
      }
    } catch {
      setError("Erro ao criar conta. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    clear();
    if (!phone) { setError("Digite seu número."); return; }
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

  const pwStrength = (pw: string) => {
    if (!pw) return 0;
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };
  const strength = pwStrength(password);
  const strengthLabel = ["", "Fraca", "Razoável", "Boa", "Forte"][strength];
  const strengthColor = ["", "#ef4444", "#f59e0b", "#22d3ee", "#22c55e"][strength];

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "#08080f" }}>
      <Toaster theme="dark" toastOptions={{ style: { background: "#0f0f1a", border: "1px solid rgba(255,255,255,0.1)", color: "#f4f4f5" } }} />

      <div className="w-full max-w-md animate-fade-up">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #d4a853, #b8861f)" }}>
            <Mic2 size={20} color="#08080f" strokeWidth={2.5} />
          </div>
          <span className="text-xl font-bold" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>TranscreveAI</span>
        </div>

        <div className="gradient-border rounded-2xl p-8">

          {/* ── Email sign-up ── */}
          {mode === "email" && (
            <>
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Criar conta</h1>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Comece a transcrever seus áudios gratuitamente</p>

              {error && <ErrorBox msg={error} />}

              <form onSubmit={handleEmailSignUp} className="space-y-3 mb-4">
                <InputField icon={<User size={15} />} type="text" placeholder="Seu nome" value={name} onChange={setName} />
                <InputField icon={<Mail size={15} />} type="email" placeholder="E-mail" value={email} onChange={setEmail} />
                <div>
                  <div className="relative">
                    <InputField icon={<Lock size={15} />} type={showPw ? "text" : "password"} placeholder="Senha (mín. 8 caracteres)" value={password} onChange={setPassword} />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100">
                      {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 flex gap-1">
                        {[1,2,3,4].map(i => (
                          <div key={i} className="h-1 flex-1 rounded-full transition-all" style={{ background: i <= strength ? strengthColor : "rgba(255,255,255,0.1)" }} />
                        ))}
                      </div>
                      <span className="text-xs" style={{ color: strengthColor }}>{strengthLabel}</span>
                    </div>
                  )}
                </div>
                <InputField icon={<Lock size={15} />} type="password" placeholder="Confirmar senha" value={confirmPw} onChange={setConfirmPw} />
                <SubmitBtn loading={loading} label="Criar conta" />
              </form>

              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.07)" }} />
                <span className="text-xs" style={{ color: "#71717a" }}>ou cadastre-se com</span>
                <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.07)" }} />
              </div>

              <button
                onClick={() => { setMode("phone"); clear(); }}
                className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm transition-all mb-3"
                style={{ border: "1px solid rgba(255,255,255,0.08)", color: "#71717a" }}
              >
                <Phone size={14} /> Cadastrar com telefone
              </button>

              <p className="text-center text-sm" style={{ color: "#71717a" }}>
                Já tem conta?{" "}
                <button onClick={() => navigate("/sign-in")} className="text-gold font-semibold hover:opacity-80 transition-opacity">
                  Entrar
                </button>
              </p>
            </>
          )}

          {/* ── Phone sign-up ── */}
          {mode === "phone" && (
            <>
              <BackBtn onClick={() => { setMode("email"); clear(); }} />
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Cadastro por telefone</h1>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Enviaremos um código SMS de verificação</p>
              {error && <ErrorBox msg={error} />}
              <form onSubmit={handleSendOTP} className="space-y-3">
                <InputField icon={<Phone size={15} />} type="tel" placeholder="+55 11 99999-9999" value={phone} onChange={setPhone} />
                <SubmitBtn loading={loading} label="Enviar código" />
              </form>
            </>
          )}

          {/* ── Phone OTP ── */}
          {mode === "phone-otp" && (
            <>
              <BackBtn onClick={() => { setMode("phone"); clear(); }} />
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Verificar código</h1>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Código enviado para {phone}</p>
              {error && <ErrorBox msg={error} />}
              <form onSubmit={handleVerifyOTP} className="space-y-3">
                <OtpInput value={otp} onChange={setOtp} />
                <SubmitBtn loading={loading} label="Criar conta" />
              </form>
            </>
          )}

          {/* ── Verify email ── */}
          {mode === "verify-email" && (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(212,168,83,0.1)", border: "1px solid rgba(212,168,83,0.3)" }}>
                <CheckCircle size={28} style={{ color: "#d4a853" }} />
              </div>
              <h2 className="text-xl font-bold mb-2" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Conta criada!</h2>
              <p className="text-sm mb-2" style={{ color: "#71717a" }}>
                Enviamos um link de verificação para <strong style={{ color: "#f4f4f5" }}>{email}</strong>
              </p>
              <p className="text-sm mb-6" style={{ color: "#71717a" }}>Verifique seu e-mail para ativar a conta.</p>
              <button onClick={() => navigate("/sign-in")} className="btn-gold px-8 py-2.5 rounded-xl font-bold text-sm">
                Ir para o login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InputField({ icon, type, placeholder, value, onChange }: any) {
  return (
    <div className="relative">
      <div className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "#71717a" }}>{icon}</div>
      <input type={type} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full pl-9 pr-4 py-3 rounded-lg text-sm focus:outline-none transition-all"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#f4f4f5" }}
        onFocus={(e) => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
        onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
      />
    </div>
  );
}

function OtpInput({ value, onChange }: any) {
  return (
    <input type="text" inputMode="numeric" maxLength={6} placeholder="123456" value={value}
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
    <button type="submit" disabled={loading}
      className="w-full btn-gold py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
      {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
      {label}
    </button>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 mb-4 text-sm" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#fca5a5" }}>
      <AlertCircle size={14} className="flex-shrink-0" />{msg}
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
  if (msg.includes("already exists") || msg.includes("EMAIL_ALREADY_EXISTS")) return "Este e-mail já está cadastrado.";
  if (msg.includes("password")) return "Senha muito fraca ou inválida.";
  return msg || "Erro desconhecido.";
}
