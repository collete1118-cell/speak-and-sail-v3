import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Clock,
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
  scoreFor,
  type SentenceSource,
  shuffle,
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
  { id: "kids", label: "Kids", emoji: "🎈" },
  { id: "teen", label: "Teens", emoji: "⚡" },
  { id: "adult", label: "Adults", emoji: "💼" },
];

export const THEME_META: Record<GameTheme, ThemeOption> = {
  // Kids (5)
  shark: {
    id: "shark",
    audience: "kids",
    emoji: "🦈",
    label: "Shark Rescue",
    desc: "Save the fish",
    rewardEmoji: "🐠",
    rewardName: "Fish Tank",
    hitText: "Splash! The shark leaped up and snapped the fish!",
    isDark: false,
  },
  gas: {
    id: "gas",
    audience: "kids",
    emoji: "💨",
    label: "Fart Escape",
    desc: "Clear the room",
    rewardEmoji: "💨",
    rewardName: "Fresh Air",
    hitText: "Pffft! The room filled up with gas!",
    isDark: false,
  },
  dino: {
    id: "dino",
    audience: "kids",
    emoji: "🦖",
    label: "Dino Chase",
    desc: "Outrun the T-Rex",
    rewardEmoji: "🥩",
    rewardName: "Camp Steps",
    hitText: "Roar! The T-Rex caught right up to the jeep!",
    isDark: false,
  },
  cat: {
    id: "cat",
    audience: "kids",
    emoji: "🐱",
    label: "Cat Fishing",
    desc: "Cute kitty",
    rewardEmoji: "🐟",
    rewardName: "Fish Basket",
    hitText: "Meow! The cat swatted the block away!",
    isDark: false,
  },
  sail: {
    id: "sail",
    audience: "kids",
    emoji: "⛵",
    label: "Speak & Sail",
    desc: "Lighthouse Island",
    rewardEmoji: "⭐",
    rewardName: "Island Star",
    hitText: "Waves cracked the bridge! Let's try again!",
    isDark: false,
  },
  // Teens (4)
  escape: {
    id: "escape",
    audience: "teen",
    emoji: "🚪",
    label: "Escape Room",
    desc: "Keys & doors",
    rewardEmoji: "🔑",
    rewardName: "Escape Key",
    hitText: "Alarm triggered! The iron door locked again!",
    isDark: true,
  },
  parkour: {
    id: "parkour",
    audience: "teen",
    emoji: "🏃",
    label: "Parkour",
    desc: "Speed run",
    rewardEmoji: "⚡",
    rewardName: "Booster",
    hitText: "So close! Caught on the jump barrier!",
    isDark: false,
  },
  hacker: {
    id: "hacker",
    audience: "teen",
    emoji: "💻",
    label: "Hacker",
    desc: "Cyber defense",
    rewardEmoji: "🛡️",
    rewardName: "Firewall",
    hitText: "Intrusion detected! Hit the scanline!",
    isDark: true,
  },
  boss: {
    id: "boss",
    audience: "teen",
    emoji: "🐉",
    label: "Boss Raid",
    desc: "Epic challenge",
    rewardEmoji: "⚔️",
    rewardName: "Hero Sword",
    hitText: "Boss hit landed! Counter next turn!",
    isDark: true,
  },
  // Adults (4)
  arcade: {
    id: "arcade",
    audience: "adult",
    emoji: "✨",
    label: "Carrie Studio",
    desc: "Classic lavender",
    rewardEmoji: "🎁",
    rewardName: "Gift Box",
    hitText: "Time's up! Review the answer and move on.",
    isDark: false,
  },
  coffee: {
    id: "coffee",
    audience: "adult",
    emoji: "☕",
    label: "Coffee Break",
    desc: "Time-attack cafe",
    rewardEmoji: "☕",
    rewardName: "Served",
    hitText: "The customer got tired of waiting and left!",
    isDark: false,
  },
  rocket: {
    id: "rocket",
    audience: "adult",
    emoji: "🚀",
    label: "Rocket Launch",
    desc: "Countdown",
    rewardEmoji: "⭐",
    rewardName: "Star",
    hitText: "Countdown ended! Keep the key phrase in mind.",
    isDark: true,
  },
  elevator: {
    id: "elevator",
    audience: "adult",
    emoji: "🏢",
    label: "Elevator Pitch",
    desc: "Speech pitch",
    rewardEmoji: "🏆",
    rewardName: "Top Floor",
    hitText: "Doors closing! Nail it cleanly on the next floor.",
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
type DockMood =
  | "think"
  | "speak"
  | "worry"
  | "relieved"
  | "oops"
  | "correct"
  | "proud"
  | "cheer"
  | "star";

interface ActiveSlot {
  role: Role;
  text: string;
  chunkIndex: number;
}

interface ActiveTile {
  id: string;
  text: string;
  slotIndex: number;
}

interface WordRoundData {
  slots: ActiveSlot[];
  tiles: ActiveTile[];
}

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

const ROLE_LABEL_EN: Record<Role, string> = {
  S: "Subject",
  AUX: "Aux Verb",
  V: "Verb",
  O: "Object",
  IO: "IO",
  DO: "DO",
  C: "Complement",
  OC: "OC",
  M: "Modifier",
  CONJ: "Conj.",
  Q: "Q-Word",
};

const ROLE_HINT_EN: Record<Role, string> = {
  S: "Who or what?",
  AUX: "can / will / do…",
  V: "Action or state",
  O: "Whom or what?",
  IO: "To whom?",
  DO: "What thing?",
  C: "Describes S",
  OC: "Describes O",
  M: "When / where / how",
  CONJ: "Connects parts",
  Q: "Question word",
};

const STAGE_LABEL_EN: Record<Stage, string> = {
  place: "Build",
  speak: "Speak",
  hint: "Hint",
};

const LEVEL_LABEL_MAP: Record<string, string> = {
  입문: "Starter",
  초급: "Beginner",
  중급: "Intermediate",
  고급: "Advanced",
  실전: "Pro",
};

const VOICE_LABEL_MAP: Record<string, string> = {
  "미국 여성": "US Female",
  "미국 남성": "US Male",
  "영국 여성": "UK Female",
  "영국 남성": "UK Male",
  "호주 여성": "AU Female",
  "호주 남성": "AU Male",
  "캐나다 여성": "CA Female",
  기본: "Default",
};

function toEnglishLevelLabel(label: string): string {
  return LEVEL_LABEL_MAP[label] ?? label;
}

function toEnglishVoiceLabel(label: string): string {
  return VOICE_LABEL_MAP[label] ?? label;
}

const SOURCE_BADGE: Record<SentenceSource, { label: string; className: string }> = {
  doc: { label: "My Lesson", className: "bg-role-s-soft text-role-s" },
  quiz_miss: { label: "Quiz Miss", className: "bg-role-v-soft text-role-v" },
  level_core: { label: "Core Upgrade", className: "bg-role-aux-soft text-role-aux" },
  instatoon: { label: "Webtoon", className: "bg-role-o-soft text-role-o" },
  game_miss: { label: "Review Miss", className: "bg-role-m-soft text-role-m" },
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
const WAVE_VOL_KEY = "speak-and-sail:wave-vol";
const DEFAULT_WAVE_VOL = 25;
const MAX_WAVE_GAIN = 0.22;

// Speak & Sail intro & bridge upgrade timings (ms)
const SAIL_DRIFT_MS = 2600;
const SAIL_RELIEVED_MS = 1400;
const SAIL_WORRY_MS = 1750;
const SAIL_UPGRADE_FLY_MS = 920;
const SAIL_UPGRADE_DOCK_MS = 1360;
const SAIL_UPGRADE_HOLD_MS = 1720;

// Speak & Sail sprite candidates (.png with safe fallbacks)
const SAIL_SPRITE_CANDIDATES = {
  raftEmpty: ["/raft-empty.png"],
  raftDriftFallback: ["/raft-empty.png", "/rabbit-raft.png"],
  panic: ["/rabbit-panic.png", "/rabbit-oops.png", "/rabbit-think.png"],
  relieved: ["/rabbit-relieved.png", "/rabbit-idle.png"],
  worry: ["/rabbit-worry.png", "/rabbit-think.png", "/rabbit-idle.png"],
  think: ["/rabbit-think.png", "/rabbit-idle.png"],
  speak: ["/rabbit-speak.png", "/rabbit-think.png", "/rabbit-idle.png"],
  correct: ["/rabbit-correct.png", "/rabbit-proud.png", "/rabbit-idle.png"],
  proud: ["/rabbit-proud.png", "/rabbit-correct.png", "/rabbit-idle.png"],
  cheer: ["/rabbit-cheer.png", "/rabbit-idle.png"],
  oops: ["/rabbit-oops.png", "/rabbit-worry.png", "/rabbit-think.png"],
  star: ["/rabbit-star.png", "/rabbit-cheer.png", "/rabbit-idle.png"],
  walk: ["/rabbit-walk.png", "/rabbit-idle.png"],
} as const;

// Priority preload & decode list for Speak & Sail assets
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
  "/rabbit-think.png",
  "/rabbit-speak.png",
  "/rabbit-correct.png",
  "/rabbit-proud.png",
  "/rabbit-cheer.png",
  "/rabbit-oops.png",
  "/rabbit-walk.png",
  "/rabbit-star.png",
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

// Keep decoded images cached in memory to prevent flicker on mood swap or restart
const sailImageCache = new Map<string, HTMLImageElement>();

// Auto layout per plank row count (1 / 2 / 3 / 4 rows for split-word tap mode)
// Extra bottom padding centers text visually on the top face of the 3D wooden plank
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
  4: {
    top: "20%",
    wrapClass: "gap-x-1 gap-y-1 px-1.5",
    tileClass: "min-h-8 px-2.5 pt-0.5 pb-2.5 text-[12px]",
  },
} as const;

// Deeper ocean dual-wave palette for stronger urgency while keeping background visible (no gray seam)
const SAIL_WAVE_PALETTES = [
  {
    foam: "rgba(255,255,255,0.88)",
    crest: "rgba(14,96,172,0.34)",
    backWave: "rgba(56,189,248,0.32)",
    bodyEnd: "rgba(8,56,120,0.48)",
    rollDur: "4.6s",
    backRollDur: "6.8s",
  },
  {
    foam: "rgba(255,255,255,0.92)",
    crest: "rgba(12,68,148,0.48)",
    backWave: "rgba(96,165,250,0.36)",
    bodyEnd: "rgba(7,38,104,0.62)",
    rollDur: "3.2s",
    backRollDur: "4.8s",
  },
  {
    foam: "rgba(255,255,255,0.96)",
    crest: "rgba(15,42,118,0.62)",
    backWave: "rgba(59,130,246,0.38)",
    bodyEnd: "rgba(8,22,74,0.74)",
    rollDur: "2.2s",
    backRollDur: "3.4s",
  },
  {
    foam: "rgba(255,255,255,1)",
    crest: "rgba(10,20,76,0.74)",
    backWave: "rgba(99,102,241,0.42)",
    bodyEnd: "rgba(4,10,48,0.84)",
    rollDur: "1.4s",
    backRollDur: "2.2s",
  },
] as const;

const slotOfTile = (tileId: string) => Number(tileId.slice(tileId.lastIndexOf("-") + 1));

/** Split chunked round into individual word slots + shuffled word tiles for Stage 2/3 tap fallback */
function buildWordRoundData(r: Round): WordRoundData {
  const orderedChunks = r.slots.map((slot, chunkIndex) => {
    const matchedTile = r.tiles.find((t) => slotOfTile(t.id) === chunkIndex);
    return {
      role: slot.role,
      text: matchedTile?.text ?? "",
      chunkIndex,
    };
  });

  const wordSlots: ActiveSlot[] = [];
  for (const chunk of orderedChunks) {
    const words = chunk.text.trim().split(/\s+/).filter(Boolean);
    for (const w of words) {
      wordSlots.push({
        role: chunk.role,
        text: w,
        chunkIndex: chunk.chunkIndex,
      });
    }
  }

  if (wordSlots.length === 0) {
    const fallbackWords = fullSentence(r.sentence).trim().split(/\s+/).filter(Boolean);
    fallbackWords.forEach((w, idx) => {
      const clampedIdx = Math.min(idx, Math.max(0, r.slots.length - 1));
      wordSlots.push({
        role: r.slots[clampedIdx]?.role ?? "S",
        text: w,
        chunkIndex: clampedIdx,
      });
    });
  }

  const rawTiles: ActiveTile[] = wordSlots.map((ws, i) => ({
    id: `w-${r.sentence.id}-${i}`,
    text: ws.text,
    slotIndex: i,
  }));

  let shuffled = shuffle(rawTiles);
  if (
    shuffled.length > 1 &&
    shuffled.every((t, i) => t.text.toLowerCase() === (wordSlots[i]?.text.toLowerCase() ?? ""))
  ) {
    shuffled = [...shuffled.slice(1), shuffled[0]!];
  }

  return { slots: wordSlots, tiles: shuffled };
}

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

// ---------- Synthesized Audio for Speak & Sail (Animal Crossing DIY woodworking + Ambient Ocean Waves) ----------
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

// Ambient ocean wave controller (seamless pink-noise surf with slow rolling LFO)
interface SailOceanNodes {
  noise: AudioBufferSourceNode;
  lfo: OscillatorNode;
  masterGain: GainNode;
}
let sailOceanNodes: SailOceanNodes | null = null;

function createSeamlessPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
    b6 = white * 0.115926;
  }

  // Smooth crossfade at loop boundary so there is zero click
  const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.25), Math.floor(length / 4));
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    data[length - fadeSamples + i] =
      data[length - fadeSamples + i]! * (1 - t) + data[i]! * t;
  }

  return buffer;
}

function ensureSailOceanStarted(ctx: AudioContext): SailOceanNodes | null {
  if (sailOceanNodes) return sailOceanNodes;
  try {
    const noise = ctx.createBufferSource();
    noise.buffer = createSeamlessPinkNoiseBuffer(ctx, 4);
    noise.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 420;
    lowpass.Q.value = 0.7;

    const swellGain = ctx.createGain();
    swellGain.gain.value = 0.65;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    // Slow 6.6-second surf swell LFO modulating filter warmth and amplitude
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.15;

    const lfoFilterDepth = ctx.createGain();
    lfoFilterDepth.gain.value = 250;
    lfo.connect(lfoFilterDepth);
    lfoFilterDepth.connect(lowpass.frequency);

    const lfoAmpDepth = ctx.createGain();
    lfoAmpDepth.gain.value = 0.30;
    lfo.connect(lfoAmpDepth);
    lfoAmpDepth.connect(swellGain.gain);

    noise.connect(lowpass);
    lowpass.connect(swellGain);
    swellGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    noise.start();
    lfo.start();

    sailOceanNodes = { noise, lfo, masterGain };
    return sailOceanNodes;
  } catch {
    return null;
  }
}

function updateSailOceanWave(targetGain: number) {
  const safeTarget = Math.max(0.0001, Math.min(MAX_WAVE_GAIN, targetGain));
  if (targetGain <= 0.0001) {
    if (!sailOceanNodes || !sailAudioCtx) return;
    try {
      const now = sailAudioCtx.currentTime;
      sailOceanNodes.masterGain.gain.cancelScheduledValues(now);
      sailOceanNodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.16);
    } catch {
      // ignore audio ramp errors
    }
    return;
  }

  const ctx = getSailAudioCtx();
  if (!ctx) return;
  const nodes = ensureSailOceanStarted(ctx);
  if (!nodes) return;
  try {
    const now = ctx.currentTime;
    nodes.masterGain.gain.cancelScheduledValues(now);
    nodes.masterGain.gain.setTargetAtTime(safeTarget, now, 0.22);
  } catch {
    // ignore audio ramp errors
  }
}

function stopSailOceanWave() {
  if (!sailOceanNodes) return;
  try {
    sailOceanNodes.noise.stop();
    sailOceanNodes.lfo.stop();
    sailOceanNodes.noise.disconnect();
    sailOceanNodes.lfo.disconnect();
    sailOceanNodes.masterGain.disconnect();
  } catch {
    // ignore cleanup errors
  }
  sailOceanNodes = null;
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
  gain.gain.linearRampToValueAtTime(gainPeak, when + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

/** Cozy Animal Crossing-style wooden mallet / plank knock */
function playSailWoodKnock(
  ctx: AudioContext,
  when: number,
  filterFreq: number,
  pitchFrom: number,
  gainPeak: number,
  hollowness = 0.52,
) {
  // Crisp wood-click transient
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * 0.04));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 1.6);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(filterFreq, when);
  filter.Q.setValueAtTime(2.6, when);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(gainPeak * 0.62, when);
  nGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.048);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(when);
  noise.stop(when + 0.055);

  // Warm hollow wooden body thump + overtone knock
  playSailNote(ctx, pitchFrom, when, 0.095, gainPeak, "triangle", pitchFrom * hollowness);
  playSailNote(ctx, pitchFrom * 2.1, when, 0.045, gainPeak * 0.35, "sine", pitchFrom * 1.45);
}

function playSailBridgeUpgradeSfx(st: Stage) {
  const ctx = getSailAudioCtx();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + 0.01;
    if (st === "place") {
      // Step 1 Base: cozy 4-beat hammering ("퉁-탁-퉁-탁!") + cheerful C-E-G chime
      playSailWoodKnock(ctx, t + 0.00, 560, 195, 0.28, 0.48);
      playSailWoodKnock(ctx, t + 0.14, 920, 290, 0.24, 0.55);
      playSailWoodKnock(ctx, t + 0.28, 620, 215, 0.27, 0.48);
      playSailWoodKnock(ctx, t + 0.42, 1080, 330, 0.26, 0.56);
      playSailNote(ctx, 523.25, t + 0.53, 0.18, 0.16, "triangle");
      playSailNote(ctx, 659.25, t + 0.62, 0.20, 0.17, "triangle");
      playSailNote(ctx, 783.99, t + 0.71, 0.28, 0.18, "sine");
    } else if (st === "speak") {
      // Step 2 Deck: brisk 5-beat DIY build ("통-딱-통-딱-통!") + rising D-F#-A-D fanfare
      playSailWoodKnock(ctx, t + 0.00, 740, 230, 0.26, 0.50);
      playSailWoodKnock(ctx, t + 0.11, 1180, 340, 0.24, 0.58);
      playSailWoodKnock(ctx, t + 0.22, 820, 255, 0.26, 0.50);
      playSailWoodKnock(ctx, t + 0.33, 1280, 375, 0.25, 0.58);
      playSailWoodKnock(ctx, t + 0.44, 960, 310, 0.28, 0.52);
      playSailNote(ctx, 587.33, t + 0.53, 0.16, 0.16, "triangle");
      playSailNote(ctx, 739.99, t + 0.61, 0.16, 0.17, "triangle");
      playSailNote(ctx, 880.0, t + 0.69, 0.20, 0.18, "triangle");
      playSailNote(ctx, 1174.66, t + 0.78, 0.32, 0.16, "sine");
    } else {
      // Step 3 Finish: lively 5-beat finale craft + bright island victory chime
      playSailWoodKnock(ctx, t + 0.00, 820, 245, 0.25, 0.52);
      playSailWoodKnock(ctx, t + 0.09, 1240, 360, 0.24, 0.58);
      playSailWoodKnock(ctx, t + 0.18, 940, 285, 0.25, 0.52);
      playSailWoodKnock(ctx, t + 0.28, 1360, 410, 0.26, 0.60);
      playSailWoodKnock(ctx, t + 0.38, 660, 210, 0.30, 0.45);
      playSailNote(ctx, 523.25, t + 0.46, 0.16, 0.17, "triangle");
      playSailNote(ctx, 659.25, t + 0.54, 0.16, 0.17, "triangle");
      playSailNote(ctx, 783.99, t + 0.62, 0.18, 0.18, "triangle");
      playSailNote(ctx, 1046.5, t + 0.70, 0.42, 0.20, "triangle");
      playSailNote(ctx, 1318.5, t + 0.78, 0.34, 0.13, "sine");
      playSailNote(ctx, 1568.0, t + 0.85, 0.40, 0.12, "sine");
    }
  } catch {
    // Audio errors should never interrupt gameplay
  }
}

function playSailBridgeDockSfx(st: Stage) {
  const ctx = getSailAudioCtx();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + 0.01;
    // Solid wooden snap-in ("쿵-딱!") + clear chime
    playSailWoodKnock(ctx, t, 540, 165, 0.28, 0.44);
    playSailWoodKnock(ctx, t + 0.055, 1040, 320, 0.22, 0.56);
    if (st === "place") {
      playSailNote(ctx, 659.25, t + 0.07, 0.16, 0.11, "sine");
    } else if (st === "speak") {
      playSailNote(ctx, 880.0, t + 0.07, 0.18, 0.12, "sine");
    } else {
      playSailNote(ctx, 1046.5, t + 0.06, 0.20, 0.13, "sine");
      playSailNote(ctx, 1318.5, t + 0.12, 0.26, 0.11, "sine");
    }
  } catch {
    // Audio errors should never interrupt gameplay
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

/** Fallback image loader that steps through candidate URLs on error */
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

/** Rising hazard visual for non-upgraded themes */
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
          style={{ top: "-24px" }}
          className="animate-wave-slide pointer-events-none absolute left-3 z-10 h-6 w-6 object-contain opacity-95"
        />
        <img
          src="/prop-buoy.png"
          alt=""
          style={{ top: "-26px" }}
          className="animate-wave-slide pointer-events-none absolute right-3 z-10 h-6 w-6 object-contain opacity-95"
        />
        {hit ? (
          <img
            src="/water-splash.png"
            alt=""
            className="pointer-events-none absolute -top-16 left-1/2 z-20 h-16 w-auto -translate-x-1/2 object-contain drop-shadow-sm"
          />
        ) : null}

        {/* Dual rolling wave crest (clean blend, no gray seam) */}
        <div
          className="pointer-events-none absolute inset-x-0 h-6 overflow-hidden"
          style={{ bottom: "calc(100% - 0.5px)" }}
        >
          {/* Back translucent swell */}
          <svg
            viewBox="0 0 800 24"
            preserveAspectRatio="none"
            className="absolute inset-y-0 left-0 block h-full w-[200%]"
            style={{ animation: `sail-wave-roll-rev ${wavePalette.backRollDur} linear infinite` }}
            aria-hidden="true"
          >
            <path
              d="M0,13 Q50,22 100,13 T200,13 T300,13 T400,13 T500,13 T600,13 T700,13 T800,13 L800,24 L0,24 Z"
              fill={wavePalette.backWave}
            />
          </svg>
          {/* Front wave with crisp white foam stroke */}
          <svg
            viewBox="0 0 800 24"
            preserveAspectRatio="none"
            className="absolute inset-y-0 left-0 block h-full w-[200%]"
            style={{ animation: `sail-wave-roll ${wavePalette.rollDur} linear infinite` }}
            aria-hidden="true"
          >
            <path
              d="M0,12 Q50,2 100,12 T200,12 T300,12 T400,12 T500,12 T600,12 T700,12 T800,12 L800,24 L0,24 Z"
              fill={wavePalette.crest}
            />
            <path
              d="M0,12 Q50,2 100,12 T200,12 T300,12 T400,12 T500,12 T600,12 T700,12 T800,12"
              fill="none"
              stroke={wavePalette.foam}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Matching translucent gradient body (no dark top box-shadow) */}
        <div
          className="h-full w-full transition-colors duration-300"
          style={{
            background: `linear-gradient(180deg, ${wavePalette.crest} 0%, ${wavePalette.bodyEnd} 100%)`,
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
            {hit ? "Meow! Gotcha!" : "Sneaking up…"}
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
      // Ocean gradient fallback while /sail-bg.png loads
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

/** Pick wooden plank sprite based on text length */
function getPlankSrc(text: string, index: number): string {
  const len = text.trim().length;
  if (len <= 5) return "/plank-short.png";
  if (len <= 11) return index % 2 === 0 ? "/plank-medium.png" : "/plank-medium-2.png";
  return "/plank-long.png";
}

/** Speak & Sail track: drift intro -> relieved on pier -> thinking/speaking while solving -> brief correct/proud nod on each right step -> worried on wrong tap -> oops on timeout -> cheer on full sentence completion -> scurry across finished bridge to island */
function SailBridgeTrack({
  stage,
  phase,
  cleared,
  goal,
  stageMood,
  voice,
  isWordTapMode,
  slotFilledCount,
  slotTotal,
  clearedItems,
  sailIntroStep,
  sailRunKey,
  sailDamagedFlash,
  sailStepFlash,
  sailStepTick,
  sailCheerTick,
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
  isWordTapMode: boolean;
  slotFilledCount: number;
  slotTotal: number;
  clearedItems: ClearedItem[];
  sailIntroStep: SailIntroStep;
  sailRunKey: number;
  sailDamagedFlash: boolean;
  sailStepFlash: boolean;
  sailStepTick: number;
  sailCheerTick: number;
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
  const hideDuringUpgradePop = Boolean(sailUpgrade && sailUpgrade.phase !== "dock");
  const showNewBridgeOnTrack =
    clearing && (!sailUpgrade || sailUpgrade.phase === "dock");

  const isWrongTap = sailDamagedFlash && !landing;
  const isHurt = landing || isWrongTap;
  const isCheering = !isHurt && clearing;
  const isStepReacting = !isHurt && !isCheering && sailStepFlash;
  const isDrifting = sailIntroStep === "drift" && phase === "playing";
  const isRelieved = sailIntroStep === "relieved" && !isHurt && !isCheering && !arriving;
  const isWorryIntro =
    sailIntroStep === "worry" &&
    slotFilledCount === 0 &&
    !isHurt &&
    !isCheering &&
    !isStepReacting &&
    !arriving;

  // Keep all 9 dock sprites mounted and toggle opacity to eliminate flicker:
  // solving -> think (or speak in voice mode), right step -> correct/proud nod,
  // wrong tap -> worry, timeout -> oops, full set completed -> cheer/star
  const dockMood: DockMood =
    phase === "clear" || isFinalClearing
      ? "star"
      : landing
        ? "oops"
        : isWrongTap
          ? "worry"
          : isCheering
            ? "cheer"
            : isStepReacting
              ? sailStepTick % 2 === 0
                ? "correct"
                : "proud"
              : isRelieved
                ? "relieved"
                : isWorryIntro || (phase === "playing" && stageMood >= 3)
                  ? "worry"
                  : voice && phase === "playing"
                    ? "speak"
                    : "think";

  const stageSteps: { id: Stage; label: string }[] = [
    { id: "place", label: "Base" },
    { id: "speak", label: "Deck" },
    { id: "hint", label: "Finish" },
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
      {/* Top sky HUD (temporarily hidden during upgrade pop to prevent text overlap) */}
      <div
        className={cn(
          "absolute inset-x-2 top-1.5 z-40 flex flex-col items-center gap-1 transition-opacity duration-150",
          hideDuringUpgradePop && "opacity-0",
        )}
      >
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/75 bg-sky-950/55 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm backdrop-blur-xs">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <img src="/prop-star.png" alt="" className="size-3.5 object-contain" />
            {arriving || cleared >= goal
              ? `Bridge ${goal}/${goal} Done!`
              : `Bridge ${cleared}/${goal}`}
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
                ? "Help! Drifting to the pier…"
                : isRelieved
                  ? "Phew! Safe on the pier!"
                  : isHurt
                    ? "Oops! Bridge cracked! Try again!"
                    : stage === "place"
                      ? "Arrange the words to match the meaning!"
                      : stage === "speak"
                        ? isWordTapMode
                          ? "Words split! Tap each word in order!"
                          : "Use the words on the planks to say the sentence!"
                        : isWordTapMode
                          ? "Words split! Tap every word to finish!"
                          : "Use the hint words to say the full sentence!"}
            </span>
          </div>
        ) : null}
      </div>

      {/* Empty raft moored beside the left pier */}
      {!isDrifting ? (
        <div
          className="pointer-events-none absolute z-[10] w-[16%] max-w-[66px]"
          style={{ left: "6%", bottom: "14%", transform: "translateX(-50%)" }}
        >
          <SailFallbackImg
            candidates={SAIL_SPRITE_CANDIDATES.raftEmpty}
            alt="Empty wooden raft tied beside the pier"
            className="sail-raft-bob w-full object-contain drop-shadow-sm"
            hideOnAllFail
          />
        </div>
      ) : null}

      {/* Left departure pier */}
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
          alt="Departure ramp"
          className="w-full object-contain drop-shadow-sm"
          style={{ transform: "scaleX(-1) rotate(-12deg)" }}
        />
      </div>

      {/* Right island arrival pier */}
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
          alt="Island arrival pier"
          className="w-full object-contain drop-shadow-sm"
          style={{ transform: "scaleX(-1) rotate(-8deg)" }}
        />
      </div>

      {/* Diagonal bridge segments linking the left pier to the island */}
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
          ? "Cracked!"
          : stage === "place"
            ? showNewBridgeOnTrack
              ? "Base ✓"
              : `1/3 (${slotFilledCount}/${slotTotal})`
            : stage === "speak"
              ? showNewBridgeOnTrack
                ? "Deck ✓"
                : isWordTapMode
                  ? `2/3 (${slotFilledCount}/${slotTotal})`
                  : "2/3"
              : showNewBridgeOnTrack
                ? "Done ✓"
                : isWordTapMode
                  ? `3/3 (${slotFilledCount}/${slotTotal})`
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
            {/* Golden ring & sparkles when the upgraded bridge docks */}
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
                    ? "Base UP!"
                    : sailUpgrade.stepNum === 2
                      ? "Deck UP!"
                      : "Complete! ✨"}
                </span>
              </>
            ) : null}

            {isBuilt && earned ? (
              <button
                type="button"
                title={`Completed bridge #${i + 1}: ${earned.text}`}
                onClick={() => onReplay(earned.text, i)}
                className="pointer-events-auto relative w-full transition-transform hover:scale-105 active:scale-95"
              >
                <img
                  src={bridgeImg ?? "/bridge-complete-hint.png"}
                  alt={`Completed bridge ${i + 1}`}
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
                alt={isHurt ? "Damaged bridge section" : `Bridge section ${i + 1}`}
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

            {isCurrent && !isDrifting && !isRelieved && !hideDuringUpgradePop ? (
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

      {/* Rabbit character layer */}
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
          <div className="mb-0.5 self-start translate-x-9 whitespace-nowrap rounded-full border-2 border-rose-400 bg-white/95 px-2 py-0.5 text-[10px] font-black text-rose-700 shadow-md">
            Help! I&apos;m drifting! 😱
          </div>
          <div className="relative h-32 w-32 shrink-0">
            <SailFallbackImg
              candidates={SAIL_SPRITE_CANDIDATES.raftDriftFallback}
              alt="Drifting wooden raft"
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
                  alt="Scared rabbit calling for help"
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
                Yay! Made it! 🎉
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
              alt={!sailArrived ? "Rabbit scurrying across the bridge" : ""}
              className={cn(
                "pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-[0_2px_6px_rgba(0,0,0,0.42)]",
                sailArrived ? "opacity-0" : "opacity-100",
              )}
            />
            <SailFallbackImg
              candidates={SAIL_SPRITE_CANDIDATES.star}
              alt={sailArrived ? "Rabbit celebrating on Lighthouse Island" : ""}
              className={cn(
                "pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-[0_2px_6px_rgba(0,0,0,0.42)]",
                sailArrived ? "opacity-100" : "opacity-0",
              )}
            />
          </div>
        </div>
      ) : (
        <div
          className="sail-hop-in pointer-events-none absolute z-30 flex w-[4.5rem] flex-col items-center"
          style={{
            left: "10%",
            bottom: "6%",
            transform: "translateX(-50%)",
          }}
        >
          {/* Left-anchored text bubbles stay inside the left stage edge on narrow phones */}
          {isCheering ? (
            <>
              <div
                key={`bubble-${sailCheerTick}-${clearing}`}
                className="sail-pop-cheer absolute bottom-full left-3 mb-0.5 origin-left whitespace-nowrap rounded-full border border-amber-400 bg-white/95 px-2 py-0.5 text-[9px] font-black text-amber-950 shadow-sm"
              >
                {stage === "hint" ? "Woohoo! Bridge done! ⭐" : "Woohoo! 🎉"}
              </div>
              <img
                src="/prop-star.png"
                alt=""
                className="absolute top-2 -right-3 z-30 h-4 w-4 animate-bounce object-contain drop-shadow-xs"
              />
            </>
          ) : hideDuringUpgradePop ? null : landing ? (
            <div className="absolute bottom-full left-3 mb-0.5 origin-left whitespace-nowrap rounded-full border border-rose-400 bg-rose-50/95 px-2 py-0.5 text-[9px] font-black text-rose-800 shadow-sm">
              Oh no! 💦
            </div>
          ) : isWrongTap ? (
            <div className="sail-pop-cheer absolute bottom-full left-3 mb-0.5 origin-left whitespace-nowrap rounded-full border border-amber-400 bg-amber-50/95 px-2 py-0.5 text-[9px] font-black text-amber-950 shadow-sm">
              Hmm? Try again! 😟
            </div>
          ) : isRelieved ? (
            <div className="sail-pop-cheer absolute bottom-full left-3 mb-0.5 origin-left whitespace-nowrap rounded-full border border-emerald-400 bg-emerald-50/95 px-2 py-0.5 text-[9px] font-black text-emerald-900 shadow-sm">
              Phew! Safe! 😮‍💨
            </div>
          ) : isWorryIntro ? (
            <div className="sail-pop-cheer absolute bottom-full left-3 mb-0.5 origin-left whitespace-nowrap rounded-full border border-sky-400 bg-white/95 px-2 py-0.5 text-[9px] font-black text-sky-950 shadow-sm">
              Uh-oh! No bridge… 😟
            </div>
          ) : voice && phase === "playing" ? (
            <div className="absolute bottom-full left-1/2 mb-0.5 inline-flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-sky-300 bg-white/92 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-900 shadow-xs">
              <img src="/icon-mic.png" alt="" className="size-3 object-contain" />
            </div>
          ) : null}

          <div
            className={cn(
              "relative z-10 h-[5.5rem] w-[4.5rem] transition-transform duration-200",
              landing && "-rotate-6",
              isWrongTap && "-rotate-3",
              !isCheering && !isHurt && !isRelieved && !isStepReacting && stageMood >= 2 && "animate-danger-jiggle",
              isStepReacting && (sailStepTick % 2 === 0 ? "sail-rabbit-nod-a" : "sail-rabbit-nod-b"),
              isCheering && (sailCheerTick % 2 === 0 ? "sail-rabbit-bounce-a" : "sail-rabbit-bounce-b"),
            )}
          >
            {(
              [
                "think",
                "speak",
                "worry",
                "relieved",
                "oops",
                "correct",
                "proud",
                "cheer",
                "star",
              ] as const
            ).map((moodKey) => (
              <SailFallbackImg
                key={moodKey}
                candidates={SAIL_SPRITE_CANDIDATES[moodKey]}
                alt={moodKey === dockMood ? "Rabbit on the pier" : ""}
                className={cn(
                  "pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-opacity duration-100",
                  moodKey === dockMood ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
          </div>
        </div>
      )}

      {/* Center bridge-upgrade pop-up floating directly over the live scene -> flies to its slot and docks */}
      {sailUpgrade && sailUpgrade.phase !== "dock" ? (
        <div key={sailUpgrade.key} className="pointer-events-none absolute inset-0 z-[45]">
          {/* Soft sunburst glow directly behind the floating bridge (live scene stays visible) */}
          <div
            className={cn(
              "absolute left-1/2 flex -translate-x-1/2 flex-col items-center transition-opacity duration-200",
              sailUpgrade.phase === "pop" ? "opacity-100" : "opacity-0",
            )}
            style={{ bottom: "14%" }}
          >
            <div
              aria-hidden="true"
              className="sail-sunburst-spin size-52 rounded-full opacity-55"
              style={{
                background:
                  "repeating-conic-gradient(from 0deg, rgba(254,240,138,0.65) 0deg 15deg, transparent 15deg 30deg)",
                maskImage: "radial-gradient(circle, black 18%, transparent 72%)",
                WebkitMaskImage: "radial-gradient(circle, black 18%, transparent 72%)",
              }}
            />
          </div>

          {/* Top title badge */}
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

          {/* Upgraded bridge sprite flying from center to its real track slot */}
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
                className="w-full object-contain drop-shadow-[0_10px_24px_rgba(2,24,68,0.68)]"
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

          {/* Bottom 3-step progress dots */}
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

  // Ambient ocean wave volume % (0-100) + compact sound settings popover
  const [waveVol, setWaveVol] = useState(DEFAULT_WAVE_VOL);
  const [waveMenuOpen, setWaveMenuOpen] = useState(false);

  const [round, setRound] = useState<Round | null>(null);
  const [wordRound, setWordRound] = useState<WordRoundData | null>(null);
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
  const [coachMsg, setCoachMsg] = useState(`Goal: ${effectiveGoal} sentences! Find your rhythm!`);
  const [freezeLeft, setFreezeLeft] = useState(0);
  const [bgmOn, setBgmOn] = useState(initialBgmOn);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [streakDays, setStreakDays] = useState(0);
  const [sailIntroStep, setSailIntroStep] = useState<SailIntroStep>(() =>
    theme === "sail" ? "drift" : "done",
  );
  const [sailRunKey, setSailRunKey] = useState(0);
  const [sailDamagedFlash, setSailDamagedFlash] = useState(false);
  const [sailStepFlash, setSailStepFlash] = useState(false);
  const [sailStepTick, setSailStepTick] = useState(0);
  const [sailCheerTick, setSailCheerTick] = useState(0);
  const [sailArrived, setSailArrived] = useState(false);
  const [sailUpgrade, setSailUpgrade] = useState<SailUpgradeData | null>(null);
  const [sailTier, setSailTier] = useState<1 | 2 | 3 | 4>(1);
  const [sailArenaWidth, setSailArenaWidth] = useState(0);
  const [timeLeftSec, setTimeLeftSec] = useState(16);

  // Speaking / tap-fallback state
  const [tapRound, setTapRound] = useState(false);
  const [micReady, setMicReady] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);
  const [canHear] = useState(() => canListen());
  const [heard, setHeard] = useState("");
  const [lit, setLit] = useState<number[]>([]);

  const labelled = level === "beginner" && stage === "place";
  const voice = stage !== "place" && canHear && !micBlocked && !tapRound;
  const isWordTapMode = stage !== "place" && !voice;
  const needMic = voice && !micReady && phase === "playing";
  const introBlocked =
    theme === "sail" && (sailIntroStep === "drift" || sailIntroStep === "relieved");
  const cleared = clearedList.length;

  // Active tiles & slots: chunks in Stage 1 / voice mode, individual split words in Stage 2/3 tap mode
  const activeTiles: ActiveTile[] =
    isWordTapMode && wordRound
      ? wordRound.tiles
      : (round?.tiles ?? []).map((t) => ({
          id: t.id,
          text: t.text,
          slotIndex: slotOfTile(t.id),
        }));

  const activeSlots: { role: Role; text?: string }[] =
    isWordTapMode && wordRound
      ? wordRound.slots
      : (round?.slots ?? []).map((s) => ({ role: s.role }));

  const slotFilledCount = placed.filter((x) => x !== null).length;
  const slotTotal = activeSlots.length || 4;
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
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const tapRoundRef = useRef(tapRound);
  tapRoundRef.current = tapRound;
  const micBlockedRef = useRef(micBlocked);
  micBlockedRef.current = micBlocked;
  const prevWordTapModeRef = useRef(isWordTapMode);
  const timerBarRef = useRef<HTMLDivElement>(null);
  const dangerLineElRef = useRef<HTMLDivElement>(null);
  const lastTimeDisplayRef = useRef(16);
  const elapsedRef = useRef(0);
  const sailMeasureKeyRef = useRef("");
  const desiredWaveGainRef = useRef(0);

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
  const sailStepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    activeTiles: [] as ActiveTile[],
    cleared: 0,
    combo: 0,
    hearts: MAX_FAILS,
    goal: effectiveGoal,
    stage: "place" as Stage,
    hold: false,
  });
  live.current.activeTiles = activeTiles;
  live.current.hold = needMic || ttsPlaying || themeModalOpen || waveMenuOpen || introBlocked;

  // Load saved ocean wave percentage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(WAVE_VOL_KEY);
      if (saved !== null) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed)) {
          setWaveVol(Math.max(0, Math.min(100, Math.round(parsed))));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setWaveVolAndSave = useCallback((nextVal: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVal)));
    setWaveVol(clamped);
    try {
      localStorage.setItem(WAVE_VOL_KEY, String(clamped));
    } catch {
      // ignore storage errors
    }
  }, []);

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

  const clearSailStep = useCallback(() => {
    if (sailStepTimerRef.current !== null) {
      clearTimeout(sailStepTimerRef.current);
      sailStepTimerRef.current = null;
    }
    setSailStepFlash(false);
  }, []);

  const triggerSailStep = useCallback(() => {
    if (theme !== "sail") return;
    if (sailStepTimerRef.current !== null) {
      clearTimeout(sailStepTimerRef.current);
    }
    setSailStepTick((n) => n + 1);
    setSailStepFlash(true);
    sailStepTimerRef.current = setTimeout(() => {
      sailStepTimerRef.current = null;
      if (alive.current) setSailStepFlash(false);
    }, 750);
  }, [theme]);

  const clearSailUpgrade = useCallback(() => {
    sailUpgradeTimersRef.current.forEach(clearTimeout);
    sailUpgradeTimersRef.current = [];
    setSailUpgrade(null);
  }, []);

  // Re-measure plank rows when arena width changes (rotation / resize)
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

  // Measure rendered plank rows (1/2/3/4) and step down one-way only to prevent flicker
  useIsomorphicLayoutEffect(() => {
    if (theme !== "sail" || !round) return;
    const key = `${roundNo}-${isWordTapMode ? "w" : "c"}-${Math.round(sailArenaWidth / 8)}`;
    if (sailMeasureKeyRef.current !== key) {
      sailMeasureKeyRef.current = key;
      if (sailTier !== 1) {
        setSailTier(1);
        return;
      }
    }
    const rowTops: number[] = [];
    for (const tile of activeTiles) {
      const el = tileEls.current.get(tile.id);
      if (!el) continue;
      const top = el.offsetTop;
      if (!rowTops.some((y) => Math.abs(y - top) < 12)) {
        rowTops.push(top);
      }
    }
    if (rowTops.length > sailTier && sailTier < 4) {
      setSailTier((prev) => (prev < 4 ? ((prev + 1) as 1 | 2 | 3 | 4) : 4));
    }
  }, [theme, roundNo, round, isWordTapMode, activeTiles, sailTier, sailArenaWidth]);

  // Keep slots synced if word-tap mode flips mid-round (e.g., micBlocked triggers automatically)
  useEffect(() => {
    if (prevWordTapModeRef.current === isWordTapMode) return;
    prevWordTapModeRef.current = isWordTapMode;
    if (!round || live.current.phase !== "playing") return;
    gone.current.clear();
    claimed.current.clear();
    setWrong([]);
    setLit([]);
    setHeard("");
    setShakeTile(null);
    setActive(0);
    const nextLen = isWordTapMode && wordRound ? wordRound.slots.length : round.slots.length;
    setPlaced(Array.from({ length: nextLen }, () => null));
  }, [isWordTapMode, round, wordRound]);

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
              title: "Step 1: Base Set!",
              subtitle: "Strong pillars are in place",
              stepNum: 1,
            }
          : st === "speak"
            ? {
                imgSrc: "/bridge-deck-speak.png",
                title: "Step 2: Deck Boosted!",
                subtitle: "Much stronger against the waves!",
                stepNum: 2,
              }
            : {
                imgSrc: "/bridge-complete-hint.png",
                title: "Step 3: Bridge Complete!",
                subtitle:
                  clearedNow + 1 >= goalNow
                    ? "Time to cross to the island!"
                    : `Bridge ${clearedNow + 1}/${goalNow} done!`,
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
        setSailCheerTick((n) => n + 1);
        setSailUpgrade((prev) =>
          prev && prev.key === upgradeKey ? { ...prev, phase: "dock" } : prev,
        );
      }, SAIL_UPGRADE_DOCK_MS);

      sailUpgradeTimersRef.current.push(flyTimer, dockTimer);
    },
    [theme, clearSailUpgrade],
  );

  // Reset intro raft drift when switching into Speak & Sail from another theme
  useEffect(() => {
    if (prevThemeRef.current !== theme) {
      prevThemeRef.current = theme;
      clearSailUpgrade();
      clearSailStep();
      setWaveMenuOpen(false);
      if (theme === "sail") {
        setSailRunKey((k) => k + 1);
        setSailIntroStep("drift");
      } else {
        setSailIntroStep("done");
      }
    }
  }, [theme, clearSailUpgrade, clearSailStep]);

  // Preload and decode Speak & Sail assets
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

  // Intro sequence: drift -> relieved on pier -> worried wait -> done (thinking)
  useEffect(() => {
    if (theme !== "sail") {
      setSailIntroStep("done");
      return;
    }
    if (phase !== "playing" || sailIntroStep === "done") return;

    if (sailIntroStep === "drift") {
      setCoachMsg("Help! The rabbit is drifting toward the pier!");
      const t = setTimeout(() => {
        if (alive.current) setSailIntroStep("relieved");
      }, SAIL_DRIFT_MS);
      return () => clearTimeout(t);
    }
    if (sailIntroStep === "relieved") {
      setCoachMsg("Phew! Safely up on the left pier!");
      const t = setTimeout(() => {
        if (alive.current) setSailIntroStep("worry");
      }, SAIL_RELIEVED_MS);
      return () => clearTimeout(t);
    }
    if (sailIntroStep === "worry") {
      setCoachMsg("Oh no, no bridge! Arrange the words to match the meaning!");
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
      if (desiredWaveGainRef.current > 0) {
        updateSailOceanWave(desiredWaveGainRef.current);
      }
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

  // Ambient ocean wave volume & automatic ducking (TTS ducks softly, active mic mutes for clean recognition)
  useEffect(() => {
    let targetGain = 0;
    if (theme === "sail" && waveVol > 0) {
      const baseGain = (waveVol / 100) * MAX_WAVE_GAIN;
      if (waveMenuOpen) {
        // Live preview while dragging the wave % slider
        targetGain = baseGain;
      } else if (
        phase === "paused" ||
        phase === "clear" ||
        phase === "over" ||
        themeModalOpen ||
        needMic
      ) {
        targetGain = 0;
      } else if (voice && micReady && !ttsPlaying) {
        targetGain = 0;
      } else if (ttsPlaying) {
        targetGain = baseGain * 0.18;
      } else {
        targetGain = baseGain;
      }
    }

    desiredWaveGainRef.current = targetGain;
    if (targetGain === 0 || voiceUnlocked.current) {
      updateSailOceanWave(targetGain);
    }
  }, [theme, waveVol, phase, ttsPlaying, voice, micReady, needMic, themeModalOpen, waveMenuOpen]);

  const toggleBgm = () => {
    ensureAudioUnlocked();
    setBgmOn((prev) => !prev);
  };

  const resetAttackVisual = useCallback(() => {
    attackHeightRef.current = 0;
    elapsedRef.current = 0;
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
    const fullSec = Math.ceil(Math.max(5, durationRef.current));
    lastTimeDisplayRef.current = fullSec;
    setTimeLeftSec(fullSec);
    if (timerBarRef.current) {
      timerBarRef.current.style.transform = "scaleX(1)";
    }
    if (dangerLineElRef.current) {
      dangerLineElRef.current.style.opacity = "0";
    }
  }, []);

  const start = useCallback(
    (sentence: Sentence, st: Stage) => {
      const r = makeRound(sentence, level);
      const wr = buildWordRoundData(r);
      const willBeWordTap =
        st !== "place" && (!canHear || micBlockedRef.current || tapRoundRef.current);

      gone.current.clear();
      claimed.current.clear();
      tappedMic.current = false;
      prevWordTapModeRef.current = willBeWordTap;

      const extraChunkSec = theme === "sail" ? Math.max(0, r.slots.length - 4) * 1.5 : 0;
      const extraSplitWordSec = willBeWordTap
        ? Math.max(0, wr.slots.length - r.slots.length) * 0.6
        : 0;
      durationRef.current =
        fallSeconds(r.slots.length, level, 0, st) +
        (st === "place" ? 0 : SPEAK_EXTRA_SEC) +
        extraChunkSec +
        extraSplitWordSec;

      freezeRemainingRef.current = freezeBonusRef.current;
      freezeBonusRef.current = 0;
      lastFreezeDisplayRef.current = Math.ceil(freezeRemainingRef.current);
      setFreezeLeft(freezeRemainingRef.current);
      resetAttackVisual();
      clearSailStep();
      clearSailUpgrade();
      setSailArrived(false);
      setSailDamagedFlash(false);

      live.current.round = r;
      live.current.stage = st;
      setStage(st);
      setRound(r);
      setWordRound(wr);
      setRoundNo((n) => n + 1);
      setPlaced((willBeWordTap ? wr.slots : r.slots).map(() => null));
      setActive(0);
      setWrong([]);
      setLit([]);
      setHeard("");
      setBurst(false);
      setCoachMsg(
        st === "place"
          ? theme === "dino"
            ? "Step 1! Toss the meat and outrun the T-Rex!"
            : theme === "shark"
              ? "Step 1! Save the fish before the shark strikes!"
              : theme === "gas"
                ? "Step 1! Open the door before the gas fills up!"
                : theme === "coffee"
                  ? "Step 1! Serve the latte before the customer leaves!"
                  : theme === "escape"
                    ? "Step 1! Unlock the door before the laser reaches!"
                    : theme === "cat"
                      ? "Step 1! Match in order before the cat swats it!"
                      : theme === "hacker"
                        ? "Step 1! Build the firewall code before the scan hits!"
                        : theme === "boss"
                          ? "Step 1! Build your combo before the boss attacks!"
                          : theme === "sail"
                            ? "Step 1! Arrange the words to match the meaning!"
                            : "Step 1! Connect the chunks in order!"
          : st === "speak"
            ? willBeWordTap
              ? "Step 2 (Tap)! Words are split—tap each word in order!"
              : theme === "sail"
                ? "Step 2! Use the words on the planks to say the sentence!"
                : "Step 2! Say it out loud with confidence!"
            : willBeWordTap
              ? "Step 3 (Tap)! Tap every word in order to finish!"
              : theme === "sail"
                ? "Step 3! Use the hint words to say the full sentence!"
                : "Final Step 3! Say it smoothly using only the hints!",
      );
      setPhaseNow("playing");
    },
    [level, theme, canHear, resetAttackVisual, clearSailStep, clearSailUpgrade, setPhaseNow],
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
    clearSailStep();
    clearSailUpgrade();
    ttsGuardRef.current = false;
    ttsCountRef.current = 0;
    setTtsPlaying(false);
    tapRoundRef.current = false;
    setTapRound(false);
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
  }, [effectiveGoal, theme, spawn, clearMicResumeTimer, clearSailStep, clearSailUpgrade]);

  const startRetryMissed = () => {
    if (missedSentences.length === 0) {
      restart();
      return;
    }
    const retryPool = [...missedSentences];
    timers.current.forEach(clearTimeout);
    timers.current = [];
    clearMicResumeTimer();
    clearSailStep();
    clearSailUpgrade();
    ttsGuardRef.current = false;
    ttsCountRef.current = 0;
    setTtsPlaying(false);
    tapRoundRef.current = false;
    setTapRound(false);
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
    setBonusToast(`Reviewing ${retryPool.length} missed sentences!`);
    later(() => setBonusToast(null), 1500);
    spawn();
  };

  const enterTapMode = () => {
    ensureAudioUnlocked();
    clearSailStep();
    listenerRef.current?.stop();
    listenerRef.current = null;
    gone.current.clear();
    claimed.current.clear();
    setHeard("");
    setLit([]);
    setWrong([]);
    setShakeTile(null);
    setActive(0);
    tapRoundRef.current = true;
    setTapRound(true);
    if (stage !== "place" && wordRound) {
      prevWordTapModeRef.current = true;
      setPlaced(wordRound.slots.map(() => null));
      setCoachMsg("Tap mode on! Words are split—tap each word in order!");
    }
  };

  const returnToMicMode = () => {
    ensureAudioUnlocked();
    clearSailStep();
    gone.current.clear();
    claimed.current.clear();
    setHeard("");
    setLit([]);
    setWrong([]);
    setShakeTile(null);
    setActive(0);
    tapRoundRef.current = false;
    setTapRound(false);
    setMicReady(true);
    if (round) {
      prevWordTapModeRef.current = false;
      setPlaced(round.slots.map(() => null));
      setCoachMsg(
        stage === "speak"
          ? theme === "sail"
            ? "Mic on! Use the words on the planks to say the sentence!"
            : "Mic on! Say the sentence out loud!"
          : theme === "sail"
            ? "Mic on! Use the hint words to say the full sentence!"
            : "Mic on! Say the full sentence using the hints!",
      );
    }
  };

  const hitByAttack = () => {
    const r = live.current.round;
    if (!r || live.current.phase !== "playing") return;
    listenerRef.current?.stop();
    listenerRef.current = null;
    clearSailStep();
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
        ? "🥩 +1 step closer to camp!"
        : theme === "shark"
          ? `🐠 Rescued fish #${newCleared}!`
          : theme === "gas"
            ? `💨 Cleared room #${newCleared}!`
            : theme === "coffee"
              ? `☕ Served order #${newCleared}!`
              : theme === "escape"
                ? `🔑 Unlocked lock #${newCleared}!`
                : theme === "sail"
                  ? `⭐ Bridge ${newCleared}/${live.current.goal} done!`
                  : `${themeMeta.rewardEmoji} Reward #${newCleared} earned!`,
    );
    later(() => setBonusToast(null), 1300);

    if (newCleared >= live.current.goal) {
      playTone("clear");
      clearSailStep();
      clearSailUpgrade();
      if (theme === "sail") {
        resetAttackVisual();
        setSailArrived(false);
        setPhaseNow("arriving");
        setBonusToast("Bridge complete! Running to the island! 🎉");
        setCoachMsg("Yay! All bridges connect! Here goes the rabbit!");
        later(() => {
          if (!alive.current) return;
          setSailArrived(true);
          setBonusToast(null);
          setCoachMsg("Touchdown! Welcome to Lighthouse Island!");
        }, 1850);
        later(() => {
          if (!alive.current) return;
          setStreakDays(recordDailyStreak());
          setPhaseNow("clear");
        }, 3750);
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
        setBonusToast("3 in a row! +1 Heart!");
        later(() => {
          setHeartFlash(false);
          setBonusToast(null);
        }, 1300);
      } else {
        freezeBonusRef.current = FREEZE_BONUS_SEC;
        setBonusToast("3 in a row! Next round frozen 3s!");
        later(() => setBonusToast(null), 1400);
      }
    }
    spawn();
  };

  const succeed = (r: Round) => {
    const st = live.current.stage;
    listenerRef.current?.stop();
    listenerRef.current = null;
    clearSailStep();
    setSailDamagedFlash(false);
    if (theme === "sail") {
      setSailCheerTick((n) => n + 1);
      triggerSailUpgrade(st);
    }
    setPhaseNow("clearing");
    const finalPass = st === "hint" && live.current.cleared + 1 >= live.current.goal;
    setCoachMsg(
      st === "hint"
        ? theme === "dino"
          ? "Turbo boost! You tossed the meat and left the T-Rex behind!"
          : theme === "shark"
            ? finalPass
              ? "Ha! The shark snapped at empty water!"
              : "Plop! Another fish safely in the tank!"
            : theme === "gas"
              ? "Whoosh! All clear and fresh again!"
              : theme === "coffee"
                ? "Ding! One happy customer sips their latte!"
                : theme === "escape"
                  ? "Click! The golden key opened the lock!"
                  : theme === "sail"
                    ? finalPass
                      ? "Woohoo! The final bridge connects to the island!"
                      : "Woohoo! One more lantern bridge finished!"
                    : `${themeMeta.rewardEmoji} Nailed it! Saved to your rewards!`
        : theme === "sail"
          ? st === "place"
            ? "Woohoo! Base set! Next: use the planks to say it out loud!"
            : "Woohoo! Deck boosted! Next: finish the full sentence!"
          : "Nice! Listen once to the natural pronunciation too.",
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
          ? 860
          : 760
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
    } else {
      setSailDamagedFlash(false);
      triggerSailStep();
    }
  };
  const hearRef = useRef(hear);
  hearRef.current = hear;

  const handleWrongTap = () => {
    playTone("wrong");
    setCoachMsg(
      theme === "sail"
        ? "Hmm? That doesn't fit yet—take your time and try again!"
        : "Not quite! Take a breath and pick again.",
    );
    if (typeof navigator !== "undefined") navigator.vibrate?.(35);
  };

  const tapTile = (tileId: string, text: string) => {
    if (phase !== "playing" || !round || voice || introBlocked) return;
    if (placed.includes(tileId)) return;
    ensureAudioUnlocked();
    const target = labelled && placed[active] === null ? active : placed.indexOf(null);
    if (target < 0) return;

    const wordSlotsNow = isWordTapMode && wordRound ? wordRound.slots : null;
    if (wordSlotsNow && target >= wordSlotsNow.length) return;

    const matched = wordSlotsNow
      ? (wordSlotsNow[target]?.text.trim().toLowerCase() ?? "") === text.trim().toLowerCase()
      : isCorrect(round.slots[target], text);

    if (!matched) {
      setShakeTile(tileId);
      setWrong([target]);
      if (theme === "sail") {
        clearSailStep();
        setSailDamagedFlash(true);
        later(() => setSailDamagedFlash(false), 900);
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
      setSailDamagedFlash(false);
      triggerSailStep();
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
    if (phase !== "playing" || !round || level === "beginner" || needMic || themeModalOpen || waveMenuOpen) {
      return;
    }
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
  }, [phase, round, roundNo, level, needMic, themeModalOpen, waveMenuOpen, sayWithDuck]);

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
    activeTiles,
    stage,
    tapTile,
    startMic,
    speakPromptQuestion,
    introBlocked,
    waveMenuOpen,
  });
  keyStateRef.current = {
    phase,
    voice,
    needMic,
    round,
    activeTiles,
    stage,
    tapTile,
    startMic,
    speakPromptQuestion,
    introBlocked,
    waveMenuOpen,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      const k = keyStateRef.current;
      if (e.key === "Escape" && k.waveMenuOpen) {
        e.preventDefault();
        setWaveMenuOpen(false);
        return;
      }
      if (k.waveMenuOpen) return;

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
      if (/^[1-9]$/.test(e.key) && k.phase === "playing" && !k.voice && !k.introBlocked && k.round) {
        const idx = Number(e.key) - 1;
        const tile = k.activeTiles[idx];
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
      clearSailStep();
      clearSailUpgrade();
      listenerRef.current?.stop();
      stopVoice();
      stopBgm();
      stopSailOceanWave();
    };
  }, [clearMicResumeTimer, clearSailStep, clearSailUpgrade]);

  useEffect(() => {
    if (
      !voice ||
      !micReady ||
      phase !== "playing" ||
      !round ||
      ttsPlaying ||
      ttsGuardRef.current ||
      themeModalOpen ||
      waveMenuOpen
    ) {
      return;
    }
    const listener = listen({
      onHeard: (transcripts) => hearRef.current(transcripts),
      onVoice: () => {
        // Keep steady pace while listening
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
  }, [voice, micReady, phase, round, ttsPlaying, themeModalOpen, waveMenuOpen]);

  useEffect(() => {
    restart();
    const pending = timers;
    return () => pending.current.forEach(clearTimeout);
  }, [restart]);

  // Speak & Sail: pure timer (0s ends round) with fixed 45% deadline line independent of plank rows
  // Other themes: existing collision loop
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

        if (themeRef.current === "sail") {
          if (arenaH > 80) {
            const totalSec = Math.max(5, durationRef.current);

            if (freezeRemainingRef.current > 0) {
              freezeRemainingRef.current = Math.max(0, freezeRemainingRef.current - dt);
              const ceiled = Math.ceil(freezeRemainingRef.current);
              if (ceiled !== lastFreezeDisplayRef.current) {
                lastFreezeDisplayRef.current = ceiled;
                setFreezeLeft(ceiled);
              }
            } else {
              elapsedRef.current = Math.min(totalSec, elapsedRef.current + dt);
            }

            const progress = Math.max(0, Math.min(1, elapsedRef.current / totalSec));
            const remainRatio = 1 - progress;
            // Fixed at 45% arena height (open ocean below 1-row planks) regardless of 1–4 rows
            const fixedLineH = arenaH * 0.45;
            const visualH = Math.max(0, fixedLineH * progress - 12);
            attackEl.style.height = `${visualH}px`;

            if (dangerLineElRef.current) {
              dangerLineElRef.current.style.bottom = `${fixedLineH}px`;
              dangerLineElRef.current.style.opacity = "1";
            }
            if (timerBarRef.current) {
              timerBarRef.current.style.transform = `scaleX(${remainRatio})`;
            }
            const nextSec = Math.max(0, Math.ceil(totalSec - elapsedRef.current));
            if (nextSec !== lastTimeDisplayRef.current) {
              lastTimeDisplayRef.current = nextSec;
              setTimeLeftSec(nextSec);
            }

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
              if (nextDanger) setCoachMsg("Almost out of time! Stay calm and finish!");
            }

            if (elapsedRef.current >= totalSec) {
              hitRef.current();
            }
          }
          raf = requestAnimationFrame(loop);
          return;
        }

        const wrapOffset = tilesWrapRef.current?.offsetTop ?? 0;
        let lowestBottom: number | null = null;
        for (const tile of l.activeTiles) {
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
            if (nextDanger) setCoachMsg("Almost touching! Stay calm and finish!");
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

  const tileById = (id: string | null | undefined) => activeTiles.find((t) => t.id === id);
  const clearing = phase === "clearing";
  const landing = phase === "landing";
  const arriving = phase === "arriving";
  const isFinalClear = clearing && stage === "hint" && cleared + 1 >= activeGoal;
  const isSailDockThud = theme === "sail" && sailUpgrade?.phase === "dock";
  const hideSailPlanksForUpgrade =
    theme === "sail" && Boolean(sailUpgrade && sailUpgrade.phase !== "dock");
  const showLabels = !isWordTapMode && (labelled || clearing || landing || arriving);
  const hints = round && stage === "hint" ? hintSlots(round.slots) : [];
  const nextEmpty = placed.indexOf(null);
  const activeSlot =
    round && phase === "playing"
      ? activeSlots[labelled ? active : placed.indexOf(null)]
      : undefined;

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
        @keyframes sail-wave-roll {
          0%   { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        @keyframes sail-wave-roll-rev {
          0%   { transform: translateX(-50%); }
          100% { transform: translateX(0%); }
        }
        @keyframes sail-danger-pulse {
          0%, 100% { opacity: 1; }
          50%      { opacity: 0.45; }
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
        @keyframes sail-rabbit-nod-a {
          0%   { transform: translateY(0px) scale(1); }
          35%  { transform: translateY(-4px) scale(1.04); }
          70%  { transform: translateY(1px) scale(0.99); }
          100% { transform: translateY(0px) scale(1); }
        }
        @keyframes sail-rabbit-nod-b {
          0%   { transform: translateY(0px) scale(1); }
          35%  { transform: translateY(-4px) scale(1.04); }
          70%  { transform: translateY(1px) scale(0.99); }
          100% { transform: translateY(0px) scale(1); }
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
          0%   { left: 10%; bottom: 6%;  transform: translateX(-50%) translateY(0px)   scale(1.08) rotate(3deg); }
          11%  { left: 19%; bottom: 10%; transform: translateX(-50%) translateY(-6px)  scale(1.06) rotate(-3deg); }
          22%  { left: 28%; bottom: 15%; transform: translateX(-50%) translateY(0px)   scale(1.04) rotate(5deg); }
          33%  { left: 37%; bottom: 19%; transform: translateX(-50%) translateY(-6px)  scale(1.02) rotate(-3deg); }
          44%  { left: 46%; bottom: 23%; transform: translateX(-50%) translateY(0px)   scale(1.00) rotate(5deg); }
          55%  { left: 55%; bottom: 28%; transform: translateX(-50%) translateY(-6px)  scale(0.98) rotate(-3deg); }
          66%  { left: 64%; bottom: 32%; transform: translateX(-50%) translateY(0px)   scale(0.96) rotate(5deg); }
          77%  { left: 73%; bottom: 36%; transform: translateX(-50%) translateY(-7px)  scale(0.94) rotate(-3deg); }
          88%  { left: 80%; bottom: 40%; transform: translateX(-50%) translateY(-10px) scale(0.92) rotate(4deg); }
          100% { left: 86%; bottom: 42%; transform: translateX(-50%) translateY(0px)   scale(0.90) rotate(0deg); }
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
        .sail-danger-pulse { animation: sail-danger-pulse 0.65s ease-in-out infinite; }
        .animate-danger-jiggle { animation: danger-jiggle 0.28s ease-in-out infinite; }
        .sail-raft-drift { animation: sail-raft-drift 2.4s ease-in-out forwards; }
        .sail-raft-bob { animation: sail-raft-bob 2.2s ease-in-out infinite; }
        .sail-panic-shake { animation: sail-panic-shake 0.35s ease-in-out infinite; }
        .sail-hop-in { animation: sail-hop-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-rabbit-nod-a { animation: sail-rabbit-nod-a 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-rabbit-nod-b { animation: sail-rabbit-nod-b 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-rabbit-bounce-a { animation: sail-rabbit-bounce-a 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-rabbit-bounce-b { animation: sail-rabbit-bounce-b 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .sail-plank-drop { animation: sail-plank-drop 0.36s cubic-bezier(0.22, 1, 0.36, 1); }
        .sail-rabbit-run { animation: sail-rabbit-run 1.8s linear forwards; }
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
          .animate-float-gentle, .animate-wave-slide, .sail-danger-pulse, .animate-danger-jiggle,
          .sail-raft-drift, .sail-raft-bob, .sail-panic-shake, .sail-hop-in,
          .sail-rabbit-nod-a, .sail-rabbit-nod-b,
          .sail-rabbit-bounce-a, .sail-rabbit-bounce-b, .sail-plank-drop, .sail-rabbit-run,
          .sail-rabbit-hop, .sail-pop-cheer, .sail-upgrade-pop, .sail-upgrade-badge,
          .sail-sunburst-spin, .sail-dock-land, .sail-dock-ring,
          .sail-dock-sparkle-l, .sail-dock-sparkle-r, .sail-dock-thud {
            animation: none !important;
          }
        }
      `}</style>

      {/* Top header */}
      <header className="relative shrink-0 space-y-1 px-2.5 pt-2 pb-1">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="font-display text-xl font-extrabold tracking-tight text-primary tabular-nums" data-testid="score">
              {score}
            </span>
            <span
              className={cn("inline-flex shrink-0 items-center gap-0.5 transition-transform", heartFlash && "scale-115")}
              aria-label={`${hearts} hearts left`}
              title="After 3 misses, jump to your progress report and review missed sentences"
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
              <span className="text-[10px] font-bold text-destructive">Misses {failCount}/{MAX_FAILS}</span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {!lockTheme && onThemeChange ? (
              <button
                type="button"
                aria-label="Change theme"
                title={`Current theme: ${themeMeta.label}`}
                onClick={() => {
                  setWaveMenuOpen(false);
                  setModalGroup(themeMeta.audience);
                  setThemeModalOpen(true);
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-secondary px-2 text-xs font-bold text-secondary-foreground"
              >
                <span>{themeMeta.emoji}</span>
                <span className="hidden sm:inline">{themeMeta.label}</span>
              </button>
            ) : null}

            {/* Ocean Wave Volume % button (Speak & Sail only) */}
            {theme === "sail" ? (
              <button
                type="button"
                aria-label={`Ocean waves volume ${waveVol}%`}
                aria-expanded={waveMenuOpen}
                title="Adjust ocean wave volume (%) & sound mix"
                onClick={() => {
                  ensureAudioUnlocked();
                  setWaveMenuOpen((v) => !v);
                }}
                className={cn(
                  "inline-flex h-8 items-center gap-0.5 rounded-md px-1.5 text-[11px] font-extrabold tabular-nums transition-colors",
                  waveMenuOpen
                    ? "bg-sky-600 text-white shadow-xs"
                    : waveVol > 0
                      ? "bg-sky-100 text-sky-800"
                      : "bg-secondary text-muted-foreground",
                )}
              >
                <span aria-hidden="true">🌊</span>
                <span>{waveVol}%</span>
              </button>
            ) : null}

            <button
              type="button"
              aria-label={bgmOn ? "Mute background music" : "Unmute background music"}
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
              aria-label={phase === "paused" ? "Resume" : "Pause"}
              disabled={phase !== "playing" && phase !== "paused"}
              onClick={() => {
                setWaveMenuOpen(false);
                setPhaseNow(phase === "paused" ? "playing" : "paused");
              }}
              className="grid size-8 place-items-center rounded-md bg-secondary text-secondary-foreground disabled:opacity-40"
            >
              {phase === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />}
            </button>
            <button
              type="button"
              aria-label="Exit"
              onClick={onExit}
              className="grid size-8 place-items-center rounded-md bg-secondary text-secondary-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Wave volume % & sound mix popover */}
        {theme === "sail" && waveMenuOpen ? (
          <>
            <div
              aria-hidden="true"
              onClick={() => setWaveMenuOpen(false)}
              className="fixed inset-0 z-40"
            />
            <div
              role="dialog"
              aria-label="Ocean wave sound settings"
              className="absolute top-11 right-2.5 z-50 w-64 rounded-xl border border-sky-200 bg-card/98 p-3 shadow-xl backdrop-blur-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-foreground">🌊 Ocean Waves</span>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-black text-sky-800 tabular-nums">
                    {waveVol}%
                  </span>
                  <button
                    type="button"
                    aria-label="Close sound settings"
                    onClick={() => setWaveMenuOpen(false)}
                    className="grid size-6 place-items-center rounded-md bg-secondary text-secondary-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={waveVol}
                aria-label="Ocean waves volume percentage"
                onChange={(e) => {
                  ensureAudioUnlocked();
                  setWaveVolAndSave(Number(e.target.value));
                }}
                className="mt-2.5 h-2 w-full cursor-pointer accent-sky-600"
              />

              <div className="mt-2 grid grid-cols-4 gap-1">
                {([0, 20, 40, 70] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      ensureAudioUnlocked();
                      setWaveVolAndSave(preset);
                    }}
                    className={cn(
                      "rounded-md py-1 text-[10px] font-bold transition-colors",
                      waveVol === preset
                        ? "bg-sky-600 text-white"
                        : "bg-secondary text-secondary-foreground hover:bg-muted",
                    )}
                  >
                    {preset === 0 ? "Off" : `${preset}%`}
                  </button>
                ))}
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5">
                <button
                  type="button"
                  onClick={toggleBgm}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors",
                    bgmOn
                      ? "bg-primary/15 text-primary"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  {bgmOn ? <Music className="size-3" /> : <VolumeX className="size-3" />}
                  BGM {bgmOn ? "ON" : "OFF"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    ensureAudioUnlocked();
                    playSailBridgeUpgradeSfx("speak");
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-950 active:scale-95"
                >
                  🔨 Test Wood
                </button>
              </div>
              <p className="mt-1.5 text-[10px] text-muted-foreground">
                Waves auto-duck during voice &amp; mic.
              </p>
            </div>
          </>
        ) : null}

        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-bold text-foreground">
              {isRetryMode ? "Retry · " : isReviewSession ? "Review · " : deckTitle ? `${deckTitle} · ` : ""}
              {toEnglishLevelLabel(LEVEL_LABEL[level])} {cleared}/{activeGoal} Done
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span>{themeMeta.rewardEmoji} {themeMeta.rewardName}</span>
            {combo > 1 ? <span className="font-bold text-success">{combo} streak!</span> : null}
          </div>
        </div>
      </header>

      {/* Carrie coach mini bar */}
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
            Webtoon <ExternalLink className="size-2.5" />
          </a>
        ) : null}
      </div>

      {/* Top prompt card (+ Speak & Sail timer badge and slim bar) */}
      {round ? (
        <div className="relative mx-2 mb-1.5 shrink-0 overflow-hidden rounded-lg border border-border bg-card px-3 py-2 text-center shadow-sm">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {badge ? (
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", badge.className)}>
                {badge.label}
              </span>
            ) : null}
            {upgSentence?.isReview ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                🔁 Missed phrase review
              </span>
            ) : upgSentence?.band ? (
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                {upgSentence.band === "recent"
                  ? "✨ Recent lesson"
                  : upgSentence.band === "mid"
                    ? "Earlier lesson"
                    : "Past lesson"}
              </span>
            ) : null}
            <span className="text-[10px] font-semibold text-muted-foreground">
              {STAGES.indexOf(stage) + 1}/{STAGES.length} {STAGE_LABEL_EN[stage]}
              {isWordTapMode ? " · Tap Words" : ""}
            </span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
              {toEnglishVoiceLabel(VOICE_LABEL[voiceProfile])}
            </span>
            {freezeLeft > 0 ? (
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                Freeze {freezeLeft}s
              </span>
            ) : null}
            {theme === "sail" ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums transition-colors",
                  freezeLeft > 0
                    ? "bg-sky-100 text-sky-800"
                    : isDanger
                      ? "animate-pulse bg-rose-100 text-rose-700"
                      : isWarn
                        ? "bg-amber-100 text-amber-800"
                        : "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
                )}
              >
                <Clock className="size-3" />
                {timeLeftSec}s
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
                  aria-label="Play question"
                  onClick={speakPromptQuestion}
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground"
                >
                  <Volume2 className="size-3.5" />
                </button>
              </div>
              {stage === "hint" ? (
                <p className="text-[11px] font-semibold text-primary">
                  Easy line hidden · Answer using only the question &amp; hints!
                </p>
              ) : (
                <p className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  Easy: &ldquo;{upgSentence?.easyAlt}&rdquo; → Say it more naturally!
                </p>
              )}
            </div>
          ) : round.sentence.ko ? (
            <p className="mt-1 text-base leading-snug font-bold break-keep text-foreground">{round.sentence.ko}</p>
          ) : (
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              Follow the guide below to build the sentence
            </p>
          )}

          {theme === "sail" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-slate-200/80"
            >
              <div
                ref={timerBarRef}
                className={cn(
                  "h-full w-full origin-left transition-colors duration-200",
                  freezeLeft > 0
                    ? "bg-cyan-400"
                    : isDanger
                      ? "bg-rose-500"
                      : isWarn
                        ? "bg-amber-400"
                        : "bg-sky-500",
                )}
                style={{ transform: "scaleX(1)" }}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Game stage */}
      <div
        className={cn(
          "relative mx-2 mb-[max(0.5rem,env(safe-area-inset-bottom))] flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border-2 transition-colors",
          landing && "ts-shake",
          isSailDockThud && "sail-dock-thud",
          isDanger || hearts <= 1 ? "border-destructive" : isDarkTheme ? "border-indigo-500/70" : "border-indigo-200/80",
        )}
        style={stageBgStyle}
      >
        {/* Eager <img> ocean background for Speak & Sail */}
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

        {/* 0.2s flash & comic pop callout */}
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

        {/* Upgraded theme top bar */}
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
          {/* Main left arena */}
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

            {/* Word/chunk planks (in Speak & Sail: z-[27] above right pier & deadline during play; z-[24] during drift intro) */}
            <div
              ref={tilesWrapRef}
              style={theme === "sail" ? { top: sailRowLayout.top } : undefined}
              className={cn(
                "flex w-full flex-wrap items-start transition-opacity duration-300",
                theme === "sail"
                  ? cn(
                      "absolute inset-x-0 justify-center pt-0",
                      introBlocked ? "z-[24]" : "z-[27]",
                      sailRowLayout.wrapClass,
                    )
                  : "relative z-10 justify-center gap-x-2 gap-y-3 px-2.5 pt-3.5",
                (phase === "paused" || arriving || hideSailPlanksForUpgrade) &&
                  "invisible pointer-events-none",
                introBlocked && "opacity-55 pointer-events-none",
              )}
            >
              {activeTiles.map((tile, n) => {
                const slotIndex = tile.slotIndex;
                const isLit = !isWordTapMode && lit.includes(slotIndex);
                const isPlaced = placed.includes(tile.id);
                const hidden = stage === "hint" && voice && !hints.includes(slotIndex) && !isLit;
                const showKeyBadge = !voice && !isPlaced && !hidden && n < 9;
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
                    key={`${roundNo}-${isWordTapMode ? "w" : "c"}-${tile.id}`}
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

            {/* Speak & Sail dedicated bridge & rabbit track */}
            {theme === "sail" ? (
              <SailBridgeTrack
                stage={stage}
                phase={phase}
                cleared={cleared}
                goal={activeGoal}
                stageMood={stageMood}
                voice={voice}
                isWordTapMode={isWordTapMode}
                slotFilledCount={slotFilledCount}
                slotTotal={slotTotal}
                clearedItems={clearedList}
                sailIntroStep={sailIntroStep}
                sailRunKey={sailRunKey}
                sailDamagedFlash={sailDamagedFlash}
                sailStepFlash={sailStepFlash}
                sailStepTick={sailStepTick}
                sailCheerTick={sailCheerTick}
                sailArrived={sailArrived}
                sailUpgrade={sailUpgrade}
                onReplay={(text, idx) => {
                  replayAudio(text, 0.94);
                  setCoachMsg(`Bridge #${idx + 1}: ${text}`);
                }}
              />
            ) : null}

            {/* Fixed deadline line at 45% height (wave reaches this at 0s, centered label in front of pier) */}
            {theme === "sail" ? (
              <div
                ref={dangerLineElRef}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-x-1 z-[26] transition-opacity duration-200",
                  (introBlocked || arriving || clearing || landing || phase === "paused") && "invisible",
                )}
                style={{ bottom: "45%", opacity: 0 }}
              >
                <div className="relative h-0 w-full">
                  <div
                    className={cn(
                      "absolute inset-x-0 bottom-0 border-t-2 border-dashed transition-colors duration-200",
                      isDanger
                        ? "sail-danger-pulse border-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]"
                        : isWarn
                          ? "border-amber-300"
                          : "border-white/75",
                    )}
                  />
                  <span
                    className={cn(
                      "absolute top-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] leading-none font-black shadow-sm transition-colors duration-200",
                      isDanger
                        ? "animate-pulse bg-rose-500 text-white"
                        : isWarn
                          ? "bg-amber-300 text-amber-950"
                          : "bg-sky-950/65 text-white",
                    )}
                  >
                    {isDanger ? "⚠️ Time's Up Line!" : isWarn ? "Hurry up!" : "Deadline"}
                  </span>
                </div>
              </div>
            ) : null}

            {/* Rising hazard layer (hidden during sail intro and island sprint) */}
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

          {/* Right progress rail (hidden in Speak & Sail for Lighthouse Island view) */}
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
                setCoachMsg(`Escape #${idx + 1}: ${text}`);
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
                      title={earned ? `Completed #${idx + 1}: ${earned.text}` : `Reward slot #${idx + 1}`}
                      onClick={() => {
                        if (!earned) return;
                        replayAudio(earned.text, 0.94);
                        setCoachMsg(`Reward #${idx + 1}: ${earned.text}`);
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
              <span className="text-[9px] font-bold opacity-80">Goals</span>
            </aside>
          )}
        </div>

        {/* Bottom sentence slots */}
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
                  {sailArrived
                    ? "Yay! Arrived at Lighthouse Island! ⭐"
                    : "Scurrying across the finished bridge to the island…"}
                </span>
              ) : clearing ? (
                <span className="text-success">
                  {hasUpgradePrompt && upgSentence?.easyAlt ? (
                    <>
                      Upgraded!{" "}
                      <span className="font-normal text-muted-foreground line-through">{upgSentence.easyAlt}</span> →{" "}
                      <b>{fullSentence(round.sentence)}</b>
                    </>
                  ) : (
                    <>Completed! {fullSentence(round.sentence)}</>
                  )}
                </span>
              ) : landing ? (
                <span className="text-destructive">
                  {themeMeta.hitText} Answer: {fullSentence(round.sentence)}
                </span>
              ) : phase === "settling" ? null : labelled && activeSlot ? (
                <span className={ROLE_TEXT[activeSlot.role]}>
                  Match the meaning · Find {ROLE_LABEL_EN[activeSlot.role]} — {ROLE_HINT_EN[activeSlot.role]}
                </span>
              ) : voice && phase === "playing" ? (
                <span className="inline-flex max-w-full items-center gap-1 text-primary">
                  <Mic className={cn("size-3.5 shrink-0", !ttsPlaying && "animate-pulse")} />
                  <span className="truncate" data-testid="heard">
                    {ttsPlaying
                      ? "Playing question… Speak once it finishes"
                      : heard
                        ? `“${heard}”`
                        : hasUpgradePrompt
                          ? theme === "sail"
                            ? stage === "speak"
                              ? "Use the words on the planks to say the upgraded sentence!"
                              : "Use the hint words to say the upgraded sentence!"
                            : "Say the upgraded sentence for this question!"
                          : stage === "speak"
                            ? theme === "sail"
                              ? "Use the words on the planks to say the sentence!"
                              : "Look at the prompt above and say it out loud!"
                            : theme === "sail"
                              ? "Use the hint words to say the full sentence!"
                              : "Use the hints and say the full sentence!"}
                  </span>
                </span>
              ) : activeSlot ? (
                <span className="text-muted-foreground">
                  {isWordTapMode
                    ? `Tap word #${nextEmpty + 1} of ${activeSlots.length}`
                    : `Match the meaning · Tap chunk #${nextEmpty + 1}`}
                  <span className="hidden sm:inline"> (Keys 1–{Math.min(9, activeTiles.length)})</span>
                  {stage !== "place" && (micBlocked || !canHear) ? " · Mic off" : ""}
                </span>
              ) : null}
            </p>
            <div
              className={cn(
                "mt-1.5 flex items-end justify-center gap-1",
                isWordTapMode && activeSlots.length > 5 ? "flex-wrap" : "flex-nowrap",
              )}
            >
              {activeSlots.map((slot, i) => {
                const tile = tileById(placed[i]);
                const isActive =
                  phase === "playing" && !tile && i === (labelled ? active : placed.indexOf(null));
                const isWrong = wrong.includes(i);
                const compactWordSlot = isWordTapMode && activeSlots.length > 5;
                return (
                  <div
                    key={i}
                    className={cn(
                      "flex min-w-0 flex-col items-center gap-0.5",
                      compactWordSlot ? "min-w-[3.2rem] max-w-[30%] flex-1" : "flex-1",
                    )}
                  >
                    {showLabels ? (
                      <span className={cn("text-center text-[10px] leading-tight font-semibold", ROLE_TEXT[slot.role])}>
                        {ROLE_LABEL_EN[slot.role]}
                      </span>
                    ) : null}
                    <button
                      ref={(el) => {
                        slotEls.current[i] = el;
                      }}
                      type="button"
                      data-testid="slot"
                      data-filled={tile ? "true" : "false"}
                      aria-label={
                        labelled
                          ? `${ROLE_LABEL_EN[slot.role]} slot`
                          : isWordTapMode
                            ? `Word ${i + 1}`
                            : `Slot ${i + 1}`
                      }
                      onClick={() => tapSlot(i)}
                      className={cn(
                        "flex w-full min-w-0 items-center justify-center rounded-md border-2 border-dashed bg-well/60 px-0.5 py-0.5",
                        compactWordSlot ? "min-h-9" : "min-h-11",
                        labelled ? ROLE_BORDER[slot.role] : "border-border",
                        isActive && "ring-3 ring-ring",
                        isWrong && "animate-shake bg-destructive",
                      )}
                    >
                      {tile ? (
                        <span
                          className={cn(
                            "block-3d flex w-full animate-snap items-center justify-center rounded-md px-1 py-1 text-center text-xs leading-tight font-bold break-words text-foreground",
                            compactWordSlot ? "min-h-8" : "min-h-10",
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
                onClick={enterTapMode}
                className="mx-auto mt-2 block rounded-full border border-sky-300 bg-sky-50 px-3.5 py-1 text-xs font-bold text-sky-900 shadow-xs active:scale-95"
              >
                Can&apos;t speak right now? Tap to play
              </button>
            ) : tapRound && stage !== "place" && canHear && !micBlocked && phase === "playing" ? (
              <button
                type="button"
                onClick={returnToMicMode}
                className="mx-auto mt-2 block rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold text-secondary-foreground"
              >
                Back to Mic
              </button>
            ) : null}
          </div>
        ) : null}

        {needMic ? (
          <div className="absolute inset-0 z-40 grid place-items-center bg-background/88 p-5">
            <div className="flex w-full max-w-xs flex-col items-center gap-3 text-center">
              <CarrieAvatar size="md" />
              <p className="font-display text-2xl font-extrabold tracking-tight text-foreground">
                Time to speak!
              </p>
              <p className="text-sm text-muted-foreground">
                {stage === "speak"
                  ? theme === "sail"
                    ? "Use the words on the planks to say the full sentence! (Earphones help accuracy.)"
                    : "The mic opens after the question plays. Earphones help accuracy!"
                  : theme === "sail"
                    ? "Use the hint words to say the full sentence and reveal the hidden chunks!"
                    : "Hints only! Say the full sentence to reveal the hidden chunks."}
              </p>
              <button
                type="button"
                onClick={startMic}
                className="block-3d inline-flex h-12 items-center gap-2 rounded-md bg-primary px-6 font-bold text-primary-foreground"
              >
                <Mic className="size-5" />
                Start Speaking
              </button>
              <button
                type="button"
                onClick={enterTapMode}
                className="text-xs font-semibold text-sky-800 underline underline-offset-2"
              >
                Can&apos;t speak right now? Tap split words instead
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
              Resume
            </button>
          </div>
        ) : null}
      </div>

      {/* Theme picker modal */}
      {themeModalOpen && onThemeChange && !lockTheme ? (
        <div
          role="dialog"
          aria-label="Choose theme"
          onClick={() => setThemeModalOpen(false)}
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-card p-4 shadow-xl ring-1 ring-border"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-foreground">
                Choose Theme ({THEME_LIST.length} total)
              </h2>
              <button
                type="button"
                aria-label="Close"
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

      {/* Mission clear dialog */}
      {phase === "clear" ? (
        <div
          role="dialog"
          aria-label="Mission clear"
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
                  alt="Arrived on Lighthouse Island"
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
                        ? "🏝️ ISLAND REACHED!"
                        : isRetryMode
                          ? "REVIEW COMPLETE!"
                          : "STAGE CLEAR!"}
                </span>
                {streakDays > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-700">
                    <Flame className="size-3.5" /> {streakDays}-day streak
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-2xl tracking-widest text-amber-400" aria-label={`${stars} out of 3 stars`}>
                {"★".repeat(stars)}
                <span className="text-border">{"★".repeat(3 - stars)}</span>
              </p>
              <h2 className="mt-0.5 text-center font-display text-xl font-extrabold text-foreground">
                {themeMeta.rewardEmoji} All {activeGoal} sentences conquered!
              </h2>
              <p className="mt-0.5 text-center text-xs text-muted-foreground">
                Score <span className="font-bold text-primary">{score}</span> · Rewards {themeMeta.rewardEmoji.repeat(Math.min(5, cleared))}
              </p>
            </div>

            <ScorePanel appMode={appMode} level={level} score={score} cleared={cleared} />

            <div className="mt-3">
              <h3 className="flex items-center gap-1 text-xs font-bold text-foreground">
                <Sparkles className="size-3.5 text-primary" /> {cleared} sentences mastered today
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
                        aria-label="Play at normal speed"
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
                Home
              </button>
              <button
                type="button"
                disabled={loadingNextSet}
                onClick={() => (onNextSet ? onNextSet() : restart())}
                className="block-3d h-10 rounded-md bg-primary text-sm font-bold text-primary-foreground disabled:opacity-60"
              >
                {loadingNextSet ? "Loading next set…" : `Try ${goalCount} New`}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Progress report & missed sentence retry dialog (after 3 misses) */}
      {phase === "over" ? (
        <div
          role="dialog"
          aria-label="Today's progress report and review"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-background/92 p-3 sm:p-4"
        >
          <div className="my-auto w-full max-w-sm rounded-2xl bg-card p-5 shadow-lg ring-1 ring-border">
            <div className="flex flex-col items-center text-center">
              <CarrieAvatar size="md" />
              <span className="mt-2 rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-bold text-indigo-700">
                Today&apos;s Progress Report
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-foreground">
                {cleared > 0
                  ? `${cleared} completed today! Great job 👏`
                  : "Warm-up complete! Ready for round two"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Completed <b className="text-success">{cleared}</b> · Missed{" "}
                <b className="text-destructive">{missedSentences.length}</b> · Score{" "}
                <b className="text-primary">{score}</b>
              </p>
              {cleared > 0 ? (
                <p className="mt-1.5 text-lg" aria-label="Earned rewards">
                  {themeMeta.rewardEmoji.repeat(cleared)}
                </p>
              ) : null}
            </div>

            {clearedList.length > 0 ? (
              <div className="mt-3">
                <h3 className="text-xs font-bold text-success">✓ Completed this round</h3>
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
                <h3 className="text-xs font-bold text-destructive">
                  Practice again ({missedSentences.length})
                </h3>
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
                            aria-label="Play at normal speed"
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
                Retry {missedSentences.length} Missed Sentences
              </button>
            ) : null}

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExit}
                className="h-10 rounded-md bg-secondary text-xs font-semibold text-secondary-foreground"
              >
                Home
              </button>
              <button
                type="button"
                disabled={loadingNextSet}
                onClick={() => (onNextSet ? onNextSet() : restart())}
                className="h-10 rounded-md bg-muted text-xs font-bold text-foreground ring-1 ring-border disabled:opacity-60"
              >
                {loadingNextSet ? "Loading next set…" : `New ${goalCount} Sentences`}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
