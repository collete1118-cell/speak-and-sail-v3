import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { AppMode, SentenceSource } from "./game/engine";
import type { Level, Role, Sentence } from "./game/types";

const ALL_THEMES = [
  "arcade",
  "coffee",
  "rocket",
  "elevator",
  "shark",
  "gas",
  "dino",
  "cat",
  "escape",
  "parkour",
  "hacker",
  "boss",
] as const;

export type DeckTheme = (typeof ALL_THEMES)[number];
export type DeckAudience = "adult" | "teen" | "kids";
export type SentenceBand = "recent" | "mid" | "old";

export interface SheetDeckConfig {
  deckKey: string;
  title: string;
  company: string;
  appMode: AppMode;
  audience: DeckAudience;
  uiTheme: DeckTheme;
  lockTheme: boolean;
  bgmOn: boolean;
  goalCount: number;
  levelMode: "all" | Level;
  category: string;
  webtoonUrl: string;
}

export interface SheetSentence extends Sentence {
  level?: Level;
  question?: string;
  easyAlt?: string;
  source?: SentenceSource;
  band?: SentenceBand;
  lessonDate?: string;
  isReview?: boolean;
}

export interface DeckMeta {
  newCount: number;
  reviewCount: number;
}

export interface SheetMasteredItem {
  id: string;
  text: string;
  ko: string;
  level: string;
  count: number;
  lastMasteredAt: string;
}

export type DeckLoadResult =
  | {
      ok: true;
      roundId: string;
      cached: boolean;
      deck: SheetDeckConfig;
      sentences: SheetSentence[];
      meta: DeckMeta;
      mastered: SheetMasteredItem[];
    }
  | { ok: false; error: string };

export interface AttemptItemPayload {
  id: string;
  ko?: string | undefined;
  end?: string | undefined;
  chunks: { text: string; role: Role }[];
  level?: Level | undefined;
  question?: string | undefined;
  easyAlt?: string | undefined;
  source?: SentenceSource | undefined;
  band?: SentenceBand | undefined;
  lessonDate?: string | undefined;
  isReview?: boolean | undefined;
}

export interface RecordAttemptInput {
  deckKey: string;
  roundId?: string | undefined;
  sentenceId?: string | undefined;
  text: string;
  ko?: string | undefined;
  level?: string | undefined;
  result: "mastered" | "missed";
  item?: AttemptItemPayload | undefined;
  completeRound?: boolean | undefined;
}

const ROLES = ["S", "AUX", "V", "O", "IO", "DO", "C", "OC", "M", "CONJ", "Q"] as const;
const SOURCES = ["doc", "quiz_miss", "level_core", "instatoon", "game_miss"] as const;

const deckKeySchema = z.object({
  deckKey: z.string().trim().min(1).max(80),
  fresh: z.boolean().optional().default(false),
  roundId: z.string().trim().max(120).optional().default(""),
});

const chunkSchema = z.object({
  text: z.string().min(1).max(120),
  role: z.enum(ROLES),
});

const attemptItemSchema = z.object({
  id: z.string().max(120),
  ko: z.string().max(400).optional(),
  end: z.string().max(10).optional(),
  chunks: z.array(chunkSchema).min(3).max(8),
  level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  question: z.string().max(400).optional(),
  easyAlt: z.string().max(400).optional(),
  source: z.enum(SOURCES).optional(),
  band: z.enum(["recent", "mid", "old"]).optional(),
  lessonDate: z.string().max(40).optional(),
  isReview: z.boolean().optional(),
});

const recordAttemptSchema = z.object({
  deckKey: z.string().trim().min(1).max(80),
  roundId: z.string().trim().max(120).optional().default(""),
  sentenceId: z.string().trim().max(120).optional().default(""),
  text: z.string().trim().min(1).max(400),
  ko: z.string().trim().max(400).optional().default(""),
  level: z.string().trim().max(30).optional().default("intermediate"),
  result: z.enum(["mastered", "missed"]),
  item: attemptItemSchema.optional(),
  completeRound: z.boolean().optional().default(false),
});

const recordMasterySchema = z.object({
  deckKey: z.string().trim().min(1).max(80),
  sentenceId: z.string().trim().max(120).optional().default(""),
  text: z.string().trim().min(1).max(400),
  ko: z.string().trim().max(400).optional().default(""),
  level: z.string().trim().max(30).optional().default("intermediate"),
});

const deckResponseSchema = z.object({
  ok: z.boolean(),
  error: z.string().optional(),
  roundId: z.string().optional().default(""),
  cached: z.boolean().optional().default(false),
  meta: z
    .object({
      newCount: z.coerce.number().int().min(0).optional().default(0),
      reviewCount: z.coerce.number().int().min(0).optional().default(0),
    })
    .optional(),
  deck: z
    .object({
      deckKey: z.string(),
      title: z.string(),
      company: z.string().nullable().optional().transform((v) => v ?? ""),
      appMode: z.enum(["student", "public"]).optional().default("public"),
      audience: z.enum(["adult", "teen", "kids"]).optional().default("adult"),
      uiTheme: z.enum(ALL_THEMES).optional().default("arcade"),
      lockTheme: z.boolean().optional().default(false),
      bgmOn: z.boolean().optional().default(true),
      goalCount: z.coerce.number().int().min(3).max(10).optional().default(5),
      levelMode: z.enum(["all", "beginner", "intermediate", "advanced"]).optional().default("all"),
      category: z.string().optional().default("doc"),
      webtoonUrl: z.string().nullable().optional().transform((v) => v ?? ""),
    })
    .optional(),
  sentences: z
    .array(
      z.object({
        id: z.string(),
        level: z
          .enum(["beginner", "intermediate", "advanced"])
          .nullable()
          .optional()
          .transform((v) => v ?? undefined),
        question: z
          .string()
          .nullable()
          .optional()
          .transform((v) => v ?? undefined),
        easyAlt: z
          .string()
          .nullable()
          .optional()
          .transform((v) => v ?? undefined),
        ko: z.string().default(""),
        end: z.string().default("."),
        chunks: z.array(chunkSchema).min(3).max(8),
        source: z
          .enum(SOURCES)
          .nullable()
          .optional()
          .transform((v) => v ?? undefined),
        band: z.enum(["recent", "mid", "old"]).optional().default("recent"),
        lessonDate: z
          .string()
          .nullable()
          .optional()
          .transform((v) => v ?? undefined),
        isReview: z.boolean().optional().default(false),
      }),
    )
    .optional()
    .default([]),
  mastered: z
    .array(
      z.object({
        id: z.string().default(""),
        text: z.string().default(""),
        ko: z.string().default(""),
        level: z.string().default("intermediate"),
        count: z.coerce.number().int().min(1).optional().default(1),
        lastMasteredAt: z.string().default(""),
      }),
    )
    .optional()
    .default([]),
});

function readEnv(key: string): string {
  const fromProcess =
    typeof process !== "undefined" && process.env ? process.env[key] : undefined;
  const fromMeta = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[
    key
  ];
  return (fromProcess ?? fromMeta ?? "").trim();
}

export const getDeckByKey = createServerFn({ method: "GET" })
  .inputValidator((data: { deckKey: string; fresh?: boolean; roundId?: string }) =>
    deckKeySchema.parse(data),
  )
  .handler(async ({ data }): Promise<DeckLoadResult> => {
    try {
      const baseUrl = readEnv("SHEETS_WEBAPP_URL");
      const secret = readEnv("SHEETS_API_SECRET");

      if (!baseUrl) {
        return { ok: false, error: "서버에서 SHEETS_WEBAPP_URL 시크릿을 읽지 못했어요." };
      }

      const url = new URL(baseUrl);
      url.searchParams.set("d", data.deckKey);
      if (data.fresh) url.searchParams.set("fresh", "1");
      if (data.roundId) url.searchParams.set("rid", data.roundId);
      if (secret) url.searchParams.set("secret", secret);

      const res = await fetch(url.toString(), {
        method: "GET",
        redirect: "follow",
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        return { ok: false, error: `시트 응답 오류 (HTTP ${res.status})` };
      }

      const bodyText = await res.text();
      if (bodyText.trim().startsWith("<")) {
        const isLogin =
          res.url.includes("accounts.google.com") || /ServiceLogin/i.test(bodyText);
        return {
          ok: false,
          error: isLogin
            ? "구글 로그인 화면이 돌아왔어요. Apps Script 접근 권한을 확인해 주세요."
            : "시트에서 JSON 대신 HTML 오류 페이지가 돌아왔어요.",
        };
      }

      const rawJson: unknown = JSON.parse(bodyText);
      const parsed = deckResponseSchema.safeParse(rawJson);
      if (!parsed.success || !parsed.data.ok || !parsed.data.deck) {
        if (!parsed.success) console.error("deckResponseSchema issues:", parsed.error.issues);
        const code = parsed.success ? parsed.data.error : "INVALID_PAYLOAD";
        if (code === "DECK_NOT_FOUND") {
          return { ok: false, error: "비활성화되었거나 존재하지 않는 학습 링크예요." };
        }
        if (code === "UNAUTHORIZED") {
          return { ok: false, error: "시트 보안 키(SHEETS_API_SECRET)가 일치하지 않아요." };
        }
        if (code && /[가-힣]/.test(code)) {
          return { ok: false, error: code };
        }
        return { ok: false, error: `학습 데이터 형식 오류 (${code ?? "UNKNOWN"})` };
      }

      const sentences: SheetSentence[] = parsed.data.sentences.map((s) => ({
        id: s.id,
        ko: s.ko,
        end: s.end || ".",
        chunks: s.chunks.map((c) => ({ text: c.text, role: c.role as Role })),
        ...(s.level !== undefined ? { level: s.level } : {}),
        ...(s.question !== undefined ? { question: s.question } : {}),
        ...(s.easyAlt !== undefined ? { easyAlt: s.easyAlt } : {}),
        ...(s.source !== undefined ? { source: s.source } : {}),
        band: s.band,
        ...(s.lessonDate !== undefined ? { lessonDate: s.lessonDate } : {}),
        isReview: s.isReview,
      }));

      const meta: DeckMeta = parsed.data.meta ?? {
        newCount: sentences.filter((s) => !s.isReview).length,
        reviewCount: sentences.filter((s) => Boolean(s.isReview)).length,
      };

      return {
        ok: true,
        roundId: parsed.data.roundId,
        cached: parsed.data.cached,
        deck: parsed.data.deck,
        sentences,
        meta,
        mastered: parsed.data.mastered,
      };
    } catch (error) {
      console.error(error);
      const detail = error instanceof Error ? error.message : String(error);
      return { ok: false, error: `시트 연결 오류: ${detail}` };
    }
  });

/** 성공(mastered) · 놓침(missed + 문장 청크) 기록 및 마지막 문제 완료 시 회차 종료 */
export const recordAttemptToSheet = createServerFn({ method: "POST" })
  .inputValidator((data: RecordAttemptInput) => recordAttemptSchema.parse(data))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    try {
      const baseUrl = readEnv("SHEETS_WEBAPP_URL");
      const secret = readEnv("SHEETS_API_SECRET");
      if (!baseUrl) return { ok: false };

      // 1차 POST 시도 (오답 item 청크 데이터까지 함께 저장)
      const postRes = await fetch(baseUrl, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "record_attempt",
          secret,
          deckKey: data.deckKey,
          roundId: data.roundId,
          sentenceId: data.sentenceId,
          text: data.text,
          ko: data.ko,
          level: data.level,
          result: data.result,
          ...(data.item !== undefined ? { item: data.item } : {}),
          completeRound: data.completeRound,
        }),
      });

      const postText = await postRes.text();
      if (postRes.ok && postText.trim().startsWith("{")) {
        const json = JSON.parse(postText) as { ok?: boolean };
        if (json.ok) return { ok: true };
      }

      // 2차 GET 폴백 (URL 길이 한계로 item 청크는 생략)
      const fallbackUrl = new URL(baseUrl);
      fallbackUrl.searchParams.set("action", "record_attempt");
      fallbackUrl.searchParams.set("d", data.deckKey);
      if (data.roundId) fallbackUrl.searchParams.set("rid", data.roundId);
      fallbackUrl.searchParams.set("sid", data.sentenceId);
      fallbackUrl.searchParams.set("text", data.text);
      fallbackUrl.searchParams.set("ko", data.ko);
      fallbackUrl.searchParams.set("level", data.level);
      fallbackUrl.searchParams.set("result", data.result);
      if (data.completeRound) fallbackUrl.searchParams.set("complete", "1");
      if (secret) fallbackUrl.searchParams.set("secret", secret);

      const getRes = await fetch(fallbackUrl.toString(), {
        method: "GET",
        redirect: "follow",
        headers: { Accept: "application/json" },
      });
      return { ok: getRes.ok };
    } catch (error) {
      console.error("recordAttemptToSheet failed:", error);
      return { ok: false };
    }
  });

/** 기존 코드 호환용 마스터 저장 함수 */
export const recordMasteryToSheet = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { deckKey: string; sentenceId?: string; text: string; ko?: string; level?: string }) =>
      recordMasterySchema.parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    try {
      const baseUrl = readEnv("SHEETS_WEBAPP_URL");
      const secret = readEnv("SHEETS_API_SECRET");
      if (!baseUrl) return { ok: false };

      const postRes = await fetch(baseUrl, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "record_mastery",
          secret,
          deckKey: data.deckKey,
          sentenceId: data.sentenceId,
          text: data.text,
          ko: data.ko,
          level: data.level,
        }),
      });

      const postText = await postRes.text();
      if (postRes.ok && postText.trim().startsWith("{")) {
        const json = JSON.parse(postText) as { ok?: boolean };
        if (json.ok) return { ok: true };
      }

      const fallbackUrl = new URL(baseUrl);
      fallbackUrl.searchParams.set("action", "record_mastery");
      fallbackUrl.searchParams.set("d", data.deckKey);
      fallbackUrl.searchParams.set("sid", data.sentenceId);
      fallbackUrl.searchParams.set("text", data.text);
      fallbackUrl.searchParams.set("ko", data.ko);
      fallbackUrl.searchParams.set("level", data.level);
      if (secret) fallbackUrl.searchParams.set("secret", secret);

      const getRes = await fetch(fallbackUrl.toString(), {
        method: "GET",
        redirect: "follow",
        headers: { Accept: "application/json" },
      });
      return { ok: getRes.ok };
    } catch (error) {
      console.error("recordMasteryToSheet failed:", error);
      return { ok: false };
    }
  });
