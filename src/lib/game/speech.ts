// Browser speech: free Web Speech API (US Female 1 -> UK Male -> US Female 1), SFX, and BGM.

import type { Stage } from "./types";

export type VoiceProfile = "us-female" | "us-male" | "uk";

export const STAGE_VOICE: Record<Stage, VoiceProfile> = {
  place: "us-female",
  speak: "us-male",
  hint: "us-female",
};

export const VOICE_LABEL: Record<VoiceProfile, string> = {
  "us-female": "미국 여성",
  "us-male": "영국 남성",
  uk: "영국 여성",
};

interface RecResult {
  readonly length: number;
  [index: number]: { transcript: string };
}
interface RecEvent {
  results: { readonly length: number; [index: number]: RecResult };
}
interface Recognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  start(): void;
  abort(): void;
}
type RecognizerCtor = new () => Recognizer;

const ALTERNATIVES = 3;
const BLOCKING = new Set(["not-allowed", "service-not-allowed", "audio-capture"]);

function recognizerCtor(): RecognizerCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as {
    SpeechRecognition?: RecognizerCtor;
    webkitSpeechRecognition?: RecognizerCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function canListen(): boolean {
  return recognizerCtor() !== undefined;
}

export interface ListenHandlers {
  onHeard: (transcripts: string[]) => void;
  onVoice: () => void;
  onBlocked: () => void;
}

export function listen(handlers: ListenHandlers): { stop: () => void } | null {
  const Ctor = recognizerCtor();
  if (!Ctor) return null;
  let stopped = false;
  let rec: Recognizer | null = null;
  let carried = Array.from({ length: ALTERNATIVES }, () => "");
  let current = [...carried];
  let quietEnds = 0;

  const block = () => {
    if (stopped) return;
    stopped = true;
    handlers.onBlocked();
  };

  const begin = () => {
    if (stopped) return;
    const r = new Ctor();
    rec = r;
    r.lang = "en-US";
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = ALTERNATIVES;
    r.onspeechstart = () => {
      if (!stopped) handlers.onVoice();
    };
    r.onresult = (event) => {
      if (stopped) return;
      quietEnds = 0;
      current = current.map((_, k) => {
        let text = "";
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const guess = result?.[Math.min(k, (result?.length ?? 1) - 1)];
          if (guess) text += ` ${guess.transcript}`;
        }
        return text;
      });
      handlers.onHeard(current.map((text, k) => `${carried[k] ?? ""} ${text}`.trim()));
    };
    r.onerror = (event) => {
      if (BLOCKING.has(event.error)) block();
    };
    r.onend = () => {
      if (stopped) return;
      carried = carried.map((text, k) => `${text} ${current[k] ?? ""}`.trim());
      current = current.map(() => "");
      quietEnds += 1;
      if (quietEnds > 6) block();
      else setTimeout(begin, 250);
    };
    try {
      r.start();
    } catch {
      block();
    }
  };

  begin();
  return {
    stop: () => {
      stopped = true;
      if (!rec) return;
      rec.onresult = null;
      rec.onend = null;
      rec.onerror = null;
      rec.onspeechstart = null;
      try {
        rec.abort();
      } catch {
        // already stopped
      }
    },
  };
}

function synth(): SpeechSynthesis | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  return window.speechSynthesis;
}

function isIosDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
}

// --- 음성 점수제: 로봇·특수효과음 차단 + 고품질(Google / Natural / Enhanced / Premium / Siri / 고품질 / 프리미엄) 우선 ---
const ROBOT_VOICE_RE =
  /\b(Reed|Eddy|Flo|Grandma|Grandpa|Rocko|Sandy|Shelley|Fred|Albert|Ralph|Junior|Kathy|Bahh|Bells|Boing|Bubbles|Cellos|Bad News|Good News|Deranged|Hysterical|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|eSpeak|Compact)\b/i;

function guessVoiceGender(v: SpeechSynthesisVoice): "female" | "male" | "" {
  const n = String(v.name || "");
  if (/^Google US English$/i.test(n) || /Google UK English Female/i.test(n)) return "female";
  if (/Google UK English Male/i.test(n)) return "male";
  if (
    /\bfemale\b|en-(us|gb)-x-(sfg|tpf|gba)|voice\s*(1|3)\b|\b(ava|zoe|joelle|allison|nicky|samantha|serena|stephanie|karen|moira|tessa|kate|martha|catherine|matilda|victoria|aria|jenny|emma|michelle|sonia|libby|zira|hazel|susan|joanna|kendra|kimberly|salli|ivy|amy|olivia|nova)\b/i.test(
      n,
    )
  ) {
    return "female";
  }
  if (
    /\bmale\b|en-(us|gb)-x-(iom|iol|tpd|gbd|rjs)|voice\s*(2|4)\b|\b(aaron|alex|daniel|evan|nathan|arthur|oliver|tom|lee|malcolm|jamie|rishi|david|mark|guy|andrew|brian|christopher|eric|steffan|ryan|george|james|matthew|liam|noah|roger|davis)\b/i.test(
      n,
    )
  ) {
    return "male";
  }
  return "";
}

function isHighQualityVoice(v: SpeechSynthesisVoice): boolean {
  const meta = `${v.name || ""} ${v.voiceURI || ""}`;
  if (/compact/i.test(meta)) return false;
  return (
    /(natural|neural|online|premium|enhanced|siri|고품질|프리미엄)/i.test(meta) ||
    /^Google /i.test(String(v.name || "")) ||
    v.localService === false
  );
}

function scoreVoiceForGender(v: SpeechSynthesisVoice, want: "female" | "male"): number {
  const n = String(v.name || "");
  const meta = `${n} ${v.voiceURI || ""}`;
  const l = String(v.lang || "").replace("_", "-");
  if (!/^en([-_]|$)/i.test(l) || ROBOT_VOICE_RE.test(n)) return -2000;
  const g = guessVoiceGender(v);
  let s = 0;
  if (g === want) s += 300;
  else if (g && g !== want) s -= 600;

  if (/natural|neural|online/i.test(meta)) s += 130;
  if (/premium|enhanced|siri|고품질|프리미엄/i.test(meta)) s += 115;
  if (/Google UK English (Male|Female)/i.test(n)) s += 100;
  if (/^Google US English$/i.test(n)) s += 95;
  if (v.localService === false) s += 25;

  if (
    /\b(Ava|Zoe|Joelle|Allison|Nicky|Samantha|Serena|Karen|Moira|Tessa|Aaron|Alex|Daniel|Evan|Nathan|Arthur|Oliver|Tom)\b/i.test(
      n,
    )
  ) {
    s += /premium|enhanced|siri|natural|neural|고품질|프리미엄/i.test(meta) ? 45 : 20;
  }

  if (/^en-US$/i.test(l)) s += 14;
  else if (/^en-(GB|AU|CA)$/i.test(l)) s += 10;
  else s += 4;
  return s;
}

interface VoiceSelection {
  voice: SpeechSynthesisVoice | null;
  pitch: number;
  rate: number;
}

function resolveVoiceChoice(
  voices: readonly SpeechSynthesisVoice[],
  profile: VoiceProfile,
  requestedRate?: number,
): VoiceSelection {
  const ios = isIosDevice();
  const ranked = (want: "female" | "male") =>
    voices
      .map((v) => ({ v, sc: scoreVoiceForGender(v, want) }))
      .filter((x) => x.sc > -500)
      .sort((a, b) => b.sc - a.sc)
      .map((x) => x.v);

  const females = ranked("female");
  const males = ranked("male");
  const hqFemales = females.filter(isHighQualityVoice);

  const usHqFemale =
    hqFemales.find((v) => /^en-US$/i.test(v.lang.replace("_", "-"))) ?? null;
  const bestFemale = females[0] ?? null;
  const usFemaleFallback =
    females.find((v) => /^en-US$/i.test(v.lang.replace("_", "-"))) ?? bestFemale;

  // us-male (2단계): 영국 남성(Google UK English Male / Daniel / Arthur / Oliver 등) 최우선
  if (profile === "us-male") {
    const ukMales = males.filter((v) => /^en-GB$/i.test(v.lang.replace("_", "-")));
    const ukHqMale = ukMales.find(isHighQualityVoice);
    const bestUkMale =
      ukHqMale ??
      ukMales.find((v) => /\b(Google UK English Male|Daniel|Arthur|Oliver)\b/i.test(v.name)) ??
      ukMales[0] ??
      null;
    const bestMale = bestUkMale ?? males[0] ?? null;
    return {
      voice: bestMale ?? (ios ? null : usFemaleFallback),
      pitch: 1.0,
      rate: requestedRate ?? 0.94,
    };
  }

  // 다른 파일에서 profile: "uk"를 직접 호출하는 경우의 하위 호환
  if (profile === "uk") {
    const ukHqFemale =
      hqFemales.find((v) => /^en-GB$/i.test(v.lang.replace("_", "-"))) ?? null;
    if (ios) {
      return {
        voice: ukHqFemale ?? usHqFemale ?? hqFemales[0] ?? null,
        pitch: 1.0,
        rate: requestedRate ?? 0.94,
      };
    }
    return {
      voice: ukHqFemale ?? usHqFemale ?? bestFemale ?? males[0] ?? null,
      pitch: 1.0,
      rate: requestedRate ?? 0.94,
    };
  }

  // us-female (1·3단계 공통): 미국 여성 1순위 (iOS에서 고품질 음성이 숨겨져 있으면 구형 강제 지정 대신 null 폴백)
  if (ios) {
    return {
      voice: usHqFemale ?? hqFemales[0] ?? null,
      pitch: 1.0,
      rate: requestedRate ?? 0.94,
    };
  }
  return {
    voice: usHqFemale ?? usFemaleFallback ?? males[0] ?? null,
    pitch: 1.0,
    rate: requestedRate ?? 0.94,
  };
}

function loadVoices(s: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const current = s.getVoices();
  if (current.length > 0) return Promise.resolve(current);
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      try {
        s.removeEventListener("voiceschanged", done);
      } catch {
        // older Safari fallback
      }
      clearTimeout(timer);
      resolve(s.getVoices());
    };
    const timer = setTimeout(done, 1500);
    try {
      s.addEventListener("voiceschanged", done);
    } catch {
      clearTimeout(timer);
      setTimeout(done, 250);
    }
  });
}

function cleanTextForSpeech(rawText: string): string {
  return String(rawText || "")
    .replace(/[가-힣ㄱ-ㅎㅏ-ㅣ+]/g, " ")
    .replace(/["“”]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SayOptions {
  stage?: Stage;
  profile?: VoiceProfile;
  rate?: number;
  delayMs?: number;
}

let saySeq = 0;
let activeSpeakSeq = 0;
let activeUtters: SpeechSynthesisUtterance[] = [];
let cancelTimer: ReturnType<typeof setTimeout> | null = null;
let lastTtsInfo = { profile: "-", voiceName: "-", lang: "-", rate: 0, pitch: 0 };

export function isSpeakingNow(): boolean {
  const s = synth();
  return activeSpeakSeq !== 0 || Boolean(s && (s.speaking || s.pending));
}

export function getLastTtsInfo() {
  return lastTtsInfo;
}

export function say(text: string, options: SayOptions = {}): Promise<void> {
  const seq = ++saySeq;
  if (cancelTimer !== null) {
    clearTimeout(cancelTimer);
    cancelTimer = null;
  }

  const profile: VoiceProfile =
    options.profile ?? (options.stage ? STAGE_VOICE[options.stage] : "us-female");
  const delayMs = options.delayMs ?? 0;
  const cleanText = cleanTextForSpeech(text);

  return new Promise((resolve) => {
    const s = synth();
    if (!s || !cleanText) {
      activeSpeakSeq = 0;
      activeUtters = [];
      return resolve();
    }

    const needCancel = s.speaking || s.pending;
    if (needCancel) {
      activeSpeakSeq = 0;
      activeUtters = [];
      s.cancel();
    }

    const runSpeak = (fallbackVoices: readonly SpeechSynthesisVoice[]) => {
      if (seq !== saySeq) return resolve();

      try {
        if (typeof s.resume === "function") s.resume();
        const latestVoices = s.getVoices();
        const voices = latestVoices.length > 0 ? latestVoices : fallbackVoices;
        const { voice: chosenVoice, pitch, rate } = resolveVoiceChoice(
          voices,
          profile,
          options.rate,
        );

        const defaultLang = profile === "us-male" || profile === "uk" ? "en-GB" : "en-US";
        const lang = chosenVoice ? chosenVoice.lang || defaultLang : defaultLang;
        lastTtsInfo = {
          profile,
          voiceName: chosenVoice?.name ?? "default(system)",
          lang,
          rate,
          pitch,
        };
        console.info("[TTS]", lastTtsInfo);

        const chunks = (cleanText.match(/[^.!?;]+[.!?;]*/g) || [cleanText])
          .map((part) => part.trim())
          .filter(Boolean);

        activeSpeakSeq = seq;
        activeUtters = [];

        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (activeSpeakSeq === seq) {
            activeSpeakSeq = 0;
            activeUtters = [];
          }
          resolve();
        };
        const timer = setTimeout(
          finish,
          2000 + Math.round((cleanText.length * 100) / Math.max(0.6, rate)),
        );

        chunks.forEach((txt, i) => {
          const u = new SpeechSynthesisUtterance(txt);
          activeUtters.push(u);
          if (chosenVoice) {
            u.voice = chosenVoice;
            u.lang = chosenVoice.lang || defaultLang;
          } else {
            u.lang = defaultLang;
          }
          u.rate = rate;
          u.pitch = pitch;
          u.volume = 1.0;
          if (i === chunks.length - 1) u.onend = finish;
          u.onerror = finish;
          s.speak(u);
        });
      } catch {
        if (activeSpeakSeq === seq) {
          activeSpeakSeq = 0;
          activeUtters = [];
        }
        resolve();
      }
    };

    const readyVoices = s.getVoices();
    if (readyVoices.length > 0) {
      const waitMs = delayMs > 0 ? delayMs : needCancel ? 70 : 0;
      if (waitMs === 0) runSpeak(readyVoices);
      else cancelTimer = setTimeout(() => runSpeak(readyVoices), waitMs);
      return;
    }

    void loadVoices(s).then((loaded) => {
      if (seq !== saySeq) return resolve();
      if (delayMs > 0) cancelTimer = setTimeout(() => runSpeak(loaded), delayMs);
      else runSpeak(loaded);
    });
  });
}

// --- Web Audio: 리듬감 있는 아케이드 BGM & 콤보 상승 효과음 ---
let audioCtx: AudioContext | null = null;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state !== "running") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export type ToneKind = "snap" | "correct" | "wrong" | "pop" | "timeout" | "rescue" | "chomp" | "clear";

function playNote(
  ctx: AudioContext,
  freq: number,
  start: number,
  dur: number,
  vol: number,
  type: OscillatorType = "sine",
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

const SCALE_STEPS = [1, 1.122, 1.26, 1.335, 1.498, 1.682];

export function playTone(kind: ToneKind, combo = 0): void {
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const mult = SCALE_STEPS[Math.min(Math.max(0, combo), SCALE_STEPS.length - 1)] ?? 1;

    if (kind === "snap") {
      playNote(ctx, 523.25 * mult, now, 0.06, 0.08, "triangle");
      playNote(ctx, 659.25 * mult, now + 0.03, 0.07, 0.07, "sine");
    } else if (kind === "rescue") {
      playNote(ctx, 587.33 * mult, now, 0.07, 0.075, "sine");
      playNote(ctx, 783.99 * mult, now + 0.04, 0.09, 0.08, "triangle");
    } else if (kind === "correct") {
      playNote(ctx, 523.25, now, 0.11, 0.09, "triangle");
      playNote(ctx, 659.25, now + 0.07, 0.12, 0.09, "triangle");
      playNote(ctx, 783.99, now + 0.14, 0.18, 0.095, "sine");
      playNote(ctx, 1046.5, now + 0.21, 0.22, 0.08, "sine");
    } else if (kind === "pop") {
      playNote(ctx, 587.33 * mult, now, 0.1, 0.09, "triangle");
      playNote(ctx, 880 * mult, now + 0.08, 0.18, 0.095, "sine");
    } else if (kind === "clear") {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      fanfare.forEach((f, i) => {
        playNote(ctx, f, now + i * 0.085, i === fanfare.length - 1 ? 0.45 : 0.14, 0.1, "triangle");
      });
    } else if (kind === "chomp") {
      playNote(ctx, 240, now, 0.07, 0.1, "sawtooth");
      playNote(ctx, 130, now + 0.06, 0.18, 0.095, "triangle");
    } else if (kind === "wrong") {
      playNote(ctx, 210, now, 0.09, 0.08, "triangle");
      playNote(ctx, 160, now + 0.06, 0.12, 0.07, "triangle");
    } else if (kind === "timeout") {
      playNote(ctx, 330, now, 0.12, 0.085, "triangle");
      playNote(ctx, 247, now + 0.1, 0.22, 0.085, "triangle");
    }
  } catch {
    // audio unavailable
  }
}

export type BgmMode = "off" | "normal" | "ducked" | "hurry";

const BGM_MELODY: readonly number[] = [
  523.25, 0, 659.25, 783.99,
  659.25, 783.99, 880.0, 0,
  783.99, 0, 659.25, 587.33,
  523.25, 587.33, 659.25, 0,
];
const BGM_BASS: readonly number[] = [
  130.81, 0, 196.0, 0,
  164.81, 0, 246.94, 0,
  174.61, 0, 261.63, 0,
  196.0, 0, 293.66, 0,
];

let bgmMode: BgmMode = "off";
let bgmTimer: ReturnType<typeof setTimeout> | null = null;
let bgmStep = 0;

function tickBgm(): void {
  if (bgmMode === "off") {
    bgmTimer = null;
    return;
  }

  const ctx = audioCtx;
  if (ctx && ctx.state === "running" && activeSpeakSeq === 0) {
    const idx = bgmStep % BGM_MELODY.length;
    const freq = BGM_MELODY[idx] ?? 0;
    const bass = BGM_BASS[idx] ?? 0;
    const pitchMult = bgmMode === "hurry" ? 1.122 : 1;
    const volMult = bgmMode === "ducked" ? 0.14 : bgmMode === "hurry" ? 1.15 : 1;
    const now = ctx.currentTime;

    if (freq > 0) {
      playNote(ctx, freq * pitchMult, now, 0.12, 0.032 * volMult, "triangle");
    }
    if (bass > 0 && bgmMode !== "ducked") {
      playNote(ctx, bass * pitchMult, now, 0.2, 0.02 * volMult, "sine");
    }
    if (idx % 4 === 2 && bgmMode !== "ducked") {
      playNote(ctx, 1800 * pitchMult, now, 0.025, 0.008 * volMult, "square");
    }
  }

  bgmStep += 1;
  const intervalMs = bgmMode === "hurry" ? 138 : 205;
  bgmTimer = setTimeout(tickBgm, intervalMs);
}

export function setBgmMode(next: BgmMode): void {
  bgmMode = next;
  if (next === "off") {
    if (bgmTimer !== null) {
      clearTimeout(bgmTimer);
      bgmTimer = null;
    }
    return;
  }
  ensureAudioContext();
  if (bgmTimer === null) {
    tickBgm();
  }
}

export function stopBgm(): void {
  bgmMode = "off";
  bgmStep = 0;
  if (bgmTimer !== null) {
    clearTimeout(bgmTimer);
    bgmTimer = null;
  }
}

export function unlockVoice(): void {
  const ctx = ensureAudioContext();
  if (ctx) {
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore unlock error
    }
  }
  const s = synth();
  if (s) {
    s.getVoices();
    if (!s.speaking && !s.pending) {
      const utterance = new SpeechSynthesisUtterance(" ");
      utterance.lang = "en-US";
      utterance.volume = 0;
      s.speak(utterance);
    }
  }
}

export function stopVoice(): void {
  saySeq += 1;
  activeSpeakSeq = 0;
  activeUtters = [];
  if (cancelTimer !== null) {
    clearTimeout(cancelTimer);
    cancelTimer = null;
  }
  synth()?.cancel();
}
