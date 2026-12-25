import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { WeeklyStats } from "./scores.server";

export interface SubmitScorePayload {
  appMode: "student" | "public";
  level: "beginner" | "intermediate" | "advanced";
  playerId: string;
  nickname?: string;
  score: number;
  cleared: number;
  showOnBoard?: boolean;
}

const submitScoreInputSchema = z.object({
  appMode: z.enum(["student", "public"]),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  playerId: z.string().trim().min(8).max(80),
  nickname: z.string().trim().max(20).optional().default(""),
  score: z.number().int().min(1).max(100_000),
  cleared: z.number().int().min(0).max(500),
  showOnBoard: z.boolean().optional().default(false),
});

export type SubmitScoreResponse =
  | { ok: true; stats: WeeklyStats }
  | { ok: false; error: string };

/** 이번 주 점수를 저장하고, 같은 레벨·같은 주차 평균과 상위 %를 돌려준다. */
export const submitWeeklyScore = createServerFn({ method: "POST" })
  .inputValidator((data: SubmitScorePayload) => submitScoreInputSchema.parse(data))
  .handler(async ({ data }): Promise<SubmitScoreResponse> => {
    try {
      const { recordAndCompareScore } = await import("./scores.server");
      const stats = await recordAndCompareScore(data);
      return { ok: true, stats };
    } catch (error) {
      console.error(error);
      return { ok: false, error: "점수를 저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
    }
  });
