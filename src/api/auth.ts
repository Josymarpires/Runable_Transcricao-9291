import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";
import { twoFactor } from "better-auth/plugins";
import { phoneNumber } from "better-auth/plugins";
import * as schema from "./database/schema";

// For CLI schema generation (static export)
const PLACEHOLDER_DB = {} as D1Database;

function buildAuth(db: D1Database, env: Record<string, string>, baseURL: string) {
  const database = drizzle(db, { schema });

  const plugins: any[] = [
    twoFactor({
      issuer: "TranscreveAI",
    }),
    phoneNumber({
      sendOTP: async ({ phoneNumber, otp }) => {
        // SMS via Twilio if configured
        if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_PHONE_FROM) {
          const body = `Seu código de verificação TranscreveAI: ${otp}`;
          await fetch(
            `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
            {
              method: "POST",
              headers: {
                Authorization: `Basic ${btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`)}`,
                "Content-Type": "application/x-www-form-urlencoded",
              },
              body: new URLSearchParams({
                To: phoneNumber,
                From: env.TWILIO_PHONE_FROM,
                Body: body,
              }),
            }
          );
        } else {
          // Dev fallback: log OTP
          console.log(`[DEV] OTP for ${phoneNumber}: ${otp}`);
        }
      },
    }),
  ];

  const socialProviders: any = {};

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  }

  if (env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET) {
    socialProviders.microsoft = {
      clientId: env.MICROSOFT_CLIENT_ID,
      clientSecret: env.MICROSOFT_CLIENT_SECRET,
    };
  }

  if (env.APPLE_CLIENT_ID && env.APPLE_CLIENT_SECRET) {
    socialProviders.apple = {
      clientId: env.APPLE_CLIENT_ID,
      clientSecret: env.APPLE_CLIENT_SECRET,
    };
  }

  return betterAuth({
    database: drizzleAdapter(database, { provider: "sqlite" }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL,
    trustedOrigins: [
      "http://localhost:5480",
      "https://z02bimewddy5au6a3sccxl6l4vgr880k.runable.site",
    ],
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false, // allow login without verification, but flag it
      minPasswordLength: 8,
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        if (env.RESEND_API_KEY) {
          await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.RESEND_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: "TranscreveAI <noreply@transcreve.ai>",
              to: user.email,
              subject: "Verifique seu e-mail — TranscreveAI",
              html: `
                <div style="font-family:sans-serif;max-width:480px;margin:0 auto;background:#08080f;color:#f4f4f5;padding:40px;border-radius:12px">
                  <h2 style="color:#d4a853;font-size:24px;margin-bottom:8px">Verifique seu e-mail</h2>
                  <p style="color:#a1a1aa;margin-bottom:24px">Clique no botão abaixo para verificar sua conta no TranscreveAI.</p>
                  <a href="${url}" style="background:linear-gradient(135deg,#d4a853,#b8861f);color:#08080f;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:700;display:inline-block">Verificar e-mail</a>
                  <p style="color:#71717a;font-size:12px;margin-top:24px">Se não solicitou isso, ignore este e-mail.</p>
                </div>
              `,
            }),
          });
        } else {
          console.log(`[DEV] Verify email URL for ${user.email}: ${url}`);
        }
      },
    },
    socialProviders,
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24,      // refresh if 1 day old
      cookieCache: { enabled: true, maxAge: 60 * 5 },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 10,
    },
    plugins,
  });
}

export const createAuth = (db: D1Database, env: Record<string, string>, baseURL: string) =>
  buildAuth(db, env, baseURL);

// Static export for CLI (required)
export const auth = betterAuth({
  database: drizzleAdapter(drizzle(PLACEHOLDER_DB), { provider: "sqlite" }),
  secret: "cli-placeholder",
  baseURL: "http://localhost:5480",
  emailAndPassword: { enabled: true },
  plugins: [twoFactor({ issuer: "TranscreveAI" }), phoneNumber({ sendOTP: async () => {} })],
});
