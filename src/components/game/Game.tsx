import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ExternalLink,
  Flame,
  Heart,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import {
  type AppMode,
  COMBO_FOR_ROW_CLEAR,
  fallSeconds,
  fullSentence,
  type GameSentence,
  heardSlots,
  hintSlots,
  isCorrect,
  LEVEL_LABEL,
  makeRound,
  nextStage,
  requeueMissed,
  ROLE_HINT,
  ROLE_LABEL,
  scoreFor,
  type SentenceSource,
  shuffle,
  STAGE_LABEL,
  STAGES,
} from "@/lib/game/engine";
import {
  canListen,
  listen,
  playTone,
  say,
  setBgmMode,
  STAGE_VOICE,
  stopBgm,
  stopVoice,
  unlockVoice,
  VOICE_LABEL,
} from "@/lib/game/speech";
import type { Level, Role, Round, Sentence, Stage } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { ScorePanel } from "./ScorePanel";
import {
  DinoChaseRail,
  getThemeComicCallout,
  isUpgradedTheme,
  playThemeSfx,
  type StageMood,
  THEME_STAGE_STYLES,
  ThemeRisingHazard,
  ThemeTopBar,
} from "./ThemeStage";

export type AudienceGroup = "kids" | "teen" | "adult";

export type GameTheme =
  | "shark"
  | "gas"
  | "dino"
  | "cat"
  | "sail"
  | "escape"
  | "parkour"
  | "hacker"
  | "boss"
  | "arcade"
  | "coffee"
  | "rocket"
  | "elevator";

export interface ThemeOption {
  id: GameTheme;
  audience: AudienceGroup;
  emoji: string;
  label: string;
  desc: string;
  rewardEmoji: string;
  rewardName: string;
  hitText: string;
  isDark: boolean;
}

export const THEME_GROUPS: { id: AudienceGroup; label: string; emoji: string }[] = [
  { id: "kids", label: "초등", emoji: "🎈" },
  { id: "teen", label: "중·고등", emoji: "⚡" },
  { id: "adult", label: "성인", emoji: "💼" },
];

export const THEME_META: Record<GameTheme, ThemeOption> = {
  // 초등 5종
  shark: {
    id: "shark",
    audience: "kids",
    emoji: "🦈",
    label: "상어 구출",
    desc: "물고기 지키기",
    rewardEmoji: "🐠",
    rewardName: "구출 어항",
    hitText: "철썩! 상어가 튀어 올라 물고기를 삼켰어요!",
    isDark: false,
  },
  gas: {
    id: "gas",
    audience: "kids",
    emoji: "💨",
    label: "방귀대장",
    desc: "방귀 방 탈출",
    rewardEmoji: "💨",
    rewardName: "환기 성공",
    hitText: "뿌우우웅! 방에 가스가 가득 차 기절했어요!",
    isDark: false,
  },
  dino: {
    id: "dino",
    audience: "kids",
    emoji: "🦖",
    label: "공룡 탈출",
    desc: "티라노 추격전",
    rewardEmoji: "🥩",
    rewardName: "캠프 거리",
    hitText: "크아앙! 티라노가 지프차 바로 뒤까지 쫓아왔어요!",
    isDark: false,
  },
  cat: {
    id: "cat",
    audience: "kids",
    emoji: "🐱",
    label: "고양이 낚시",
    desc: "귀여운 냥이",
    rewardEmoji: "🐟",
    rewardName: "생선 바구니",
    hitText: "야옹! 고양이가 블록을 톡 쳐버렸어요!",
    isDark: false,
  },
  sail: {
    id: "sail",
    audience: "kids",
    emoji: "⛵",
    label: "토끼 항해",
    desc: "등대 섬 도착",
    rewardEmoji: "⭐",
    rewardName: "도착 별",
    hitText: "파도가 덮쳐 다리에 금이 갔어요! 다시 도전해 봐요!",
    isDark: false,
  },
  // 중·고등 4종
  escape: {
    id: "escape",
    audience: "teen",
    emoji: "🚪",
    label: "방탈출",
    desc: "열쇠·철문",
    rewardEmoji: "🔑",
    rewardName: "탈출 열쇠",
    hitText: "경보음 작동! 철문이 다시 잠겼어요!",
    isDark: true,
  },
  parkour: {
    id: "parkour",
    audience: "teen",
    emoji: "🏃",
    label: "파쿠르",
    desc: "스피드 러닝",
    rewardEmoji: "⚡",
    rewardName: "부스터",
    hitText: "아깝다! 점프 장벽에 걸렸어요!",
    isDark: false,
  },
  hacker: {
    id: "hacker",
    audience: "teen",
    emoji: "💻",
    label: "해커",
    desc: "사이버 방어",
    rewardEmoji: "🛡️",
    rewardName: "방화벽",
    hitText: "침입 감지! 시스템 스캔라인에 닿았어요!",
    isDark: true,
  },
  boss: {
    id: "boss",
    audience: "teen",
    emoji: "🐉",
    label: "보스전",
    desc: "레이드 도전",
    rewardEmoji: "⚔️",
    rewardName: "히어로 검",
    hitText: "보스 공격 적중! 다음 턴에 반격해요!",
    isDark: true,
  },
  // 성인 4종
  arcade: {
    id: "arcade",
    audience: "adult",
    emoji: "✨",
    label: "캐리 스튜디오",
    desc: "클래식 라벤더",
    rewardEmoji: "🎁",
    rewardName: "선물 상자",
    hitText: "시간 초과! 정답을 눈에 익히고 넘어가요",
    isDark: false,
  },
  coffee: {
    id: "coffee",
    audience: "adult",
    emoji: "☕",
    label: "커피 브레이크",
    desc: "타임어택 카페",
    rewardEmoji: "☕",
    rewardName: "서빙 완료",
    hitText: "손님이 기다리다 열받아 나가 버렸어요!",
    isDark: false,
  },
  rocket: {
    id: "rocket",
    audience: "adult",
    emoji: "🚀",
    label: "로켓 런치",
    desc: "카운트다운",
    rewardEmoji: "⭐",
    rewardName: "스타",
    hitText: "카운트다운 종료! 핵심 표현을 눈에 담아 가요",
    isDark: true,
  },
  elevator: {
    id: "elevator",
    audience: "adult",
    emoji: "🏢",
    label: "엘리베이터",
    desc: "스피치 피치",
    rewardEmoji: "🏆",
    rewardName: "정상 도착",
    hitText: "문 닫힘! 다음 층에서 다시 깔끔하게 말해 봐요",
    isDark: false,
  },
};

export const THEME_LIST: ThemeOption[] = Object.values(THEME_META);

export function isValidGameTheme(val: unknown): val is GameTheme {
  return typeof val === "string" && Object.prototype.hasOwnProperty.call(THEME_META, val);
}

type UpgradeSentence = GameSentence & {
  question?: string;
  easyAlt?: string;
  isReview?: boolean;
  band?: "recent" | "mid" | "old";
  lessonDate?: string;
};

type Phase =
  | "playing"
  | "paused"
  | "settling"
  | "clearing"
  | "landing"
  | "arriving"
  | "clear"
  | "over";

type SailIntroStep = "drift" | "relieved" | "worry" | "done";
type DockMood = "worry" | "relieved" | "oops" | "cheer" | "correct" | "star";

interface SailUpgradeData {
  key: number;
  stage: Stage;
  segIndex: number;
  imgSrc: string;
  title: string;
  subtitle: string;
  stepNum: 1 | 2 | 3;
  targetLeftPct: number;
  targetBottomPct: number;
  segWidthPct: number;
  phase: "pop" | "fly" | "dock";
}

interface ClearedItem {
  text: string;
  ko?: string;
  easyAlt?: string;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const MAX_FAILS = 3;

const ROLE_BG: Record<Role, string> = {
  S: "bg-role-s-soft",
  AUX: "bg-role-aux-soft",
  V: "bg-role-v-soft",
  O: "bg-role-o-soft",
  IO: "bg-role-io-soft",
  DO: "bg-role-do-soft",
  C: "bg-role-c-soft",
  OC: "bg-role-oc-soft",
  M: "bg-role-m-soft",
  CONJ: "bg-role-conj-soft",
  Q: "bg-role-q-soft",
};
const ROLE_TEXT: Record<Role, string> = {
  S: "text-role-s",
  AUX: "text-role-aux",
  V: "text-role-v",
  O: "text-role-o",
  IO: "text-role-io",
  DO: "text-role-do",
  C: "text-role-c",
  OC: "text-role-oc",
  M: "text-role-m",
  CONJ: "text-role-conj",
  Q: "text-role-q",
};
const ROLE_BORDER: Record<Role, string> = {
  S: "border-role-s",
  AUX: "border-role-aux",
  V: "border-role-v",
  O: "border-role-o",
  IO: "border-role-io",
  DO: "border-role-do",
  C: "border-role-c",
  OC: "border-role-oc",
  M: "border-role-m",
  CONJ: "border-role-conj",
  Q: "border-role-q",
};

const SOURCE_BADGE: Record<SentenceSource, { label: string; className: string }> = {
  doc: { label: "내 수업", className: "bg-role-s-soft text-role-s" },
  quiz_miss: { label: "퀴즈 오답", className: "bg-role-v-soft text-role-v" },
  level_core: { label: "핵심 업그레이드", className: "bg-role-aux-soft text-role-aux" },
  instatoon: { label: "웹툰", className: "bg-role-o-soft text-role-o" },
  game_miss: { label: "오답 복습", className: "bg-role-m-soft text-role-m" },
};

const FISH_PALETTE = [
  { body: "bg-sky-50 border-sky-400 text-slate-900", fin: "#38bdf8" },
  { body: "bg-amber-50 border-amber-400 text-slate-900", fin: "#fbbf24" },
  { body: "bg-rose-50 border-rose-400 text-slate-900", fin: "#fb7185" },
  { body: "bg-emerald-50 border-emerald-400 text-slate-900", fin: "#34d399" },
  { body: "bg-violet-50 border-violet-400 text-slate-900", fin: "#a78bfa" },
];

const TICKET_STRIPES = ["#78350f", "#d97706", "#b45309", "#334155", "#92400e"];

const NERVOUS_ZONE = 0.30;
const WARN_ZONE = 0.55;
const DANGER_ZONE = 0.78;
const SPEAK_EXTRA_SEC = 2.0;
const FREEZE_BONUS_SEC = 3;
const SPOKEN_GAP_MS = 130;
const MIC_RESUME_AFTER_TTS_MS = 450;
const STREAK_KEY = "sentence-tetris:streak";

// 토끼 항해 인트로 & 다리 업그레이드 타이밍 (ms)
const SAIL_DRIFT_MS = 2600;
const SAIL_RELIEVED_MS = 1400;
const SAIL_WORRY_MS = 1750;
const SAIL_UPGRADE_FLY_MS = 920;
const SAIL_UPGRADE_DOCK_MS = 1360;
const SAIL_UPGRADE_HOLD_MS = 1720;

// 토끼 항해 이미지 (.png 기준, 누락 시 기존 대체 이미지로 자동 폴백)
const SAIL_SPRITE_CANDIDATES = {
  raftEmpty: ["/raft-empty.png"],
  raftDriftFallback: ["/raft-empty.png", "/rabbit-raft.png"],
  panic: ["/rabbit-panic.png", "/rabbit-oops.png", "/rabbit-think.png"],
  relieved: ["/rabbit-relieved.png", "/rabbit-idle.png"],
  worry: ["/rabbit-worry.png", "/rabbit-think.png", "/rabbit-idle.png"],
  cheer: ["/rabbit-cheer.png", "/rabbit-idle.png"],
  correct: ["/rabbit-correct.png", "/rabbit-cheer.png", "/rabbit-idle.png"],
  oops: ["/rabbit-oops.png", "/rabbit-think.png", "/rabbit-idle.png"],
  star: ["/rabbit-star.png", "/rabbit-cheer.png", "/rabbit-idle.png"],
  walk: ["/rabbit-walk.png", "/rabbit-idle.png"],
} as const;

// 우선순위대로 미리 불러와 디코딩까지 끝낼 토끼 항해 이미지 목록
const SAIL_PRELOAD_URLS = [
  "/sail-bg.png",
  "/bridge-start-ramp.png",
  "/bridge-end-pier.png",
  "/bridge-post-lantern.png",
  "/bridge-foundation-place.png",
  "/bridge-deck-speak.png",
  "/bridge-complete-hint.png",
  "/bridge-damaged-gap.png",
  "/raft-empty.png",
  "/rabbit-panic.png",
  "/rabbit-relieved.png",
  "/rabbit-worry.png",
  "/rabbit-cheer.png",
  "/rabbit-correct.png",
  "/rabbit-oops.png",
  "/rabbit-walk.png",
  "/rabbit-star.png",
  "/rabbit-think.png",
  "/rabbit-idle.png",
  "/prop-star.png",
  "/prop-anchor-post.png",
  "/prop-barrel.png",
  "/prop-buoy.png",
  "/water-splash.png",
  "/plank-short.png",
  "/plank-medium.png",
  "/plank-medium-2.png",
  "/plank-long.png",
  "/icon-mic.png",
  "/icon-tap-hand.png",
  "/sail-arrival.png",
] as const;

// 한 번 디코딩한 이미지를 유지해 재시작·표정 전환 시 깜빡임 방지
const sailImageCache = new Map<string, HTMLImageElement>();

// 토끼 항해 판자 줄 수(1단/2단/3단)별 자동 위치·크기 설정
// pb를 pt보다 넉넉하게 둬서 나무 판자 입체 턱 위 정중앙에 글씨가 놓이게 조정
const SAIL_ROW_LAYOUT = {
  1: {
    top: "31%",
    wrapClass: "gap-x-2.5 gap-y-2.5 px-2.5",
    tileClass: "min-h-14 px-5 pt-1.5 pb-4 text-[17px]",
  },
  2: {
    top: "26%",
    wrapClass: "gap-x-2 gap-y-2 px-2",
    tileClass: "min-h-12 px-4 pt-1 pb-3.5 text-[15px]",
  },
  3: {
    top: "22%",
    wrapClass: "gap-x-1.5 gap-y-1.5 px-1.5",
    tileClass: "min-h-10 px-3 pt-1 pb-3 text-[13px]",
  },
} as const;

// 토끼 항해 파도: 시간이 지날수록 점점 진해지되(불투명도 0.16→0.42 / 0.28→0.58),
// 끝까지 뒤 배경과 다리가 비쳐 보이도록 반투명 상태 유지
const SAIL_WAVE_PALETTES = [
  {
    foam: "rgba(224,242,254,0.80)",
    crest: "rgba(15,58,138,0.34)",
    body: "linear-gradient(180deg, rgba(15,58,138,0.16) 0%, rgba(10,34,92,0.28) 100%)",
    glow: "0 -3px 10px rgba(12,42,110,0.20)",
    animDur: "1.6s",
  },
  {
    foam: "rgba(240,249,255,0.86)",
    crest: "rgba(12,42,110,0.42)",
    body: "linear-gradient(180deg, rgba(12,42,110,0.24) 0%, rgba(7,24,72,0.38) 100%)",
    glow: "0 -4px 12px rgba(10,28,82,0.26)",
    animDur: "1.15s",
  },
  {
    foam: "rgba(255,255,255,0.92)",
    crest: "rgba(10,26,84,0.52)",
    body: "linear-gradient(180deg, rgba(10,26,84,0.32) 0%, rgba(5,14,52,0.48) 100%)",
    glow: "0 -5px 14px rgba(6,18,64,0.32)",
    animDur: "0.85s",
  },
  {
    foam: "rgba(255,255,255,0.96)",
    crest: "rgba(6,15,58,0.62)",
    body: "linear-gradient(180deg, rgba(6,15,58,0.42) 0%, rgba(2,6,28,0.58) 100%)",
    glow: "0 -6px 16px rgba(2,8,36,0.38)",
    animDur: "0.55s",
  },
] as const;

const slotOfTile = (tileId: string) => Number(tileId.slice(tileId.lastIndexOf("-") + 1));

function getSailBridgeSegWidth(goal: number): number {
  const segCount = Math.max(1, goal);
  return Math.min(24, Math.max(15, 92 / segCount + 2.2));
}

function getSailBridgeSegPos(i: number, goal: number) {
  const segCount = Math.max(1, goal);
  const startLeft = 14;
  const endLeft = 69;
  const startBottom = 3;
  const endBottom = 29;
  const t = segCount === 1 ? 0.5 : i / (segCount - 1);
  return {
    leftPct: startLeft + t * (endLeft - startLeft),
    bottomPct: startBottom + t * (endBottom - startBottom),
  };
}

// ---------- 토끼 항해 전용 합성 효과음 (별도 MP3 없이 바로 작동) ----------
let sailAudioCtx: AudioContext | null = null;

function getSailAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!sailAudioCtx || sailAudioCtx.state === "closed") {
      sailAudioCtx = new AudioCtor();
    }
    if (sailAudioCtx.state === "suspended") {
      void sailAudioCtx.resume().catch(() => {});
    }
    return sailAudioCtx;
  } catch {
    return null;
  }
}

function playSailNote(
  ctx: AudioContext,
  freq: number,
  when: number,
  dur: number,
  gainPeak: number,
  type: OscillatorType = "triangle",
  freqEnd?: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), when + dur);
  }
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(gainPeak, when + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

function playSailWoodKnock(
  ctx: AudioContext,
  when: number,
  filterFreq: number,
  pitchFrom: number,
  gainPeak: number,
) {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * 0.045));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(filterFreq, when);
  filter.Q.setValueAtTime(2.2, when);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(gainPeak * 0.55, when);
  nGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.055);
  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(when);
  noise.stop(when + 0.06);

  playSailNote(ctx, pitchFrom, when, 0.085, gainPeak, "triangle", pitchFrom * 0.48);
}

function playSailBridgeUpgradeSfx(st: Stage) {
  const ctx = getSailAudioCtx();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + 0.01;
    if (st === "place") {
      // 1단계 기초: 뚝! 딱! + 밝은 도-미
      playSailWoodKnock(ctx, t, 680, 210, 0.22);
      playSailWoodKnock(ctx, t + 0.09, 860, 260, 0.19);
      playSailNote(ctx, 523.25, t + 0.16, 0.20, 0.14, "triangle");
      playSailNote(ctx, 659.25, t + 0.25, 0.26, 0.16, "triangle");
    } else if (st === "speak") {
      // 2단계 보강: 단단한 찰칵 체결 + 상승 3화음
      playSailWoodKnock(ctx, t, 980, 240, 0.20);
      playSailWoodKnock(ctx, t + 0.08, 1280, 320, 0.20);
      playSailNote(ctx, 587.33, t + 0.15, 0.18, 0.14, "triangle");
      playSailNote(ctx, 739.99, t + 0.23, 0.18, 0.15, "triangle");
      playSailNote(ctx, 880.0, t + 0.31, 0.30, 0.17, "sine");
    } else {
      // 3단계 완공: 경쾌한 팡파르 + 반짝 벨
      playSailWoodKnock(ctx, t, 1100, 280, 0.16);
      playSailNote(ctx, 523.25, t + 0.06, 0.18, 0.15, "triangle");
      playSailNote(ctx, 659.25, t + 0.14, 0.18, 0.15, "triangle");
      playSailNote(ctx, 783.99, t + 0.22, 0.20, 0.16, "triangle");
      playSailNote(ctx, 1046.5, t + 0.31, 0.42, 0.18, "triangle");
      playSailNote(ctx, 1318.5, t + 0.39, 0.34, 0.10, "sine");
      playSailNote(ctx, 1568.0, t + 0.46, 0.38, 0.09, "sine");
    }
  } catch {
    // 오디오 오류가 나도 게임 진행에는 영향 없음
  }
}

function playSailBridgeDockSfx(st: Stage) {
  const ctx = getSailAudioCtx();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + 0.01;
    if (st === "place") {
      playSailWoodKnock(ctx, t, 520, 155, 0.18);
    } else if (st === "speak") {
      playSailWoodKnock(ctx, t, 760, 190, 0.17);
      playSailNote(ctx, 783.99, t + 0.04, 0.16, 0.08, "sine");
    } else {
      playSailWoodKnock(ctx, t, 900, 220, 0.16);
      playSailNote(ctx, 1046.5, t + 0.03, 0.18, 0.09, "sine");
      playSailNote(ctx, 1318.5, t + 0.09, 0.24, 0.08, "sine");
    }
  } catch {
    // 오디오 오류가 나도 게임 진행에는 영향 없음
  }
}

function recordDailyStreak(): number {
  try {
    const today = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() + 9 * 60 * 60 * 1000 - 86_400_000)
      .toISOString()
      .slice(0, 10);
    const raw = localStorage.getItem(STREAK_KEY);
    const prev = raw ? (JSON.parse(raw) as { date?: string; count?: number }) : {};
    if (prev.date === today) return prev.count ?? 1;
    const nextCount = prev.date === yesterday ? (prev.count ?? 0) + 1 : 1;
    localStorage.setItem(STREAK_KEY, JSON.stringify({ date: today, count: nextCount }));
    return nextCount;
  } catch {
    return 1;
  }
}

export function CarrieAvatar({
  size = "sm",
  src = "/carrie.png",
  className,
}: {
  size?: "sm" | "md" | "lg";
  src?: string;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const dim = size === "lg" ? "size-16 text-2xl" : size === "md" ? "size-12 text-lg" : "size-8 text-xs";

  if (broken) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400 font-display font-extrabold text-white shadow-sm",
          dim,
          className,
        )}
      >
        C
      </span>
    );
  }

  return (
    <img
      src={src}
      alt="Carrie"
      onError={() => setBroken(true)}
      className={cn(
        "shrink-0 rounded-full border-2 border-white bg-indigo-100 object-cover shadow-sm",
        dim,
        className,
      )}
    />
  );
}

/** 파일 로딩 실패 시 다음 확장자·대체 이미지로 넘어가는 안정화 이미지 컴포넌트 */
function SailFallbackImg({
  candidates,
  alt,
  className,
  style,
  onResolveSrc,
  hideOnAllFail = false,
  fallbackEmoji,
}: {
  candidates: readonly string[];
  alt: string;
  className?: string;
  style?: CSSProperties;
  onResolveSrc?: (src: string | null) => void;
  hideOnAllFail?: boolean;
  fallbackEmoji?: string;
}) {
  const [idx, setIdx] = useState(0);
  const currentSrc = idx < candidates.length ? (candidates[idx] ?? null) : null;

  if (!currentSrc) {
    if (hideOnAllFail) return null;
    return (
      <span
        aria-label={alt}
        className={cn("inline-flex items-center justify-center text-4xl drop-shadow-sm", className)}
        style={style}
      >
        {fallbackEmoji ?? "🐰"}
      </span>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      style={style}
      onLoad={() => onResolveSrc?.(currentSrc)}
      onError={() => {
        const next = idx + 1;
        setIdx(next);
        if (next >= candidates.length) onResolveSrc?.(null);
      }}
    />
  );
}

/** 나머지 테마용 하단 공격 연출 */
function AttackVisual({
  theme,
  mood = 0,
  danger,
  hit,
}: {
  theme: GameTheme;
  mood?: StageMood;
  danger: boolean;
  hit: boolean;
}) {
  if (theme === "sail") {
    const level = Math.min(3, Math.max(0, hit ? 3 : mood)) as 0 | 1 | 2 | 3;
    const wavePalette = SAIL_WAVE_PALETTES[level];

    return (
      <div className="relative flex h-full w-full flex-col overflow-visible">
        <img
          src="/prop-barrel.png"
          alt=""
          className="animate-wave-slide pointer-events-none absolute -top-5 left-3 z-10 h-6 w-6 object-contain opacity-90"
        />
        <img
          src="/prop-buoy.png"
          alt=""
          className="animate-wave-slide pointer-events-none absolute -top-6 right-3 z-10 h-6 w-6 object-contain opacity-95"
        />
        {hit ? (
          <img
            src="/water-splash.png"
            alt=""
            className="pointer-events-none absolute -top-14 left-1/2 z-20 h-16 w-auto -translate-x-1/2 object-contain drop-shadow-sm"
          />
        ) : null}
        <svg
          viewBox="0 0 400 24"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -top-4 block h-5 w-full shrink-0"
          style={{ animation: `wave-slide ${wavePalette.animDur} ease-in-out infinite` }}
          aria-hidden="true"
        >
          <path
            d="M0,10 Q25,1 50,10 T100,10 T150,10 T200,10 T250,10 T300,10 T350,10 T400,10 L400,24 L0,24 Z"
            fill={wavePalette.foam}
          />
          <path
            d="M0,14 Q25,6 50,14 T100,14 T150,14 T200,14 T250,14 T300,14 T350,14 T400,14 L400,24 L0,24 Z"
            fill={wavePalette.crest}
          />
        </svg>
        <div
          className="h-full w-full transition-colors duration-300"
          style={{
            background: wavePalette.body,
            boxShadow: wavePalette.glow,
          }}
        />
      </div>
    );
  }

  if (theme === "cat") {
    return (
      <div className="relative h-full w-full overflow-visible">
        <div className={cn("pointer-events-none absolute inset-x-0 -top-12 z-20 flex items-end justify-center gap-3", (danger || hit) && "animate-danger-jiggle")}>
          <span className="text-3xl drop-shadow-sm">🐾</span>
          <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-black text-pink-800 shadow-xs">
            {hit ? "야옹! 잡았다!" : "살금살금~"}
          </span>
          <span className="text-4xl drop-shadow-sm">🐱</span>
        </div>
        <svg viewBox="0 0 400 22" preserveAspectRatio="none" className="block h-5 w-full shrink-0" aria-hidden="true">
          <path d="M0,14 Q25,2 50,14 T100,14 T150,14 T200,14 T250,14 T300,14 T350,14 T400,14 L400,22 L0,22 Z" fill={danger || hit ? "#fb7185" : "#fda4af"} />
        </svg>
        <div
          className="h-full w-full"
          style={{
            background: danger || hit
              ? "linear-gradient(180deg, #fb7185 0%, #e11d48 100%)"
              : "linear-gradient(180deg, #fda4af 0%, #fb7185 100%)",
          }}
        />
      </div>
    );
  }

  if (theme === "parkour") {
    return (
      <div className="relative h-full w-full overflow-visible">
        <div className="pointer-events-none absolute inset-x-0 -top-9 z-20 flex items-center justify-between px-4">
          <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-black text-white shadow-sm">
            {hit ? "BLOCKED! ⚡" : "RUN & JUMP →"}
          </span>
          <span className="text-2xl">🏃</span>
        </div>
        <div className="h-2.5 w-full" style={{ background: "repeating-linear-gradient(-45deg, #fb923c 0 12px, #ea580c 12px 24px)" }} />
        <div
          className="h-full w-full"
          style={{
            background: danger || hit
              ? "linear-gradient(180deg, rgba(234,88,12,0.88) 0%, rgba(124,45,18,0.95) 100%)"
              : "linear-gradient(180deg, rgba(251,146,60,0.8) 0%, rgba(194,65,12,0.9) 100%)",
          }}
        />
      </div>
    );
  }

  if (theme === "hacker") {
    return (
      <div className="relative h-full w-full overflow-visible">
        <div className="h-1.5 w-full" style={{ background: "linear-gradient(90deg,#10b981,#6ee7b7,#10b981)", boxShadow: danger || hit ? "0 0 18px 5px rgba(16,185,129,0.9)" : "0 0 10px 2px rgba(52,211,153,0.7)" }} />
        <div className="flex h-6 w-full items-center justify-center bg-black/85 font-mono text-[10px] font-bold tracking-widest text-emerald-400">
          {hit ? ">> ACCESS DENIED / BREACH" : ">> 0101 FIREWALL SCANNING..."}
        </div>
        <div
          className="h-full w-full"
          style={{
            backgroundImage: "linear-gradient(rgba(16,185,129,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.18) 1px, transparent 1px)",
            backgroundSize: "14px 14px",
            backgroundColor: danger || hit ? "rgba(6,78,59,0.88)" : "rgba(6,95,70,0.68)",
          }}
        />
      </div>
    );
  }

  if (theme === "boss") {
    return (
      <div className="relative h-full w-full overflow-visible">
        <div className={cn("pointer-events-none absolute inset-x-0 -top-11 z-20 flex items-center justify-center gap-2", (danger || hit) && "animate-danger-jiggle")}>
          <span className="text-3xl drop-shadow-md">🐉</span>
          <span className="rounded-full border border-fuchsia-300/60 bg-purple-950/90 px-2.5 py-0.5 text-[10px] font-black text-fuchsia-200">
            {hit ? "CRITICAL HIT!" : "BOSS WAVE"}
          </span>
        </div>
        <div className="h-2 w-full" style={{ background: "linear-gradient(90deg,#a855f7,#f43f5e,#f59e0b,#f43f5e,#a855f7)", boxShadow: danger || hit ? "0 0 18px 4px rgba(244,63,94,0.8)" : "0 0 10px 2px rgba(168,85,247,0.6)" }} />
        <div
          className="h-full w-full"
          style={{
            background: danger || hit
              ? "linear-gradient(180deg, rgba(190,18,60,0.9) 0%, rgba(59,7,100,0.96) 100%)"
              : "linear-gradient(180deg, rgba(126,34,206,0.82) 0%, rgba(59,7,100,0.94) 100%)",
          }}
        />
      </div>
    );
  }

  if (theme === "rocket") {
    return (
      <div className="relative h-full w-full overflow-visible">
        <div className="pointer-events-none absolute inset-x-0 -top-11 z-20 flex items-center justify-center gap-2">
          <span className="rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[10px] font-black text-slate-950 shadow-sm">
            {hit ? "LIFTOFF! 🚀" : "T-MINUS COUNTDOWN"}
          </span>
        </div>
        <div className="h-2.5 w-full" style={{ background: "linear-gradient(90deg, #f97316, #fde047, #38bdf8, #fde047, #f97316)", boxShadow: danger || hit ? "0 0 18px 5px rgba(251,146,60,0.9)" : "0 0 10px 2px rgba(253,224,71,0.65)" }} />
        <div
          className="h-full w-full"
          style={{
            background: danger || hit
              ? "linear-gradient(180deg, rgba(234,88,12,0.88) 0%, rgba(15,23,42,0.96) 100%)"
              : "linear-gradient(180deg, rgba(249,115,22,0.58) 0%, rgba(30,41,59,0.92) 100%)",
          }}
        />
      </div>
    );
  }

  if (theme === "elevator") {
    return (
      <div className="relative h-full w-full overflow-visible">
        <div className="flex h-6 w-full items-center justify-between border-y border-teal-300/70 bg-slate-800 px-3 text-[10px] font-bold text-teal-200">
          <span>▲</span>
          <span>{hit ? "DOOR CLOSING" : "ELEVATOR PITCH"}</span>
          <span>▲</span>
        </div>
        <div
          className="h-full w-full"
          style={{
            backgroundImage: "linear-gradient(90deg, rgba(203,213,225,0.28) 50%, rgba(148,163,184,0.28) 50%)",
            backgroundColor: danger || hit ? "rgba(15,118,110,0.85)" : "rgba(51,65,85,0.75)",
          }}
        />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <svg viewBox="0 0 400 22" preserveAspectRatio="none" className="block h-5 w-full shrink-0" aria-hidden="true">
        <path d="M0,12 Q50,2 100,12 T200,12 T300,12 T400,12 L400,22 L0,22 Z" fill={danger ? "rgba(244,63,94,0.42)" : "rgba(99,102,241,0.34)"} />
        <path d="M0,12 Q50,2 100,12 T200,12 T300,12 T400,12" fill="none" stroke={danger ? "#f43f5e" : "#6366f1"} strokeWidth="2.5" />
      </svg>
      <div
        className="h-full w-full transition-colors duration-200"
        style={{
          background: danger
            ? "linear-gradient(180deg, rgba(244,63,94,0.32) 0%, rgba(251,113,133,0.14) 100%)"
            : "linear-gradient(180deg, rgba(99,102,241,0.24) 0%, rgba(56,189,248,0.12) 100%)",
        }}
      />
    </div>
  );
}

function getStageBgStyle(theme: GameTheme) {
  switch (theme) {
    case "shark":
      return { background: "linear-gradient(180deg, #e0f2fe 0%, #bae6fd 58%, #7dd3fc 100%)" };
    case "gas":
      return { background: "linear-gradient(180deg, #fefce8 0%, #f7fee7 62%, #ecfccb 100%)" };
    case "dino":
      return { background: "linear-gradient(180deg, #fef9c3 0%, #fef3c7 55%, #fde68a 100%)" };
    case "cat":
      return { background: "linear-gradient(180deg, #fff1f2 0%, #ffe4e6 58%, #fecdd3 100%)" };
    case "sail":
      // 바다 배경 <img>가 뜨는 잠깐 사이에도 빈 화면이 안 보이게 바다색 그라데이션을 먼저 깔아둠
      return {
        backgroundColor: "#0ea5e9",
        backgroundImage: "linear-gradient(180deg, #7dd3fc 0%, #38bdf8 48%, #0284c7 100%)",
      };
    case "escape":
      return {
        backgroundImage:
          "linear-gradient(rgba(99,102,241,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.14) 1px, transparent 1px), linear-gradient(180deg, #090d1e 0%, #1e1b4b 65%, #312e81 100%)",
        backgroundSize: "24px 24px, 24px 24px, 100% 100%",
      };
    case "parkour":
      return { background: "linear-gradient(180deg, #ffedd5 0%, #fed7aa 58%, #fdba74 100%)" };
    case "hacker":
      return {
        backgroundImage:
          "linear-gradient(rgba(16,185,129,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.14) 1px, transparent 1px), linear-gradient(180deg, #020617 0%, #064e3b 100%)",
        backgroundSize: "20px 20px, 20px 20px, 100% 100%",
      };
    case "boss":
      return { background: "linear-gradient(180deg, #1e1b4b 0%, #3b0764 55%, #581c87 100%)" };
    case "coffee":
      return { background: "linear-gradient(180deg, #fffbeb 0%, #fef3c7 58%, #fde68a 100%)" };
    case "rocket":
      return {
        backgroundImage:
          "radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px), linear-gradient(180deg, #020617 0%, #0f172a 60%, #1e293b 100%)",
        backgroundSize: "34px 34px, 100% 100%",
      };
    case "elevator":
      return { background: "linear-gradient(180deg, #f8fafc 0%, #e2e8f0 60%, #cbd5e1 100%)" };
    default:
      return {
        background:
          "radial-gradient(circle at 12% 18%, rgba(165,180,252,0.42), transparent 45%), radial-gradient(circle at 88% 24%, rgba(103,232,249,0.34), transparent 44%), linear-gradient(160deg, #eef2ff 0%, #faf5ff 48%, #ecfeff 100%)",
      };
  }
}

/** 단어 길이에 맞춰 판자 이미지 자동 선택 */
function getPlankSrc(text: string, index: number): string {
  const len = text.trim().length;
  if (len <= 5) return "/plank-short.png";
  if (len <= 11) return index % 2 === 0 ? "/plank-medium.png" : "/plank-medium-2.png";
  return "/plank-long.png";
}

/** 토끼 항해(sail) 전용: 매 판 리셋되는 표류 뗏목 인트로 → 선착장 안도 → 걱정 대기 → 맞출 때마다 방방 뛰기 → 성공 시 중앙 "뿅!" 팝업 후 다리 자리로 날아가 합체 → 완공 시 일괄 달리기·착지 환호 */
function SailBridgeTrack({
  stage,
  phase,
  cleared,
  goal,
  stageMood,
  voice,
  slotFilledCount,
  slotTotal,
  clearedItems,
  sailIntroStep,
  sailRunKey,
  sailDamagedFlash,
  sailHappyFlash,
  sailHappyTick,
  sailArrived,
  sailUpgrade,
  onReplay,
}: {
  stage: Stage;
  phase: Phase;
  cleared: number;
  goal: number;
  stageMood: StageMood;
  voice: boolean;
  slotFilledCount: number;
  slotTotal: number;
  clearedItems: ClearedItem[];
  sailIntroStep: SailIntroStep;
  sailRunKey: number;
  sailDamagedFlash: boolean;
  sailHappyFlash: boolean;
  sailHappyTick: number;
  sailArrived: boolean;
  sailUpgrade: SailUpgradeData | null;
  onReplay: (text: string, idx: number) => void;
}) {
  const [driftRaftSrc, setDriftRaftSrc] = useState<string | null>(null);
  const raftAlreadyHasRabbit = driftRaftSrc === "/rabbit-raft.png";

  useEffect(() => {
    setDriftRaftSrc(null);
  }, [sailRunKey]);

  const clearing = phase === "clearing";
  const landing = phase === "landing";
  const arriving = phase === "arriving";
  const isFinalClearing = clearing && stage === "hint" && cleared + 1 >= goal;
  const showNewBridgeOnTrack =
    clearing && (!sailUpgrade || sailUpgrade.phase === "dock");

  const isHurt = landing || sailDamagedFlash;
  const isHappy = !isHurt && (clearing || sailHappyFlash);
  const isDrifting = sailIntroStep === "drift" && phase === "playing";
  const isRelieved = sailIntroStep === "relieved" && !isHurt && !isHappy && !arriving;
  const isWorryIntro = sailIntroStep === "worry" && !isHurt && !isHappy && !arriving;

  // 선착장 위 토끼 표정 (6개 <img>를 모두 마운트해 두고 opacity만 전환해 깜빡임·사라짐 방지)
  const dockMood: DockMood =
    phase === "clear" || isFinalClearing
      ? "star"
      : isHurt
        ? "oops"
        : clearing && stage === "hint"
          ? "cheer"
          : clearing
            ? "correct"
            : sailHappyFlash
              ? sailHappyTick % 2 === 0
                ? "cheer"
                : "correct"
              : isRelieved
                ? "relieved"
                : "worry";

  const stageSteps: { id: Stage; label: string }[] = [
    { id: "place", label: "기초" },
    { id: "speak", label: "보강" },
    { id: "hint", label: "완공" },
  ];

  const segCount = Math.max(1, goal);
  const currentIdx = Math.min(cleared, segCount - 1);
  const segWidthPct = getSailBridgeSegWidth(segCount);
  const currentStageIndex = STAGES.indexOf(stage);
  const upgradePopScale = sailUpgrade
    ? Math.min(2.2, Math.max(1.7, 45 / sailUpgrade.segWidthPct))
    : 2.0;

  return (
    <div className="pointer-events-none absolute inset-0 z-[25]">
      {/* 하늘 상단 HUD (업그레이드 팝업 중 잠시 숨겨 글씨 겹침 방지) */}
      <div
        className={cn(
          "absolute inset-x-2 top-1.5 z-40 flex flex-col items-center gap-1 transition-opacity duration-150",
          sailUpgrade && sailUpgrade.phase !== "dock" && "opacity-0",
        )}
      >
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/75 bg-sky-950/55 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm backdrop-blur-xs">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <img src="/prop-star.png" alt="" className="size-3.5 object-contain" />
            다리 {arriving || cleared >= goal ? `${goal}/${goal} 완공!` : `${cleared}/${goal} 완공`}
          </span>
          <span className="h-3 w-px bg-white/35" />
          <div className="flex items-center gap-1">
            {stageSteps.map((s, idx) => {
              const isDone =
                arriving ||
                cleared >= goal ||
                currentStageIndex > idx ||
                (currentStageIndex === idx && clearing);
              const isActive = !arriving && cleared < goal && currentStageIndex === idx && !clearing;
              return (
                <span key={s.id} className="inline-flex items-center gap-0.5">
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 leading-none transition-colors",
                      isDone
                        ? "bg-emerald-400/95 text-emerald-950"
                        : isActive
                          ? "bg-amber-400 text-amber-950"
                          : "bg-white/20 text-white/75",
                    )}
                  >
                    {isDone ? "✓" : idx + 1} {s.label}
                  </span>
                  {idx < 2 ? <span className="text-[9px] text-white/60">›</span> : null}
                </span>
              );
            })}
          </div>
        </div>

        {phase === "playing" ? (
          <div className="inline-flex items-center gap-1 rounded-full border border-amber-300/90 bg-white/92 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-950 shadow-xs">
            <img
              src={voice ? "/icon-mic.png" : "/icon-tap-hand.png"}
              alt=""
              className="size-3.5 object-contain"
            />
            <span>
              {isDrifting
                ? "살려주세요! 뗏목이 선착장으로 표류 중…"
                : isRelieved
                  ? "휴~ 무사히 선착장에 올라탔어요!"
                  : isHurt
                    ? "앗! 다리에 금이 갔어요! 다시 맞춰 봐요!"
                    : voice
                      ? stage === "speak"
                        ? "성공하면 튼튼한 데크로 보강돼요!"
                        : "성공하면 랜턴 다리가 완공돼요!"
                      : "조립 성공 시 다리 기초가 놓여요!"}
            </span>
          </div>
        ) : null}
      </div>

      {/* 선착장 옆에 정박된 빈 뗏목 */}
      {!isDrifting ? (
        <div
          className="pointer-events-none absolute z-[10] w-[16%] max-w-[66px]"
          style={{ left: "6%", bottom: "14%", transform: "translateX(-50%)" }}
        >
          <SailFallbackImg
            candidates={SAIL_SPRITE_CANDIDATES.raftEmpty}
            alt="선착장 옆에 묶인 빈 뗏목"
            className="sail-raft-bob w-full object-contain drop-shadow-sm"
            hideOnAllFail
          />
        </div>
      ) : null}

      {/* 왼쪽 출발 선착장 */}
      <div
        className="absolute z-[12] w-[20%] max-w-[90px]"
        style={{ left: "-2%", bottom: "-2%" }}
      >
        <img
          src="/prop-anchor-post.png"
          alt=""
          className="absolute -top-3 left-2 z-10 h-5 w-5 object-contain"
        />
        <img
          src="/bridge-start-ramp.png"
          alt="출발 램프"
          className="w-full object-contain drop-shadow-sm"
          style={{ transform: "scaleX(-1) rotate(-12deg)" }}
        />
      </div>

      {/* 오른쪽 섬 도착 부두 */}
      <div
        className="absolute z-[2] w-[24%] max-w-[104px]"
        style={{ right: "-2%", bottom: "31%" }}
      >
        <img
          src="/bridge-post-lantern.png"
          alt=""
          className="absolute -top-6 right-2 z-10 h-8 w-auto object-contain drop-shadow-xs"
        />
        <img
          src="/bridge-end-pier.png"
          alt="섬 도착 부두"
          className="w-full object-contain drop-shadow-sm"
          style={{ transform: "scaleX(-1) rotate(-8deg)" }}
        />
      </div>

      {/* 직선 사선으로 섬까지 이어지는 다리 N칸 */}
      {Array.from({ length: segCount }, (_, i) => {
        const isBuilt = i < cleared || arriving;
        const isCurrent = !arriving && i === currentIdx && cleared < goal;
        const earned = clearedItems[i];
        const { leftPct, bottomPct } = getSailBridgeSegPos(i, segCount);
        const isJustDocked =
          isCurrent && sailUpgrade?.phase === "dock" && sailUpgrade.segIndex === i;

        let bridgeImg: string | null = null;
        if (isBuilt) {
          bridgeImg = "/bridge-complete-hint.png";
        } else if (isCurrent) {
          if (isHurt) {
            bridgeImg = "/bridge-damaged-gap.png";
          } else if (stage === "place") {
            bridgeImg = showNewBridgeOnTrack ? "/bridge-foundation-place.png" : null;
          } else if (stage === "speak") {
            bridgeImg = showNewBridgeOnTrack
              ? "/bridge-deck-speak.png"
              : "/bridge-foundation-place.png";
          } else {
            bridgeImg = showNewBridgeOnTrack
              ? "/bridge-complete-hint.png"
              : "/bridge-deck-speak.png";
          }
        }

        const segKey = isBuilt
          ? `built-${i}`
          : isCurrent
            ? `cur-${i}-${stage}-${bridgeImg ?? "empty"}-${showNewBridgeOnTrack}-${isHurt}`
            : `plan-${i}`;

        const badgeText = isHurt
          ? "파손!"
          : stage === "place"
            ? showNewBridgeOnTrack
              ? "기초 ✓"
              : `1/3 (${slotFilledCount}/${slotTotal})`
            : stage === "speak"
              ? showNewBridgeOnTrack
                ? "보강 ✓"
                : "2/3"
              : showNewBridgeOnTrack
                ? "완공 ✓"
                : "3/3";

        return (
          <div
            key={segKey}
            style={{
              left: `${leftPct}%`,
              bottom: `${bottomPct}%`,
              width: `${segWidthPct}%`,
              transform: "translateX(-50%)",
              zIndex: isJustDocked ? 28 : 3 + (segCount - i),
            }}
            className={cn(
              "absolute flex flex-col items-center justify-end",
              bridgeImg && !isHurt && !isJustDocked && "sail-plank-drop",
            )}
          >
            {/* 합체 순간 황금 고리 & 별 튀김 */}
            {isJustDocked && sailUpgrade ? (
              <>
                <span
                  aria-hidden="true"
                  className="sail-dock-ring pointer-events-none absolute top-1/2 left-1/2 z-0 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-amber-300 bg-amber-200/30"
                />
                <img
                  src="/prop-star.png"
                  alt=""
                  className="sail-dock-sparkle-l pointer-events-none absolute -top-2 left-1/4 z-30 h-5 w-5 object-contain"
                />
                <img
                  src="/prop-star.png"
                  alt=""
                  className="sail-dock-sparkle-r pointer-events-none absolute -top-2 right-1/4 z-30 h-5 w-5 object-contain"
                />
                <span className="sail-pop-cheer pointer-events-none absolute -top-5 z-40 whitespace-nowrap rounded-full border-2 border-amber-400 bg-white/95 px-2 py-0.5 text-[10px] font-black text-amber-950 shadow-md">
                  {sailUpgrade.stepNum === 1
                    ? "기초 UP!"
                    : sailUpgrade.stepNum === 2
                      ? "보강 UP!"
                      : "완공! ✨"}
                </span>
              </>
            ) : null}

            {isBuilt && earned ? (
              <button
                type="button"
                title={`완성 다리 #${i + 1}: ${earned.text}`}
                onClick={() => onReplay(earned.text, i)}
                className="pointer-events-auto relative w-full transition-transform hover:scale-105 active:scale-95"
              >
                <img
                  src={bridgeImg ?? "/bridge-complete-hint.png"}
                  alt={`완성 다리 ${i + 1}`}
                  className="w-full object-contain drop-shadow-sm"
                  style={{ transform: "rotate(11deg)" }}
                />
                <img
                  src="/prop-star.png"
                  alt=""
                  className="absolute -top-2 right-1 h-4 w-4 object-contain drop-shadow-xs"
                />
              </button>
            ) : bridgeImg ? (
              <img
                src={bridgeImg}
                alt={isHurt ? "파손된 다리 구간" : `건설 중인 다리 ${i + 1}`}
                className={cn(
                  "relative z-10 w-full object-contain drop-shadow-sm transition-all duration-300",
                  isHurt && "animate-shake",
                  isJustDocked && "sail-dock-land brightness-125 drop-shadow-[0_0_14px_rgba(251,191,36,0.95)]",
                  !isJustDocked && isCurrent && clearing && "brightness-110",
                )}
                style={isJustDocked ? undefined : { transform: "rotate(11deg)" }}
              />
            ) : (
              <div
                aria-hidden="true"
                className={cn(
                  "mb-1 flex h-6 w-[88%] items-center justify-center rounded-md border-2 border-dashed text-[10px] font-black",
                  isCurrent
                    ? "border-amber-200 bg-sky-900/20 text-amber-100 shadow-inner"
                    : "border-white/45 bg-sky-100/15 text-white/65",
                )}
                style={{ transform: "rotate(-11deg)" }}
              >
                {i + 1}
              </div>
            )}

            {isCurrent && isHurt ? (
              <img
                src="/water-splash.png"
                alt=""
                className="pointer-events-none absolute -top-4 left-1/2 h-9 w-auto -translate-x-1/2 object-contain opacity-95"
              />
            ) : null}

            {isCurrent && !isDrifting && !isRelieved ? (
              <span
                className={cn(
                  "pointer-events-none absolute -bottom-1 z-30 rounded-full border px-1.5 py-0 text-[9px] leading-tight font-black whitespace-nowrap shadow-xs",
                  isHurt
                    ? "border-rose-600 bg-rose-100 text-rose-900"
                    : stage === "place"
                      ? showNewBridgeOnTrack
                        ? "border-emerald-600 bg-emerald-100 text-emerald-950"
                        : "border-amber-600 bg-amber-100 text-amber-950"
                      : stage === "speak"
                        ? showNewBridgeOnTrack
                          ? "border-emerald-600 bg-emerald-100 text-emerald-950"
                          : "border-sky-600 bg-sky-100 text-sky-950"
                        : "border-emerald-600 bg-emerald-100 text-emerald-950",
                )}
              >
                {badgeText}
              </span>
            ) : null}
          </div>
        );
      })}

      {/* 토끼 레이어 */}
      {isDrifting ? (
        <div
          key={`drift-${sailRunKey}`}
          className="sail-raft-drift pointer-events-none absolute z-30 flex flex-col items-center"
          style={{
            left: "9%",
            bottom: "12%",
            transform: "translateX(-50%)",
            transformOrigin: "center bottom",
          }}
        >
          <div className="mb-0.5 whitespace-nowrap rounded-full border-2 border-rose-400 bg-white/95 px-2 py-0.5 text-[10px] font-black text-rose-700 shadow-md">
            살려주세요! 표류돼요! 😱
          </div>
          <div className="relative h-32 w-32 shrink-0">
            <SailFallbackImg
              candidates={SAIL_SPRITE_CANDIDATES.raftDriftFallback}
              alt="표류하는 나무 뗏목"
              className="h-full w-full object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.4)]"
              onResolveSrc={(src) => setDriftRaftSrc(src)}
            />
            {!raftAlreadyHasRabbit ? (
              <div
                className="pointer-events-none absolute z-10 flex h-[72%] w-[62%] items-end justify-center"
                style={{ left: "60%", bottom: "27%", transform: "translateX(-50%)" }}
              >
                <SailFallbackImg
                  candidates={SAIL_SPRITE_CANDIDATES.panic}
                  alt="살려달라고 소리치는 토끼"
                  className="sail-panic-shake h-full w-full object-contain object-bottom drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : arriving ? (
        <div
          className={cn(
            "pointer-events-none absolute z-30 flex flex-col items-center",
            sailArrived ? "sail-rabbit-hop" : "sail-rabbit-run",
          )}
          style={
            sailArrived
              ? {
                  left: "86%",
                  bottom: "42%",
                  transform: "translateX(-50%)",
                }
              : undefined
          }
        >
          {sailArrived ? (
            <>
              <div className="sail-pop-cheer mb-1 whitespace-nowrap rounded-full border-2 border-amber-400 bg-white/95 px-2.5 py-0.5 text-[11px] font-black text-amber-950 shadow-md">
                우와! 섬 도착! 🎉
              </div>
              <img
                src="/prop-star.png"
                alt=""
                className="absolute -top-1 -left-4 h-5 w-5 animate-ping object-contain"
              />
              <img
                src="/prop-star.png"
                alt=""
                className="absolute top-1 -right-4 h-5 w-5 animate-bounce object-contain"
              />
            </>
          ) : null}
          <div className="relative h-20 w-16">
            <SailFallbackImg
              candidates={SAIL_SPRITE_CANDIDATES.walk}
              alt={!sailArrived ? "다리를 달려가는 토끼" : ""}
              className={cn(
                "pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-[0_2px_6px_rgba(0,0,0,0.42)]",
                sailArrived ? "opacity-0" : "opacity-100",
              )}
            />
            <SailFallbackImg
              candidates={SAIL_SPRITE_CANDIDATES.star}
              alt={sailArrived ? "등대 섬 도착 토끼" : ""}
              className={cn(
                "pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-[0_2px_6px_rgba(0,0,0,0.42)]",
                sailArrived ? "opacity-100" : "opacity-0",
              )}
            />
          </div>
        </div>
      ) : (
        <div
          className="sail-hop-in pointer-events-none absolute z-30 flex flex-col items-center"
          style={{
            left: "10%",
            bottom: "6%",
            transform: "translateX(-50%)",
          }}
        >
          {isHappy ? (
            <>
              <div
                key={`bubble-${sailHappyTick}-${clearing}`}
                className="sail-pop-cheer mb-0.5 whitespace-nowrap rounded-full border border-amber-400 bg-white/95 px-2 py-0.5 text-[9px] font-black text-amber-950 shadow-sm"
              >
                {clearing ? (stage === "hint" ? "완공이다! ⭐" : "좋았어! 🎉") : "신난다! 🙌"}
              </div>
              <img
                src="/prop-star.png"
                alt=""
                className="absolute top-2 -right-3 z-30 h-4 w-4 animate-bounce object-contain drop-shadow-xs"
              />
            </>
          ) : isHurt ? (
            <div className="mb-0.5 whitespace-nowrap rounded-full border border-rose-400 bg-rose-50/95 px-1.5 py-0.5 text-[9px] font-black text-rose-800 shadow-sm">
              으악! 💦
            </div>
          ) : isRelieved ? (
            <div className="sail-pop-cheer mb-0.5 whitespace-nowrap rounded-full border border-emerald-400 bg-emerald-50/95 px-2 py-0.5 text-[9px] font-black text-emerald-900 shadow-sm">
              휴~ 살았다! 😮‍💨
            </div>
          ) : isWorryIntro ? (
            <div className="sail-pop-cheer mb-0.5 whitespace-nowrap rounded-full border border-sky-400 bg-white/95 px-2 py-0.5 text-[9px] font-black text-sky-950 shadow-sm">
              어? 다리가 없네… 😟
            </div>
          ) : voice && phase === "playing" ? (
            <div className="mb-0.5 inline-flex items-center gap-0.5 rounded-full border border-sky-300 bg-white/92 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-900 shadow-xs">
              <img src="/icon-mic.png" alt="" className="size-3 object-contain" />
            </div>
          ) : null}

          <div
            className={cn(
              "relative z-10 h-[5.5rem] w-[4.5rem] transition-transform duration-200",
              isHurt && "-rotate-6",
              !isHappy && !isHurt && !isRelieved && stageMood >= 2 && "animate-danger-jiggle",
              isHappy && (sailHappyTick % 2 === 0 ? "sail-rabbit-bounce-a" : "sail-rabbit-bounce-b"),
            )}
          >
            {(["worry", "relieved", "oops", "cheer", "correct", "star"] as const).map((moodKey) => (
              <SailFallbackImg
                key={moodKey}
                candidates={SAIL_SPRITE_CANDIDATES[moodKey]}
                alt={moodKey === dockMood ? "선착장 위 토끼" : ""}
                className={cn(
                  "pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-opacity duration-100",
                  moodKey === dockMood ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
          </div>
        </div>
      )}

      {/* 다리 업그레이드 중앙 "뿅!" 팝업 → 실제 다리 자리로 날아가 합체 */}
      {sailUpgrade && sailUpgrade.phase !== "dock" ? (
        <div key={sailUpgrade.key} className="pointer-events-none absolute inset-0 z-[45]">
          {/* 뒤 글씨가 안 비치게 배경을 충분히 어둡고 흐리게 처리 */}
          <div
            className={cn(
              "absolute inset-0 bg-sky-950/80 backdrop-blur-sm transition-opacity duration-300",
              sailUpgrade.phase === "pop" ? "opacity-100" : "opacity-0",
            )}
          />

          {/* 중앙 후광 & 별빛 */}
          <div
            className={cn(
              "absolute left-1/2 flex -translate-x-1/2 flex-col items-center transition-opacity duration-200",
              sailUpgrade.phase === "pop" ? "opacity-100" : "opacity-0",
            )}
            style={{ bottom: "14%" }}
          >
            <div
              aria-hidden="true"
              className="sail-sunburst-spin size-52 rounded-full opacity-70"
              style={{
                background:
                  "repeating-conic-gradient(from 0deg, rgba(254,240,138,0.65) 0deg 15deg, transparent 15deg 30deg)",
                maskImage: "radial-gradient(circle, black 18%, transparent 72%)",
                WebkitMaskImage: "radial-gradient(circle, black 18%, transparent 72%)",
              }}
            />
          </div>

          {/* 상단 제목 배지 */}
          <div
            className={cn(
              "absolute inset-x-3 flex flex-col items-center gap-1 transition-all duration-200",
              sailUpgrade.phase === "pop" ? "sail-upgrade-badge opacity-100" : "scale-75 opacity-0",
            )}
            style={{ top: "12px" }}
          >
            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border-2 border-white px-4 py-1 text-sm font-black shadow-lg",
                sailUpgrade.stepNum === 1
                  ? "bg-amber-400 text-amber-950"
                  : sailUpgrade.stepNum === 2
                    ? "bg-sky-400 text-sky-950"
                    : "bg-emerald-400 text-emerald-950",
              )}
            >
              <img src="/prop-star.png" alt="" className="size-4 object-contain" />
              <span>{sailUpgrade.title}</span>
            </div>
            <p className="rounded-full bg-white/92 px-3 py-0.5 text-[11px] font-extrabold text-sky-950 shadow-sm">
              {sailUpgrade.subtitle}
            </p>
          </div>

          {/* 중앙 → 실제 다리 자리로 날아가는 본체 이미지 */}
          <div
            className="absolute"
            style={{
              left: sailUpgrade.phase === "fly" ? `${sailUpgrade.targetLeftPct}%` : "50%",
              bottom: sailUpgrade.phase === "fly" ? `${sailUpgrade.targetBottomPct}%` : "16%",
              width: `${sailUpgrade.segWidthPct}%`,
              transformOrigin: "center bottom",
              transform:
                sailUpgrade.phase === "fly"
                  ? "translateX(-50%) scale(1) rotate(11deg)"
                  : `translateX(-50%) scale(${upgradePopScale}) rotate(0deg)`,
              transition:
                sailUpgrade.phase === "fly"
                  ? "left 420ms cubic-bezier(0.32, 0.05, 0.25, 1), bottom 420ms cubic-bezier(0.32, 0.05, 0.25, 1), transform 420ms cubic-bezier(0.32, 0.05, 0.25, 1)"
                  : "none",
            }}
          >
            <div className={cn("relative w-full", sailUpgrade.phase === "pop" && "sail-upgrade-pop")}>
              <img
                src={sailUpgrade.imgSrc}
                alt={sailUpgrade.title}
                className="w-full object-contain drop-shadow-[0_6px_16px_rgba(2,24,68,0.55)]"
              />
              {sailUpgrade.phase === "pop" ? (
                <>
                  <img
                    src="/prop-star.png"
                    alt=""
                    className="absolute -top-2 -left-1.5 h-3.5 w-3.5 animate-bounce object-contain"
                  />
                  <img
                    src="/prop-star.png"
                    alt=""
                    className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 animate-ping object-contain"
                  />
                </>
              ) : null}
            </div>
          </div>

          {/* 하단 3단계 진행 점 */}
          <div
            className={cn(
              "absolute inset-x-0 flex justify-center transition-opacity duration-200",
              sailUpgrade.phase === "pop" ? "opacity-100" : "opacity-0",
            )}
            style={{ bottom: "8px" }}
          >
            <div className="flex items-center gap-1.5 rounded-full border border-white/75 bg-sky-950/75 px-3 py-1 text-[10px] font-black text-white shadow-md backdrop-blur-xs">
              {stageSteps.map((s, idx) => {
                const done = idx + 1 <= sailUpgrade.stepNum;
                const active = idx + 1 === sailUpgrade.stepNum;
                return (
                  <span key={s.id} className="inline-flex items-center gap-1">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 leading-none transition-transform",
                        active
                          ? "scale-110 bg-amber-400 text-amber-950 shadow-xs"
                          : done
                            ? "bg-emerald-400 text-emerald-950"
                            : "bg-white/20 text-white/70",
                      )}
                    >
                      {done ? "✓" : idx + 1} {s.label}
                    </span>
                    {idx < 2 ? <span className="text-white/50">→</span> : null}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function Game({
  sentences,
  level,
  appMode = "student",
  theme = "arcade",
  audience = "adult",
  lockTheme = false,
  initialBgmOn = true,
  goalCount = 5,
  preserveOrder = false,
  loadingNextSet = false,
  isReviewSession = false,
  deckTitle,
  webtoonUrl,
  onThemeChange,
  onMasterSentence,
  onAttempt,
  onNextSet,
  onExit,
}: {
  sentences: Sentence[];
  level: Level;
  appMode?: AppMode;
  theme?: GameTheme;
  audience?: AudienceGroup;
  lockTheme?: boolean;
  initialBgmOn?: boolean;
  goalCount?: number;
  preserveOrder?: boolean;
  loadingNextSet?: boolean;
  isReviewSession?: boolean;
  deckTitle?: string;
  webtoonUrl?: string;
  onThemeChange?: (next: GameTheme) => void;
  onMasterSentence?: (sentence: Sentence) => void;
  onAttempt?: (
    sentence: Sentence,
    result: "mastered" | "missed",
    isReview: boolean,
    isRoundComplete: boolean,
  ) => void;
  onNextSet?: () => void;
  onExit: () => void;
}) {
  const themeMeta = THEME_META[theme] ?? THEME_META.arcade;
  const isDarkTheme = themeMeta.isDark;
  const effectiveGoal = preserveOrder ? Math.max(1, sentences.length) : goalCount;

  const [activeGoal, setActiveGoal] = useState(effectiveGoal);
  const [isRetryMode, setIsRetryMode] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [modalGroup, setModalGroup] = useState<AudienceGroup>(themeMeta.audience ?? audience);

  const [round, setRound] = useState<Round | null>(null);
  const [roundNo, setRoundNo] = useState(0);
  const [placed, setPlaced] = useState<(string | null)[]>([]);
  const [active, setActive] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);
  const [shakeTile, setShakeTile] = useState<string | null>(null);
  const [hearts, setHearts] = useState(MAX_FAILS);
  const [heartFlash, setHeartFlash] = useState(false);
  const [phase, setPhase] = useState<Phase>("playing");
  const [burst, setBurst] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [clearedList, setClearedList] = useState<ClearedItem[]>([]);
  const [missedSentences, setMissedSentences] = useState<Sentence[]>([]);
  const [stage, setStage] = useState<Stage>("place");
  const [stageMood, setStageMood] = useState<StageMood>(0);
  const [isWarn, setIsWarn] = useState(false);
  const [isDanger, setIsDanger] = useState(false);
  const [bonusToast, setBonusToast] = useState<string | null>(null);
  const [coachMsg, setCoachMsg] = useState(`오늘 ${effectiveGoal}문장 클리어! 일정한 리듬으로 도전해 봐요`);
  const [freezeLeft, setFreezeLeft] = useState(0);
  const [bgmOn, setBgmOn] = useState(initialBgmOn);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [streakDays, setStreakDays] = useState(0);
  const [sailIntroStep, setSailIntroStep] = useState<SailIntroStep>(() =>
    theme === "sail" ? "drift" : "done",
  );
  const [sailRunKey, setSailRunKey] = useState(0);
  const [sailDamagedFlash, setSailDamagedFlash] = useState(false);
  const [sailHappyFlash, setSailHappyFlash] = useState(false);
  const [sailHappyTick, setSailHappyTick] = useState(0);
  const [sailArrived, setSailArrived] = useState(false);
  const [sailUpgrade, setSailUpgrade] = useState<SailUpgradeData | null>(null);
  const [sailTier, setSailTier] = useState<1 | 2 | 3>(1);
  const [sailArenaWidth, setSailArenaWidth] = useState(0);

  // Speaking state
  const [tapRound, setTapRound] = useState(false);
  const [micReady, setMicReady] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);
  const [canHear] = useState(() => canListen());
  const [heard, setHeard] = useState("");
  const [lit, setLit] = useState<number[]>([]);

  const labelled = level === "beginner" && stage === "place";
  const voice = stage !== "place" && canHear && !micBlocked && !tapRound;
  const needMic = voice && !micReady && phase === "playing";
  const introBlocked =
    theme === "sail" && (sailIntroStep === "drift" || sailIntroStep === "relieved");
  const cleared = clearedList.length;
  const slotFilledCount = placed.filter((x) => x !== null).length;
  const slotTotal = round?.slots.length ?? 4;
  const sailRowLayout = SAIL_ROW_LAYOUT[sailTier];

  const arenaRef = useRef<HTMLDivElement>(null);
  const tilesWrapRef = useRef<HTMLDivElement>(null);
  const attackElRef = useRef<HTMLDivElement>(null);
  const tileEls = useRef(new Map<string, HTMLButtonElement>());
  const slotEls = useRef<(HTMLButtonElement | null)[]>([]);
  const gone = useRef(new Set<string>());
  const claimed = useRef(new Set<number>());
  const stageOf = useRef(new Map<string, Stage>());
  const prevThemeRef = useRef(theme);
  const sailMeasureKeyRef = useRef("");

  const attackHeightRef = useRef(0);
  const initialDistRef = useRef(0);
  const durationRef = useRef(16);
  const freezeBonusRef = useRef(0);
  const freezeRemainingRef = useRef(0);
  const heartsLostRef = useRef(0);
  const stageMoodRef = useRef<StageMood>(0);
  const isWarnRef = useRef(false);
  const isDangerRef = useRef(false);
  const lastFreezeDisplayRef = useRef(0);

  const ttsCountRef = useRef(0);
  const ttsGuardRef = useRef(false);
  const micResumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sailHappyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sailUpgradeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sailUpgradeKeyRef = useRef(0);
  const autoSpokenRoundRef = useRef(-1);

  const tappedMic = useRef(false);
  const listenerRef = useRef<{ stop: () => void } | null>(null);
  const voiceUnlocked = useRef(false);
  const alive = useRef(true);
  const queue = useRef<Sentence[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const live = useRef({
    phase: "playing" as Phase,
    round: null as Round | null,
    cleared: 0,
    combo: 0,
    hearts: MAX_FAILS,
    goal: effectiveGoal,
    stage: "place" as Stage,
    hold: false,
  });
  live.current.hold = needMic || ttsPlaying || themeModalOpen || introBlocked;

  const setPhaseNow = useCallback((p: Phase) => {
    live.current.phase = p;
    setPhase(p);
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  const clearMicResumeTimer = useCallback(() => {
    if (micResumeTimerRef.current !== null) {
      clearTimeout(micResumeTimerRef.current);
      micResumeTimerRef.current = null;
    }
  }, []);

  const clearSailHappy = useCallback(() => {
    if (sailHappyTimerRef.current !== null) {
      clearTimeout(sailHappyTimerRef.current);
      sailHappyTimerRef.current = null;
    }
    setSailHappyFlash(false);
  }, []);

  const clearSailUpgrade = useCallback(() => {
    sailUpgradeTimersRef.current.forEach(clearTimeout);
    sailUpgradeTimersRef.current = [];
    setSailUpgrade(null);
  }, []);

  // 화면 가로폭이 바뀔 때(폰 회전·창 조절) 판자 줄 수 다시 계산
  useEffect(() => {
    if (theme !== "sail") return;
    const el = arenaRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0]?.contentRect.width ?? 0);
      if (w > 0) {
        setSailArenaWidth((prev) => (Math.abs(prev - w) >= 8 ? w : prev));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [theme]);

  // 실제 렌더된 줄 수(1/2/3단)를 측정해 큰 단계부터 한 방향으로만 맞춤(깜빡임·재정렬 방지)
  useIsomorphicLayoutEffect(() => {
    if (theme !== "sail" || !round) return;
    const key = `${roundNo}-${Math.round(sailArenaWidth / 8)}`;
    if (sailMeasureKeyRef.current !== key) {
      sailMeasureKeyRef.current = key;
      if (sailTier !== 1) {
        setSailTier(1);
        return;
      }
    }
    const rowTops: number[] = [];
    for (const tile of round.tiles) {
      const el = tileEls.current.get(tile.id);
      if (!el) continue;
      const top = el.offsetTop;
      if (!rowTops.some((y) => Math.abs(y - top) < 12)) {
        rowTops.push(top);
      }
    }
    if (rowTops.length > sailTier && sailTier < 3) {
      setSailTier((prev) => (prev === 1 ? 2 : 3));
    }
  }, [theme, roundNo, round, sailTier, sailArenaWidth]);

  const triggerSailUpgrade = useCallback(
    (st: Stage) => {
      if (theme !== "sail") return;
      clearSailUpgrade();

      const goalNow = Math.max(1, live.current.goal);
      const clearedNow = live.current.cleared;
      const segIndex = Math.min(clearedNow, goalNow - 1);
      const { leftPct, bottomPct } = getSailBridgeSegPos(segIndex, goalNow);
      const segWidthPct = getSailBridgeSegWidth(goalNow);
      const upgradeKey = ++sailUpgradeKeyRef.current;

      const meta: {
        imgSrc: string;
        title: string;
        subtitle: string;
        stepNum: 1 | 2 | 3;
      } =
        st === "place"
          ? {
              imgSrc: "/bridge-foundation-place.png",
              title: "1단계 기초 설치!",
              subtitle: "든든한 다리 기둥이 놓여요",
              stepNum: 1,
            }
          : st === "speak"
            ? {
                imgSrc: "/bridge-deck-speak.png",
                title: "2단계 데크 보강!",
                subtitle: "파도에도 훨씬 튼튼해져요!",
                stepNum: 2,
              }
            : {
                imgSrc: "/bridge-complete-hint.png",
                title: "3단계 랜턴 다리 완공!",
                subtitle:
                  clearedNow + 1 >= goalNow
                    ? "드디어 등대 섬으로 출발해요!"
                    : `${clearedNow + 1}/${goalNow}번째 다리 완성!`,
                stepNum: 3,
              };

      setSailUpgrade({
        key: upgradeKey,
        stage: st,
        segIndex,
        imgSrc: meta.imgSrc,
        title: meta.title,
        subtitle: meta.subtitle,
        stepNum: meta.stepNum,
        targetLeftPct: leftPct,
        targetBottomPct: bottomPct,
        segWidthPct,
        phase: "pop",
      });

      const flyTimer = setTimeout(() => {
        if (!alive.current) return;
        setSailUpgrade((prev) =>
          prev && prev.key === upgradeKey ? { ...prev, phase: "fly" } : prev,
        );
      }, SAIL_UPGRADE_FLY_MS);

      const dockTimer = setTimeout(() => {
        if (!alive.current) return;
        playSailBridgeDockSfx(st);
        setSailUpgrade((prev) =>
          prev && prev.key === upgradeKey ? { ...prev, phase: "dock" } : prev,
        );
      }, SAIL_UPGRADE_DOCK_MS);

      sailUpgradeTimersRef.current.push(flyTimer, dockTimer);
    },
    [theme, clearSailUpgrade],
  );

  const triggerSailHappy = useCallback(() => {
    if (theme !== "sail") return;
    if (sailHappyTimerRef.current !== null) {
      clearTimeout(sailHappyTimerRef.current);
    }
    setSailHappyTick((n) => n + 1);
    setSailHappyFlash(true);
    sailHappyTimerRef.current = setTimeout(() => {
      sailHappyTimerRef.current = null;
      if (alive.current) setSailHappyFlash(false);
    }, 850);
  }, [theme]);

  // 다른 테마에서 토끼 항해로 전환 시에도 인트로 표류 새로 시작
  useEffect(() => {
    if (prevThemeRef.current !== theme) {
      prevThemeRef.current = theme;
      clearSailUpgrade();
      if (theme === "sail") {
        setSailRunKey((k) => k + 1);
        setSailIntroStep("drift");
      } else {
        setSailIntroStep("done");
      }
    }
  }, [theme, clearSailUpgrade]);

  // 토끼 항해 이미지 사전 로딩 + 디코딩 (배경 지연 및 표정 전환 깜빡임 방지)
  useEffect(() => {
    if (theme !== "sail" || typeof window === "undefined") return;
    SAIL_PRELOAD_URLS.forEach((src) => {
      if (sailImageCache.has(src)) return;
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      sailImageCache.set(src, img);
      img.decode?.().catch(() => {});
    });
  }, [theme]);

  // 토끼 항해 인트로 시퀀스: ① 표류(drift) → ② 선착장 안도(relieved) → ③ 다리 없음 걱정·플레이 시작(worry) → done
  useEffect(() => {
    if (theme !== "sail") {
      setSailIntroStep("done");
      return;
    }
    if (phase !== "playing" || sailIntroStep === "done") return;

    if (sailIntroStep === "drift") {
      setCoachMsg("살려주세요! 토끼가 뗏목을 타고 표류해 내려와요!");
      const t = setTimeout(() => {
        if (alive.current) setSailIntroStep("relieved");
      }, SAIL_DRIFT_MS);
      return () => clearTimeout(t);
    }
    if (sailIntroStep === "relieved") {
      setCoachMsg("휴~ 살았다! 간신히 왼쪽 선착장에 올라탔어요!");
      const t = setTimeout(() => {
        if (alive.current) setSailIntroStep("worry");
      }, SAIL_RELIEVED_MS);
      return () => clearTimeout(t);
    }
    if (sailIntroStep === "worry") {
      setCoachMsg("어? 섬에 갈 다리가 없네… 문제를 풀어 다리를 놓아요!");
      const t = setTimeout(() => {
        if (alive.current) setSailIntroStep("done");
      }, SAIL_WORRY_MS);
      return () => clearTimeout(t);
    }
  }, [theme, sailIntroStep, phase, sailRunKey]);

  const sayWithDuck = useCallback(
    async (text: string, options?: Parameters<typeof say>[1]) => {
      clearMicResumeTimer();
      ttsGuardRef.current = true;
      ttsCountRef.current += 1;
      listenerRef.current?.stop();
      listenerRef.current = null;
      setTtsPlaying(true);
      try {
        await say(text, options);
      } finally {
        ttsCountRef.current = Math.max(0, ttsCountRef.current - 1);
        if (ttsCountRef.current === 0 && alive.current) {
          micResumeTimerRef.current = setTimeout(() => {
            micResumeTimerRef.current = null;
            if (ttsCountRef.current === 0 && alive.current) {
              ttsGuardRef.current = false;
              setTtsPlaying(false);
            }
          }, MIC_RESUME_AFTER_TTS_MS);
        }
      }
    },
    [clearMicResumeTimer],
  );

  const ensureAudioUnlocked = useCallback(() => {
    if (!voiceUnlocked.current) {
      voiceUnlocked.current = true;
      unlockVoice();
    }
    if (theme === "sail") {
      getSailAudioCtx();
    }
  }, [theme]);

  useEffect(() => {
    if (
      !bgmOn ||
      phase === "paused" ||
      phase === "clear" ||
      phase === "over" ||
      needMic ||
      themeModalOpen
    ) {
      setBgmMode("off");
    } else if (ttsPlaying || (voice && micReady)) {
      setBgmMode("ducked");
    } else {
      setBgmMode("normal");
    }
  }, [bgmOn, phase, needMic, ttsPlaying, voice, micReady, themeModalOpen]);

  const toggleBgm = () => {
    ensureAudioUnlocked();
    setBgmOn((prev) => !prev);
  };

  const resetAttackVisual = useCallback(() => {
    attackHeightRef.current = 0;
    initialDistRef.current = 0;
    stageMoodRef.current = 0;
    isWarnRef.current = false;
    isDangerRef.current = false;
    setStageMood(0);
    setIsWarn(false);
    setIsDanger(false);
    if (attackElRef.current) {
      attackElRef.current.style.height = "0px";
    }
  }, []);

  const start = useCallback(
    (sentence: Sentence, st: Stage) => {
      const r = makeRound(sentence, level);
      gone.current.clear();
      claimed.current.clear();
      tappedMic.current = false;
      durationRef.current =
        fallSeconds(r.slots.length, level, 0, st) + (st === "place" ? 0 : SPEAK_EXTRA_SEC);

      freezeRemainingRef.current = freezeBonusRef.current;
      freezeBonusRef.current = 0;
      lastFreezeDisplayRef.current = Math.ceil(freezeRemainingRef.current);
      setFreezeLeft(freezeRemainingRef.current);
      resetAttackVisual();
      clearSailHappy();
      clearSailUpgrade();
      setSailArrived(false);
      setSailDamagedFlash(false);

      live.current.round = r;
      live.current.stage = st;
      setStage(st);
      setRound(r);
      setRoundNo((n) => n + 1);
      setPlaced(r.slots.map(() => null));
      setActive(0);
      setWrong([]);
      setLit([]);
      setHeard("");
      setTapRound(false);
      setBurst(false);
      setCoachMsg(
        st === "place"
          ? theme === "dino"
            ? "1단계! 티라노가 따라잡기 전에 고기를 던지고 달아요"
            : theme === "shark"
              ? "1단계! 상어가 덮치기 전에 물고기를 구출해요"
              : theme === "gas"
                ? "1단계! 가스가 차기 전에 문을 열어 방귀를 빼내요"
                : theme === "coffee"
                  ? "1단계! 손님이 열받기 전에 라떼를 완성해요"
                  : theme === "escape"
                    ? "1단계! 레이저가 닿기 전에 황금 열쇠로 자물쇠를 열어요"
                    : theme === "cat"
                      ? "1단계! 고양이가 블록을 치기 전에 순서대로 맞춰요"
                      : theme === "hacker"
                        ? "1단계! 스캔라인이 닿기 전에 방화벽 코드를 조립해요"
                        : theme === "boss"
                          ? "1단계! 보스 공격 전에 콤보 문장을 완성해요"
                          : theme === "sail"
                            ? "1단계! 조립에 성공하면 다리 기초가 놓여요!"
                            : "1단계! 의미 덩어리를 순서대로 연결해 보세요"
          : st === "speak"
            ? theme === "sail"
              ? "2단계! 말하기 성공 시 튼튼한 데크로 보강돼요!"
              : "2단계! 이제 자신 있게 소리 내어 말해 보세요"
            : theme === "sail"
              ? "마지막 3단계! 힌트 성공 시 랜턴 다리가 완공돼요!"
              : "마지막 3단계! 힌트만 보고 한 호흡에 말해 봐요",
      );
      setPhaseNow("playing");
    },
    [level, theme, resetAttackVisual, clearSailHappy, clearSailUpgrade, setPhaseNow],
  );

  const spawn = useCallback(() => {
    if (queue.current.length === 0) {
      queue.current = preserveOrder ? [...sentences] : shuffle(sentences);
    }
    const next = queue.current[0];
    if (!next) return;
    queue.current = queue.current.slice(1);
    start(next, stageOf.current.get(next.id) ?? "place");
  }, [sentences, preserveOrder, start]);

  const restart = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    clearMicResumeTimer();
    clearSailHappy();
    clearSailUpgrade();
    ttsGuardRef.current = false;
    ttsCountRef.current = 0;
    setTtsPlaying(false);
    listenerRef.current?.stop();
    listenerRef.current = null;
    stopVoice();
    queue.current = [];
    stageOf.current.clear();
    live.current.hearts = MAX_FAILS;
    live.current.cleared = 0;
    live.current.combo = 0;
    live.current.goal = effectiveGoal;
    heartsLostRef.current = 0;
    freezeBonusRef.current = 0;
    freezeRemainingRef.current = 0;
    if (theme === "sail") {
      setSailRunKey((k) => k + 1);
      setSailIntroStep("drift");
    } else {
      setSailIntroStep("done");
    }
    setSailDamagedFlash(false);
    setSailArrived(false);
    setActiveGoal(effectiveGoal);
    setIsRetryMode(false);
    setHearts(MAX_FAILS);
    setHeartFlash(false);
    setScore(0);
    setCombo(0);
    setClearedList([]);
    setMissedSentences([]);
    setBonusToast(null);
    spawn();
  }, [effectiveGoal, theme, spawn, clearMicResumeTimer, clearSailHappy, clearSailUpgrade]);

  const startRetryMissed = () => {
    if (missedSentences.length === 0) {
      restart();
      return;
    }
    const retryPool = [...missedSentences];
    timers.current.forEach(clearTimeout);
    timers.current = [];
    clearMicResumeTimer();
    clearSailHappy();
    clearSailUpgrade();
    ttsGuardRef.current = false;
    ttsCountRef.current = 0;
    setTtsPlaying(false);
    listenerRef.current?.stop();
    listenerRef.current = null;
    stopVoice();
    stageOf.current.clear();

    queue.current = shuffle(retryPool);
    live.current.hearts = MAX_FAILS;
    live.current.cleared = 0;
    live.current.combo = 0;
    live.current.goal = retryPool.length;
    heartsLostRef.current = 0;
    freezeBonusRef.current = 0;
    freezeRemainingRef.current = 0;

    if (theme === "sail") {
      setSailRunKey((k) => k + 1);
      setSailIntroStep("drift");
    } else {
      setSailIntroStep("done");
    }
    setSailDamagedFlash(false);
    setSailArrived(false);
    setActiveGoal(retryPool.length);
    setIsRetryMode(true);
    setHearts(MAX_FAILS);
    setHeartFlash(false);
    setCombo(0);
    setClearedList([]);
    setMissedSentences([]);
    setBonusToast(`놓친 ${retryPool.length}문장 집중 복습 시작!`);
    later(() => setBonusToast(null), 1500);
    spawn();
  };

  const hitByAttack = () => {
    const r = live.current.round;
    if (!r || live.current.phase !== "playing") return;
    listenerRef.current?.stop();
    listenerRef.current = null;
    clearSailHappy();
    clearSailUpgrade();

    if (isUpgradedTheme(theme)) {
      playThemeSfx(theme, "hit");
    } else {
      playTone("timeout");
    }

    setStageMood(3);
    stageMoodRef.current = 3;
    setPhaseNow("landing");
    setCoachMsg(themeMeta.hitText);

    const nextHearts = Math.max(0, live.current.hearts - 1);
    live.current.hearts = nextHearts;
    live.current.combo = 0;
    heartsLostRef.current += 1;

    setHearts(nextHearts);
    setCombo(0);
    onAttempt?.(r.sentence, "missed", Boolean((r.sentence as UpgradeSentence).isReview), false);
    setMissedSentences((prev) =>
      prev.some((s) => s.id === r.sentence.id) ? prev : [...prev, r.sentence],
    );
    queue.current = requeueMissed(queue.current, r.sentence);
    stageOf.current.set(r.sentence.id, live.current.stage);
    if (typeof navigator !== "undefined") navigator.vibrate?.(120);

    later(() => {
      if (!alive.current) return;
      if (nextHearts <= 0) {
        if (live.current.cleared > 0) setStreakDays(recordDailyStreak());
        setPhaseNow("over");
      } else {
        spawn();
      }
    }, 1550);
  };
  const hitRef = useRef(hitByAttack);
  hitRef.current = hitByAttack;

  const advance = (r: Round, st: Stage) => {
    const next = nextStage(st);
    if (next) {
      setScore((s) => s + scoreFor(r.slots.length, level, 0));
      stageOf.current.set(r.sentence.id, next);
      start(r.sentence, next);
      return;
    }

    stageOf.current.delete(r.sentence.id);
    const newCombo = live.current.combo + 1;
    const newCleared = live.current.cleared + 1;
    live.current.combo = newCombo;
    live.current.cleared = newCleared;
    const upg = r.sentence as UpgradeSentence;

    setCombo(newCombo);
    setClearedList((prev) => [
      ...prev,
      {
        text: fullSentence(r.sentence),
        ...(r.sentence.ko !== undefined ? { ko: r.sentence.ko } : {}),
        ...(upg.easyAlt !== undefined ? { easyAlt: upg.easyAlt } : {}),
      },
    ]);
    onMasterSentence?.(r.sentence);
    onAttempt?.(
      r.sentence,
      "mastered",
      Boolean(upg.isReview),
      newCleared >= live.current.goal,
    );
    setScore((s) => s + scoreFor(r.slots.length, level, newCombo));

    setBonusToast(
      theme === "dino"
        ? `🥩 캠프까지 +1칸 전진!`
        : theme === "shark"
          ? `🐠 ${newCleared}번째 물고기 구출!`
          : theme === "gas"
            ? `💨 ${newCleared}번째 환기 완료!`
            : theme === "coffee"
              ? `☕ ${newCleared}번째 주문 서빙 완료!`
              : theme === "escape"
                ? `🔑 ${newCleared}번째 자물쇠 해제!`
                : theme === "sail"
                  ? `⭐ ${newCleared}/${live.current.goal}번째 다리 완공!`
                  : `${themeMeta.rewardEmoji} ${newCleared}번째 보상 획득!`,
    );
    later(() => setBonusToast(null), 1300);

    if (newCleared >= live.current.goal) {
      playTone("clear");
      clearSailUpgrade();
      if (theme === "sail") {
        resetAttackVisual();
        clearSailHappy();
        setSailArrived(false);
        setPhaseNow("arriving");
        setBonusToast("다리 완성! 등대 섬으로 달려가요! 🎉");
        setCoachMsg("우와! 모든 다리가 섬에 딱 이어졌어요! 토끼가 달려가요!");
        later(() => {
          if (!alive.current) return;
          setSailArrived(true);
          setBonusToast(null);
          setCoachMsg("톡 착지! 우와아~! 드디어 등대 섬에 도착했어요!");
        }, 1450);
        later(() => {
          if (!alive.current) return;
          setStreakDays(recordDailyStreak());
          setPhaseNow("clear");
        }, 3350);
        return;
      }
      setStreakDays(recordDailyStreak());
      setPhaseNow("clear");
      return;
    }

    if (newCombo > 0 && newCombo % COMBO_FOR_ROW_CLEAR === 0) {
      playTone("pop", newCombo);
      if (live.current.hearts < MAX_FAILS) {
        const healed = live.current.hearts + 1;
        live.current.hearts = healed;
        setHearts(healed);
        setHeartFlash(true);
        setBonusToast("3연속! 하트 +1 회복!");
        later(() => {
          setHeartFlash(false);
          setBonusToast(null);
        }, 1300);
      } else {
        freezeBonusRef.current = FREEZE_BONUS_SEC;
        setBonusToast("3연속! 다음 문장 3초 얼리기!");
        later(() => setBonusToast(null), 1400);
      }
    }
    spawn();
  };

  const succeed = (r: Round) => {
    const st = live.current.stage;
    listenerRef.current?.stop();
    listenerRef.current = null;
    setSailDamagedFlash(false);
    if (theme === "sail") {
      setSailHappyTick((n) => n + 1);
      triggerSailUpgrade(st);
    }
    setPhaseNow("clearing");
    const finalPass = st === "hint" && live.current.cleared + 1 >= live.current.goal;
    setCoachMsg(
      st === "hint"
        ? theme === "dino"
          ? "터보 발동! 고기를 던져 티라노를 따돌렸어요!"
          : theme === "shark"
            ? finalPass
              ? "푸하핫! 상어가 빈 바다에서 헛물고 철퍼덕!"
              : "퐁! 물고기를 무사히 어항으로 구출했어요!"
            : theme === "gas"
              ? "슈우욱! 문이 열리며 방귀가 싹 빠져나갔어요!"
              : theme === "coffee"
                ? "딩동! 손님이 라떼 한 모금에 미소 지었어요!"
                : theme === "escape"
                  ? "철컥! 황금 열쇠로 자물쇠가 열렸어요!"
                  : theme === "sail"
                    ? finalPass
                      ? "와아! 마지막 다리가 섬에 딱 이어졌어요!"
                      : "완공! 랜턴 다리가 한 칸 완성됐어요!"
                    : `${themeMeta.rewardEmoji} 완벽해요! 옆 보상함에 문장이 저장됐어요!`
        : theme === "sail"
          ? st === "place"
            ? "기초 설치 완료! 이제 말해서 데크로 보강해요!"
            : "보강 완료! 이제 힌트 보고 완공해요!"
          : "나이스! 원어민 발음도 귀로 한 번 익혀요",
    );
    if (theme === "sail") {
      playSailBridgeUpgradeSfx(st);
    } else if (isUpgradedTheme(theme)) {
      playThemeSfx(theme, "clear");
    } else {
      playTone("correct", live.current.combo);
    }

    if (typeof navigator !== "undefined") navigator.vibrate?.([30, 40, 60]);
    const shown = new Promise<void>((resolve) =>
      later(resolve, theme === "sail" ? SAIL_UPGRADE_HOLD_MS : 1020),
    );
    const ttsDelay =
      theme === "sail"
        ? st === "hint"
          ? 680
          : 540
        : st === "place"
          ? 100
          : 320;
    void Promise.all([
      sayWithDuck(fullSentence(r.sentence), { stage: st, delayMs: ttsDelay }),
      shown,
    ]).then(() => {
      if (!alive.current || live.current.round !== r) return;
      setBurst(true);
      later(() => advance(r, st), 380);
    });
  };

  const fly = (tileId: string, slotIndex: number) => {
    gone.current.add(tileId);
    const el = tileEls.current.get(tileId);
    const slot = slotEls.current[slotIndex];
    if (!el || !slot) return;
    const from = el.getBoundingClientRect();
    const to = slot.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    el.style.transition = "transform 190ms cubic-bezier(0.55, 0, 1, 0.55), opacity 70ms linear 140ms";
    el.style.transform = `translate(${dx}px, ${dy}px) scale(0.82)`;
    el.style.opacity = "0";
    el.style.pointerEvents = "none";
  };

  const hear = (transcripts: string[]) => {
    if (ttsGuardRef.current || ttsCountRef.current > 0) return;
    const r = live.current.round;
    if (!r || live.current.phase !== "playing") return;
    setHeard(
      (transcripts[0] ?? "")
        .trim()
        .split(/\s+/)
        .slice(-(r.slots.length * 2 + 4))
        .join(" "),
    );
    const found = new Set<number>();
    for (const text of transcripts) for (const i of heardSlots(r.slots, text)) found.add(i);
    const fresh = [...found].filter((i) => !claimed.current.has(i)).sort((a, b) => a - b);
    if (fresh.length === 0) return;
    triggerSailHappy();
    fresh.forEach((i, k) => {
      claimed.current.add(i);
      const tileId = `${r.sentence.id}-${i}`;
      later(() => {
        if (live.current.round === r) setLit((l) => [...l, i]);
      }, k * SPOKEN_GAP_MS);
      later(
        () => {
          if (live.current.round !== r) return;
          playTone(theme === "shark" ? "rescue" : "snap", claimed.current.size);
          fly(tileId, i);
          setPlaced((p) => p.map((x, at) => (at === i ? tileId : x)));
        },
        k * SPOKEN_GAP_MS + 180,
      );
    });
    if (claimed.current.size === r.slots.length) {
      setPhaseNow("settling");
      later(() => {
        if (live.current.round === r) succeed(r);
      }, fresh.length * SPOKEN_GAP_MS + 250);
    }
  };
  const hearRef = useRef(hear);
  hearRef.current = hear;

  const handleWrongTap = () => {
    playTone("wrong");
    setCoachMsg(
      theme === "sail"
        ? "앗! 다리에 금이 갔어요! 다시 천천히 골라 보세요"
        : "조금 달라요! 천천히 다시 골라 보세요",
    );
    if (typeof navigator !== "undefined") navigator.vibrate?.(35);
  };

  const tapTile = (tileId: string, text: string) => {
    if (phase !== "playing" || !round || voice || introBlocked) return;
    if (placed.includes(tileId)) return;
    ensureAudioUnlocked();
    const target = labelled && placed[active] === null ? active : placed.indexOf(null);
    if (target < 0) return;

    if (!isCorrect(round.slots[target], text)) {
      setShakeTile(tileId);
      setWrong([target]);
      if (theme === "sail") {
        clearSailHappy();
        setSailDamagedFlash(true);
        later(() => setSailDamagedFlash(false), 750);
      }
      handleWrongTap();
      later(() => {
        setShakeTile(null);
        setWrong([]);
      }, 400);
      return;
    }
    claimed.current.add(target);
    playTone(theme === "shark" ? "rescue" : "snap", claimed.current.size);
    fly(tileId, target);
    const next = placed.map((p, i) => (i === target ? tileId : p));
    setPlaced(next);
    const nextEmpty = next.indexOf(null);
    if (nextEmpty < 0) {
      succeed(round);
    } else {
      triggerSailHappy();
      setActive(nextEmpty);
    }
  };

  const tapSlot = (i: number) => {
    if (phase !== "playing" || !labelled) return;
    if (placed[i] === null) setActive(i);
  };

  const startMic = () => {
    tappedMic.current = true;
    ensureAudioUnlocked();
    const hasAutoQ =
      level !== "beginner" &&
      autoSpokenRoundRef.current !== roundNo &&
      Boolean((round?.sentence as UpgradeSentence | undefined)?.question);
    if (hasAutoQ) {
      ttsGuardRef.current = true;
      setTtsPlaying(true);
    }
    setMicReady(true);
  };

  useEffect(() => {
    if (phase !== "playing" || !round || level === "beginner" || needMic || themeModalOpen) return;
    if (autoSpokenRoundRef.current === roundNo) return;
    const q = (round.sentence as UpgradeSentence).question;
    if (!q) {
      if (ttsGuardRef.current && ttsCountRef.current === 0) {
        ttsGuardRef.current = false;
        setTtsPlaying(false);
      }
      return;
    }
    autoSpokenRoundRef.current = roundNo;
    void sayWithDuck(q, { profile: "us-female", rate: 0.94, delayMs: 180 });
  }, [phase, round, roundNo, level, needMic, themeModalOpen, sayWithDuck]);

  const speakPromptQuestion = () => {
    const q = (round?.sentence as UpgradeSentence | undefined)?.question;
    if (!q) return;
    ensureAudioUnlocked();
    void sayWithDuck(q, { profile: "us-female", rate: 0.94 });
  };

  const replayAudio = (text: string, rate = 0.94) => {
    ensureAudioUnlocked();
    void sayWithDuck(text, { profile: "us-female", rate, delayMs: 60 });
  };

  const keyStateRef = useRef({
    phase,
    voice,
    needMic,
    round,
    stage,
    tapTile,
    startMic,
    speakPromptQuestion,
    introBlocked,
  });
  keyStateRef.current = {
    phase,
    voice,
    needMic,
    round,
    stage,
    tapTile,
    startMic,
    speakPromptQuestion,
    introBlocked,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      const k = keyStateRef.current;
      if (e.key === " ") {
        if (k.needMic) {
          e.preventDefault();
          k.startMic();
        } else if (k.phase === "playing" || k.phase === "paused") {
          e.preventDefault();
          setPhaseNow(k.phase === "paused" ? "playing" : "paused");
        }
        return;
      }
      if (
        (e.key === "r" || e.key === "R") &&
        k.round &&
        k.phase !== "over" &&
        k.phase !== "clear" &&
        k.phase !== "arriving"
      ) {
        const upgQ = (k.round.sentence as UpgradeSentence).question;
        if (upgQ) {
          e.preventDefault();
          k.speakPromptQuestion();
        } else if (k.stage === "place" || k.phase === "clearing" || k.phase === "landing") {
          e.preventDefault();
          ensureAudioUnlocked();
          void sayWithDuck(fullSentence(k.round.sentence), { stage: k.stage });
        }
        return;
      }
      if (/^[1-5]$/.test(e.key) && k.phase === "playing" && !k.voice && !k.introBlocked && k.round) {
        const idx = Number(e.key) - 1;
        const tile = k.round.tiles[idx];
        if (tile) {
          e.preventDefault();
          k.tapTile(tile.id, tile.text);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setPhaseNow, sayWithDuck, ensureAudioUnlocked]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearMicResumeTimer();
      clearSailHappy();
      clearSailUpgrade();
      listenerRef.current?.stop();
      stopVoice();
      stopBgm();
    };
  }, [clearMicResumeTimer, clearSailHappy, clearSailUpgrade]);

  useEffect(() => {
    if (
      !voice ||
      !micReady ||
      phase !== "playing" ||
      !round ||
      ttsPlaying ||
      ttsGuardRef.current ||
      themeModalOpen
    ) {
      return;
    }
    const listener = listen({
      onHeard: (transcripts) => hearRef.current(transcripts),
      onVoice: () => {
        // 말하기 중에도 일정한 속도로 계속 상승
      },
      onBlocked: () => {
        if (tappedMic.current) setMicBlocked(true);
        else setMicReady(false);
      },
    });
    listenerRef.current = listener;
    return () => {
      listener?.stop();
      if (listenerRef.current === listener) listenerRef.current = null;
    };
  }, [voice, micReady, phase, round, ttsPlaying, themeModalOpen]);

  useEffect(() => {
    restart();
    const pending = timers;
    return () => pending.current.forEach(clearTimeout);
  }, [restart]);

  // 일정 속도 물리 충돌 루프 + 4단계 감정(stageMood) 실시간 연동
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const l = live.current;
      const arenaEl = arenaRef.current;
      const attackEl = attackElRef.current;

      if (l.phase === "playing" && !l.hold && l.round && arenaEl && attackEl) {
        const arenaH = arenaEl.clientHeight;
        const wrapOffset = tilesWrapRef.current?.offsetTop ?? 0;
        let lowestBottom: number | null = null;
        for (const tile of l.round.tiles) {
          if (gone.current.has(tile.id)) continue;
          const el = tileEls.current.get(tile.id);
          if (!el) continue;
          const bottom = wrapOffset + el.offsetTop + el.offsetHeight;
          lowestBottom = lowestBottom === null ? bottom : Math.max(lowestBottom, bottom);
        }

        if (arenaH > 80 && lowestBottom !== null) {
          const maxH = Math.max(40, arenaH - lowestBottom);
          if (initialDistRef.current <= 0) {
            initialDistRef.current = Math.max(80, maxH);
          }

          if (freezeRemainingRef.current > 0) {
            freezeRemainingRef.current = Math.max(0, freezeRemainingRef.current - dt);
            const ceiled = Math.ceil(freezeRemainingRef.current);
            if (ceiled !== lastFreezeDisplayRef.current) {
              lastFreezeDisplayRef.current = ceiled;
              setFreezeLeft(ceiled);
            }
          } else {
            const steadySpeed = initialDistRef.current / Math.max(5, durationRef.current);
            attackHeightRef.current += steadySpeed * dt;
          }

          const visualH = Math.max(0, Math.min(arenaH, attackHeightRef.current));
          attackEl.style.height = `${visualH}px`;

          const gap = maxH - attackHeightRef.current;
          const progress = 1 - Math.max(0, Math.min(1, gap / Math.max(1, initialDistRef.current)));
          const nextMood: StageMood =
            progress >= DANGER_ZONE ? 3 : progress >= WARN_ZONE ? 2 : progress >= NERVOUS_ZONE ? 1 : 0;
          if (nextMood !== stageMoodRef.current) {
            stageMoodRef.current = nextMood;
            setStageMood(nextMood);
          }

          const nextWarn = progress >= WARN_ZONE;
          const nextDanger = progress >= DANGER_ZONE;
          if (nextWarn !== isWarnRef.current) {
            isWarnRef.current = nextWarn;
            setIsWarn(nextWarn);
          }
          if (nextDanger !== isDangerRef.current) {
            isDangerRef.current = nextDanger;
            setIsDanger(nextDanger);
            if (nextDanger) setCoachMsg("곧 닿아요! 침착하게 마무리해 보세요!");
          }

          if (gap <= 2) {
            hitRef.current();
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const tileById = (id: string | null | undefined) => round?.tiles.find((t) => t.id === id);
  const clearing = phase === "clearing";
  const landing = phase === "landing";
  const arriving = phase === "arriving";
  const isFinalClear = clearing && stage === "hint" && cleared + 1 >= activeGoal;
  const isSailDockThud = theme === "sail" && sailUpgrade?.phase === "dock";
  const showLabels = labelled || clearing || landing || arriving;
  const hints = round && stage === "hint" ? hintSlots(round.slots) : [];
  const nextEmpty = placed.indexOf(null);
  const activeSlot =
    round && phase === "playing" ? round.slots[labelled ? active : placed.indexOf(null)] : undefined;

  const upgSentence = round?.sentence as UpgradeSentence | undefined;
  const hasUpgradePrompt = Boolean(upgSentence?.question && upgSentence?.easyAlt);
  const badge = upgSentence?.source ? SOURCE_BADGE[upgSentence.source] : null;
  const voiceProfile = STAGE_VOICE[stage];
  const stars = heartsLostRef.current === 0 ? 3 : heartsLostRef.current === 1 ? 2 : 1;
  const failCount = MAX_FAILS - hearts;
  const stageBgStyle = getStageBgStyle(theme);
  const modalThemes = THEME_LIST.filter((t) => t.audience === modalGroup);

  const comicCallout = isUpgradedTheme(theme)
    ? clearing && theme !== "sail"
      ? getThemeComicCallout(theme, "clear", isFinalClear)
      : landing
        ? getThemeComicCallout(theme, "hit")
        : null
    : null;

  return (
    <div
      className="mx-auto flex h-dvh w-full max-w-md flex-col select-none"
      onPointerDown={ensureAudioUnlocked}
    >
      <style>{`
        ${THEME_STAGE_STYLES}
        @keyframes tetris-float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes wave-slide {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(2px); }
        }
        @keyframes danger-jiggle {
          0%, 100% { transform: translateX(0px); }
          25% { transform: translateX(-2px); }
          75% { transform: translateX(2px); }
        }
        @keyframes sail-raft-drift {
          0%   { left: 34%; bottom: 46%; transform: translateX(-50%) scale(0.66) rotate(-6deg); opacity: 1; }
          24%  { left: 26%; bottom: 37%; transform: translateX(-50%) scale(0.76) rotate(5deg);  opacity: 1; }
          52%  { left: 17%; bottom: 27%; transform: translateX(-50%) scale(0.88) rotate(-6deg); opacity: 1; }
          78%  { left: 19%; bottom: 18%; transform: translateX(-50%) scale(0.92) rotate(4deg);  opacity: 1; }
          100% { left: 9%;  bottom: 12%; transform: translateX(-50%) scale(0.80) rotate(0deg);  opacity: 1; }
        }
        @keyframes sail-raft-bob {
          0%, 100% { transform: translateY(0px) rotate(-2deg); }
          50% { transform: translateY(-3px) rotate(2deg); }
        }
        @keyframes sail-panic-shake {
          0%, 100% { transform: translateX(0px) rotate(-3deg); }
          25% { transform: translateX(-2px) rotate(3deg); }
          50% { transform: translateX(2px) rotate(-2deg); }
          75% { transform: translateX(-1px) rotate(2deg); }
        }
        @keyframes sail-hop-in {
          0%   { transform: translateX(-50%) translateY(-10px) scale(0.88); opacity: 0.4; }
          65%  { transform: translateX(-50%) translateY(2px) scale(1.06); opacity: 1; }
          100% { transform: translateX(-50%) translateY(0px) scale(1); opacity: 1; }
        }
        @keyframes sail-rabbit-bounce-a {
          0%   { transform: translateY(0px) scale(1, 1); }
          20%  { transform: translateY(-20px) scale(0.92, 1.09); }
          45%  { transform: translateY(0px) scale(1.10, 0.90); }
          65%  { transform: translateY(-12px) scale(0.95, 1.06); }
          85%  { transform: translateY(0px) scale(1.04, 0.96); }
          100% { transform: translateY(0px) scale(1, 1); }
        }
        @keyframes sail-rabbit-bounce-b {
          0%   { transform: translateY(0px) scale(1, 1); }
          20%  { transform: translateY(-20px) scale(0.92, 1.09); }
          45%  { transform: translateY(0px) scale(1.10, 0.90); }
          65%  { transform: translateY(-12px) scale(0.95, 1.06); }
          85%  { transform: translateY(0px) scale(1.04, 0.96); }
          100% { transform: translateY(0px) scale(1, 1); }
        }
        @keyframes sail-plank-drop {
          0%   { transform: translateX(-50%) translateY(-16px) scale(0.92); opacity: 0.7; }
          65%  { transform: translateX(-50%) translateY(2px) scale(1.03); opacity: 1; }
          100% { transform: translateX(-50%) translateY(0px) scale(1); opacity: 1; }
        }
        @keyframes sail-rabbit-run {
          0%   { left: 10%; bottom: 6%;  transform: translateX(-50%) translateY(0px); }
          14%  { left: 21%; bottom: 13%; transform: translateX(-50%) translateY(-9px); }
          28%  { left: 33%; bottom: 19%; transform: translateX(-50%) translateY(0px); }
          42%  { left: 46%; bottom: 25%; transform: translateX(-50%) translateY(-9px); }
          56%  { left: 58%; bottom: 30%; transform: translateX(-50%) translateY(0px); }
          70%  { left: 70%; bottom: 35%; transform: translateX(-50%) translateY(-10px); }
          85%  { left: 79%; bottom: 42%; transform: translateX(-50%) translateY(-16px); }
          100% { left: 86%; bottom: 42%; transform: translateX(-50%) translateY(0px); }
        }
        @keyframes sail-rabbit-hop {
          0%, 100% { transform: translateX(-50%) translateY(0px) scale(1, 1); }
          25% { transform: translateX(-50%) translateY(-18px) scale(0.94, 1.07); }
          50% { transform: translateX(-50%) translateY(0px) scale(1.08, 0.92); }
          75% { transform: translateX(-50%) translateY(-12px) scale(0.96, 1.05); }
        }
        @keyframes sail-pop-cheer {
          0%   { transform: scale(0.5) translateY(6px); opacity: 0; }
          65%  { transform: scale(1.08) translateY(-2px); opacity: 1; }
          100% { transform: scale(1) translateY(0px); opacity: 1; }
        }
        @keyframes sail-upgrade-pop {
          0%   { transform: scale(0.28) translateY(18px); opacity: 0; }
          55%  { transform: scale(1.12) translateY(-4px); opacity: 1; }
          80%  { transform: scale(0.96) translateY(2px); opacity: 1; }
          100% { transform: scale(1) translateY(0px); opacity: 1; }
        }
        @keyframes sail-upgrade-badge {
          0%   { transform: scale(0.55) translateY(-12px); opacity: 0; }
          65%  { transform: scale(1.06) translateY(2px); opacity: 1; }
          100% { transform: scale(1) translateY(0px); opacity: 1; }
        }
        @keyframes sail-sunburst-spin {
          0%   { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes sail-dock-land {
          0%   { transform: rotate(11deg) scale(1.24, 0.80); }
          55%  { transform: rotate(11deg) scale(0.94, 1.08); }
          100% { transform: rotate(11deg) scale(1, 1); }
        }
        @keyframes sail-dock-ring {
          0%   { transform: translate(-50%, -50%) scale(0.35); opacity: 0.95; }
          100% { transform: translate(-50%, -50%) scale(1.85); opacity: 0; }
        }
        @keyframes sail-dock-sparkle-l {
          0%   { transform: translate(0px, 0px) scale(0.5) rotate(0deg); opacity: 0; }
          25%  { opacity: 1; }
          100% { transform: translate(-24px, -26px) scale(1.15) rotate(-40deg); opacity: 0; }
        }
        @keyframes sail-dock-sparkle-r {
          0%   { transform: translate(0px, 0px) scale(0.5) rotate(0deg); opacity: 0; }
          25%  { opacity: 1; }
          100% { transform: translate(24px, -26px) scale(1.15) rotate(40deg); opacity: 0; }
        }
        @keyframes sail-dock-thud {
          0%   { transform: translateY(0px); }
          30%  { transform: translateY(3px); }
          65%  { transform: translateY(-1.5px); }
          100% { transform: translateY(0px); }
        }
        .animate-wave-slide { animation: wave-slide 1.5s ease-in-out infinite; }
        .animate-danger-jiggle { animation: danger-jiggle 0.28s ease-in-out infinite; }
        .sail-raft-drift { animation: sail-raft-drift 2.4s ease-in-out forwards; }
        .sail-raft-bob { animation: sail-raft-bob 2.2s ease-in-out infinite; }
        .sail-panic-shake { animation: sail-panic-shake 0.35s ease-in-out infinite; }
        .sail-hop-in { animation: sail-hop-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-rabbit-bounce-a { animation: sail-rabbit-bounce-a 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-rabbit-bounce-b { animation: sail-rabbit-bounce-b 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-plank-drop { animation: sail-plank-drop 0.36s cubic-bezier(0.22, 1, 0.36, 1); }
        .sail-rabbit-run { animation: sail-rabbit-run 1.45s linear forwards; }
        .sail-rabbit-hop { animation: sail-rabbit-hop 0.85s ease-in-out infinite; }
        .sail-pop-cheer { animation: sail-pop-cheer 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-upgrade-pop { animation: sail-upgrade-pop 0.44s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-upgrade-badge { animation: sail-upgrade-badge 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-sunburst-spin { animation: sail-sunburst-spin 6s linear infinite; }
        .sail-dock-land { animation: sail-dock-land 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-dock-ring { animation: sail-dock-ring 0.48s ease-out forwards; }
        .sail-dock-sparkle-l { animation: sail-dock-sparkle-l 0.56s ease-out forwards; }
        .sail-dock-sparkle-r { animation: sail-dock-sparkle-r 0.56s ease-out forwards; }
        .sail-dock-thud { animation: sail-dock-thud 0.24s ease-out; }
        @media (prefers-reduced-motion: reduce) {
          .animate-float-gentle, .animate-wave-slide, .animate-danger-jiggle,
          .sail-raft-drift, .sail-raft-bob, .sail-panic-shake, .sail-hop-in,
          .sail-rabbit-bounce-a, .sail-rabbit-bounce-b, .sail-plank-drop, .sail-rabbit-run,
          .sail-rabbit-hop, .sail-pop-cheer, .sail-upgrade-pop, .sail-upgrade-badge,
          .sail-sunburst-spin, .sail-dock-land, .sail-dock-ring,
          .sail-dock-sparkle-l, .sail-dock-sparkle-r, .sail-dock-thud {
            animation: none !important;
          }
        }
      `}</style>

      {/* 상단 헤더 */}
      <header className="shrink-0 space-y-1 px-2.5 pt-2 pb-1">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="font-display text-xl font-extrabold tracking-tight text-primary tabular-nums" data-testid="score">
              {score}
            </span>
            <span
              className={cn("inline-flex shrink-0 items-center gap-0.5 transition-transform", heartFlash && "scale-115")}
              aria-label={`남은 기회 ${hearts}개`}
              title="3번 실패하면 오늘의 성취 확인 및 오답 복습으로 이동"
            >
              {Array.from({ length: MAX_FAILS }, (_, i) => (
                <Heart
                  key={i}
                  className={cn(
                    "size-4 transition-colors",
                    i < hearts ? "fill-destructive text-destructive" : "fill-transparent text-border",
                  )}
                />
              ))}
            </span>
            {failCount > 0 ? (
              <span className="text-[10px] font-bold text-destructive">실패 {failCount}/{MAX_FAILS}</span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {!lockTheme && onThemeChange ? (
              <button
                type="button"
                aria-label="테마 바꾸기"
                title={`현재 테마: ${themeMeta.label}`}
                onClick={() => {
                  setModalGroup(themeMeta.audience);
                  setThemeModalOpen(true);
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-secondary px-2 text-xs font-bold text-secondary-foreground"
              >
                <span>{themeMeta.emoji}</span>
                <span className="hidden sm:inline">{themeMeta.label}</span>
              </button>
            ) : null}
            <button
              type="button"
              aria-label={bgmOn ? "배경음악 끄기" : "배경음악 켜기"}
              onClick={toggleBgm}
              className={cn(
                "grid size-8 place-items-center rounded-md transition-colors",
                bgmOn ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground",
              )}
            >
              {bgmOn ? <Music className="size-4" /> : <VolumeX className="size-4" />}
            </button>
            <button
              type="button"
              aria-label={phase === "paused" ? "계속하기" : "일시정지"}
              disabled={phase !== "playing" && phase !== "paused"}
              onClick={() => setPhaseNow(phase === "paused" ? "playing" : "paused")}
              className="grid size-8 place-items-center rounded-md bg-secondary text-secondary-foreground disabled:opacity-40"
            >
              {phase === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />}
            </button>
            <button
              type="button"
              aria-label="나가기"
              onClick={onExit}
              className="grid size-8 place-items-center rounded-md bg-secondary text-secondary-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-bold text-foreground">
              {isRetryMode ? "오답 복습 · " : isReviewSession ? "랜덤 복습 · " : deckTitle ? `${deckTitle} · ` : ""}
              {LEVEL_LABEL[level]} {cleared}/{activeGoal} 완성
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span>{themeMeta.rewardEmoji} {themeMeta.rewardName}</span>
            {combo > 1 ? <span className="font-bold text-success">{combo}연속!</span> : null}
          </div>
        </div>
      </header>

      {/* 캐리 코치 미니 바 */}
      <div className="mx-2 mb-1 flex shrink-0 items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-50 via-violet-50 to-sky-50 px-2.5 py-1.5 ring-1 ring-indigo-200/70">
        <CarrieAvatar size="sm" />
        <p className="min-w-0 flex-1 truncate text-xs font-semibold text-indigo-950">{coachMsg}</p>
        {webtoonUrl ? (
          <a
            href={webtoonUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-200"
          >
            웹툰 <ExternalLink className="size-2.5" />
          </a>
        ) : null}
      </div>

      {/* 최상단 문제 바 */}
      {round ? (
        <div className="mx-2 mb-1.5 shrink-0 rounded-lg border border-border bg-card px-3 py-2 text-center shadow-sm">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {badge ? (
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", badge.className)}>
                {badge.label}
              </span>
            ) : null}
            {upgSentence?.isReview ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                🔁 지난번 놓친 표현 복습
              </span>
            ) : upgSentence?.band ? (
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                {upgSentence.band === "recent"
                  ? "✨ 최근 수업"
                  : upgSentence.band === "mid"
                    ? "예전 수업"
                    : "더 예전 수업"}
              </span>
            ) : null}
            <span className="text-[10px] font-semibold text-muted-foreground">
              {STAGES.indexOf(stage) + 1}/{STAGES.length} {STAGE_LABEL[stage]}
            </span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
              {VOICE_LABEL[voiceProfile]}
            </span>
            {freezeLeft > 0 ? (
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                얼리기 {freezeLeft}초
              </span>
            ) : null}
          </div>

          {hasUpgradePrompt ? (
            <div className="mt-1 space-y-1">
              <div className="flex items-center justify-center gap-1.5">
                <p className="text-sm leading-snug font-extrabold break-keep text-foreground">
                  Q. {upgSentence?.question}
                </p>
                <button
                  type="button"
                  aria-label="질문 듣기"
                  onClick={speakPromptQuestion}
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground"
                >
                  <Volume2 className="size-3.5" />
                </button>
              </div>
              {stage === "hint" ? (
                <p className="text-[11px] font-semibold text-primary">쉬운 표현 가림 · 질문과 힌트만 보고 답해 보세요!</p>
              ) : (
                <p className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  쉬운 표현: “{upgSentence?.easyAlt}” → 더 자연스럽게!
                </p>
              )}
            </div>
          ) : round.sentence.ko ? (
            <p className="mt-1 text-base leading-snug font-bold break-keep text-foreground">{round.sentence.ko}</p>
          ) : (
            <p className="mt-1 text-xs font-medium text-muted-foreground">아래 안내를 보고 문장을 완성해 보세요</p>
          )}
        </div>
      ) : null}

      {/* 게임 무대 */}
      <div
        className={cn(
          "relative mx-2 mb-[max(0.5rem,env(safe-area-inset-bottom))] flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border-2 transition-colors",
          landing && "ts-shake",
          isSailDockThud && "sail-dock-thud",
          isDanger || hearts <= 1 ? "border-destructive" : isDarkTheme ? "border-indigo-500/70" : "border-indigo-200/80",
        )}
        style={stageBgStyle}
      >
        {/* 토끼 항해 바다 배경: CSS background 대신 <img>로 즉시 로딩 */}
        {theme === "sail" ? (
          <img
            src="/sail-bg.png"
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="sync"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center"
          />
        ) : null}

        {/* 0.2초 번쩍임 플래시 & 만화 의성어 팝업 */}
        {comicCallout ? (
          <>
            <div
              key={`flash-${roundNo}-${phase}`}
              aria-hidden="true"
              className="ts-flash pointer-events-none absolute inset-0 z-40"
              style={{ backgroundColor: clearing ? "#ffffff" : "#fda4af" }}
            />
            <div
              key={`pop-${roundNo}-${phase}`}
              aria-hidden="true"
              className="ts-comic-pop pointer-events-none absolute top-[44%] left-1/2 z-50 whitespace-nowrap rounded-2xl border-4 px-5 py-1.5 font-display text-2xl font-black tracking-wider shadow-xl"
              style={{
                backgroundColor: comicCallout.bg,
                borderColor: comicCallout.border,
                color: comicCallout.color,
              }}
            >
              {comicCallout.text}
            </div>
          </>
        ) : null}

        {bonusToast ? (
          <div className="pointer-events-none absolute top-11 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-md">
            {bonusToast}
          </div>
        ) : null}

        {/* 5종 업그레이드 테마 전용 상단 스토리 바 */}
        {isUpgradedTheme(theme) ? (
          <ThemeTopBar
            theme={theme}
            mood={stageMood}
            cleared={cleared}
            goal={activeGoal}
            clearing={clearing}
            hit={landing}
            slotFilledCount={slotFilledCount}
            slotTotal={slotTotal}
            isFinalClear={isFinalClear}
          />
        ) : null}

        <div className="relative z-10 flex min-h-0 flex-1">
          {/* 왼쪽 메인 아레나 */}
          <div ref={arenaRef} className="relative min-h-0 flex-1 overflow-hidden">
            {theme === "arcade" ? (
              <div
                className="pointer-events-none absolute inset-0 z-0 opacity-30"
                aria-hidden="true"
                style={{
                  backgroundImage: "radial-gradient(#818cf8 1px, transparent 1px)",
                  backgroundSize: "18px 18px",
                }}
              />
            ) : null}

            {/* 단어 블록 (토끼 항해는 1/2/3단 자동 위치·간격 조절, 인트로 표류·안도 중 잠시 터치 잠금) */}
            <div
              ref={tilesWrapRef}
              style={theme === "sail" ? { top: sailRowLayout.top } : undefined}
              className={cn(
                "z-10 flex w-full flex-wrap items-start transition-opacity duration-300",
                theme === "sail"
                  ? cn("absolute inset-x-0 justify-center pt-0", sailRowLayout.wrapClass)
                  : "relative justify-center gap-x-2 gap-y-3 px-2.5 pt-3.5",
                (phase === "paused" || arriving) && "invisible pointer-events-none",
                introBlocked && "opacity-55 pointer-events-none",
              )}
            >
              {round?.tiles.map((tile, n) => {
                const slotIndex = slotOfTile(tile.id);
                const isLit = lit.includes(slotIndex);
                const isPlaced = placed.includes(tile.id);
                const hidden = stage === "hint" && voice && !hints.includes(slotIndex) && !isLit;
                const showKeyBadge = !voice && !isPlaced && !hidden && n < 5;
                const fish = FISH_PALETTE[n % FISH_PALETTE.length]!;
                const stripe = TICKET_STRIPES[n % TICKET_STRIPES.length]!;
                const floatStyle =
                  phase === "playing" && !hidden && !isPlaced
                    ? {
                        animation: `tetris-float ${2.3 + (n % 3) * 0.4}s ease-in-out ${-n * 0.55}s infinite`,
                      }
                    : undefined;

                return (
                  <button
                    key={`${roundNo}-${tile.id}`}
                    ref={(el) => {
                      if (el) tileEls.current.set(tile.id, el);
                      else tileEls.current.delete(tile.id);
                    }}
                    type="button"
                    data-testid="tile"
                    data-hidden={hidden ? "true" : "false"}
                    disabled={voice || isPlaced || landing || arriving || introBlocked}
                    onClick={() => tapTile(tile.id, tile.text)}
                    className={cn(
                      "max-w-full will-change-transform focus:outline-none",
                      isDanger && !isPlaced && !hidden && "animate-danger-jiggle",
                    )}
                  >
                    <span className="animate-float-gentle flex items-center" style={floatStyle}>
                      {theme === "shark" && !hidden ? (
                        <svg
                          viewBox="0 0 14 24"
                          className="ts-tail-wag -mr-1.5 h-6 w-3.5 shrink-0"
                          aria-hidden="true"
                        >
                          <path d="M14,12 L1,2 L4,12 L1,22 Z" fill={isLit ? "#4f46e5" : fish.fin} />
                        </svg>
                      ) : null}

                      <span
                        style={
                          theme === "sail" && !hidden && !isLit
                            ? {
                                backgroundImage: `url('${getPlankSrc(tile.text, n)}')`,
                                backgroundSize: "100% 100%",
                                backgroundRepeat: "no-repeat",
                              }
                            : undefined
                        }
                        className={cn(
                          "relative flex min-h-11 animate-pop-in items-center justify-center px-3 py-1.5 text-center text-sm leading-tight font-bold break-words transition-colors",
                          theme === "shark"
                            ? "rounded-full border-2"
                            : theme === "gas"
                              ? "rounded-full border-2"
                              : theme === "dino"
                                ? "rounded-lg border-2 border-b-4"
                                : theme === "coffee"
                                  ? "overflow-hidden rounded-lg border-2 pt-2.5"
                                  : theme === "escape"
                                    ? "rounded-lg border-2 border-cyan-400/80"
                                    : theme === "hacker"
                                      ? "rounded-lg border-2 border-emerald-400/80 font-mono"
                                      : theme === "boss"
                                        ? "rounded-lg border-2 border-fuchsia-400/80"
                                        : "rounded-xl",
                          hidden
                            ? isDarkTheme
                              ? "border-2 border-dashed border-indigo-300/45 bg-indigo-950/40 text-transparent opacity-60"
                              : "border-2 border-dashed border-slate-400/50 bg-white/40 text-transparent opacity-55"
                            : theme === "shark"
                              ? cn(fish.body, "shadow-sm active:translate-y-0.5")
                              : theme === "gas"
                                ? cn(
                                    "bg-white/90 text-slate-900 shadow-sm active:translate-y-0.5",
                                    stageMood >= 2 ? "border-lime-500" : "border-sky-300",
                                  )
                                : theme === "dino"
                                  ? "border-amber-700/75 bg-amber-50 text-amber-950 shadow-sm active:translate-y-0.5"
                                  : theme === "coffee"
                                    ? "border-amber-300 bg-[#fffdf7] text-amber-950 shadow-sm active:translate-y-0.5"
                                    : theme === "escape"
                                      ? "bg-slate-900/95 text-cyan-50 shadow-[0_0_10px_rgba(34,211,238,0.28)]"
                                      : theme === "hacker"
                                        ? "bg-slate-950/95 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.28)]"
                                        : theme === "boss"
                                          ? "bg-purple-950/95 text-fuchsia-100 shadow-[0_0_10px_rgba(217,70,239,0.28)]"
                                          : theme === "rocket"
                                            ? "border-2 border-amber-300/60 bg-slate-900/95 text-amber-100"
                                            : theme === "sail"
                                              ? cn(
                                                  "border-0 bg-transparent text-amber-950 drop-shadow-sm active:translate-y-0.5",
                                                  sailRowLayout.tileClass,
                                                )
                                              : "block-3d bg-white text-slate-900 shadow-sm hover:brightness-[0.98] active:translate-y-0.5",
                          isLit && "block-3d border-primary bg-primary text-primary-foreground opacity-100",
                          shakeTile === tile.id && "animate-shake bg-destructive text-destructive-foreground",
                        )}
                      >
                        {theme === "gas" && !hidden && !isLit ? (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1 left-2.5 h-2 w-3.5 rounded-full bg-white/90 opacity-85"
                          />
                        ) : null}

                        {theme === "coffee" && !hidden && !isLit ? (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
                            style={{ backgroundColor: stripe }}
                          />
                        ) : null}

                        {showKeyBadge ? (
                          <span
                            className={cn(
                              "absolute hidden items-center justify-center rounded-full border font-bold shadow-xs sm:inline-flex",
                              theme === "sail"
                                ? "-top-1 -left-1 size-4.5 border-amber-400/80 bg-amber-50/95 text-[10px] text-amber-900"
                                : "-top-2 -left-1.5 size-4.5 border-slate-300 bg-white text-[10px] text-slate-600",
                            )}
                          >
                            {n + 1}
                          </span>
                        ) : null}

                        {theme === "sail" && !hidden && !isLit ? (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-1 -bottom-1 h-2 rounded-full bg-white/55 blur-[1px]"
                          />
                        ) : null}

                        <span className={cn(hidden && "invisible")}>{tile.text}</span>

                        {theme === "shark" && !hidden ? (
                          <span className="ml-1.5 inline-flex shrink-0 items-center gap-0.5" aria-hidden="true">
                            <span className="inline-flex size-2.5 items-center justify-center rounded-full bg-slate-900">
                              <span className="size-1 rounded-full bg-white" />
                            </span>
                            {stageMood >= 2 && !isLit ? (
                              <span className="inline-block h-2.5 w-1.5 rounded-full bg-sky-500" />
                            ) : null}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 토끼 항해(sail) 전용 트랙 */}
            {theme === "sail" ? (
              <SailBridgeTrack
                stage={stage}
                phase={phase}
                cleared={cleared}
                goal={activeGoal}
                stageMood={stageMood}
                voice={voice}
                slotFilledCount={slotFilledCount}
                slotTotal={slotTotal}
                clearedItems={clearedList}
                sailIntroStep={sailIntroStep}
                sailRunKey={sailRunKey}
                sailDamagedFlash={sailDamagedFlash}
                sailHappyFlash={sailHappyFlash}
                sailHappyTick={sailHappyTick}
                sailArrived={sailArrived}
                sailUpgrade={sailUpgrade}
                onReplay={(text, idx) => {
                  replayAudio(text, 0.94);
                  setCoachMsg(`다리 #${idx + 1}: ${text}`);
                }}
              />
            ) : null}

            {/* 하단 공격 레이어 (토끼 항해 인트로·완공 달리기 중 숨김) */}
            <div
              ref={attackElRef}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-x-0 bottom-0 z-20 transition-opacity duration-300",
                theme === "sail" && (introBlocked || arriving)
                  ? "opacity-0"
                  : freezeLeft > 0 && "opacity-75 saturate-50",
              )}
              style={{ height: "0px" }}
            >
              {isUpgradedTheme(theme) ? (
                <ThemeRisingHazard theme={theme} mood={stageMood} hit={landing} clearing={clearing} />
              ) : (
                <AttackVisual
                  theme={theme}
                  mood={stageMood}
                  danger={isDanger || isWarn}
                  hit={landing}
                />
              )}
            </div>
          </div>

          {/* 오른쪽 진행 타워: 토끼 항해는 등대 섬 확보를 위해 숨김 */}
          {theme === "dino" ? (
            <DinoChaseRail
              cleared={cleared}
              goal={activeGoal}
              clearedItems={clearedList}
              mood={stageMood}
              clearing={clearing}
              hit={landing}
              onReplay={(text, idx) => {
                replayAudio(text, 0.94);
                setCoachMsg(`탈출 #${idx + 1}: ${text}`);
              }}
            />
          ) : theme === "sail" ? null : (
            <aside
              aria-label={`${themeMeta.rewardName} ${cleared}/${activeGoal}`}
              className={cn(
                "z-30 flex w-12 shrink-0 flex-col items-center justify-between border-l px-1 py-2",
                isDarkTheme
                  ? "border-indigo-500/40 bg-slate-950/75 text-cyan-200"
                  : "border-white/70 bg-white/65 text-slate-700 backdrop-blur-xs",
              )}
            >
              <span className="text-[10px] font-extrabold tabular-nums">
                {cleared}/{activeGoal}
              </span>
              <div
                className={cn(
                  "flex flex-1 flex-col-reverse items-center justify-center py-1",
                  activeGoal > 6 ? "gap-1" : "gap-1.5",
                )}
              >
                {Array.from({ length: activeGoal }, (_, idx) => {
                  const earned = clearedList[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!earned}
                      title={earned ? `완성 #${idx + 1}: ${earned.text}` : `${idx + 1}번째 보상 대기`}
                      onClick={() => {
                        if (!earned) return;
                        replayAudio(earned.text, 0.94);
                        setCoachMsg(`보상 #${idx + 1}: ${earned.text}`);
                      }}
                      className={cn(
                        "grid place-items-center rounded-lg border-2 transition-all",
                        activeGoal > 6 ? "size-7 text-sm" : "size-9 text-base",
                        earned
                          ? isDarkTheme
                            ? "animate-snap border-amber-400 bg-amber-400/20 shadow-[0_0_8px_rgba(251,191,36,0.45)]"
                            : "animate-snap border-amber-300 bg-amber-50 shadow-xs"
                          : isDarkTheme
                            ? "border-dashed border-indigo-400/40 bg-slate-900/50 text-[10px] text-indigo-300/60"
                            : "border-dashed border-slate-300/80 bg-white/40 text-[10px] text-slate-400",
                      )}
                    >
                      {earned ? themeMeta.rewardEmoji : idx + 1}
                    </button>
                  );
                })}
              </div>
              <span className="text-[9px] font-bold opacity-80">보상</span>
            </aside>
          )}
        </div>

        {/* 하단 문장 슬롯 */}
        {round ? (
          <div
            data-testid={clearing ? "completed" : "frame"}
            className={cn(
              "relative z-30 shrink-0 border-t-2 bg-card/95 px-2 pt-2 pb-2.5",
              clearing || arriving ? "border-success" : landing ? "border-destructive" : "border-border",
              burst && "animate-burst",
            )}
          >
            <p className="mt-0.5 min-h-5 text-center text-xs font-semibold" data-testid="prompt">
              {arriving ? (
                <span className="text-success">
                  {sailArrived ? "우와! 등대 섬 도착 완료! ⭐" : "완성된 다리를 건너 섬으로 달려가는 중…"}
                </span>
              ) : clearing ? (
                <span className="text-success">
                  {hasUpgradePrompt && upgSentence?.easyAlt ? (
                    <>
                      업그레이드 완성!{" "}
                      <span className="font-normal text-muted-foreground line-through">{upgSentence.easyAlt}</span> →{" "}
                      <b>{fullSentence(round.sentence)}</b>
                    </>
                  ) : (
                    <>완성! {fullSentence(round.sentence)}</>
                  )}
                </span>
              ) : landing ? (
                <span className="text-destructive">
                  {themeMeta.hitText} 정답: {fullSentence(round.sentence)}
                </span>
              ) : phase === "settling" ? null : labelled && activeSlot ? (
                <span className={ROLE_TEXT[activeSlot.role]}>
                  {ROLE_LABEL[activeSlot.role]}를 찾아 누르세요 — {ROLE_HINT[activeSlot.role]}
                </span>
              ) : voice && phase === "playing" ? (
                <span className="inline-flex max-w-full items-center gap-1 text-primary">
                  <Mic className={cn("size-3.5 shrink-0", !ttsPlaying && "animate-pulse")} />
                  <span className="truncate" data-testid="heard">
                    {ttsPlaying
                      ? "질문 재생 중… 끝난 뒤 말씀해 주세요"
                      : heard
                        ? `“${heard}”`
                        : hasUpgradePrompt
                          ? "질문에 맞는 업그레이드 문장을 말해 보세요!"
                          : stage === "speak"
                            ? "위 한글 뜻을 보고 문장을 말해 보세요!"
                            : "힌트를 보고 문장 전체를 말해 보세요!"}
                  </span>
                </span>
              ) : activeSlot ? (
                <span className="text-muted-foreground">
                  {nextEmpty + 1}번째에 올 덩어리를 누르세요
                  <span className="hidden sm:inline"> (숫자키 1–{round.tiles.length})</span>
                  {stage !== "place" && (micBlocked || !canHear) ? " · 마이크 미사용" : ""}
                </span>
              ) : null}
            </p>
            <div className="mt-1.5 flex flex-nowrap items-end justify-center gap-1">
              {round.slots.map((slot, i) => {
                const tile = tileById(placed[i]);
                const isActive =
                  phase === "playing" && !tile && i === (labelled ? active : placed.indexOf(null));
                const isWrong = wrong.includes(i);
                return (
                  <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-0.5">
                    {showLabels ? (
                      <span className={cn("text-center text-[10px] leading-tight font-semibold", ROLE_TEXT[slot.role])}>
                        {ROLE_LABEL[slot.role]}
                      </span>
                    ) : null}
                    <button
                      ref={(el) => {
                        slotEls.current[i] = el;
                      }}
                      type="button"
                      data-testid="slot"
                      data-filled={tile ? "true" : "false"}
                      aria-label={labelled ? `${ROLE_LABEL[slot.role]} 칸` : `${i + 1}번째 칸`}
                      onClick={() => tapSlot(i)}
                      className={cn(
                        "flex min-h-11 w-full min-w-0 items-center justify-center rounded-md border-2 border-dashed bg-well/60 px-0.5 py-0.5",
                        labelled ? ROLE_BORDER[slot.role] : "border-border",
                        isActive && "ring-3 ring-ring",
                        isWrong && "animate-shake bg-destructive",
                      )}
                    >
                      {tile ? (
                        <span
                          className={cn(
                            "block-3d flex min-h-10 w-full animate-snap items-center justify-center rounded-md px-1 py-1 text-center text-xs leading-tight font-bold break-words text-foreground",
                            ROLE_BG[slot.role],
                          )}
                        >
                          {tile.text}
                        </span>
                      ) : null}
                    </button>
                  </div>
                );
              })}
            </div>
            {voice && micReady && phase === "playing" ? (
              <button
                type="button"
                onClick={() => setTapRound(true)}
                className="mx-auto mt-2 block rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
              >
                지금은 말하기 어려워요 · 눌러서 하기
              </button>
            ) : null}
          </div>
        ) : null}

        {needMic ? (
          <div className="absolute inset-0 z-40 grid place-items-center bg-background/88 p-5">
            <div className="flex w-full max-w-xs flex-col items-center gap-3 text-center">
              <CarrieAvatar size="md" />
              <p className="font-display text-2xl font-extrabold tracking-tight text-foreground">이제 말로 도전해요!</p>
              <p className="text-sm text-muted-foreground">
                {stage === "speak"
                  ? "질문 재생이 끝나면 마이크가 열려요. 이어폰 사용 시 더 정확해요!"
                  : "힌트만 보여요. 문장 전체를 말하면 가려진 단어가 열려요."}
              </p>
              <button
                type="button"
                onClick={startMic}
                className="block-3d inline-flex h-12 items-center gap-2 rounded-md bg-primary px-6 font-bold text-primary-foreground"
              >
                <Mic className="size-5" />
                말하기 시작
              </button>
              <button
                type="button"
                onClick={() => setTapRound(true)}
                className="text-xs text-muted-foreground underline underline-offset-2"
              >
                지금은 말하기 어려워요 · 눌러서 하기
              </button>
            </div>
          </div>
        ) : null}

        {phase === "paused" ? (
          <div className="absolute inset-0 z-40 grid place-items-center bg-background/85">
            <button
              type="button"
              onClick={() => setPhaseNow("playing")}
              className="block-3d rounded-md bg-primary px-6 py-3 font-display text-xl font-extrabold tracking-tight text-primary-foreground"
            >
              계속하기
            </button>
          </div>
        ) : null}
      </div>

      {/* 게임 중 테마 선택 팝업 */}
      {themeModalOpen && onThemeChange && !lockTheme ? (
        <div
          role="dialog"
          aria-label="테마 선택"
          onClick={() => setThemeModalOpen(false)}
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-card p-4 shadow-xl ring-1 ring-border"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-foreground">테마 선택 (총 {THEME_LIST.length}종)</h2>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setThemeModalOpen(false)}
                className="grid size-7 place-items-center rounded-md bg-secondary text-secondary-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3 flex gap-1 rounded-lg bg-muted p-1">
              {THEME_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setModalGroup(g.id)}
                  className={cn(
                    "flex-1 rounded-md py-1.5 text-xs font-bold transition-colors",
                    modalGroup === g.id
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {g.emoji} {g.label}
                </button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {modalThemes.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onThemeChange(opt.id);
                    setThemeModalOpen(false);
                  }}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl border-2 p-2.5 text-left transition-colors",
                    theme === opt.id
                      ? "border-primary bg-primary/10"
                      : "border-border bg-background hover:bg-muted/60",
                  )}
                >
                  <span className="text-2xl">{opt.emoji}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-foreground">{opt.label}</span>
                    <span className="block truncate text-[10px] text-muted-foreground">{opt.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* 미션 클리어 성과 화면 */}
      {phase === "clear" ? (
        <div
          role="dialog"
          aria-label="미션 클리어"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-background/92 p-3 sm:p-4"
          style={
            theme === "sail"
              ? {
                  backgroundColor: "#38bdf8",
                  backgroundImage:
                    "url('/sail-arrival.png'), linear-gradient(180deg, #bae6fd 0%, #38bdf8 55%, #0284c7 100%)",
                  backgroundSize: "cover, cover",
                  backgroundPosition: "center, center",
                  backgroundRepeat: "no-repeat, no-repeat",
                }
              : undefined
          }
        >
          <div className="my-auto w-full max-w-sm rounded-2xl bg-card/90 p-4 shadow-lg ring-1 ring-border backdrop-blur-xs">
            <div className="flex flex-col items-center">
              {theme === "sail" ? (
                <img
                  src="/rabbit-star.png"
                  alt="섬 도착 성공"
                  className="h-20 w-auto animate-bounce object-contain drop-shadow-md"
                />
              ) : (
                <CarrieAvatar size="lg" />
              )}
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-3 py-0.5 text-xs font-extrabold text-success">
                  <Trophy className="size-3.5" />
                  {theme === "escape"
                    ? "ESCAPE COMPLETE!"
                    : theme === "dino"
                      ? "CAMP REACHED!"
                      : theme === "sail"
                        ? "🏝️ 섬 도착 성공!"
                        : isRetryMode
                          ? "오답 정복 완료!"
                          : "STAGE CLEAR!"}
                </span>
                {streakDays > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-700">
                    <Flame className="size-3.5" /> {streakDays}일 연속
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-2xl tracking-widest text-amber-400" aria-label={`별 ${stars}개`}>
                {"★".repeat(stars)}
                <span className="text-border">{"★".repeat(3 - stars)}</span>
              </p>
              <h2 className="mt-0.5 text-center font-display text-xl font-extrabold text-foreground">
                {themeMeta.rewardEmoji} {activeGoal}문장 모두 정복했어요!
              </h2>
              <p className="mt-0.5 text-center text-xs text-muted-foreground">
                점수 <span className="font-bold text-primary">{score}</span> · 모은 보상 {themeMeta.rewardEmoji.repeat(Math.min(5, cleared))}
              </p>
            </div>

            <ScorePanel appMode={appMode} level={level} score={score} cleared={cleared} />

            <div className="mt-3">
              <h3 className="flex items-center gap-1 text-xs font-bold text-foreground">
                <Sparkles className="size-3.5 text-primary" /> 오늘 입으로 완성한 {cleared}문장
              </h3>
              <ul className="mt-1.5 max-h-36 space-y-1.5 overflow-y-auto text-xs">
                {clearedList.map((item, idx) => (
                  <li
                    key={`${idx}-${item.text}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-muted px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="font-bold break-words text-foreground">
                        {themeMeta.rewardEmoji} {item.text}
                      </p>
                      {item.ko ? <p className="mt-0.5 text-[11px] text-muted-foreground">{item.ko}</p> : null}
                    </div>
                    <span className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label="일반 속도로 듣기"
                        onClick={() => replayAudio(item.text, 0.94)}
                        className="grid size-7 place-items-center rounded bg-card text-foreground ring-1 ring-border"
                      >
                        <Volume2 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => replayAudio(item.text, 0.78)}
                        className="h-7 rounded bg-card px-1.5 text-[10px] font-bold text-muted-foreground ring-1 ring-border"
                      >
                        0.8×
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExit}
                className="h-10 rounded-md bg-secondary text-sm font-semibold text-secondary-foreground"
              >
                처음으로
              </button>
              <button
                type="button"
                disabled={loadingNextSet}
                onClick={() => (onNextSet ? onNextSet() : restart())}
                className="block-3d h-10 rounded-md bg-primary text-sm font-bold text-primary-foreground disabled:opacity-60"
              >
                {loadingNextSet ? "새 문장 준비 중…" : `새 ${goalCount}문장 도전`}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 3회 실패 시 성취 리포트 + 틀린 문장 집중 복습 */}
      {phase === "over" ? (
        <div
          role="dialog"
          aria-label="오늘의 성취 및 오답 복습"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-background/92 p-3 sm:p-4"
        >
          <div className="my-auto w-full max-w-sm rounded-2xl bg-card p-5 shadow-lg ring-1 ring-border">
            <div className="flex flex-col items-center text-center">
              <CarrieAvatar size="md" />
              <span className="mt-2 rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-bold text-indigo-700">
                오늘의 성취 리포트
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-foreground">
                {cleared > 0
                  ? `오늘 ${cleared}문장 완성! 잘했어요 👏`
                  : "워밍업 완료! 이제 감이 잡힐 거예요"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                완성 <b className="text-success">{cleared}문장</b> · 놓친 문장{" "}
                <b className="text-destructive">{missedSentences.length}문장</b> · 점수{" "}
                <b className="text-primary">{score}</b>
              </p>
              {cleared > 0 ? (
                <p className="mt-1.5 text-lg" aria-label="모은 보상">
                  {themeMeta.rewardEmoji.repeat(cleared)}
                </p>
              ) : null}
            </div>

            {clearedList.length > 0 ? (
              <div className="mt-3">
                <h3 className="text-xs font-bold text-success">✓ 방금 완성한 문장</h3>
                <ul className="mt-1 max-h-24 space-y-1 overflow-y-auto text-xs">
                  {clearedList.map((item, i) => (
                    <li key={`${i}-${item.text}`} className="rounded bg-success/10 px-2.5 py-1.5 font-semibold text-foreground">
                      {themeMeta.rewardEmoji} {item.text}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {missedSentences.length > 0 ? (
              <div className="mt-3">
                <h3 className="text-xs font-bold text-destructive">다시 연습할 문장 ({missedSentences.length}개)</h3>
                <ul className="mt-1 max-h-36 space-y-1.5 overflow-y-auto text-xs">
                  {missedSentences.map((s) => {
                    const text = fullSentence(s);
                    return (
                      <li key={s.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted px-2.5 py-1.5">
                        <div className="min-w-0">
                          <p className="font-bold break-words text-foreground">{text}</p>
                          {s.ko ? <p className="text-[11px] text-muted-foreground">{s.ko}</p> : null}
                        </div>
                        <span className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label="일반 속도로 듣기"
                            onClick={() => replayAudio(text, 0.94)}
                            className="grid size-7 place-items-center rounded bg-card text-foreground ring-1 ring-border"
                          >
                            <Volume2 className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => replayAudio(text, 0.78)}
                            className="h-7 rounded bg-card px-1.5 text-[10px] font-bold text-muted-foreground ring-1 ring-border"
                          >
                            0.8×
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {missedSentences.length > 0 ? (
              <button
                type="button"
                onClick={startRetryMissed}
                className="block-3d mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-extrabold text-primary-foreground"
              >
                <RotateCcw className="size-4" />
                놓친 {missedSentences.length}문장만 다시 연습하기
              </button>
            ) : null}

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExit}
                className="h-10 rounded-md bg-secondary text-xs font-semibold text-secondary-foreground"
              >
                처음으로
              </button>
              <button
                type="button"
                disabled={loadingNextSet}
                onClick={() => (onNextSet ? onNextSet() : restart())}
                className="h-10 rounded-md bg-muted text-xs font-bold text-foreground ring-1 ring-border disabled:opacity-60"
              >
                {loadingNextSet ? "새 문장 준비 중…" : `새 ${goalCount}문장 처음부터`}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
