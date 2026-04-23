import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

// ─── Auth schema (Better Auth generated) ────────────────────────────────────
export * from "./auth-schema";

// ─── App schema ───────────────────────────────────────────────────────────────
export const transcriptions = sqliteTable("transcriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id"), // linked to auth user
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  duration: real("duration"),
  status: text("status").notNull().default("pending"),
  progress: integer("progress").default(0),
  progressStep: text("progress_step").default(""),
  detectedLanguage: text("detected_language"),
  detectedLanguageCode: text("detected_language_code"),
  transcriptionRaw: text("transcription_raw"),
  transcriptionWithSpeakers: text("transcription_with_speakers"),
  segments: text("segments"),
  summaryShort: text("summary_short"),
  summaryDetailed: text("summary_detailed"),
  topics: text("topics"),
  keywords: text("keywords"),
  speakerCount: integer("speaker_count"),
  errorMessage: text("error_message"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export type Transcription = typeof transcriptions.$inferSelect;
export type NewTranscription = typeof transcriptions.$inferInsert;
