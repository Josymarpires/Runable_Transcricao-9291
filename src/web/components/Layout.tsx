import { Link, useLocation } from "wouter";
import { Mic2, History, Settings, Zap, LogOut, User, Shield } from "lucide-react";
import { authClient } from "../lib/auth";
import { useLocation as useWouter } from "wouter";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [, navigate] = useWouter();
  const { data: session } = authClient.useSession();
  const user = session?.user;

  const handleLogout = async () => {
    await authClient.signOut();
    navigate("/sign-in");
  };

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase()
    : user?.email?.[0]?.toUpperCase() || "?";

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "#08080f" }}>
      {/* Sidebar */}
      <aside
        className="w-[220px] flex-shrink-0 flex flex-col"
        style={{ background: "rgba(10,10,18,0.95)", borderRight: "1px solid rgba(255,255,255,0.07)" }}
      >
        {/* Logo */}
        <div className="px-5 py-6 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #d4a853, #b8861f)" }}>
            <Mic2 size={16} color="#08080f" strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-sm font-bold leading-none" style={{ fontFamily: "Syne", color: "#f4f4f5" }}>TranscreveAI</div>
            <div className="text-[10px] mt-0.5" style={{ color: "#71717a" }}>v1.0 · Whisper + Groq</div>
          </div>
        </div>

        {/* Nav */}
        <div className="px-3 flex-1">
          <Link href="/">
            <a className={`nav-item ${location === "/" ? "active" : ""}`}>
              <Zap size={15} /> Nova Transcrição
            </a>
          </Link>
          <Link href="/historico">
            <a className={`nav-item ${location === "/historico" ? "active" : ""}`}>
              <History size={15} /> Histórico
            </a>
          </Link>
          <Link href="/configuracoes">
            <a className={`nav-item ${location === "/configuracoes" ? "active" : ""}`}>
              <Settings size={15} /> Configurações
            </a>
          </Link>
          <Link href="/seguranca">
            <a className={`nav-item ${location === "/seguranca" ? "active" : ""}`}>
              <Shield size={15} /> Segurança & 2FA
            </a>
          </Link>
        </div>

        {/* User info + logout */}
        <div className="px-4 py-4 space-y-3">
          {/* Models badge */}
          <div className="rounded-lg p-3" style={{ background: "rgba(212,168,83,0.06)", border: "1px solid rgba(212,168,83,0.15)" }}>
            <div className="text-xs font-semibold text-gold mb-1" style={{ fontFamily: "Syne" }}>Modelos Ativos</div>
            <div className="text-[11px]" style={{ color: "#71717a" }}>🎙 Whisper-1 (OpenAI)</div>
            <div className="text-[11px]" style={{ color: "#71717a" }}>🧠 LLaMA 3.3 (Groq)</div>
          </div>

          {/* User card */}
          {user && (
            <div className="rounded-lg p-2.5 flex items-center gap-2" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              {user.image ? (
                <img src={user.image} alt={user.name || ""} className="w-7 h-7 rounded-full flex-shrink-0" />
              ) : (
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold" style={{ background: "linear-gradient(135deg, #d4a853, #b8861f)", color: "#08080f" }}>
                  {initials}
                </div>
              )}
              <div className="flex-1 min-w-0">
                {user.name && <div className="text-xs font-semibold truncate" style={{ color: "#f4f4f5" }}>{user.name}</div>}
                <div className="text-[10px] truncate" style={{ color: "#71717a" }}>{user.email}</div>
              </div>
              <button onClick={handleLogout} title="Sair" className="p-1 rounded opacity-40 hover:opacity-100 transition-opacity flex-shrink-0">
                <LogOut size={13} style={{ color: "#71717a" }} />
              </button>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
