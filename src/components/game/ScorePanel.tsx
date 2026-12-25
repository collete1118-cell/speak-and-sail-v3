import { useServerFn } from "@tanstack/react-start";
import { Trophy } from "lucide-react";
import { useEffect, useState } from "react";

import { type AppMode, LEVEL_LABEL } from "@/lib/game/engine";
import type { Level } from "@/lib/game/types";
import { submitWeeklyScore } from "@/lib/scores.functions";
import type { WeeklyStats } from "@/lib/scores.server";

const PLAYER_ID_KEY = "sentence-tetris:player-id";
const NICKNAME_KEY = "sentence-tetris:nickname";
const SHOW_ON_BOARD_KEY = "sentence-tetris:show-on-board";

function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `p-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(PLAYER_ID_KEY, generated);
    return generated;
  } catch {
    return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function ScorePanel({
  appMode,
  level,
  score,
  cleared,
}: {
  appMode: AppMode;
  level: Level;
  score: number;
  cleared: number;
}) {
  const submit = useServerFn(submitWeeklyScore);
  const [nickname, setNickname] = useState("");
  const [showOnBoard, setShowOnBoard] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<WeeklyStats | null>(null);

  useEffect(() => {
    try {
      setNickname(localStorage.getItem(NICKNAME_KEY) ?? "");
      setShowOnBoard(localStorage.getItem(SHOW_ON_BOARD_KEY) === "true");
    } catch {
      // 사생활 보호 모드 등 storage 차단 환경에서는 기본값 유지
    }
  }, []);

  if (score <= 0) return null;

  const handleSave = async () => {
    if (saving || stats) return;
    setSaving(true);
    setError(null);
    const trimmed = nickname.trim().slice(0, 20);
    try {
      localStorage.setItem(NICKNAME_KEY, trimmed);
      localStorage.setItem(SHOW_ON_BOARD_KEY, String(showOnBoard));
    } catch {
      // storage 차단 무시
    }

    try {
      const result = await submit({
        data: {
          appMode,
          level,
          playerId: getOrCreatePlayerId(),
          nickname: trimmed,
          score,
          cleared,
          showOnBoard,
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStats(result.stats);
    } catch (err) {
      console.error(err);
      setError("연결이 불안정해 저장하지 못했어요. 잠시 후 다시 눌러 주세요.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 rounded-md border border-border bg-muted/50 p-3">
      <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
        <Trophy className="size-3.5 text-primary" />
        <span>이번 주 {LEVEL_LABEL[level]} 기록 비교</span>
      </div>

      {!stats ? (
        <div className="mt-2 space-y-2">
          <input
            type="text"
            value={nickname}
            maxLength={20}
            placeholder="닉네임 (비워두면 익명)"
            onChange={(e) => setNickname(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={showOnBoard}
              onChange={(e) => setShowOnBoard(e.target.checked)}
              className="size-4 accent-primary"
            />
            <span>공개 순위표에 내 닉네임 표시 (끄면 평균만 비교)</span>
          </label>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="h-9 w-full rounded-md bg-primary text-xs font-bold text-primary-foreground disabled:opacity-50"
          >
            {saving ? "저장 및 비교 중…" : "점수 저장하고 내 위치 보기"}
          </button>
          {error ? <p className="text-center text-xs text-destructive">{error}</p> : null}
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          {stats.ready && stats.averageScore !== null && stats.topPercent !== null ? (
            <div className="rounded-md bg-card p-2.5 text-center ring-1 ring-border">
              <p className="text-xs text-muted-foreground">
                {stats.weekKey} · 참여 {stats.playerCount}명 · 평균{" "}
                <span className="font-bold text-foreground">{stats.averageScore}점</span>
              </p>
              <p className="mt-0.5 text-base font-extrabold text-primary">
                상위 {stats.topPercent}%
                <span className="ml-1.5 text-xs font-semibold text-muted-foreground">
                  (내 최고 {stats.myBestScore}점)
                </span>
              </p>
            </div>
          ) : (
            <p className="rounded-md bg-card p-2.5 text-center text-xs text-muted-foreground ring-1 ring-border">
              저장 완료! 현재 <b className="text-foreground">{stats.playerCount}명</b> 참여 중이에요.
              5명부터 평균과 상위 %가 열립니다.
            </p>
          )}

          {stats.board.length > 0 ? (
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">이번 주 공개 상위권</p>
              <ul className="mt-1 max-h-32 space-y-1 overflow-y-auto text-xs">
                {stats.board.map((row) => (
                  <li
                    key={`${row.rank}-${row.nickname}-${row.score}`}
                    className={`flex items-center justify-between rounded-sm px-2 py-1 ${
                      row.isMe ? "bg-primary/15 font-bold text-primary" : "bg-card text-foreground"
                    }`}
                  >
                    <span className="truncate">
                      {row.rank}. {row.nickname}
                      {row.isMe ? " (나)" : ""}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {row.score}점 · {row.cleared}개
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
