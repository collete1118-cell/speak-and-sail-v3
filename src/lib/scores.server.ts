import { z } from "zod";

export const APP_MODES = ["student", "public"] as const;
export const SCORE_LEVELS = ["beginner", "intermediate", "advanced"] as const;

export const MIN_PLAYERS_FOR_STATS = 5;
const MAX_FETCH_ROWS = 1000;
const BOARD_LIMIT = 10;

export const submitScoreSchema = z.object({
  appMode: z.enum(APP_MODES),
  level: z.enum(SCORE_LEVELS),
  playerId: z.string().trim().min(8).max(80),
  nickname: z.string().trim().max(20).optional().default(""),
  score: z.number().int().min(1).max(100_000),
  cleared: z.number().int().min(0).max(500),
  showOnBoard: z.boolean().optional().default(false),
});

export type SubmitScoreInput = z.infer<typeof submitScoreSchema>;

export interface BoardEntry {
  rank: number;
  nickname: string;
  score: number;
  cleared: number;
  isMe: boolean;
}

export interface WeeklyStats {
  weekKey: string;
  level: (typeof SCORE_LEVELS)[number];
  ready: boolean;
  playerCount: number;
  averageScore: number | null;
  topPercent: number | null;
  myRank: number | null;
  myBestScore: number;
  board: BoardEntry[];
}

/** 한국 시간(KST) 기준 월요일 시작 ISO 주차 키 (예: "2026-W51"). */
export function currentWeekKeyKST(now = new Date()): string {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const date = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function resolveMode(clientMode: (typeof APP_MODES)[number]): (typeof APP_MODES)[number] {
  // 서버 환경변수 APP_MODE가 설정되면 클라이언트 요청값보다 우선 적용
  const serverMode = process.env["APP_MODE"];
  if (serverMode === "public") return "public";
  if (serverMode === "student") return "student";
  return clientMode;
}

function sanitizeNickname(raw: string | undefined): string {
  const cleaned = (raw ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
  return cleaned.length > 0 ? cleaned : "익명";
}

async function serverClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

interface ScoreRow {
  player_id: string;
  nickname: string;
  score: number;
  cleared: number;
  show_on_board: boolean;
}

async function buildWeeklyStats(
  appMode: (typeof APP_MODES)[number],
  level: (typeof SCORE_LEVELS)[number],
  weekKey: string,
  playerId: string,
  fallbackScore: number,
): Promise<WeeklyStats> {
  const client = await serverClient();
  const { data, error } = await client
    .from("weekly_scores")
    .select("player_id, nickname, score, cleared, show_on_board")
    .eq("app_mode", appMode)
    .eq("level", level)
    .eq("week_key", weekKey)
    .order("score", { ascending: false })
    .limit(MAX_FETCH_ROWS);

  if (error) throw new Error(`Could not load weekly scores: ${error.message}`);

  const bestByPlayer = new Map<string, ScoreRow>();
  for (const row of data ?? []) {
    const existing = bestByPlayer.get(row.player_id);
    if (!existing) {
      bestByPlayer.set(row.player_id, row);
    } else if (row.score === existing.score && row.show_on_board && !existing.show_on_board) {
      bestByPlayer.set(row.player_id, row);
    }
  }

  const ranked = [...bestByPlayer.values()].sort((a, b) => b.score - a.score);
  const playerCount = ranked.length;
  const mine = bestByPlayer.get(playerId);
  const myBestScore = Math.max(mine?.score ?? 0, fallbackScore);

  const board: BoardEntry[] = ranked
    .filter((row) => row.show_on_board)
    .slice(0, BOARD_LIMIT)
    .map((row, idx) => ({
      rank: idx + 1,
      nickname: sanitizeNickname(row.nickname),
      score: row.score,
      cleared: row.cleared,
      isMe: row.player_id === playerId,
    }));

  if (playerCount < MIN_PLAYERS_FOR_STATS) {
    return {
      weekKey,
      level,
      ready: false,
      playerCount,
      averageScore: null,
      topPercent: null,
      myRank: null,
      myBestScore,
      board,
    };
  }

  const totalScore = ranked.reduce((sum, row) => sum + row.score, 0);
  const averageScore = Math.round(totalScore / playerCount);
  const higherCount = ranked.filter((row) => row.score > myBestScore).length;
  const myRank = higherCount + 1;
  const topPercent = Math.max(1, Math.min(100, Math.round((myRank / playerCount) * 100)));

  return {
    weekKey,
    level,
    ready: true,
    playerCount,
    averageScore,
    topPercent,
    myRank,
    myBestScore,
    board,
  };
}

export async function recordAndCompareScore(rawInput: SubmitScoreInput): Promise<WeeklyStats> {
  const input = submitScoreSchema.parse(rawInput);
  const effectiveMode = resolveMode(input.appMode);
  const weekKey = currentWeekKeyKST();
  const nickname = sanitizeNickname(input.nickname);

  const client = await serverClient();
  const { error } = await client.from("weekly_scores").insert({
    app_mode: effectiveMode,
    level: input.level,
    week_key: weekKey,
    player_id: input.playerId,
    nickname,
    score: input.score,
    cleared: input.cleared,
    show_on_board: input.showOnBoard,
  });

  if (error) throw new Error(`Could not save weekly score: ${error.message}`);

  return buildWeeklyStats(effectiveMode, input.level, weekKey, input.playerId, input.score);
}
