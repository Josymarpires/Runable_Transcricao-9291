import { useState, useEffect } from "react";
import { Layout } from "../components/Layout";
import { useRequireAuth } from "../hooks/useAuth";
import { authClient } from "../lib/auth";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import {
  Shield, Lock, Smartphone, Mail, Key, Eye, EyeOff,
  CheckCircle, Loader2, AlertCircle, Trash2, Plus, LogOut
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Seguranca() {
  const { user } = useRequireAuth();
  const { data: session } = authClient.useSession();

  // Change password
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confPw, setConfPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");

  // 2FA
  const [twoFaEnabled, setTwoFaEnabled] = useState(false);
  const [twoFaSetupData, setTwoFaSetupData] = useState<{ totpURI?: string; secret?: string } | null>(null);
  const [twoFaCode, setTwoFaCode] = useState("");
  const [twoFaLoading, setTwoFaLoading] = useState(false);
  const [twoFaStep, setTwoFaStep] = useState<"idle" | "setup" | "verify" | "disable">("idle");
  const [disableCode, setDisableCode] = useState("");

  // Linked accounts
  const [accounts, setAccounts] = useState<any[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);

  // Sessions
  const [sessions, setSessions] = useState<any[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      setTwoFaEnabled(!!(user as any).twoFactorEnabled);
      loadAccounts();
      loadSessions();
    }
  }, [user]);

  const loadAccounts = async () => {
    setAccountsLoading(true);
    try {
      const res = await authClient.listAccounts();
      setAccounts((res.data as any[]) || []);
    } catch {}
    setAccountsLoading(false);
  };

  const loadSessions = async () => {
    setSessionsLoading(true);
    try {
      const res = await authClient.listSessions();
      setSessions((res.data as any[]) || []);
    } catch {}
    setSessionsLoading(false);
  };

  // ── Change password ────────────────────────────────────────────────────────
  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    if (!curPw) { setPwError("Digite sua senha atual."); return; }
    if (newPw.length < 8) { setPwError("Nova senha: mínimo 8 caracteres."); return; }
    if (newPw !== confPw) { setPwError("As senhas não conferem."); return; }
    setPwLoading(true);
    try {
      const res = await authClient.changePassword({ currentPassword: curPw, newPassword: newPw, revokeOtherSessions: false });
      if (res.error) setPwError(res.error.message || "Senha atual incorreta.");
      else { setCurPw(""); setNewPw(""); setConfPw(""); toast.success("Senha alterada com sucesso!"); }
    } catch {
      setPwError("Erro ao alterar senha.");
    } finally {
      setPwLoading(false);
    }
  };

  // ── Enable 2FA ─────────────────────────────────────────────────────────────
  const handle2FAEnable = async () => {
    setTwoFaLoading(true);
    try {
      const res = await authClient.twoFactor.getTotpUri({ password: "" });
      if (res.data) {
        setTwoFaSetupData(res.data as any);
        setTwoFaStep("setup");
      }
    } catch {
      toast.error("Erro ao iniciar configuração 2FA.");
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handle2FAVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!twoFaCode) return;
    setTwoFaLoading(true);
    try {
      const res = await authClient.twoFactor.verifyTotp({ code: twoFaCode });
      if (res.error) { toast.error("Código inválido."); }
      else {
        setTwoFaEnabled(true);
        setTwoFaStep("idle");
        setTwoFaSetupData(null);
        setTwoFaCode("");
        toast.success("2FA ativado com sucesso!");
      }
    } catch {
      toast.error("Erro ao verificar código.");
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handle2FADisable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disableCode) return;
    setTwoFaLoading(true);
    try {
      const res = await authClient.twoFactor.disable({ code: disableCode, issuer: "TranscreveAI" } as any);
      if (res.error) { toast.error("Código inválido."); }
      else {
        setTwoFaEnabled(false);
        setTwoFaStep("idle");
        setDisableCode("");
        toast.success("2FA desativado.");
      }
    } catch {
      toast.error("Erro ao desativar 2FA.");
    } finally {
      setTwoFaLoading(false);
    }
  };

  // ── Revoke session ─────────────────────────────────────────────────────────
  const revokeSession = async (token: string) => {
    try {
      await authClient.revokeSession({ token });
      setSessions(prev => prev.filter(s => s.token !== token));
      toast.success("Sessão encerrada.");
    } catch {
      toast.error("Erro ao encerrar sessão.");
    }
  };

  const revokeAll = async () => {
    try {
      await authClient.revokeOtherSessions();
      await loadSessions();
      toast.success("Todas as outras sessões encerradas.");
    } catch {
      toast.error("Erro.");
    }
  };

  const providerLabel = (id: string) => {
    const map: Record<string, string> = { google: "Google", microsoft: "Microsoft", apple: "Apple", email: "E-mail", phone: "Telefone" };
    return map[id] || id;
  };
  const providerIcon = (id: string) => {
    if (id === "google") return "🔵";
    if (id === "microsoft") return "🟦";
    if (id === "apple") return "⚫";
    if (id === "email") return "📧";
    if (id === "phone") return "📱";
    return "🔗";
  };

  return (
    <Layout>
      <Toaster theme="dark" toastOptions={{ style: { background: "#0f0f1a", border: "1px solid rgba(255,255,255,0.1)", color: "#f4f4f5" } }} />
      <div className="max-w-2xl mx-auto px-6 py-8 space-y-5">

        {/* Header */}
        <div className="animate-fade-up mb-2">
          <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>Segurança & 2FA</h1>
          <p className="text-sm" style={{ color: "#71717a" }}>Gerencie sua senha, autenticação e sessões ativas</p>
        </div>

        {/* ── Change password ── */}
        <Section icon={<Lock size={15} />} title="Alterar Senha">
          {pwError && <ErrorBox msg={pwError} />}
          <form onSubmit={handleChangePw} className="space-y-3">
            <PwInput label="Senha atual" value={curPw} onChange={setCurPw} show={showPw} onToggle={() => setShowPw(!showPw)} />
            <PwInput label="Nova senha" value={newPw} onChange={setNewPw} show={showPw} />
            <PwInput label="Confirmar nova senha" value={confPw} onChange={setConfPw} show={showPw} />
            <Button type="submit" disabled={pwLoading} className="btn-gold rounded-xl h-10 text-sm">
              {pwLoading ? <Loader2 size={14} className="animate-spin mr-2" /> : null}
              Salvar nova senha
            </Button>
          </form>
        </Section>

        {/* ── 2FA ── */}
        <Section icon={<Shield size={15} />} title="Autenticação em Dois Fatores (2FA)"
          badge={twoFaEnabled ? { label: "Ativo", color: "#22c55e" } : { label: "Inativo", color: "#71717a" }}>

          {twoFaStep === "idle" && (
            <>
              <p className="text-sm mb-4" style={{ color: "#71717a" }}>
                {twoFaEnabled
                  ? "2FA está ativo. Será solicitado um código ao fazer login."
                  : "Adicione uma camada extra de segurança com um aplicativo autenticador (Google Authenticator, Authy, etc.)"}
              </p>
              {!twoFaEnabled ? (
                <Button onClick={handle2FAEnable} disabled={twoFaLoading} className="btn-gold rounded-xl h-10 text-sm">
                  {twoFaLoading ? <Loader2 size={14} className="animate-spin mr-2" /> : <Plus size={14} className="mr-2" />}
                  Ativar 2FA
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setTwoFaStep("disable")}
                  className="h-10 rounded-xl text-sm"
                  style={{ borderColor: "rgba(239,68,68,0.3)", color: "#ef4444" }}
                >
                  Desativar 2FA
                </Button>
              )}
            </>
          )}

          {twoFaStep === "setup" && twoFaSetupData && (
            <div className="space-y-4">
              <p className="text-sm" style={{ color: "#71717a" }}>
                Escaneie o QR code com seu aplicativo autenticador ou adicione a chave manualmente:
              </p>
              {twoFaSetupData.totpURI && (
                <div className="flex justify-center py-4">
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(twoFaSetupData.totpURI)}&bgcolor=0f0f1a&color=d4a853`} alt="QR Code 2FA" className="rounded-lg" />
                </div>
              )}
              {twoFaSetupData.secret && (
                <div className="rounded-lg px-3 py-2 text-center" style={{ background: "rgba(212,168,83,0.06)", border: "1px solid rgba(212,168,83,0.2)" }}>
                  <p className="text-[11px] mb-1" style={{ color: "#71717a" }}>Chave manual:</p>
                  <code className="text-sm text-gold tracking-widest" style={{ fontFamily: "JetBrains Mono" }}>{twoFaSetupData.secret}</code>
                </div>
              )}
              <form onSubmit={handle2FAVerify} className="space-y-3">
                <OtpInput value={twoFaCode} onChange={setTwoFaCode} placeholder="Código do app" />
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setTwoFaStep("idle")} className="flex-1 h-10 rounded-xl text-sm" style={{ borderColor: "rgba(255,255,255,0.1)", color: "#71717a" }}>Cancelar</Button>
                  <Button type="submit" disabled={twoFaLoading} className="flex-1 btn-gold h-10 rounded-xl text-sm">
                    {twoFaLoading ? <Loader2 size={14} className="animate-spin" /> : "Verificar e ativar"}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {twoFaStep === "disable" && (
            <div className="space-y-3">
              <p className="text-sm" style={{ color: "#71717a" }}>Digite o código do seu aplicativo para confirmar a desativação:</p>
              <form onSubmit={handle2FADisable} className="space-y-3">
                <OtpInput value={disableCode} onChange={setDisableCode} placeholder="Código do app" />
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setTwoFaStep("idle")} className="flex-1 h-10 rounded-xl text-sm" style={{ borderColor: "rgba(255,255,255,0.1)", color: "#71717a" }}>Cancelar</Button>
                  <Button type="submit" disabled={twoFaLoading} className="flex-1 h-10 rounded-xl text-sm" style={{ background: "rgba(239,68,68,0.2)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444" }}>
                    {twoFaLoading ? <Loader2 size={14} className="animate-spin" /> : "Desativar 2FA"}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </Section>

        {/* ── Linked accounts ── */}
        <Section icon={<Key size={15} />} title="Métodos de Login Vinculados">
          {accountsLoading ? (
            <div className="flex justify-center py-4"><Loader2 size={20} className="animate-spin" style={{ color: "#d4a853" }} /></div>
          ) : accounts.length === 0 ? (
            <p className="text-sm" style={{ color: "#71717a" }}>Nenhum método vinculado.</p>
          ) : (
            <div className="space-y-2">
              {accounts.map((acc: any) => (
                <div key={acc.id} className="flex items-center gap-3 rounded-lg px-3 py-2.5" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <span className="text-base">{providerIcon(acc.providerId)}</span>
                  <div className="flex-1">
                    <div className="text-sm font-medium" style={{ color: "#f4f4f5" }}>{providerLabel(acc.providerId)}</div>
                    {acc.accountId && acc.accountId !== acc.userId && (
                      <div className="text-[11px]" style={{ color: "#71717a" }}>{acc.accountId}</div>
                    )}
                  </div>
                  <CheckCircle size={14} style={{ color: "#22c55e" }} />
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* ── Active sessions ── */}
        <Section icon={<Smartphone size={15} />} title="Sessões Ativas">
          {sessionsLoading ? (
            <div className="flex justify-center py-4"><Loader2 size={20} className="animate-spin" style={{ color: "#d4a853" }} /></div>
          ) : (
            <>
              <div className="space-y-2 mb-3">
                {sessions.map((s: any) => {
                  const isCurrentSession = s.token === (session?.session as any)?.token;
                  return (
                    <div key={s.id} className="flex items-start gap-3 rounded-lg px-3 py-2.5" style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${isCurrentSession ? "rgba(212,168,83,0.2)" : "rgba(255,255,255,0.06)"}` }}>
                      <Smartphone size={14} className="mt-0.5 flex-shrink-0" style={{ color: isCurrentSession ? "#d4a853" : "#71717a" }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium" style={{ color: isCurrentSession ? "#d4a853" : "#f4f4f5" }}>
                          {isCurrentSession ? "Esta sessão" : "Outra sessão"}
                        </div>
                        <div className="text-[11px] truncate" style={{ color: "#71717a" }}>
                          {s.userAgent ? s.userAgent.slice(0, 50) + "..." : "Dispositivo desconhecido"}
                        </div>
                        {s.ipAddress && <div className="text-[11px]" style={{ color: "#71717a" }}>IP: {s.ipAddress}</div>}
                      </div>
                      {!isCurrentSession && (
                        <button onClick={() => revokeSession(s.token)} className="p-1 opacity-40 hover:opacity-100 transition-opacity flex-shrink-0" title="Encerrar sessão">
                          <LogOut size={13} style={{ color: "#ef4444" }} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {sessions.length > 1 && (
                <Button variant="outline" onClick={revokeAll} className="h-9 rounded-xl text-xs" style={{ borderColor: "rgba(239,68,68,0.25)", color: "#ef4444" }}>
                  <Trash2 size={13} className="mr-1.5" /> Encerrar todas as outras sessões
                </Button>
              )}
            </>
          )}
        </Section>

      </div>
    </Layout>
  );
}

function Section({ icon, title, children, badge }: any) {
  return (
    <div className="rounded-xl p-5 animate-fade-up" style={{ background: "rgba(15,15,26,0.8)", border: "1px solid rgba(255,255,255,0.07)" }}>
      <div className="flex items-center gap-2 mb-4">
        <span style={{ color: "#d4a853" }}>{icon}</span>
        <h2 className="text-sm font-bold" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>{title}</h2>
        {badge && (
          <span className="ml-auto text-[11px] px-2 py-0.5 rounded-full" style={{ background: `${badge.color}15`, border: `1px solid ${badge.color}30`, color: badge.color }}>
            {badge.label}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function PwInput({ label, value, onChange, show, onToggle }: any) {
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} placeholder={label} value={value} onChange={(e: any) => onChange(e.target.value)}
        className="w-full px-4 py-3 rounded-lg text-sm focus:outline-none pr-10"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#f4f4f5" }}
        onFocus={(e: any) => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
        onBlur={(e: any) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
      />
      {onToggle && (
        <button type="button" onClick={onToggle} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100">
          <Eye size={14} />
        </button>
      )}
    </div>
  );
}

function OtpInput({ value, onChange, placeholder }: any) {
  return (
    <input type="text" inputMode="numeric" maxLength={6} placeholder={placeholder} value={value}
      onChange={(e: any) => onChange(e.target.value.replace(/\D/g, ""))}
      className="w-full px-4 py-4 rounded-lg text-center text-xl font-bold tracking-widest focus:outline-none"
      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#f4f4f5", fontFamily: "JetBrains Mono", letterSpacing: "0.4em" }}
      onFocus={(e: any) => (e.target.style.borderColor = "rgba(212,168,83,0.4)")}
      onBlur={(e: any) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
    />
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 mb-3 text-sm" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#fca5a5" }}>
      <AlertCircle size={14} className="flex-shrink-0" />{msg}
    </div>
  );
}
