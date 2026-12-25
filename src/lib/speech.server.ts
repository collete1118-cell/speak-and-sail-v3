import { generateSpeech, GatewayError } from "@lovable.dev/ai-gateway";
import { fullSentence } from "./game/engine";
import { SAMPLE_SENTENCES } from "./game/sample-sentences";
import { loadSentences } from "./sentences.server";

const MODEL = "google/gemini-3.1-flash-tts-preview";
const VOICE = "Kore";
const BUCKET = "sentence-voices";

export function normalizeSpeech(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

// Only lesson content can spend workspace credits; never an arbitrary TTS proxy.
async function isLessonText(text: string, deckKey: string): Promise<boolean> {
  if (deckKey) {
    const base = process.env["SHEETS_WEBAPP_URL"];
    if (!base) return false;
    const url = new URL(base);
    url.searchParams.set("d", deckKey);
    const secret = process.env["SHEETS_API_SECRET"];
    if (secret) url.searchParams.set("secret", secret);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) return false;
    const { z } = await import("zod");
    const parsed = z.object({ ok: z.literal(true), sentences: z.array(z.object({
      question: z.string().optional(), end: z.string().default("."),
      chunks: z.array(z.object({ text: z.string() })),
    })) }).safeParse(await response.json());
    if (!parsed.success) return false;
    return parsed.data.sentences.some((s) => {
      const body = s.chunks.map((c) => c.text).join(" ");
      const full = body.charAt(0).toUpperCase() + body.slice(1) + (s.end || ".");
      return normalizeSpeech(full) === text || normalizeSpeech(s.question ?? "") === text;
    });
  }
  const sentences = [...SAMPLE_SENTENCES, ...await loadSentences()];
  return sentences.some((s) => normalizeSpeech(fullSentence(s)) === text);
}

export async function sentenceSpeech(textInput: string, deckKey: string) {
  const text = normalizeSpeech(textInput);
  if (!await isLessonText(text, deckKey)) {
    return { ok: false as const, error: "수업에 있는 문장만 읽을 수 있어요." };
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${MODEL}:${VOICE}:en-US:v1:${text}`));
  const key = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const cache = db.from("sentence_voice_cache");
  const existing = await cache.select("status, object_path, created_at").eq("cache_key", key).maybeSingle();
  if (existing.error) throw existing.error;
  const signed = async (path: string) => {
    const result = await db.storage.from(BUCKET).createSignedUrl(path, 3600);
    if (result.error) throw result.error;
    return { ok: true as const, url: result.data.signedUrl };
  };
  if (existing.data?.status === "ready" && existing.data.object_path) return signed(existing.data.object_path);
  if (existing.data?.status === "failed") return { ok: false as const, error: "AI 음성 생성에 실패했어요. 기계음으로 대체하지 않습니다." };
  if (existing.data) {
    if (Date.now() - Date.parse(existing.data.created_at) > 300_000) {
      return { ok: false as const, error: "AI 음성 생성 결과를 확인하지 못했어요. 중복 생성하지 않습니다." };
    }
    return { ok: false as const, pending: true as const };
  }
  // The primary key is a durable claim, including across Worker instances.
  const claim = await cache.insert({ cache_key: key, status: "generating" });
  if (claim.error?.code === "23505") return { ok: false as const, pending: true as const };
  if (claim.error) throw claim.error;
  try {
    const audio = await generateSpeech({
      model: MODEL,
      contents: [{ role: "user", parts: [{ text: `Read only the following text, exactly as written, in a natural American English female voice. Use a clear, calm teaching pace, with natural pitch. Do not speak these instructions or add any words.\nText: ${JSON.stringify(text)}` }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
    });
    const blob = await audio.blob();
    if (!blob.size || blob.size > 5 * 1024 * 1024) throw new Error("Invalid audio size");
    const path = `${key}.${blob.type.includes("mpeg") ? "mp3" : "wav"}`;
    const upload = await db.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || "audio/wav", upsert: false });
    if (upload.error) throw upload.error;
    const saved = await cache.update({ status: "ready", object_path: path }).eq("cache_key", key);
    if (saved.error) throw saved.error;
    return await signed(path);
  } catch (error) {
    if (error instanceof GatewayError) console.error("Sentence TTS", error.code, error.ids);
    else console.error("Sentence audio storage failed", error);
    await cache.update({ status: "failed" }).eq("cache_key", key);
    return { ok: false as const, error: "AI 음성을 만들지 못했어요. 기계음으로 대체하지 않습니다." };
  }
}