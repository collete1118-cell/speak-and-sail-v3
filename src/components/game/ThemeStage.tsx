import { Volume2 } from "lucide-react";

import { cn } from "@/lib/utils";

export type UpgradedTheme = "dino" | "shark" | "gas" | "coffee" | "escape";
export type StageMood = 0 | 1 | 2 | 3; // 0: 평온, 1: 초조, 2: 위기, 3: 임박

export interface ThemeSpriteSet {
  calm?: string;
  panic?: string;
  clear?: string;
  hit?: string;
}

/**
 * [선택 사항] 직접 그린 투명 PNG 3~4컷을 끼워 넣을 자리입니다.
 * 비워 두면 기본 내장 플랫 카툰 SVG 애니메이션이 자동으로 그려집니다.
 */
export const CUSTOM_THEME_SPRITES: Partial<Record<UpgradedTheme, ThemeSpriteSet>> = {};

export function isUpgradedTheme(theme: string): theme is UpgradedTheme {
  return (
    theme === "dino" ||
    theme === "shark" ||
    theme === "gas" ||
    theme === "coffee" ||
    theme === "escape"
  );
}

function pickSprite(
  theme: UpgradedTheme,
  mood: StageMood,
  clearing: boolean,
  hit: boolean,
): string | null {
  const set = CUSTOM_THEME_SPRITES[theme];
  if (!set) return null;
  if (hit && set.hit) return set.hit;
  if (clearing && set.clear) return set.clear;
  if (mood >= 2 && set.panic) return set.panic;
  return set.calm ?? null;
}

export function getThemeComicCallout(
  theme: UpgradedTheme,
  kind: "clear" | "hit",
  isFinalClear = false,
): { text: string; bg: string; border: string; color: string } {
  if (theme === "dino") {
    return kind === "clear"
      ? { text: "TURBO!", bg: "#fef08a", border: "#b45309", color: "#78350f" }
      : { text: "ROAR!", bg: "#fecaca", border: "#991b1b", color: "#7f1d1d" };
  }
  if (theme === "shark") {
    return kind === "clear"
      ? {
          text: isFinalClear ? "FLOP?!" : "SPLASH!",
          bg: "#bae6fd",
          border: "#0369a1",
          color: "#0c4a6e",
        }
      : { text: "CHOMP!", bg: "#fecdd3", border: "#9f1239", color: "#881337" };
  }
  if (theme === "gas") {
    return kind === "clear"
      ? { text: "WHOOSH!", bg: "#e0f2fe", border: "#0284c7", color: "#0c4a6e" }
      : { text: "K.O.!", bg: "#d9f99d", border: "#3f6212", color: "#1a2e05" };
  }
  if (theme === "coffee") {
    return kind === "clear"
      ? { text: "DING!", bg: "#fef3c7", border: "#92400e", color: "#451a03" }
      : { text: "NO TIP!", bg: "#fee2e2", border: "#991b1b", color: "#7f1d1d" };
  }
  return kind === "clear"
    ? { text: "UNLOCKED!", bg: "#d1fae5", border: "#047857", color: "#064e3b" }
    : { text: "LOCKED!", bg: "#ffe4e6", border: "#be123c", color: "#881337" };
}

export const THEME_STAGE_STYLES = `
  @keyframes ts-shake {
    0%, 100% { transform: translate(0, 0); }
    15% { transform: translate(-7px, 2px); }
    30% { transform: translate(7px, -2px); }
    45% { transform: translate(-5px, -2px); }
    60% { transform: translate(5px, 2px); }
    75% { transform: translate(-3px, 1px); }
  }
  @keyframes ts-flash {
    0% { opacity: 0.58; }
    100% { opacity: 0; }
  }
  @keyframes ts-comic-pop {
    0% { transform: translate(-50%, -50%) scale(0.3) rotate(-14deg); opacity: 0; }
    35% { transform: translate(-50%, -50%) scale(1.16) rotate(-5deg); opacity: 1; }
    65% { transform: translate(-50%, -50%) scale(0.96) rotate(-7deg); opacity: 1; }
    100% { transform: translate(-50%, -58%) scale(1.04) rotate(-6deg); opacity: 0; }
  }
  @keyframes ts-speed-line {
    0% { transform: translateX(100%); opacity: 0.9; }
    100% { transform: translateX(-160%); opacity: 0; }
  }
  @keyframes ts-jeep-bump {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-2.5px); }
  }
  @keyframes ts-trex-stomp {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    35% { transform: translateY(-5px) rotate(-3deg); }
    70% { transform: translateY(1px) rotate(2deg); }
  }
  @keyframes ts-meat-toss {
    0% { transform: translate(40px, 6px) rotate(0deg) scale(0.7); opacity: 0; }
    20% { opacity: 1; }
    55% { transform: translate(-4px, -22px) rotate(-200deg) scale(1.12); opacity: 1; }
    100% { transform: translate(-46px, 8px) rotate(-360deg) scale(0.95); opacity: 1; }
  }
  @keyframes ts-turbo-flame {
    0%, 100% { transform: scaleX(0.9); opacity: 0.95; }
    50% { transform: scaleX(1.38); opacity: 1; }
  }
  @keyframes ts-trex-lunge {
    0% { transform: translateX(-38px) scale(0.85); opacity: 0.8; }
    55% { transform: translateX(10px) scale(1.22); opacity: 1; }
    100% { transform: translateX(0px) scale(1.12); opacity: 1; }
  }
  @keyframes ts-shadow-swim {
    0% { transform: translateX(-18%) scaleX(1); }
    49% { transform: translateX(118%) scaleX(1); }
    50% { transform: translateX(118%) scaleX(-1); }
    99% { transform: translateX(-18%) scaleX(-1); }
    100% { transform: translateX(-18%) scaleX(1); }
  }
  @keyframes ts-shark-chomp {
    0% { transform: translateY(58px) scale(0.8); opacity: 0.9; }
    42% { transform: translateY(-48px) scale(1.24); opacity: 1; }
    72% { transform: translateY(-28px) scale(1.14); opacity: 1; }
    100% { transform: translateY(-34px) scale(1.18); opacity: 1; }
  }
  @keyframes ts-shark-flop {
    0% { transform: translateY(24px) rotate(-20deg) scale(0.85); opacity: 0; }
    38% { transform: translateY(-16px) rotate(12deg) scale(1.05); opacity: 1; }
    72% { transform: translateY(6px) rotate(172deg) scale(1); opacity: 1; }
    100% { transform: translateY(2px) rotate(180deg) scale(0.96); opacity: 1; }
  }
  @keyframes ts-fish-swim {
    0%, 100% { transform: translateX(0) translateY(0); }
    50% { transform: translateX(4px) translateY(-2px); }
  }
  @keyframes ts-tail-wag {
    0%, 100% { transform: rotate(0deg); }
    50% { transform: rotate(14deg); }
  }
  @keyframes ts-bunny-bob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-3.5px); }
  }
  @keyframes ts-bunny-knock {
    0%, 100% { transform: translateX(0) rotate(0deg); }
    25% { transform: translateX(3px) rotate(4deg); }
    75% { transform: translateX(-2px) rotate(-3deg); }
  }
  @keyframes ts-bunny-faint {
    0% { transform: rotate(0deg) translateY(0); }
    35% { transform: rotate(-20deg) translateY(4px); }
    100% { transform: rotate(-16deg) translateY(6px); }
  }
  @keyframes ts-star-orbit {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  @keyframes ts-fly-orbit {
    0% { transform: rotate(0deg) translateX(24px) rotate(0deg); }
    100% { transform: rotate(360deg) translateX(24px) rotate(-360deg); }
  }
  @keyframes ts-gas-suck {
    0% { transform: translateX(-48px) scale(1.2); opacity: 0.9; }
    100% { transform: translateX(48px) scale(0.18); opacity: 0; }
  }
  @keyframes ts-gas-billow {
    0%, 100% { transform: translateY(0) scaleX(1); }
    50% { transform: translateY(-6px) scaleX(1.04); }
  }
  @keyframes ts-gas-swirl {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  @keyframes ts-kid-puff {
    0%, 100% { transform: scale(1, 1); }
    50% { transform: scale(1.08, 0.93); }
  }
  @keyframes ts-steam-rise {
    0% { transform: translateY(4px) scale(0.65); opacity: 0; }
    35% { opacity: 0.95; }
    100% { transform: translateY(-16px) scale(1.25); opacity: 0; }
  }
  @keyframes ts-cup-slide {
    0% { transform: translateX(48px) rotate(6deg); opacity: 0; }
    68% { transform: translateX(-3px) rotate(-2deg); opacity: 1; }
    100% { transform: translateX(0) rotate(0deg); opacity: 1; }
  }
  @keyframes ts-customer-leave {
    0% { transform: translateX(0) rotate(0deg); opacity: 1; }
    100% { transform: translateX(-64px) rotate(-10deg); opacity: 0; }
  }
  @keyframes ts-anger-pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.3); }
  }
  @keyframes ts-alarm-pulse {
    0%, 100% { opacity: 0.25; }
    50% { opacity: 0.95; }
  }
  @keyframes ts-key-fly {
    0% { transform: translateY(18px) scale(0.6) rotate(-45deg); opacity: 0; }
    55% { transform: translateY(-2px) scale(1.18) rotate(12deg); opacity: 1; }
    100% { transform: translateY(0) scale(1) rotate(0deg); opacity: 1; }
  }
  @keyframes ts-stamp-slam {
    0% { transform: scale(2.2) rotate(-18deg); opacity: 0; }
    65% { transform: scale(0.95) rotate(-10deg); opacity: 1; }
    100% { transform: scale(1) rotate(-11deg); opacity: 1; }
  }
  .ts-shake { animation: ts-shake 0.48s ease-in-out; }
  .ts-flash { animation: ts-flash 0.24s ease-out forwards; }
  .ts-comic-pop { animation: ts-comic-pop 0.92s cubic-bezier(0.2, 0.9, 0.3, 1.2) forwards; }
  .ts-speed-line { animation: ts-speed-line 0.75s linear infinite; }
  .ts-jeep-bump { animation: ts-jeep-bump 0.35s ease-in-out infinite; }
  .ts-trex-stomp { transform-origin: center bottom; animation: ts-trex-stomp 0.55s ease-in-out infinite; }
  .ts-meat-toss { animation: ts-meat-toss 0.75s cubic-bezier(0.2, 0.85, 0.35, 1) forwards; }
  .ts-turbo-flame { transform-origin: right center; animation: ts-turbo-flame 0.18s ease-in-out infinite; }
  .ts-trex-lunge { animation: ts-trex-lunge 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.2) forwards; }
  .ts-shadow-swim { animation: ts-shadow-swim 5.4s linear infinite; }
  .ts-shadow-swim-fast { animation: ts-shadow-swim 2.4s linear infinite; }
  .ts-shark-chomp { animation: ts-shark-chomp 0.48s cubic-bezier(0.2, 0.9, 0.3, 1.2) forwards; }
  .ts-shark-flop { animation: ts-shark-flop 0.95s ease-out forwards; }
  .ts-fish-swim { animation: ts-fish-swim 1.6s ease-in-out infinite; }
  .ts-tail-wag { transform-origin: right center; animation: ts-tail-wag 0.55s ease-in-out infinite; }
  .ts-bunny-bob { animation: ts-bunny-bob 2.1s ease-in-out infinite; }
  .ts-bunny-knock { animation: ts-bunny-knock 0.38s ease-in-out infinite; }
  .ts-bunny-faint { animation: ts-bunny-faint 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
  .ts-star-orbit { transform-origin: 40px 14px; animation: ts-star-orbit 1.4s linear infinite; }
  .ts-fly-orbit { transform-origin: 40px 42px; animation: ts-fly-orbit 1.1s linear infinite; }
  .ts-gas-suck { animation: ts-gas-suck 0.55s ease-in forwards; }
  .ts-gas-billow { animation: ts-gas-billow 1.2s ease-in-out infinite; }
  .ts-gas-swirl { animation: ts-gas-swirl 4s linear infinite; }
  .ts-kid-puff { transform-origin: 44px 52px; animation: ts-kid-puff 0.55s ease-in-out infinite; }
  .ts-steam-rise { animation: ts-steam-rise 1.05s ease-out infinite; }
  .ts-cup-slide { animation: ts-cup-slide 0.52s cubic-bezier(0.2, 0.9, 0.3, 1.15) forwards; }
  .ts-customer-leave { animation: ts-customer-leave 0.55s ease-in forwards; }
  .ts-anger-pulse { transform-origin: center; animation: ts-anger-pulse 0.45s ease-in-out infinite; }
  .ts-alarm-pulse { animation: ts-alarm-pulse 0.65s ease-in-out infinite; }
  .ts-key-fly { animation: ts-key-fly 0.48s cubic-bezier(0.2, 0.9, 0.3, 1.2) forwards; }
  .ts-stamp-slam { animation: ts-stamp-slam 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.2) forwards; }
  @media (prefers-reduced-motion: reduce) {
    .ts-shake, .ts-flash, .ts-comic-pop, .ts-speed-line, .ts-jeep-bump, .ts-trex-stomp,
    .ts-meat-toss, .ts-turbo-flame, .ts-trex-lunge, .ts-shadow-swim, .ts-shadow-swim-fast,
    .ts-shark-chomp, .ts-shark-flop, .ts-fish-swim, .ts-tail-wag, .ts-bunny-bob,
    .ts-bunny-knock, .ts-bunny-faint, .ts-star-orbit, .ts-fly-orbit, .ts-gas-suck,
    .ts-gas-billow, .ts-gas-swirl, .ts-kid-puff, .ts-steam-rise, .ts-cup-slide,
    .ts-customer-leave, .ts-anger-pulse, .ts-alarm-pulse, .ts-key-fly, .ts-stamp-slam {
      animation: none !important;
    }
  }
`;

/** 테마별 가벼운 합성 효과음 (외부 파일 없이 Web Audio 사용) */
export function playThemeSfx(theme: UpgradedTheme, kind: "clear" | "hit"): void {
  try {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const now = ctx.currentTime;

    const tone = (
      freqStart: number,
      freqEnd: number,
      startOffset: number,
      dur: number,
      vol: number,
      type: OscillatorType = "sine",
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + startOffset);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + startOffset + dur);
      }
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(vol, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.03);
    };

    if (theme === "dino") {
      if (kind === "clear") {
        // 터보 부스터 + 고기 투척 뿅!
        tone(280, 740, 0, 0.2, 0.085, "sawtooth");
        tone(520, 980, 0.14, 0.14, 0.075, "triangle");
      } else {
        // 티라노 쿵! + 포효
        tone(175, 58, 0, 0.42, 0.12, "sawtooth");
        tone(120, 48, 0.08, 0.36, 0.1, "triangle");
      }
    } else if (theme === "shark") {
      if (kind === "clear") {
        // 물방울 퐁 + 어항 구출 차임
        tone(380, 860, 0, 0.1, 0.08, "sine");
        tone(640, 1180, 0.09, 0.18, 0.075, "triangle");
      } else {
        // 철썩 덥석!
        tone(260, 90, 0, 0.12, 0.11, "sawtooth");
        tone(160, 62, 0.06, 0.24, 0.1, "triangle");
      }
    } else if (theme === "gas") {
      if (kind === "clear") {
        // 문 열리며 환기 슈우욱!
        tone(820, 220, 0, 0.28, 0.075, "triangle");
        tone(580, 1120, 0.16, 0.16, 0.06, "sine");
      } else {
        // 방귀 뿌우웅 + 기절 띠용~
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.36);
        lfo.frequency.setValueAtTime(28, now);
        lfoGain.gain.setValueAtTime(22, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.13, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.4);
        lfo.stop(now + 0.4);

        tone(680, 220, 0.28, 0.32, 0.075, "sine");
        tone(360, 190, 0.48, 0.24, 0.065, "triangle");
      }
    } else if (theme === "coffee") {
      if (kind === "clear") {
        // 카페 픽업 벨 딩동!
        tone(1318.5, 1318.5, 0, 0.24, 0.085, "sine");
        tone(1975.5, 1975.5, 0.08, 0.3, 0.07, "triangle");
      } else {
        // 주문 취소 버저
        tone(190, 145, 0, 0.24, 0.085, "sawtooth");
        tone(155, 108, 0.2, 0.26, 0.07, "sawtooth");
      }
    } else if (theme === "escape") {
      if (kind === "clear") {
        tone(420, 620, 0, 0.08, 0.08, "square");
        tone(880, 1174, 0.09, 0.22, 0.08, "triangle");
      } else {
        tone(820, 780, 0, 0.14, 0.08, "square");
        tone(820, 780, 0.19, 0.14, 0.08, "square");
      }
    }

    setTimeout(() => void ctx.close().catch(() => {}), 950);
  } catch {
    // audio unavailable
  }
}

interface TopBarProps {
  theme: UpgradedTheme;
  mood: StageMood;
  cleared: number;
  goal: number;
  clearing: boolean;
  hit: boolean;
  slotFilledCount?: number;
  slotTotal?: number;
  isFinalClear?: boolean;
}

/** 게임 무대 맨 위 전용 스토리 HUD (단어 블록과 겹치지 않음) */
export function ThemeTopBar({
  theme,
  mood,
  cleared,
  goal,
  clearing,
  hit,
  slotFilledCount = 0,
  slotTotal = 4,
  isFinalClear = false,
}: TopBarProps) {
  const customSrc = pickSprite(theme, mood, clearing, hit);

  // 1) 티라노 추격전: 정글 횡스크롤 (T-Rex ↔ 고기 던지기 ↔ 터보 지프차)
  if (theme === "dino") {
    const chaseShift = hit ? 42 : clearing ? -14 : mood === 3 ? 34 : mood === 2 ? 22 : mood === 1 ? 10 : 0;
    const statusText = hit
      ? "크아앙! 따라잡혔어요!"
      : clearing
        ? "고기 던지고 터보 탈출!"
        : mood === 3
          ? "바로 뒤!! 밟아!!"
          : mood === 2
            ? "쿵! 쿵! 가까워요!"
            : "캠프로 전속력!";

    return (
      <div className="relative flex h-[76px] shrink-0 items-center justify-between overflow-hidden border-b-2 border-amber-700/35 bg-gradient-to-b from-sky-200 via-amber-100 to-lime-200/90 px-3">
        {/* 스피드 라인 */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <span className="ts-speed-line absolute top-3 left-0 h-0.5 w-16 rounded-full bg-white/75" />
          <span className="ts-speed-line absolute top-8 left-0 h-0.5 w-20 rounded-full bg-white/60" style={{ animationDelay: "0.3s" }} />
          <span className="ts-speed-line absolute bottom-5 left-0 h-0.5 w-14 rounded-full bg-amber-50/70" style={{ animationDelay: "0.55s" }} />
        </div>
        {/* 바닥 흙길 */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-amber-800/45" />

        {/* 왼쪽: 쫓아오는 T-Rex */}
        <div
          className={cn(
            "relative z-10 transition-transform duration-500 ease-out",
            hit ? "ts-trex-lunge" : "ts-trex-stomp",
          )}
          style={{ transform: `translateX(${chaseShift}px)` }}
        >
          {customSrc ? (
            <img src={customSrc} alt="티라노" className="h-14 w-16 object-contain" />
          ) : (
            <svg viewBox="0 0 92 66" className="h-14 w-[76px] drop-shadow-sm" aria-hidden="true">
              {/* 꼬리 & 뒷다리 */}
              <path d="M4,42 Q18,36 30,42 L26,56 L14,62 L24,62 L28,50" fill="#15803d" stroke="#052e16" strokeWidth="2.4" strokeLinejoin="round" />
              {/* 몸통/목/머리 */}
              <path d="M22,42 C24,22 38,10 56,8 C72,6 84,12 86,23 L60,29 L88,34 C84,45 68,48 52,44 L44,62 L54,62 L50,52" fill="#16a34a" stroke="#052e16" strokeWidth="2.5" strokeLinejoin="round" />
              {/* 배 */}
              <path d="M36,42 Q50,46 58,38" fill="none" stroke="#86efac" strokeWidth="3" strokeLinecap="round" />
              {/* 이빨 */}
              <path d="M64,27 L67,32 L71,26 L75,31 L79,24 L82,29" fill="#ffffff" stroke="#052e16" strokeWidth="1" />
              {/* 눈 (고기 보면 반짝!) */}
              <circle cx="58" cy="17" r="3.8" fill={clearing ? "#fef08a" : "#ffffff"} stroke="#052e16" strokeWidth="1.8" />
              <circle cx="59.5" cy="17" r="1.7" fill="#052e16" />
              {!clearing ? <path d="M52,12 L62,14.5" stroke="#052e16" strokeWidth="2.2" strokeLinecap="round" /> : null}
              {/* 고기 발견 시 땀/하트 포인트 */}
              {clearing ? (
                <path d="M74,8 C72,5 69,6 69,9 C69,12 74,15 74,15 C74,15 79,12 79,9 C79,6 76,5 74,8 Z" fill="#f43f5e" stroke="#881337" strokeWidth="1.2" />
              ) : null}
            </svg>
          )}
        </div>

        {/* 중앙: 상태 뱃지 & 고기 던지기 이펙트 */}
        <div className="relative z-20 flex flex-col items-center">
          {clearing ? (
            <svg viewBox="0 0 44 28" className="ts-meat-toss mb-0.5 h-6 w-10 drop-shadow-sm" aria-hidden="true">
              <rect x="26" y="11" width="14" height="6" rx="3" fill="#fefce8" stroke="#78350f" strokeWidth="1.8" />
              <circle cx="40" cy="10" r="3.5" fill="#fefce8" stroke="#78350f" strokeWidth="1.8" />
              <circle cx="40" cy="18" r="3.5" fill="#fefce8" stroke="#78350f" strokeWidth="1.8" />
              <ellipse cx="17" cy="14" rx="13" ry="10" fill="#c2410c" stroke="#7c2d12" strokeWidth="2.2" />
              <ellipse cx="14" cy="10.5" rx="4.5" ry="2.2" fill="#fdba74" opacity="0.65" />
            </svg>
          ) : null}
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 text-[10px] font-black shadow-xs whitespace-nowrap",
              hit
                ? "border-red-600 bg-red-600 text-white"
                : clearing
                  ? "border-amber-500 bg-amber-300 text-amber-950"
                  : mood >= 2
                    ? "border-orange-500 bg-orange-100 text-orange-950"
                    : "border-emerald-400 bg-white/90 text-emerald-900",
            )}
          >
            {statusText}
          </span>
        </div>

        {/* 오른쪽: 전속력 지프차 + 터보 불꽃 */}
        <div className={cn("relative z-10 flex items-center", !hit && "ts-jeep-bump")}>
          {clearing ? (
            <svg viewBox="0 0 28 20" className="ts-turbo-flame -mr-1.5 h-5 w-7" aria-hidden="true">
              <path d="M28,10 L4,2 L12,10 L2,18 Z" fill="#f97316" />
              <path d="M28,10 L10,5 L16,10 L10,15 Z" fill="#fef08a" />
            </svg>
          ) : null}
          <svg viewBox="0 0 68 48" className="h-12 w-16 drop-shadow-sm" aria-hidden="true">
            {/* 짐칸/캐릭터 머리 */}
            <circle cx="24" cy="16" r="5.5" fill="#fde6c4" stroke="#78350f" strokeWidth="1.8" />
            <ellipse cx="24" cy="11.5" rx="7.5" ry="2.2" fill="#d97706" stroke="#78350f" strokeWidth="1.5" />
            {/* 차체 */}
            <path d="M8,32 L8,21 L42,21 L50,15 L56,21 L62,23 L62,34 L8,34 Z" fill="#f59e0b" stroke="#78350f" strokeWidth="2.4" strokeLinejoin="round" />
            {/* 앞유리 */}
            <path d="M36,21 L42,15 L48,21 Z" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="1.8" strokeLinejoin="round" />
            {/* 스트라이프 */}
            <rect x="12" y="26" width="44" height="3.5" rx="1.5" fill="#fef08a" />
            {/* 헤드라이트 */}
            <circle cx="61" cy="28" r="2.6" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.2" />
            {/* 바퀴 */}
            <circle cx="19" cy="36" r="7" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
            <circle cx="19" cy="36" r="2.8" fill="#cbd5e1" />
            <circle cx="49" cy="36" r="7" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
            <circle cx="49" cy="36" r="2.8" fill="#cbd5e1" />
          </svg>
        </div>
      </div>
    );
  }

  // 2) 상어 구출: 위쪽 구출 어항 + 보트 + 마지막 클리어 상어 헛물기 철퍼덕!
  if (theme === "shark") {
    return (
      <div className="relative flex h-[74px] shrink-0 items-center justify-between overflow-hidden border-b-2 border-sky-400/60 bg-gradient-to-b from-sky-300 via-sky-200 to-cyan-100 px-3">
        {/* 구출 어항 (보트 위 안전 구역) */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="relative flex h-12 min-w-[78px] items-center justify-center gap-0.5 rounded-b-2xl rounded-t-md border-2 border-sky-500/80 bg-white/55 px-2 shadow-inner backdrop-blur-xs">
            <span className="absolute -top-2 left-2 rounded bg-sky-600 px-1.5 text-[8px] font-black text-white">
              SAFE TANK
            </span>
            {cleared === 0 ? (
              <span className="text-[10px] font-bold text-sky-700/70">비어 있음</span>
            ) : (
              Array.from({ length: Math.min(6, cleared) }, (_, i) => (
                <svg key={i} viewBox="0 0 22 14" className="ts-fish-swim h-3.5 w-5" style={{ animationDelay: `${i * 0.22}s` }} aria-hidden="true">
                  <path d="M5,7 L0,2 L1,12 Z" fill="#f97316" />
                  <ellipse cx="12" cy="7" rx="8" ry="5" fill={["#38bdf8", "#fb7185", "#fbbf24", "#34d399", "#a78bfa"][i % 5]} stroke="#0f172a" strokeWidth="1" />
                  <circle cx="16" cy="5.8" r="1.2" fill="#0f172a" />
                </svg>
              ))
            )}
          </div>
          <div>
            <p className="text-[10px] font-black tracking-wide text-sky-900">
              {clearing && isFinalClear
                ? "허공 헛물기 철퍼덕!"
                : clearing
                  ? "물고기 구출 성공!"
                  : hit
                    ? "상어에게 물렸어요!"
                    : mood >= 2
                      ? "등지느러미 가속 중!!"
                      : "상어가 노리고 있어요"}
            </p>
            <p className="text-[11px] font-extrabold text-sky-700">
              구출 {cleared}/{goal}마리
            </p>
          </div>
        </div>

        {/* 오른쪽: 마지막 클리어 시 상어 헛물기 ? 개그 / 평소엔 물결 */}
        {clearing && isFinalClear ? (
          <div className="relative flex flex-col items-center">
            <span className="mb-0.5 text-sm font-black text-sky-900">?</span>
            <svg viewBox="0 0 64 38" className="ts-shark-flop h-10 w-16" aria-hidden="true">
              <path d="M8,24 Q24,6 54,18 Q36,34 8,24 Z" fill="#475569" stroke="#1e293b" strokeWidth="2" />
              <path d="M22,22 Q38,28 48,20" fill="#e2e8f0" />
              <circle cx="44" cy="18" r="2.2" fill="#ffffff" />
              <path d="M4,18 L12,24 L4,30 Z" fill="#475569" />
            </svg>
          </div>
        ) : (
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 text-[10px] font-black",
              hit
                ? "border-rose-500 bg-rose-500 text-white"
                : mood >= 2
                  ? "border-amber-400 bg-amber-100 text-amber-900"
                  : "border-sky-300 bg-white/80 text-sky-800",
            )}
          >
            {hit ? "CHOMP!" : mood >= 2 ? "위험!" : "안전"}
          </span>
        )}
      </div>
    );
  }

  // 3) 방귀대장: 닫힌 환기문이 있는 밀폐 방 → 정답 시 문 열리며 가스 배출!
  if (theme === "gas") {
    const faceFill = hit ? "#bbf7d0" : mood === 3 ? "#dcfce7" : mood === 2 ? "#ecfccb" : "#ffffff";
    const fogOpacity = hit ? 0.72 : clearing ? 0 : mood === 3 ? 0.48 : mood === 2 ? 0.3 : mood === 1 ? 0.14 : 0;
    const bubble = hit
      ? "기절... X_X"
      : clearing
        ? "하아~ 살았다!"
        : mood === 3
          ? "문 열어줘!! 쾅쾅!"
          : mood === 2
            ? "켁켁 숨 막혀!"
            : mood === 1
              ? "어? 뿌연 냄새..."
              : "환기구 닫힘!";

    return (
      <div
        className={cn(
          "relative flex h-[76px] shrink-0 items-center justify-between overflow-hidden border-b-2 px-3 transition-colors duration-500",
          clearing
            ? "border-sky-300 bg-gradient-to-r from-sky-100 via-cyan-50 to-sky-200"
            : "border-lime-400/70 bg-gradient-to-r from-amber-50 via-lime-50 to-stone-100",
        )}
      >
        {/* 유리창에 서리는 연두색 방귀 안개 */}
        <div
          className="pointer-events-none absolute inset-0 bg-lime-400 transition-opacity duration-500"
          style={{ opacity: fogOpacity }}
        />

        {/* 정답 시 문쪽으로 빨려 나가는 가스 입자 */}
        {clearing ? (
          <div className="pointer-events-none absolute inset-y-0 right-12 left-16 flex items-center justify-center gap-3">
            <span className="ts-gas-suck h-5 w-5 rounded-full bg-lime-400/80" />
            <span className="ts-gas-suck h-4 w-4 rounded-full bg-lime-300/85" style={{ animationDelay: "0.1s" }} />
            <span className="ts-gas-suck h-6 w-6 rounded-full bg-emerald-300/75" style={{ animationDelay: "0.2s" }} />
          </div>
        ) : null}

        {/* 왼쪽: 밀폐 방 안 토끼 */}
        <div className="relative z-10 flex items-center gap-2">
          {customSrc ? (
            <img
              src={customSrc}
              alt="토끼"
              className={cn(
                "size-14 object-contain",
                hit ? "ts-bunny-faint" : mood >= 2 ? "ts-bunny-knock" : "ts-bunny-bob",
              )}
            />
          ) : (
            <div
              className={cn(
                "relative shrink-0",
                hit ? "ts-bunny-faint" : mood >= 2 ? "ts-bunny-knock" : "ts-bunny-bob",
              )}
            >
              <svg viewBox="0 0 80 72" className="h-[62px] w-[68px]" aria-hidden="true">
                {hit ? (
                  <>
                    <g className="ts-star-orbit">
                      <path d="M22,12 L24,16 L28,16 L25,19 L26,23 L22,20 L18,23 L19,19 L16,16 L20,16 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
                      <path d="M58,8 L59.5,11 L63,11 L60,13.5 L61,17 L58,15 L55,17 L56,13.5 L53,11 L56.5,11 Z" fill="#fb923c" stroke="#c2410c" strokeWidth="1.2" />
                    </g>
                    {/* 윙윙 도는 만화 파리 2마리 */}
                    <g className="ts-fly-orbit">
                      <circle cx="40" cy="42" r="2.6" fill="#0f172a" />
                      <ellipse cx="38" cy="39" rx="2.8" ry="1.4" fill="#e2e8f0" opacity="0.85" />
                    </g>
                    <g className="ts-fly-orbit" style={{ animationDelay: "-0.55s" }}>
                      <circle cx="40" cy="42" r="2.3" fill="#0f172a" />
                      <ellipse cx="42" cy="39" rx="2.6" ry="1.3" fill="#e2e8f0" opacity="0.85" />
                    </g>
                  </>
                ) : null}
                {/* 귀 */}
                <ellipse
                  cx={mood >= 2 || hit ? 24 : 29}
                  cy={mood >= 2 || hit ? 26 : 18}
                  rx="7"
                  ry="16"
                  transform={mood >= 2 || hit ? "rotate(-28 24 26)" : "rotate(-8 29 18)"}
                  fill={faceFill}
                  stroke="#334155"
                  strokeWidth="2.6"
                />
                <ellipse
                  cx={mood >= 2 || hit ? 24 : 29}
                  cy={mood >= 2 || hit ? 27 : 19}
                  rx="3.2"
                  ry="9.5"
                  transform={mood >= 2 || hit ? "rotate(-28 24 27)" : "rotate(-8 29 19)"}
                  fill="#fbcfe8"
                />
                <ellipse
                  cx={mood >= 2 || hit ? 56 : 51}
                  cy={mood >= 2 || hit ? 26 : 18}
                  rx="7"
                  ry="16"
                  transform={mood >= 2 || hit ? "rotate(28 56 26)" : "rotate(8 51 18)"}
                  fill={faceFill}
                  stroke="#334155"
                  strokeWidth="2.6"
                />
                <ellipse
                  cx={mood >= 2 || hit ? 56 : 51}
                  cy={mood >= 2 || hit ? 27 : 19}
                  rx="3.2"
                  ry="9.5"
                  transform={mood >= 2 || hit ? "rotate(28 56 27)" : "rotate(8 51 19)"}
                  fill="#fbcfe8"
                />
                <ellipse cx="40" cy="46" rx="22" ry="19" fill={faceFill} stroke="#334155" strokeWidth="2.8" />
                <circle cx="26" cy="51" r="4" fill={hit || mood >= 2 ? "#a3e635" : "#fda4af"} opacity="0.7" />
                <circle cx="54" cy="51" r="4" fill={hit || mood >= 2 ? "#a3e635" : "#fda4af"} opacity="0.7" />
                {hit ? (
                  <>
                    <path d="M27,40 L34,47 M34,40 L27,47" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
                    <path d="M46,40 L53,47 M53,40 L46,47" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
                    <path d="M35,56 Q40,52 45,56" fill="none" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
                    <ellipse cx="42" cy="59" rx="3" ry="3.8" fill="#fb7185" stroke="#1e293b" strokeWidth="1.4" />
                  </>
                ) : clearing ? (
                  <>
                    <path d="M27,44 Q31,38 35,44" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
                    <path d="M45,44 Q49,38 53,44" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
                    <path d="M33,52 Q40,60 47,52 Z" fill="#fb7185" stroke="#1e293b" strokeWidth="2" strokeLinejoin="round" />
                  </>
                ) : mood >= 2 ? (
                  <>
                    <path d="M27,41 L34,44 L27,47" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M53,41 L46,44 L53,47" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                    <ellipse cx="40" cy="53" rx="7.5" ry="5.5" fill={faceFill} stroke="#334155" strokeWidth="2.4" />
                    <path d="M64,34 L71,30 M66,42 L73,41" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <circle cx="31" cy="43" r="3.2" fill="#1e293b" />
                    <circle cx="32.1" cy="41.8" r="1.1" fill="#ffffff" />
                    <circle cx="49" cy="43" r="3.2" fill="#1e293b" />
                    <circle cx="50.1" cy="41.8" r="1.1" fill="#ffffff" />
                    <circle cx="40" cy="49" r="2.2" fill="#fb7185" />
                    <path d={mood === 1 ? "M35,55 Q40,52 45,55" : "M35,53 Q40,58 45,53"} fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
                  </>
                )}
              </svg>
            </div>
          )}

          <span
            className={cn(
              "rounded-2xl border-2 px-2.5 py-1 text-xs font-black shadow-xs transition-colors",
              hit
                ? "border-lime-700 bg-lime-200 text-lime-950"
                : clearing
                  ? "border-sky-400 bg-white text-sky-800"
                  : mood >= 2
                    ? "border-amber-400 bg-amber-100 text-amber-950"
                    : "border-lime-300 bg-white text-slate-800",
            )}
          >
            {bubble}
          </span>
        </div>

        {/* 오른쪽: 닫힌 방 탈출문 (정답 시 활짝 열리며 밖으로 맑은 공기!) */}
        <div className="relative z-10 flex items-center gap-1.5">
          <div className="relative h-14 w-11 overflow-hidden rounded-t-md border-2 border-slate-600 bg-sky-300 shadow-inner">
            {/* 열린 문 밖 바깥 바람선 */}
            {clearing ? (
              <svg viewBox="0 0 40 50" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <path d="M4,15 Q18,12 34,15" stroke="#ffffff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <path d="M6,28 Q22,25 36,28" stroke="#e0f2fe" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <path d="M4,40 Q18,37 32,40" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" />
              </svg>
            ) : null}
            {/* 문짝 (열릴 때 왼쪽 경첩 기준으로 얇아짐) */}
            <div
              className="absolute inset-y-0 left-0 w-full origin-left bg-gradient-to-br from-amber-200 to-amber-400 transition-transform duration-300"
              style={{ transform: clearing ? "scaleX(0.22)" : "scaleX(1)" }}
            >
              <span className="absolute top-1/2 right-1.5 size-2 -translate-y-1/2 rounded-full border border-amber-900 bg-amber-600" />
            </div>
            <span className="absolute top-0.5 inset-x-0 text-center text-[7px] font-black text-slate-800">
              {clearing ? "OPEN" : "EXIT"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // 4) 커피 브레이크: 성질 급한 손님 + 청크마다 채워지는 투명 컵 + 슬라이드 서빙
  if (theme === "coffee") {
    const skin = hit ? "#ef4444" : mood === 3 ? "#f87171" : mood === 2 ? "#fca5a5" : mood === 1 ? "#fed7aa" : "#fde6c4";
    const fillRatio = clearing ? 1 : Math.min(1, slotFilledCount / Math.max(1, slotTotal));
    const bubble = hit
      ? "I'm leaving!"
      : clearing
        ? "Lifesaver! Thanks!"
        : mood === 3
          ? "HURRY UP!!"
          : mood === 2
            ? "Still waiting?!"
            : mood === 1
              ? "Running late..."
              : "1 Latte, please.";

    return (
      <div className="relative flex h-[76px] shrink-0 items-center justify-between overflow-hidden border-b-4 border-amber-800/40 bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-100/80 px-3">
        <div
          className={cn(
            "flex items-center gap-2",
            hit && "ts-customer-leave",
          )}
        >
          {customSrc ? (
            <img
              src={customSrc}
              alt="손님"
              className={cn("size-14 object-contain", mood >= 3 && !clearing && "animate-danger-jiggle")}
            />
          ) : (
            <div className={cn("relative shrink-0", mood >= 3 && !clearing && "animate-danger-jiggle")}>
              <svg viewBox="0 0 80 72" className="h-[62px] w-[66px]" aria-hidden="true">
                {mood >= 3 && !clearing ? (
                  <g>
                    <circle cx="20" cy="14" r="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" className="ts-steam-rise" />
                    <circle cx="60" cy="13" r="6.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" className="ts-steam-rise" style={{ animationDelay: "0.35s" }} />
                  </g>
                ) : null}
                <path d="M12,72 C14,54 26,48 40,48 C54,48 66,54 68,72 Z" fill="#334155" stroke="#0f172a" strokeWidth="2.5" />
                <path d="M33,48 L40,62 L47,48 Z" fill="#f8fafc" />
                <path d="M39,50 L41,50 L42.5,61 L40,65 L37.5,61 Z" fill="#b45309" />
                <circle cx="40" cy="34" r="18" fill={skin} stroke="#1e293b" strokeWidth="2.6" style={{ transition: "fill 320ms ease" }} />
                <path d="M22,31 C22,16 32,12 41,13 C52,13 58,20 58,31 C53,24 45,22 36,24 C29,25 24,28 22,31 Z" fill="#1e293b" />
                {mood >= 2 && !clearing ? (
                  <g className="ts-anger-pulse" stroke="#b91c1c" strokeWidth="2.4" fill="none" strokeLinecap="round">
                    <path d="M52,18 L57,21 L55,26" />
                    <path d="M62,21 L58,22 L61,27" />
                  </g>
                ) : null}
                {/* 손목시계 확인 (mood 1) */}
                {mood === 1 && !clearing ? (
                  <g>
                    <circle cx="19" cy="48" r="6" fill="#fef08a" stroke="#1e293b" strokeWidth="1.8" />
                    <path d="M19,44 L19,48 L22,49" stroke="#1e293b" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                  </g>
                ) : null}
                {clearing ? (
                  <>
                    <path d="M29,34 Q33,29 37,34" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M43,34 Q47,29 51,34" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M33,42 Q40,48 47,42" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
                  </>
                ) : mood >= 2 || hit ? (
                  <>
                    <path d="M28,28 L37,32" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
                    <path d="M52,28 L43,32" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
                    <circle cx="33" cy="35" r="2.6" fill="#1e293b" />
                    <circle cx="47" cy="35" r="2.6" fill="#1e293b" />
                    <path
                      d={hit || mood === 3 ? "M31,45 Q40,39 49,45 Z" : "M33,44 Q40,40 47,44"}
                      fill={hit || mood === 3 ? "#7f1d1d" : "none"}
                      stroke="#1e293b"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                ) : (
                  <>
                    <circle cx="33" cy="34" r="2.6" fill="#1e293b" />
                    <circle cx="47" cy="34" r="2.6" fill="#1e293b" />
                    <path d={mood === 1 ? "M35,43 L45,42" : "M34,42 Q40,45 46,42"} fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
                  </>
                )}
              </svg>
            </div>
          )}

          <div className="flex flex-col gap-0.5">
            <span
              className={cn(
                "rounded-xl border px-2.5 py-1 text-xs font-extrabold shadow-xs transition-colors",
                clearing
                  ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                  : mood >= 3
                    ? "border-red-400 bg-red-100 text-red-900"
                    : mood >= 2
                      ? "border-orange-300 bg-orange-100 text-orange-900"
                      : "border-amber-300 bg-white text-amber-950",
              )}
            >
              {bubble}
            </span>
            <span className="pl-1 text-[10px] font-bold text-amber-800/80">
              {clearing ? "제조 완료!" : `컵 제조 ${slotFilledCount}/${slotTotal}`}
            </span>
          </div>
        </div>

        {/* 오른쪽: 단어 맞출 때마다 층층이 채워지는 컵 + 실패 시 별점 깨짐 */}
        {hit ? (
          <div className="ts-stamp-slam flex flex-col items-center rounded-lg border-2 border-red-400 bg-red-600 px-2 py-1 text-white">
            <span className="text-[10px] font-black">NO TIP!</span>
            <span className="text-[11px] leading-none tracking-tight text-amber-200">☆</span>
          </div>
        ) : (
          <div className={cn("flex items-center gap-1 pr-1", clearing && "ts-cup-slide")}>
            <svg viewBox="0 0 54 58" className="h-14 w-12 drop-shadow-xs" aria-hidden="true">
              {/* 뚜껑 (완성 직전/완료 시) */}
              {fillRatio >= 1 ? (
                <>
                  <path d="M12,17 L15,11 L39,11 L42,17 Z" fill="#fef3c7" stroke="#78350f" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M22,7 Q20,3 23,1" fill="none" stroke="#a8a29e" strokeWidth="1.8" strokeLinecap="round" className="ts-steam-rise" />
                  <path d="M32,7 Q34,3 31,1" fill="none" stroke="#a8a29e" strokeWidth="1.8" strokeLinecap="round" className="ts-steam-rise" style={{ animationDelay: "0.25s" }} />
                </>
              ) : null}
              {/* 컵 클립 영역 */}
              <clipPath id="ts-cup-clip">
                <path d="M14,18 L18,50 Q27,54 36,50 L40,18 Z" />
              </clipPath>
              <g clipPath="url(#ts-cup-clip)">
                {/* 빈 투명 컵 바탕 */}
                <rect x="12" y="18" width="30" height="36" fill="#ffffff" />
                {/* 1단계: 진한 에스프레소 */}
                {fillRatio > 0 ? (
                  <rect x="12" y="42" width="30" height="12" fill="#451a03" />
                ) : null}
                {/* 2단계: 라떼 베이스 */}
                {fillRatio >= 0.4 ? (
                  <rect x="12" y="32" width="30" height="11" fill="#92400e" />
                ) : null}
                {/* 3단계: 스팀 우유 */}
                {fillRatio >= 0.65 ? (
                  <rect x="12" y="23" width="30" height="10" fill="#d97706" />
                ) : null}
                {/* 4단계: 크리미 폼 + 하트 */}
                {fillRatio >= 0.95 ? (
                  <rect x="12" y="17" width="30" height="7" fill="#fef3c7" />
                ) : null}
              </g>
              {/* 컵 테두리 & 슬리브 라인 */}
              <path d="M14,18 L18,50 Q27,54 36,50 L40,18 Z" fill="none" stroke="#78350f" strokeWidth="2.4" strokeLinejoin="round" />
              <ellipse cx="27" cy="18" rx="13" ry="3.5" fill={fillRatio >= 0.95 ? "#fef3c7" : "#f5f5f4"} stroke="#78350f" strokeWidth="2" />
            </svg>
          </div>
        )}
      </div>
    );
  }

  // 5) 방탈출 카페: 철문 + 열리는 틈새 빛 + LED 자물쇠 + 회전 황금 열쇠
  const gapPx = Math.min(26, Math.round((cleared / Math.max(1, goal)) * 22) + (clearing ? 6 : 0));
  return (
    <div className="relative flex h-[74px] shrink-0 items-center justify-between overflow-hidden border-b-2 border-indigo-400/50 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 px-3">
      {mood >= 2 || hit ? (
        <div
          className="ts-alarm-pulse pointer-events-none absolute inset-0"
          style={{
            background: "radial-gradient(circle at 12% 50%, rgba(244,63,94,0.45), transparent 45%), radial-gradient(circle at 88% 50%, rgba(244,63,94,0.45), transparent 45%)",
          }}
        />
      ) : null}
      <div className="relative z-10 flex items-center gap-2.5">
        <div className="relative h-14 w-16 overflow-hidden rounded-t-md border-2 border-slate-400/80 bg-amber-300/90 shadow-inner">
          <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-slate-700 to-slate-600 transition-all duration-500" style={{ width: `${Math.max(10, 50 - gapPx)}px` }} />
          <div className="absolute inset-y-0 right-0 bg-gradient-to-l from-slate-700 to-slate-600 transition-all duration-500" style={{ width: `${Math.max(10, 50 - gapPx)}px` }} />
          <div className="absolute inset-x-0 top-1 flex justify-center">
            <span className="h-1.5 w-6 rounded-full bg-slate-950/70" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            {clearing ? (
              <svg viewBox="0 0 36 36" className="ts-key-fly h-8 w-8 drop-shadow-md" aria-hidden="true">
                <circle cx="12" cy="18" r="7" fill="#fde047" stroke="#b45309" strokeWidth="2.4" />
                <circle cx="12" cy="18" r="2.6" fill="#0f172a" />
                <path d="M19,18 L32,18 M26,18 L26,24 M30,18 L30,22" stroke="#fde047" strokeWidth="3.2" strokeLinecap="round" />
              </svg>
            ) : hit ? (
              <span className="ts-stamp-slam rounded border border-rose-200 bg-rose-600 px-1 py-0.5 text-[8px] font-black text-white">
                LOCKED
              </span>
            ) : (
              <span className="h-2.5 w-2.5 rounded-full border border-amber-200 bg-amber-300 shadow-[0_0_8px_#fde047]" />
            )}
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-black tracking-widest text-cyan-300 uppercase">
            {clearing ? "LOCK UNLOCKED!" : hit ? "ALARM TRIGGERED" : "ESCAPE DOOR"}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {Array.from({ length: Math.min(8, goal) }, (_, i) => {
              const open = i < cleared;
              return (
                <span
                  key={i}
                  className={cn(
                    "grid size-5 place-items-center rounded border text-[9px] font-black transition-all",
                    open
                      ? "border-emerald-300 bg-emerald-500/30 text-emerald-200 shadow-[0_0_8px_rgba(16,185,129,0.55)]"
                      : "border-rose-400/60 bg-slate-900/90 text-rose-300",
                  )}
                >
                  {open ? "✓" : i + 1}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <div className="relative z-10 flex flex-col items-end gap-1">
        <span
          className={cn(
            "size-3 rounded-full",
            hit ? "bg-rose-500 shadow-[0_0_12px_#f43f5e]" : mood >= 2 ? "ts-alarm-pulse bg-rose-500 shadow-[0_0_12px_#f43f5e]" : "bg-cyan-400 shadow-[0_0_8px_#22d3ee]",
          )}
        />
        <span className="font-mono text-[10px] font-bold text-slate-300">
          {cleared}/{goal}
        </span>
      </div>
    </div>
  );
}

/** 티라노 추격전 전용: 오른쪽 캠프 탈출 거리 트랙 (지프차 ↑ / 아래 T-Rex 경고) */
export function DinoChaseRail({
  cleared,
  goal,
  clearedItems,
  mood,
  clearing,
  hit,
  onReplay,
}: {
  cleared: number;
  goal: number;
  clearedItems: { text: string }[];
  mood: StageMood;
  clearing: boolean;
  hit: boolean;
  onReplay: (text: string, idx: number) => void;
}) {
  const safeGoal = Math.max(1, goal);
  const jeepPct = Math.min(82, Math.max(8, Math.round((cleared / safeGoal) * 74) + (clearing ? 8 : 2)));

  return (
    <aside
      aria-label={`캠프 탈출 거리 ${cleared}/${goal}`}
      className="relative z-30 flex w-14 shrink-0 flex-col items-center justify-between border-l-2 border-amber-800/30 bg-gradient-to-b from-emerald-100 via-amber-50 to-orange-100 px-1 py-2"
    >
      {/* 꼭대기 캠프 깃발 */}
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 36 26" className="h-5 w-7" aria-hidden="true">
          <rect x="6" y="2" width="3" height="23" rx="1.5" fill="#78350f" />
          <path d="M9,3 L30,8 L9,14 Z" fill="#10b981" stroke="#047857" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        <span className="text-[8px] font-black text-emerald-800">CAMP</span>
      </div>

      {/* 세로 흙길 트랙 + 체크포인트 */}
      <div className="relative my-1 flex w-full flex-1 flex-col-reverse items-center justify-evenly">
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 rounded-full border border-amber-700/25 bg-amber-300/45" />
        <div className="pointer-events-none absolute inset-y-2 left-1/2 w-0.5 -translate-x-1/2 border-l-2 border-dashed border-amber-700/40" />

        {Array.from({ length: safeGoal }, (_, idx) => {
          const item = clearedItems[idx];
          return (
            <button
              key={idx}
              type="button"
              disabled={!item}
              title={item ? `탈출 #${idx + 1}: ${item.text}` : `${idx + 1}번째 구간`}
              onClick={() => item && onReplay(item.text, idx)}
              className={cn(
                "relative z-10 grid size-5 place-items-center rounded-full border text-[8px] font-black transition-all",
                item
                  ? "border-emerald-700 bg-emerald-400 text-emerald-950 shadow-xs"
                  : "border-amber-700/40 bg-white/80 text-amber-900/60",
              )}
              aria-label={item ? `${idx + 1}번째 문장 다시 듣기` : `${idx + 1}번째 구간`}
            >
              {item ? "✓" : idx + 1}
            </button>
          );
        })}

        {/* 위로 달리는 미니 지프차 마커 */}
        <div
          className="pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 transition-all duration-500"
          style={{
            bottom: `${jeepPct}%`,
            transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        >
          <span
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-lg border-2 border-amber-900 bg-amber-400 shadow-sm",
              mood >= 3 && !hit && "animate-danger-jiggle",
              hit && "bg-rose-500 border-rose-900",
            )}
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
              <path d="M12,3 L19,17 L12,14 L5,17 Z" fill={hit ? "#ffffff" : "#78350f"} />
            </svg>
          </span>
        </div>
      </div>

      <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-amber-900">
        {cleared > 0 ? <Volume2 className="size-2.5" /> : null}
        {cleared}/{safeGoal}
      </span>
    </aside>
  );
}

/** 하단에서 차오르는 5종 테마 전용 애니메이션 공격 레이어 */
export function ThemeRisingHazard({
  theme,
  mood,
  hit,
  clearing = false,
}: {
  theme: UpgradedTheme;
  mood: StageMood;
  hit: boolean;
  clearing?: boolean;
}) {
  // 1) 티라노 추격전: 정글 먼지 구름 + 발자국 진동 바
  if (theme === "dino") {
    return (
      <div className="relative h-full w-full overflow-visible">
        <div className="pointer-events-none absolute inset-x-0 -top-9 z-20 flex items-center justify-between px-3">
          <span className="rounded-full border border-amber-800/40 bg-amber-100/95 px-2.5 py-0.5 text-[10px] font-black text-amber-950 shadow-xs">
            {hit ? "BOOM! 추격 실패!" : clearing ? "거리 확보! +" : mood >= 2 ? "THUMP! THUMP!" : "추격 중..."}
          </span>
          {/* 흙먼지 덩어리 */}
          <span className="inline-flex items-center gap-1">
            <span className="size-3 rounded-full bg-amber-300/90" />
            <span className="size-4 rounded-full bg-amber-400/90" />
            <span className="size-2.5 rounded-full bg-amber-200/90" />
          </span>
        </div>
        <div
          className="h-3 w-full"
          style={{
            background: "repeating-linear-gradient(-45deg, #16a34a 0 14px, #15803d 14px 28px)",
            boxShadow: hit || mood >= 2 ? "0 -4px 16px rgba(234,88,12,0.5)" : "none",
          }}
        />
        <div
          className="h-full w-full"
          style={{
            backgroundImage: "repeating-linear-gradient(90deg, rgba(120,53,15,0.18) 0 16px, transparent 16px 36px)",
            backgroundColor: hit || mood >= 3 ? "#9a3412" : "#b45309",
          }}
        />
      </div>
    );
  }

  // 2) 상어 구출: 거대한 수중 상어 그림자 + 등지느러미 고속 순찰 + 실패 시 수직 점프 CHOMP!
  if (theme === "shark") {
    return (
      <div className="relative h-full w-full overflow-visible">
        {/* 실패 시: 턱 쩍 벌린 거대 상어 수직 돌진! */}
        {hit ? (
          <div className="ts-shark-chomp pointer-events-none absolute inset-x-0 -top-20 z-30 flex justify-center">
            <svg viewBox="0 0 148 96" className="h-24 w-36 drop-shadow-lg" aria-hidden="true">
              <g fill="#e0f2fe" opacity="0.95">
                <circle cx="14" cy="76" r="5" />
                <circle cx="28" cy="64" r="3.5" />
                <circle cx="134" cy="74" r="5" />
                <circle cx="120" cy="62" r="3.5" />
              </g>
              <path d="M26,92 C32,32 52,6 74,4 C96,6 116,32 122,92 Z" fill="#334155" stroke="#0f172a" strokeWidth="2.5" />
              <path d="M46,92 C50,56 60,40 74,40 C88,40 98,56 102,92 Z" fill="#e2e8f0" />
              <path d="M30,60 L4,78 L28,74 Z" fill="#334155" />
              <path d="M118,60 L144,78 L120,74 Z" fill="#334155" />
              <circle cx="53" cy="24" r="5" fill="#ffffff" />
              <circle cx="54" cy="24" r="2.4" fill="#0f172a" />
              <circle cx="95" cy="24" r="5" fill="#ffffff" />
              <circle cx="94" cy="24" r="2.4" fill="#0f172a" />
              <path d="M44,68 Q74,24 104,68 Q74,84 44,68 Z" fill="#e11d48" />
              <path d="M46,66 L52,50 L58,64 L64,46 L70,63 L76,46 L82,63 L88,47 L94,64 L100,52 L102,66 Z" fill="#ffffff" />
            </svg>
          </div>
        ) : (
          /* 평소/위기: 고속 순찰 등지느러미 */
          <div className="pointer-events-none absolute inset-x-0 -top-6 z-20 overflow-hidden">
            <div className={cn("inline-block", mood >= 2 ? "ts-shadow-swim-fast" : "ts-shadow-swim")}>
              <svg viewBox="0 0 44 26" className={cn("h-6 w-10", mood >= 2 && "scale-115")} aria-hidden="true">
                <path d="M2,26 Q14,2 32,4 Q24,16 32,26 Z" fill={mood >= 2 ? "#1e293b" : "#334155"} />
                {mood >= 2 ? (
                  <path d="M0,24 Q-4,20 2,18" stroke="#e0f2fe" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                ) : null}
              </svg>
            </div>
          </div>
        )}

        {/* 2겹 출렁이는 파도 */}
        <svg viewBox="0 0 400 26" preserveAspectRatio="none" className="animate-wave-slide block h-6 w-full shrink-0" aria-hidden="true">
          <path d="M0,12 Q25,2 50,12 T100,12 T150,12 T200,12 T250,12 T300,12 T350,12 T400,12 L400,26 L0,26 Z" fill="rgba(56,189,248,0.58)" />
          <path d="M0,16 Q25,6 50,16 T100,16 T150,16 T200,16 T250,16 T300,16 T350,16 T400,16 L400,26 L0,26 Z" fill={mood >= 2 ? "rgba(2,132,199,0.9)" : "rgba(14,165,233,0.85)"} />
        </svg>

        {/* 수면 아래 거대 상어 그림자 (위기에 가까울수록 커지고 진해짐) */}
        <div
          className="relative h-full w-full overflow-hidden"
          style={{
            background: mood >= 2
              ? "linear-gradient(180deg, rgba(2,132,199,0.9) 0%, rgba(12,74,110,0.96) 100%)"
              : "linear-gradient(180deg, rgba(14,165,233,0.84) 0%, rgba(3,105,161,0.93) 100%)",
          }}
        >
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
            <svg
              viewBox="0 0 120 40"
              className={cn(mood >= 2 ? "ts-shadow-swim-fast" : "ts-shadow-swim", "transition-all duration-500")}
              style={{
                width: `${82 + mood * 22}px`,
                opacity: 0.22 + mood * 0.14,
              }}
              aria-hidden="true"
            >
              <path d="M8,20 Q36,4 82,12 Q108,16 116,20 Q108,24 82,28 Q36,36 8,20 Z" fill="#0f172a" />
              <path d="M62,11 L50,0 L76,12 Z" fill="#0f172a" />
              <path d="M62,29 L50,40 L76,28 Z" fill="#0f172a" />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  // 3) 방귀대장: 만화풍 소용돌이 방귀 구름 + 악동
  if (theme === "gas") {
    const cloudMain = hit || mood >= 3 ? "#65a30d" : "#84cc16";
    const cloudTop = hit || mood >= 3 ? "#a3e635" : "#bef264";
    return (
      <div className="relative h-full w-full overflow-visible">
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 -top-12 z-20 flex items-center justify-around px-3",
            clearing && "opacity-0 transition-opacity duration-300",
          )}
        >
          <svg viewBox="0 0 40 40" className="ts-gas-swirl h-9 w-9 opacity-90" aria-hidden="true">
            <circle cx="20" cy="20" r="16" fill={cloudTop} stroke="#4d7c0f" strokeWidth="2.5" />
            <path d="M20,10 A10,10 0 1,1 11,24 A6,6 0 1,1 22,22" fill="none" stroke="#3f6212" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span
            className={cn(
              "rounded-full border-2 px-2.5 py-0.5 text-[10.5px] font-black shadow-sm",
              hit ? "border-lime-900 bg-yellow-300 text-lime-950" : "border-lime-700 bg-lime-100 text-lime-900",
            )}
          >
            {hit ? "뿌우우웅!!" : mood >= 2 ? "부글부글!" : "뿡~"}
          </span>
          <svg viewBox="0 0 40 40" className="ts-gas-swirl h-8 w-8 opacity-85" style={{ animationDirection: "reverse" }} aria-hidden="true">
            <circle cx="20" cy="20" r="15" fill={cloudTop} stroke="#4d7c0f" strokeWidth="2.5" />
            <path d="M20,11 A9,9 0 1,1 12,24 A5,5 0 1,1 21,21" fill="none" stroke="#3f6212" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>

        <svg viewBox="0 0 400 58" preserveAspectRatio="none" className="ts-gas-billow block h-14 w-full shrink-0" aria-hidden="true">
          <g stroke="#3f6212" strokeWidth="2.4" fill="none" strokeLinecap="round">
            <path d="M68,14 Q58,8 69,2" />
            <path d="M180,10 Q190,4 179,0" />
            <path d="M312,14 Q302,8 313,2" />
          </g>
          <g fill={cloudTop} opacity="0.9">
            <circle cx="48" cy="30" r="23" />
            <circle cx="136" cy="24" r="25" />
            <circle cx="236" cy="24" r="26" />
            <circle cx="332" cy="28" r="24" />
          </g>
          <g fill={cloudMain} stroke="#4d7c0f" strokeWidth="2">
            <circle cx="24" cy="40" r="24" />
            <circle cx="90" cy="34" r="27" />
            <circle cx="160" cy="38" r="26" />
            <circle cx="222" cy="32" r="29" />
            <circle cx="288" cy="36" r="26" />
            <circle cx="356" cy="40" r="24" />
          </g>
          <rect x="0" y="38" width="400" height="22" fill={cloudMain} />
        </svg>

        <div className="relative h-full w-full" style={{ background: "linear-gradient(180deg, #65a30d 0%, #3f6212 100%)" }}>
          <div className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2">
            <svg viewBox="0 0 88 66" className="ts-kid-puff h-12 w-16 drop-shadow-sm" aria-hidden="true">
              <ellipse cx="44" cy="48" rx="22" ry="14" fill="#fb923c" stroke="#7c2d12" strokeWidth="2.6" />
              <path d="M24,49 Q44,58 64,49 L60,60 Q44,64 28,60 Z" fill="#fef08a" stroke="#7c2d12" strokeWidth="2" />
              <circle cx="44" cy="25" r="16" fill="#fed7aa" stroke="#7c2d12" strokeWidth="2.6" />
              <path d="M38,10 Q44,3 50,10" fill="none" stroke="#7c2d12" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M34,22 L40,25 L34,28" fill="none" stroke="#431407" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M54,22 L48,25 L54,28" fill="none" stroke="#431407" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="32" cy="30" r={mood >= 2 ? 5 : 3.8} fill="#fb7185" opacity="0.88" />
              <circle cx="56" cy="30" r={mood >= 2 ? 5 : 3.8} fill="#fb7185" opacity="0.88" />
              <path d="M40,32 Q44,35 48,32" fill="none" stroke="#9a3412" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  // 4) 커피 브레이크: 크레마 추출 게이지
  if (theme === "coffee") {
    return (
      <div className="relative h-full w-full overflow-visible">
        <div className="pointer-events-none absolute inset-x-0 -top-6 z-20 flex items-center justify-between px-4">
          <span className="rounded-full bg-amber-50/95 px-2.5 py-0.5 text-[10px] font-black text-amber-950 shadow-xs ring-1 ring-amber-300">
            {hit ? "ORDER CANCELLED" : clearing ? "SERVED!" : mood >= 2 ? "SHOT OVERFLOWING" : "ESPRESSO BREWING"}
          </span>
          <span className="text-[11px] font-bold text-amber-900">
            {mood === 0 ? "••" : mood === 1 ? "•••" : "!!"}
          </span>
        </div>
        <svg viewBox="0 0 400 26" preserveAspectRatio="none" className="block h-6 w-full shrink-0" aria-hidden="true">
          <path d="M0,12 Q25,3 50,12 T100,12 T150,12 T200,12 T250,12 T300,12 T350,12 T400,12 L400,26 L0,26 Z" fill="#f59e0b" />
          <path d="M0,16 Q30,9 60,16 T120,16 T180,16 T240,16 T300,16 T360,16 T400,16 L400,26 L0,26 Z" fill={hit || mood >= 3 ? "#451a03" : "#78350f"} />
        </svg>
        <div
          className="h-full w-full"
          style={{
            backgroundImage: "repeating-linear-gradient(0deg, rgba(254,243,199,0.12) 0 1px, transparent 1px 16px)",
            backgroundColor: hit || mood >= 3 ? "#451a03" : "#78350f",
          }}
        />
      </div>
    );
  }

  // 5) 방탈출 카페: 보안 레이저 그리드
  return (
    <div className="relative h-full w-full overflow-visible">
      <div
        className="h-2 w-full"
        style={{
          background: "linear-gradient(90deg,#ef4444,#fde047,#ef4444)",
          boxShadow: hit || mood >= 2 ? "0 0 22px 6px rgba(244,63,94,0.95)" : "0 0 12px 3px rgba(239,68,68,0.75)",
        }}
      />
      <div
        className="flex h-6 w-full items-center justify-center overflow-hidden border-y border-amber-300/75"
        style={{
          background: "repeating-linear-gradient(-45deg, #facc15, #facc15 10px, #18181b 10px, #18181b 20px)",
        }}
      >
        <span className="rounded bg-black/90 px-2.5 py-0.5 font-mono text-[10px] font-black tracking-wider text-amber-300">
          {hit ? "LOCKDOWN ACTIVATED" : "SECURITY LASER RISING"}
        </span>
      </div>
      <div
        className="h-full w-full"
        style={{
          backgroundImage:
            "linear-gradient(rgba(244,63,94,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(244,63,94,0.22) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
          backgroundColor: hit || mood >= 2 ? "rgba(136,19,55,0.72)" : "rgba(127,29,29,0.5)",
        }}
      />
    </div>
  );
}
