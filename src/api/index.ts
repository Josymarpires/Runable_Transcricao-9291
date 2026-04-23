import { Hono } from "hono";
import { cors } from "hono/cors";
import { drizzle } from "drizzle-orm/d1";
import { eq, desc, like, or } from "drizzle-orm";
import { transcriptions } from "./database/schema";
import { randomUUID } from "crypto";
import { createAuth } from "./auth";
import { authMiddleware, authenticatedOnly } from "./middleware/authentication";

type Bindings = {
  DB: D1Database;
  OPENAI_API_KEY: string;
  GROQ_API_KEY: string;
  BETTER_AUTH_SECRET: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  MICROSOFT_CLIENT_ID?: string;
  MICROSOFT_CLIENT_SECRET?: string;
  APPLE_CLIENT_ID?: string;
  APPLE_CLIENT_SECRET?: string;
  TWILIO_ACCOUNT_SID?: string;
  TWILIO_AUTH_TOKEN?: string;
  TWILIO_PHONE_FROM?: string;
  RESEND_API_KEY?: string;
};

type Variables = {
  user: any;
  session: any;
};

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

app.use("*", cors({
  origin: (origin) => origin || "http://localhost:5480",
  credentials: true,
  allowHeaders: ["Content-Type", "Authorization"],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
}));

// ─── Better Auth handler ──────────────────────────────────────────────────────
app.on(["GET", "POST"], "/api/auth/**", async (c) => {
  const baseURL = `${new URL(c.req.url).protocol}//${new URL(c.req.url).host}`;
  const auth = createAuth(c.env.DB, c.env as any, baseURL);
  return auth.handler(c.req.raw);
});

// ─── Auth status endpoint ─────────────────────────────────────────────────────
app.get("/api/me", authMiddleware, (c) => {
  const user = c.get("user");
  if (!user) return c.json({ user: null });
  return c.json({ user });
});

// ─── Providers available (dynamic based on env) ───────────────────────────────
app.get("/api/auth-providers", (c) => {
  return c.json({
    google: !!(c.env.GOOGLE_CLIENT_ID && c.env.GOOGLE_CLIENT_SECRET),
    microsoft: !!(c.env.MICROSOFT_CLIENT_ID && c.env.MICROSOFT_CLIENT_SECRET),
    apple: !!(c.env.APPLE_CLIENT_ID && c.env.APPLE_CLIENT_SECRET),
    phone: true, // always available (dev OTP fallback)
    twilio: !!(c.env.TWILIO_ACCOUNT_SID && c.env.TWILIO_AUTH_TOKEN),
  });
});

// ─── Protected: Upload ────────────────────────────────────────────────────────
app.post("/api/upload", authMiddleware, authenticatedOnly, async (c) => {
  const db = drizzle(c.env.DB);
  const user = c.get("user");

  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json({ error: "Erro ao ler o arquivo. Tente novamente." }, 400);
  }

  const file = formData.get("audio") as File | null;
  if (!file) return c.json({ error: "Nenhum arquivo enviado" }, 400);

  const allowedExts = [".mp3", ".wav", ".m4a", ".flac", ".ogg", ".webm"];
  const ext = "." + (file.name.split(".").pop()?.toLowerCase() || "");
  if (!allowedExts.includes(ext)) {
    return c.json({ error: "Formato não suportado. Use: mp3, wav, m4a, flac, ogg" }, 400);
  }

  if (file.size > 25 * 1024 * 1024) {
    return c.json({ error: `Arquivo muito grande (${(file.size / 1024 / 1024).toFixed(1)}MB). Limite: 25MB` }, 400);
  }

  const id = randomUUID();
  await db.insert(transcriptions).values({
    id,
    userId: user.id,
    fileName: file.name,
    fileSize: file.size,
    status: "pending",
    progress: 0,
    progressStep: "Upload recebido",
  });

  return c.json({ id, fileName: file.name, fileSize: file.size });
});

// ─── Protected: Process ───────────────────────────────────────────────────────
app.post("/api/transcriptions/:id/process", authMiddleware, authenticatedOnly, async (c) => {
  // Capture env vars immediately before any await — Workers context can expire
  const OPENAI_API_KEY = c.env.OPENAI_API_KEY;
  const GROQ_API_KEY = c.env.GROQ_API_KEY;
  const db = drizzle(c.env.DB);
  const { id } = c.req.param();
  const user = c.get("user");

  const rows = await db.select().from(transcriptions).where(eq(transcriptions.id, id));
  if (!rows.length) return c.json({ error: "Não encontrado" }, 404);

  const record = rows[0];
  if (record.userId && record.userId !== user.id) return c.json({ error: "Sem permissão" }, 403);
  if (record.status === "completed") return c.json({ ok: true });
  if (record.status === "processing") return c.json({ ok: true });

  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json({ error: "Arquivo ausente" }, 400);
  }

  const file = formData.get("audio") as File | null;
  if (!file) return c.json({ error: "Arquivo ausente" }, 400);

  const ext = file.name.split(".").pop()?.toLowerCase() || "mp3";

  await db.update(transcriptions).set({
    status: "processing", progress: 8,
    progressStep: "Enviando para Whisper...", updatedAt: new Date(),
  }).where(eq(transcriptions.id, id));

  const setProgress = async (progress: number, step: string) => {
    await db.update(transcriptions)
      .set({ progress, progressStep: step, updatedAt: new Date() })
      .where(eq(transcriptions.id, id));
  };

  try {
    // Whisper
    const wfd = new FormData();
    wfd.append("file", file, `audio.${ext}`);
    wfd.append("model", "whisper-1");
    wfd.append("response_format", "verbose_json");
    wfd.append("timestamp_granularities[]", "segment");

    const wRes = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${OPENAI_API_KEY}` },
      body: wfd,
    });

    if (!wRes.ok) throw new Error(`Whisper: ${await wRes.text()}`);
    const wData: any = await wRes.json();
    const detectedLang: string = wData.language || "unknown";
    const rawSegments: any[] = wData.segments || [];

    await setProgress(45, "Identificando oradores...");

    // Diarization
    const segText = rawSegments.map((s) => `[${fmt(s.start)}] ${s.text}`).join("\n");
    const gRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "Especialista em transcrições. Responda APENAS com JSON válido." },
          { role: "user", content: `Idioma: "${detectedLang}"\n\nSegmentos:\n${segText}\n\nJSON:\n{"segments":[{"start":0.0,"end":5.2,"speaker":"Orador 1","text":"Texto em português"}],"speakerCount":1}\n\nRegras:\n- Traduza para português se necessário\n- Identifique múltiplos oradores\n- Use timestamps originais` },
        ],
        temperature: 0.1, max_tokens: 8000,
      }),
    });

    let finalSegments: any[] = [];
    let speakerCount = 1;
    if (gRes.ok) {
      const gData: any = await gRes.json();
      try {
        const m = (gData.choices?.[0]?.message?.content || "").match(/\{[\s\S]*\}/);
        if (m) { const p = JSON.parse(m[0]); finalSegments = p.segments || []; speakerCount = p.speakerCount || 1; }
      } catch {}
    }
    if (!finalSegments.length) {
      finalSegments = rawSegments.map((s) => ({ start: s.start, end: s.end, speaker: "Orador 1", text: s.text }));
    }

    await setProgress(72, "Gerando resumo...");

    // Summary
    const fullText = finalSegments.map((s: any) => `[${fmt(s.start)}] ${s.speaker}: ${s.text}`).join("\n");
    const sRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "Analista em português. Responda APENAS com JSON válido." },
          { role: "user", content: `Transcrição:\n${fullText}\n\nRetorne:\n{"summaryShort":"até 5 linhas","summaryDetailed":"resumo completo","topics":["t1","t2"],"keywords":["k1","k2","k3"]}` },
        ],
        temperature: 0.3, max_tokens: 2000,
      }),
    });

    let summary: any = {};
    if (sRes.ok) {
      try { const m = ((await sRes.json() as any).choices?.[0]?.message?.content || "").match(/\{[\s\S]*\}/); if (m) summary = JSON.parse(m[0]); } catch {}
    }

    await setProgress(92, "Salvando...");

    await db.update(transcriptions).set({
      status: "completed", progress: 100, progressStep: "Concluído",
      detectedLanguage: langName(detectedLang), detectedLanguageCode: detectedLang,
      transcriptionRaw: wData.text || "",
      transcriptionWithSpeakers: finalSegments.map((s: any) => `[${fmt(s.start)}] ${s.speaker}: ${s.text}`).join("\n"),
      segments: JSON.stringify(finalSegments),
      summaryShort: summary.summaryShort || "", summaryDetailed: summary.summaryDetailed || "",
      topics: JSON.stringify(summary.topics || []), keywords: JSON.stringify(summary.keywords || []),
      speakerCount, duration: rawSegments.length > 0 ? (rawSegments[rawSegments.length - 1]?.end || 0) : 0,
      updatedAt: new Date(),
    }).where(eq(transcriptions.id, id));

    return c.json({ ok: true });
  } catch (err: any) {
    await db.update(transcriptions).set({ status: "error", errorMessage: err.message, updatedAt: new Date() }).where(eq(transcriptions.id, id));
    return c.json({ error: err.message }, 500);
  }
});

// ─── Protected: Get / List / Patch / Delete ───────────────────────────────────
app.get("/api/transcriptions/:id", authMiddleware, authenticatedOnly, async (c) => {
  const db = drizzle(c.env.DB);
  const user = c.get("user");
  const rows = await db.select().from(transcriptions).where(eq(transcriptions.id, c.req.param("id")));
  if (!rows.length) return c.json({ error: "Não encontrado" }, 404);
  if (rows[0].userId && rows[0].userId !== user.id) return c.json({ error: "Sem permissão" }, 403);
  return c.json(rows[0]);
});

app.get("/api/transcriptions", authMiddleware, authenticatedOnly, async (c) => {
  const db = drizzle(c.env.DB);
  const user = c.get("user");
  const q = c.req.query("q");
  const base = eq(transcriptions.userId, user.id);
  const rows = q
    ? await db.select().from(transcriptions)
        .where(or(like(transcriptions.fileName, `%${q}%`), like(transcriptions.transcriptionWithSpeakers, `%${q}%`), like(transcriptions.summaryShort, `%${q}%`)))
        .orderBy(desc(transcriptions.createdAt))
    : await db.select().from(transcriptions)
        .where(base)
        .orderBy(desc(transcriptions.createdAt));
  return c.json(rows);
});

app.patch("/api/transcriptions/:id", authMiddleware, authenticatedOnly, async (c) => {
  const db = drizzle(c.env.DB);
  const user = c.get("user");
  const rows = await db.select().from(transcriptions).where(eq(transcriptions.id, c.req.param("id")));
  if (!rows.length) return c.json({ error: "Não encontrado" }, 404);
  if (rows[0].userId && rows[0].userId !== user.id) return c.json({ error: "Sem permissão" }, 403);
  const body: any = await c.req.json();
  const allowed = ["transcriptionWithSpeakers", "summaryShort", "summaryDetailed"];
  const update: any = { updatedAt: new Date() };
  for (const k of allowed) if (body[k] !== undefined) update[k] = body[k];
  await db.update(transcriptions).set(update).where(eq(transcriptions.id, c.req.param("id")));
  return c.json({ success: true });
});

app.delete("/api/transcriptions/:id", authMiddleware, authenticatedOnly, async (c) => {
  const db = drizzle(c.env.DB);
  const user = c.get("user");
  const rows = await db.select().from(transcriptions).where(eq(transcriptions.id, c.req.param("id")));
  if (!rows.length) return c.json({ error: "Não encontrado" }, 404);
  if (rows[0].userId && rows[0].userId !== user.id) return c.json({ error: "Sem permissão" }, 403);
  await db.delete(transcriptions).where(eq(transcriptions.id, c.req.param("id")));
  return c.json({ success: true });
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmt(s: number): string {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
}
function langName(code: string): string {
  const map: Record<string, string> = { pt:"Português", en:"Inglês", es:"Espanhol", fr:"Francês", de:"Alemão", it:"Italiano", ja:"Japonês", zh:"Chinês", ko:"Coreano", ru:"Russo", ar:"Árabe", hi:"Hindi" };
  return map[code] || code.toUpperCase();
}

export default app;
