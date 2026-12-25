import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Play, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  type AudienceGroup,
  CarrieAvatar,
  Game,
  type GameTheme,
  isValidGameTheme,
  THEME_GROUPS,
  THEME_LIST,
} from "@/components/game/Game";
import { getDeckByKey, recordAttemptToSheet, type SheetSentence } from "@/lib/deck.functions";
import {
  type AppMode,
  buildWeightedDeck,
  fullSentence,
  LEVEL_LABEL,
  sentencesForLevel,
} from "@/lib/game/engine";
import { unlockVoice } from "@/lib/game/speech";
import type { Level, Sentence } from "@/lib/game/types";
import { getSentenceSet, syncSentences } from "@/lib/sentences.functions";

const APP_MODE: AppMode = import.meta.env["VITE_APP_MODE"] === "public" ? "public" : "student";

const SYNC_COOLDOWN_MS = 10 * 60 * 1000;
const SYNC_STORAGE_KEY = "sentence-tetris:last-sync-at";
const THEME_STORAGE_KEY = "sentence-tetris:theme";
const DECK_SIZE = 15;

const sentenceSetOptions = queryOptions({
  queryKey: ["sentence-set", APP_MODE],
  queryFn: () => getSentenceSet(),
  staleTime: 60_000,
});

const TITLE = "Carrie's 문장 테트리스 — 영어 스피킹 챌린지";
const DESCRIPTION =
  "공격이 닿기 전에 의미 덩어리를 맞추고 말로 완성하는 5문장 미션 영어 게임입니다.";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => ({
    d: typeof search["d"] === "string" ? search["d"].trim() : "",
  }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sentenceSetOptions),
  component: Index,
  errorComponent: () => (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-sm text-muted-foreground">문장을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        다시 시도
      </button>
    </div>
  ),
  notFoundComponent: () => <p className="p-6 text-center text-sm">페이지를 찾을 수 없어요.</p>,
});

const LEVELS: { level: Level; name: string; tag: string; text: string; color: string }[] = [
  {
    level: "beginner",
    name: "초급",
    tag: "주어·동사 · 질문 · 기본 전치사",
    text: "짧은 문장(최대 4덩어리)으로 어순 감각을 잡아요.",
    color: "bg-role-s-soft",
  },
  {
    level: "intermediate",
    name: "중급",
    tag: "질문 + 쉬운 표현 업그레이드",
    text: "실전 질문에 자연스러운 5덩어리 답변을 입으로 완성해요.",
    color: "bg-role-aux-soft",
  },
  {
    level: "advanced",
    name: "고급",
    tag: "원어민식 뉘앙스 답변 (≤5덩어리)",
    text: "세련된 비즈니스·일상 표현을 제한 시간 안에 바로 말해요.",
    color: "bg-role-v-soft",
  },
];

function levelOfSentence(s: Sentence): string {
  return String((s as Sentence & { level?: string }).level ?? "").trim().toLowerCase();
}

/** 개인 링크에서 배정된 레벨에 맞는 문장만 우선 엄격 추출 (고급에는 beginner 제외) */
function filterStrictByLevel(
  sourcePool: Sentence[],
  targetLevel: Level,
  minCount: number,
): { pool: Sentence[]; exactCount: number; fallbackNote: string | null } {
  const hasAnyLevel = sourcePool.some((s) => levelOfSentence(s).length > 0);
  if (!hasAnyLevel) {
    return { pool: sourcePool, exactCount: sourcePool.length, fallbackNote: null };
  }

  const exact = sourcePool.filter((s) => levelOfSentence(s) === targetLevel);
  if (exact.length >= minCount) {
    return { pool: exact, exactCount: exact.length, fallbackNote: null };
  }

  if (targetLevel === "advanced") {
    const inter = sourcePool.filter((s) => levelOfSentence(s) === "intermediate");
    const combined = [...exact, ...inter];
    if (combined.length > 0) {
      return {
        pool: combined,
        exactCount: exact.length,
        fallbackNote:
          exact.length === 0
            ? "아직 고급 분류 문장이 부족해 중급 문장으로 진행해요."
            : null,
      };
    }
    return {
      pool: sourcePool,
      exactCount: 0,
      fallbackNote: "아직 고급 분류 문장이 없어 현재 준비된 문장으로 진행해요.",
    };
  }

  if (targetLevel === "intermediate") {
    const adv = sourcePool.filter((s) => levelOfSentence(s) === "advanced");
    const combined = [...exact, ...adv];
    if (combined.length > 0) {
      return { pool: combined, exactCount: exact.length, fallbackNote: null };
    }
    return {
      pool: sourcePool,
      exactCount: exact.length,
      fallbackNote: "중급 분류 문장이 부족해 현재 준비된 문장으로 진행해요.",
    };
  }

  if (exact.length > 0) {
    return { pool: exact, exactCount: exact.length, fallbackNote: null };
  }
  const nonAdv = sourcePool.filter((s) => levelOfSentence(s) !== "advanced");
  return { pool: nonAdv.length > 0 ? nonAdv : sourcePool, exactCount: 0, fallbackNote: null };
}

function audienceOfTheme(theme: GameTheme): AudienceGroup {
  return THEME_LIST.find((t) => t.id === theme)?.audience ?? "adult";
}

function isValidAudience(val: unknown): val is AudienceGroup {
  return val === "kids" || val === "teen" || val === "adult";
}

function themeStorageKey(deckKey: string): string {
  return deckKey ? `${THEME_STORAGE_KEY}:${deckKey}` : THEME_STORAGE_KEY;
}

function Index() {
  const { d: deckKey } = Route.useSearch();
  const initial = Route.useLoaderData();
  const { data: defaultSet } = useQuery({ ...sentenceSetOptions, initialData: initial });
  const queryClient = useQueryClient();
  const sync = useServerFn(syncSentences);
  const fetchDeck = useServerFn(getDeckByKey);
  const sendAttempt = useServerFn(recordAttemptToSheet);

  // URL에 ?d=코드가 있으면 시트/독스에서 해당 학생 맞춤 문장과 UI 설정 로드
  const { data: sheetDeck, isLoading: deckLoading } = useQuery({
    queryKey: ["sheet-deck", deckKey],
    queryFn: () => fetchDeck({ data: { deckKey } }),
    enabled: deckKey.length > 0,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  const activeDeck = sheetDeck?.ok ? sheetDeck.deck : null;
  const deckMeta = sheetDeck?.ok ? sheetDeck.meta : null;
  const deckSentences: Sentence[] = sheetDeck?.ok ? sheetDeck.sentences : [];
  const isV5Deck = Boolean(deckKey && sheetDeck?.ok && sheetDeck.roundId);

  const [game, setGame] = useState<{
    level: Level;
    sentences: Sentence[];
    roundId: string;
    roundKey: string;
  } | null>(null);
  const [theme, setTheme] = useState<GameTheme>("arcade");
  const [pickerGroup, setPickerGroup] = useState<AudienceGroup>("adult");
  const [emptyNotice, setEmptyNotice] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [freshLoading, setFreshLoading] = useState(false);
  const started = useRef(false);
  const roundCompletedRef = useRef(false);

  // 시트 설정 + 학생별 브라우저 저장 테마 반영 (lock_theme=TRUE면 시트 고정 테마 우선)
  useEffect(() => {
    const key = themeStorageKey(deckKey);
    let saved: GameTheme | null = null;
    try {
      const raw = localStorage.getItem(key);
      if (isValidGameTheme(raw)) saved = raw;
    } catch {
      // storage 차단 무시
    }

    if (activeDeck) {
      const deckTheme: GameTheme = isValidGameTheme(activeDeck.uiTheme)
        ? activeDeck.uiTheme
        : "arcade";
      const deckAudience: AudienceGroup = isValidAudience(activeDeck.audience)
        ? activeDeck.audience
        : audienceOfTheme(deckTheme);

      if (activeDeck.lockTheme) {
        setTheme(deckTheme);
        setPickerGroup(deckAudience);
      } else {
        const chosen = saved ?? deckTheme;
        setTheme(chosen);
        setPickerGroup(saved ? audienceOfTheme(saved) : deckAudience);
      }
      return;
    }

    if (saved) {
      setTheme(saved);
      setPickerGroup(audienceOfTheme(saved));
    }
  }, [activeDeck, deckKey]);

  const updateTheme = (next: GameTheme) => {
    if (activeDeck?.lockTheme) return;
    setTheme(next);
    setPickerGroup(audienceOfTheme(next));
    try {
      localStorage.setItem(themeStorageKey(deckKey), next);
    } catch {
      // storage 차단 무시
    }
  };

  // 기본 접속(?d= 없음)일 때만 기존 단일 독스 동기화 유지
  useEffect(() => {
    if (deckKey || APP_MODE !== "student" || started.current) return;
    started.current = true;

    try {
      const last = Number(sessionStorage.getItem(SYNC_STORAGE_KEY) || "0");
      if (Date.now() - last < SYNC_COOLDOWN_MS) return;
      sessionStorage.setItem(SYNC_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore
    }

    let cancelled = false;
    void (async () => {
      setChecking(true);
      try {
        for (let round = 0; round < 2 && !cancelled; round++) {
          const result = await sync();
          if (result.added > 0) {
            await queryClient.invalidateQueries({ queryKey: ["sentence-set", APP_MODE] });
          }
          if (!result.ok || result.remaining === 0) break;
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [deckKey, sync, queryClient]);

  const fixedLevel: Level | null =
    activeDeck && activeDeck.levelMode !== "all" ? activeDeck.levelMode : null;
  const goalCount = activeDeck?.goalCount ?? 5;
  const lockTheme = activeDeck?.lockTheme ?? false;

  const startLevel = (lvl: Level) => {
    unlockVoice();
    roundCompletedRef.current = false;

    const sourcePool = deckKey ? deckSentences : defaultSet.sentences;
    const effectiveMode = activeDeck ? activeDeck.appMode : APP_MODE;

    if (deckKey && sourcePool.length === 0) {
      setEmptyNotice("아직 이 학습 링크에 준비된 문장이 없어요. 잠시 후 다시 열어 주세요.");
      return;
    }

    if (isV5Deck && sheetDeck?.ok) {
      setEmptyNotice(null);
      setGame({
        level: lvl,
        sentences: sourcePool,
        roundId: sheetDeck.roundId,
        roundKey: sheetDeck.roundId || String(Date.now()),
      });
      return;
    }

    const strict = deckKey && fixedLevel ? filterStrictByLevel(sourcePool, lvl, goalCount) : null;
    const targetPool = strict ? strict.pool : sourcePool;
    const weighted = buildWeightedDeck(targetPool, {
      mode: effectiveMode,
      level: lvl,
      roundSize: DECK_SIZE,
    });
    const byLevel = weighted.length > 0 ? weighted : sentencesForLevel(targetPool, lvl);
    const finalDeck = byLevel.length > 0 ? byLevel : targetPool;

    if (finalDeck.length === 0) {
      setEmptyNotice(`${LEVEL_LABEL[lvl]} 단계에 준비된 문장이 아직 없어요.`);
      return;
    }

    setEmptyNotice(strict?.fallbackNote ?? null);
    setGame({ level: lvl, sentences: finalDeck, roundId: "", roundKey: String(Date.now()) });
  };

  const handleAttempt = (
    sentence: Sentence,
    result: "mastered" | "missed",
    _isReview: boolean,
    isRoundComplete: boolean,
  ) => {
    if (!deckKey) return;
    if (isRoundComplete) roundCompletedRef.current = true;
    const s = sentence as SheetSentence;
    void sendAttempt({
      data: {
        deckKey,
        roundId: game?.roundId ?? "",
        sentenceId: s.id,
        text: fullSentence(sentence),
        ko: s.ko ?? "",
        level: s.level ?? game?.level ?? "intermediate",
        result,
        ...(result === "missed"
          ? {
              item: {
                id: s.id,
                ko: s.ko ?? "",
                end: s.end || ".",
                chunks: s.chunks.map((c) => ({ text: c.text, role: c.role })),
                ...(s.level !== undefined ? { level: s.level } : {}),
                ...(s.question !== undefined ? { question: s.question } : {}),
                ...(s.easyAlt !== undefined ? { easyAlt: s.easyAlt } : {}),
                ...(s.source !== undefined ? { source: s.source } : {}),
                ...(s.band !== undefined ? { band: s.band } : {}),
                ...(s.lessonDate !== undefined ? { lessonDate: s.lessonDate } : {}),
                isReview: true,
              },
            }
          : {}),
        completeRound: isRoundComplete,
      },
    }).catch((err) => console.error("recordAttempt failed:", err));
  };

  const handleNextSet = async () => {
    if (!deckKey || freshLoading) return;
    const currentLevel = game?.level ?? fixedLevel ?? "intermediate";
    setFreshLoading(true);
    try {
      const next = await fetchDeck({ data: { deckKey, fresh: true } });
      if (!next.ok || next.sentences.length === 0) {
        setEmptyNotice(
          !next.ok ? next.error : "새 문장을 아직 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
        );
        setGame(null);
        return;
      }
      queryClient.setQueryData(["sheet-deck", deckKey], next);
      roundCompletedRef.current = false;
      setEmptyNotice(null);
      setGame({
        level: currentLevel,
        sentences: next.sentences,
        roundId: next.roundId,
        roundKey: next.roundId || `fresh-${Date.now()}`,
      });
    } catch (error) {
      console.error(error);
      setEmptyNotice("새 문장을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
      setGame(null);
    } finally {
      setFreshLoading(false);
    }
  };

  const handleExit = () => {
    const needRefresh = Boolean(deckKey && roundCompletedRef.current);
    roundCompletedRef.current = false;
    setGame(null);
    if (needRefresh) {
      void queryClient.invalidateQueries({ queryKey: ["sheet-deck", deckKey] });
    }
  };

  if (game) {
    const resolvedAudience: AudienceGroup = isValidAudience(activeDeck?.audience)
      ? activeDeck.audience
      : audienceOfTheme(theme);

    return (
      <Game
        key={game.roundKey}
        sentences={game.sentences}
        level={game.level}
        appMode={activeDeck ? activeDeck.appMode : APP_MODE}
        theme={theme}
        audience={resolvedAudience}
        lockTheme={lockTheme}
        initialBgmOn={activeDeck?.bgmOn ?? true}
        goalCount={goalCount}
        preserveOrder={isV5Deck}
        loadingNextSet={freshLoading}
        {...(activeDeck?.title !== undefined ? { deckTitle: activeDeck.title } : {})}
        {...(activeDeck?.webtoonUrl ? { webtoonUrl: activeDeck.webtoonUrl } : {})}
        onThemeChange={updateTheme}
        {...(deckKey
          ? { onAttempt: handleAttempt, onNextSet: () => void handleNextSet() }
          : {})}
        onExit={handleExit}
      />
    );
  }

  // ?d= 링크 로딩/오류 (타 학생 문장 노출 차단)
  if (deckKey && deckLoading) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
        <CarrieAvatar size="lg" />
        <p className="text-sm font-bold text-foreground">맞춤 문장과 테마를 불러오고 있어요…</p>
        <p className="text-xs text-muted-foreground">새 회차를 만들 때는 10초 내외 걸릴 수 있어요.</p>
      </main>
    );
  }

  if (deckKey && sheetDeck && !sheetDeck.ok) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <CarrieAvatar size="lg" />
        <h1 className="font-display text-2xl font-extrabold text-foreground">링크를 열 수 없어요</h1>
        <p className="text-sm text-muted-foreground">{sheetDeck.error}</p>
      </main>
    );
  }

  const assignedMeta = fixedLevel ? LEVELS.find((l) => l.level === fixedLevel) ?? null : null;
  const visibleThemes = THEME_LIST.filter((t) => t.audience === pickerGroup);

  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-5 py-7"
      style={{
        background:
          "radial-gradient(circle at 10% 10%, rgba(165,180,252,0.28), transparent 45%), radial-gradient(circle at 90% 15%, rgba(103,232,249,0.24), transparent 40%)",
      }}
    >
      {/* 캐리 선생님 캐릭터 배너 */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 p-4 text-white shadow-md">
        <div className="flex items-center gap-3.5">
          <CarrieAvatar size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-wider text-indigo-100 uppercase">
              Carrie&apos;s Sentence Tetris
            </p>
            <h1 className="mt-0.5 font-display text-2xl leading-tight font-extrabold">
              {activeDeck ? `${activeDeck.title}님의 미션` : "문장 테트리스"}
            </h1>
            <p className="mt-1 text-xs text-indigo-100">
              {activeDeck?.company ? `${activeDeck.company} · ` : ""}
              오늘 {goalCount}문장 클리어 챌린지
            </p>
          </div>
        </div>
        {activeDeck?.webtoonUrl ? (
          <a
            href={activeDeck.webtoonUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs hover:bg-white/30"
          >
            원본 웹툰 먼저 보기 <ExternalLink className="size-3.5" />
          </a>
        ) : null}
      </section>

      {/* 테마 선택기: 초등 4 / 중·고등 4 / 성인 4 총 12종 (lock_theme = TRUE면 숨김) */}
      {!lockTheme ? (
        <section className="rounded-2xl border border-border bg-card/85 p-3 shadow-xs">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-foreground">배경 테마 선택</p>
            <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
              {THEME_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setPickerGroup(g.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                    pickerGroup === g.id
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {g.emoji} {g.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {visibleThemes.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateTheme(opt.id)}
                className={`rounded-xl border-2 p-2 text-center transition-colors ${
                  theme === opt.id
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background/70 hover:bg-muted/50"
                }`}
              >
                <span className="block text-lg">{opt.emoji}</span>
                <span className="mt-0.5 block truncate text-[10.5px] font-bold text-foreground">
                  {opt.label}
                </span>
                <span className="block truncate text-[9px] text-muted-foreground">{opt.desc}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* 개인 지정 레벨이 있으면 해당 레벨 버튼+안내 카드 1개만 표시 */}
      {fixedLevel && assignedMeta ? (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => startLevel(fixedLevel)}
            className="block-3d flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-4 text-base font-extrabold text-primary-foreground shadow-sm"
          >
            <Play className="size-5 fill-current" />
            {deckMeta && deckMeta.reviewCount > 0
              ? `새 ${deckMeta.newCount}문장 + 복습 ${deckMeta.reviewCount}문장 시작 (${LEVEL_LABEL[fixedLevel]})`
              : `오늘의 ${goalCount}문장 바로 시작 (${LEVEL_LABEL[fixedLevel]})`}
          </button>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3.5 rounded-xl bg-card p-3.5 text-left shadow-sm ring-1 ring-border">
            <span
              className={`block-3d grid size-13 shrink-0 place-items-center rounded-lg font-display text-base font-extrabold tracking-tight text-foreground ${assignedMeta.color}`}
            >
              {assignedMeta.name}
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-primary">{assignedMeta.tag}</span>
              <span className="mt-0.5 block text-xs text-card-foreground">{assignedMeta.text}</span>
            </span>
          </div>
        </div>
      ) : (
        /* 공개/샘플/all 링크에서만 초·중·고 3개 모두 표시 */
        <div className="flex flex-col gap-2.5">
          {LEVELS.map((l) => (
            <button
              key={l.level}
              type="button"
              onClick={() => startLevel(l.level)}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3.5 rounded-xl bg-card p-3.5 text-left shadow-sm ring-1 ring-border active:translate-y-0.5"
            >
              <span
                className={`block-3d grid size-13 shrink-0 place-items-center rounded-lg font-display text-base font-extrabold tracking-tight text-foreground ${l.color}`}
              >
                {l.name}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-primary">{l.tag}</span>
                <span className="mt-0.5 block text-xs text-card-foreground">{l.text}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Chrome 권장 안내 배너 */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/90 px-3.5 py-2.5 text-left text-xs leading-relaxed text-sky-900">
        <p className="font-bold">🎧 가장 자연스러운 목소리·마이크 사용 팁</p>
        <p className="mt-0.5 text-sky-800">
          링크를 <strong>Chrome(크롬)</strong> 브라우저로 열어 주세요. 카카오톡·구글 시트 앱 안이나
          Safari에서 소리가 어색하거나 마이크가 안 되면, 링크를 복사해 Chrome 주소창에 붙여 넣어
          여시면 훨씬 안정적이에요.
        </p>
      </div>

      {emptyNotice ? (
        <p className="text-center text-xs font-semibold text-destructive">{emptyNotice}</p>
      ) : null}

      <div className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <Sparkles className="size-3.5 text-primary" />
        <span>
          {activeDeck && deckMeta
            ? deckMeta.reviewCount > 0
              ? `새 ${deckMeta.newCount}문장 + 지난 오답 복습 ${deckMeta.reviewCount}문장 준비 완료`
              : `새 ${deckMeta.newCount}문장 준비 완료`
            : activeDeck
              ? `내 맞춤 문장 ${deckSentences.length}개 준비 완료`
              : `수업 연계 문장 ${defaultSet.sentences.length}개`}
          {checking ? " · 새 문장 확인 중…" : ""}
        </span>
      </div>
    </main>
  );
}
