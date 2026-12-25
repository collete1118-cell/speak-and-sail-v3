import { z } from "zod";

export const ROLES = ["S", "AUX", "V", "O", "IO", "DO", "C", "OC", "M", "CONJ", "Q"] as const;
export const SENTENCE_SOURCES = ["doc", "quiz_miss", "level_core", "instatoon", "game_miss"] as const;
export const BEGINNER_TRACKS = ["sv", "question", "preposition"] as const;

const chunkSchema = z.object({
  text: z.string().min(1).max(60),
  role: z.enum(ROLES),
});

/** 기존 DB에 저장된 6~8청크 문장도 버리지 않고 읽어오기 위한 스키마 (게임에서 ≤ 5청크로 병합). */
export const sentenceBodySchema = z.object({
  end: z.string().max(3),
  ko: z.string().max(200),
  chunks: z.array(chunkSchema).min(3).max(8),
  source: z.enum(SENTENCE_SOURCES).optional(),
  epId: z.string().max(40).optional(),
  beginnerTrack: z.enum(BEGINNER_TRACKS).optional(),
});

/** 신규 문장(인스타툰·기본기·신규 등록분) 검증용 스키마 (최대 5청크). */
export const newSentenceBodySchema = sentenceBodySchema.extend({
  chunks: z.array(chunkSchema).min(3).max(5),
});

export type SentenceBody = z.infer<typeof sentenceBodySchema>;
