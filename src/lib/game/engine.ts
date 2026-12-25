import type { Level, Role, Round, Sentence, Slot, Stage, Tile } from "./types";

export const MAX_ROWS = 6;
export const COMBO_FOR_ROW_CLEAR = 3;

export type AppMode = "student" | "public";
export type SentenceSource = "doc" | "quiz_miss" | "level_core" | "instatoon" | "game_miss";
export type BeginnerTrack = "sv" | "question" | "preposition";

export type GameSentence = Sentence & {
  source?: SentenceSource;
  epId?: string;
  beginnerTrack?: BeginnerTrack;
};

type Chunk = Sentence["chunks"][number];

/** 모든 레벨 청크 상한 (고급·중급 최대 5개, 초급 최대 4개). */
export const MAX_CHUNKS_BY_LEVEL: Record<Level, number> = {
  beginner: 4,
  intermediate: 5,
  advanced: 5,
};

export const ROLE_LABEL: Record<Role, string> = {
  S: "주어",
  AUX: "조동사",
  V: "동사",
  O: "목적어",
  IO: "간접목적어",
  DO: "직접목적어",
  C: "보어",
  OC: "목적보어",
  M: "수식어",
  CONJ: "접속사",
  Q: "의문사",
};

/** A short Korean question that tells a learner what each sentence part answers. */
export const ROLE_HINT: Record<Role, string> = {
  S: "누가?",
  AUX: "can · will · do 같은 도우미",
  V: "~하다 / ~이다",
  O: "무엇을?",
  IO: "누구에게?",
  DO: "무엇을?",
  C: "주어가 어떤지",
  OC: "목적어가 어떤지",
  M: "언제 · 어디서 · 어떻게",
  CONJ: "if · because 같은 연결말",
  Q: "what · who · when",
};

export const LEVEL_LABEL: Record<Level, string> = {
  beginner: "초급",
  intermediate: "중급",
  advanced: "고급",
};

export const STAGES: readonly Stage[] = ["place", "speak", "hint"];

export const STAGE_LABEL: Record<Stage, string> = {
  place: "넣기",
  speak: "말하기",
  hint: "힌트로 말하기",
};

/** How much longer blocks take to fall in the speaking stages. */
export const SPEAK_STAGE_EASE = 1.8;
/** Share of the normal speed that blocks keep while the student is talking. */
export const WHILE_SPEAKING_SPEED = 0.3;

type Rng = () => number;

const GLUE_FIRST_WORDS = new Set([
  "a",
  "an",
  "the",
  "to",
  "in",
  "on",
  "at",
  "for",
  "with",
  "from",
  "of",
  "about",
  "by",
  "my",
  "your",
  "our",
  "his",
  "her",
  "their",
  "as",
  "into",
]);

const ROLE_PRIORITY: readonly Role[] = [
  "V",
  "O",
  "DO",
  "IO",
  "C",
  "OC",
  "S",
  "M",
  "Q",
  "CONJ",
  "AUX",
];

function rawWords(sentence: Sentence): string[] {
  return sentence.chunks.flatMap((c) => c.text.trim().split(/\s+/).filter(Boolean));
}

/** 기존 DB의 6~8청크 문장도 게임 실행 시 maxChunks 이하 의미 덩어리로 안전하게 병합. */
export function mergeToMaxChunks(chunks: readonly Chunk[], maxChunks: number): Chunk[] {
  const result: Chunk[] = chunks
    .map((c) => ({ text: c.text.trim(), role: c.role }))
    .filter((c) => c.text.length > 0);

  while (result.length > maxChunks) {
    let bestIndex = 0;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let i = 0; i < result.length - 1; i++) {
      const left = result[i];
      const right = result[i + 1];
      if (!left || !right) continue;

      const leftWords = left.text.split(/\s+/).filter(Boolean);
      const rightWords = right.text.split(/\s+/ ).filter(Boolean);
      const leftFirst = (leftWords[0] ?? "").toLowerCase().replace(/[^a-z']/g, "");
      const combinedWords = leftWords.length + rightWords.length;

      // 짧은 전치사·관사·to가 왼쪽에 오거나, 합쳤을 때 가장 짧은 인접 쌍 우선 병합
      let score = combinedWords * 10 + (left.text.length + right.text.length) * 0.2;
      if (GLUE_FIRST_WORDS.has(leftFirst) && leftWords.length === 1) {
        score -= 25;
      }
      if (score < bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }

    const left = result[bestIndex];
    const right = result[bestIndex + 1];
    if (!left || !right) break;

    const leftWords = left.text.split(/\s+/).filter(Boolean);
    const leftFirst = (leftWords[0] ?? "").toLowerCase().replace(/[^a-z']/g, "");
    const mergedRole: Role =
      left.role === right.role
        ? left.role
        : GLUE_FIRST_WORDS.has(leftFirst) && leftWords.length === 1
          ? right.role
          : ROLE_PRIORITY.indexOf(left.role) <= ROLE_PRIORITY.indexOf(right.role)
            ? left.role
            : right.role;

    result.splice(bestIndex, 2, {
      text: `${left.text} ${right.text}`,
      role: mergedRole,
    });
  }

  return result;
}

function normalizeSentenceForLevel<T extends Sentence>(sentence: T, level: Level): T {
  const maxChunks = MAX_CHUNKS_BY_LEVEL[level];
  if (sentence.chunks.length <= maxChunks) return sentence;
  return { ...sentence, chunks: mergeToMaxChunks(sentence.chunks, maxChunks) };
}

/** 모든 레벨을 청크 단위로 진행 (고급도 단어별 과분리 금지, 최대 5청크). */
export function buildSlots(sentence: Sentence, level: Level): Slot[] {
  const chunks = mergeToMaxChunks(sentence.chunks, MAX_CHUNKS_BY_LEVEL[level]);
  return chunks.map((c) => ({ answer: c.text, role: c.role }));
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

export function makeRound(sentence: Sentence, level: Level, rng: Rng = Math.random): Round {
  const slots = buildSlots(sentence, level);
  const ordered: Tile[] = slots.map((s, i) => ({ id: `${sentence.id}-${i}`, text: s.answer }));
  let tiles = shuffle(ordered, rng);
  // Never hand the player a sentence that is already in order.
  for (let tries = 0; tries < 8 && ordered.length > 1; tries++) {
    if (tiles.some((t, i) => !isCorrect(slots[i], t.text))) break;
    tiles = shuffle(ordered, rng);
  }
  return { sentence, slots, tiles };
}

function norm(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:]+$/, "");
}

/** Compared by text, so two identical words are interchangeable. */
export function isCorrect(slot: Slot | undefined, tileText: string): boolean {
  return slot !== undefined && norm(slot.answer) === norm(tileText);
}

/** Indexes of slots holding the wrong tile (or none). Empty array = perfect sentence. */
export function wrongSlots(slots: readonly Slot[], placedTexts: readonly (string | null)[]): number[] {
  const wrong: number[] = [];
  slots.forEach((slot, i) => {
    const t = placedTexts[i];
    if (t == null || !isCorrect(slot, t)) wrong.push(i);
  });
  return wrong;
}

export function fullSentence(sentence: Sentence): string {
  const body = sentence.chunks.map((c) => c.text.trim()).join(" ");
  return body.charAt(0).toUpperCase() + body.slice(1) + sentence.end;
}

/** Seconds for a block to cross an empty well. Gets faster as sentences are cleared. */
export function fallSeconds(tileCount: number, level: Level, cleared: number, stage: Stage = "place"): number {
  const base = 5 + tileCount * 2.4;
  const ease = level === "beginner" ? 1.2 : 1;
  const speedUp = Math.max(0.5, 1 - cleared * 0.04);
  // Saying a sentence takes longer than tapping it.
  const speaking = stage === "place" ? 1 : SPEAK_STAGE_EASE;
  return base * ease * speedUp * speaking;
}

/** Speed shown to the player: goes up one step every three completed sentences. */
export function speedLevel(cleared: number): number {
  return 1 + Math.floor(cleared / 3);
}

export function scoreFor(tileCount: number, level: Level, combo: number): number {
  const mult = level === "beginner" ? 1 : level === "intermediate" ? 1.5 : 2;
  return Math.round(tileCount * 10 * mult) + combo * 5;
}

/** A missed sentence comes back after `gap` other sentences. */
export function requeueMissed(queue: readonly Sentence[], missed: Sentence, gap = 4): Sentence[] {
  const rest = queue.filter((s) => s.id !== missed.id);
  const at = Math.min(gap, rest.length);
  return [...rest.slice(0, at), missed, ...rest.slice(at)];
}

/** The well is full: the game ends. */
export function isGameOver(stackedRows: number): boolean {
  return stackedRows >= MAX_ROWS;
}

/** Every third perfect sentence in a row also blasts one stacked row. */
export function clearsStackRow(combo: number): boolean {
  return combo > 0 && combo % COMBO_FOR_ROW_CLEAR === 0;
}

// 초급 3트랙(주어·동사 / 질문 / 기본 전치사) 필터 규칙
const SAFE_NON_PASSIVE = new Set([
  "tired",
  "excited",
  "bored",
  "interested",
  "married",
  "worried",
  "scared",
  "surprised",
  "crowded",
  "relaxed",
  "confused",
  "pleased",
  "annoyed",
  "dressed",
  "closed",
  "open",
  "green",
  "seven",
  "eleven",
  "often",
  "then",
  "when",
  "women",
  "men",
  "children",
  "ten",
  "pen",
  "between",
  "chicken",
  "kitchen",
  "garden",
  "screen",
  "queen",
  "teen",
  "listen",
  "happen",
]);

const SAFE_ED_NON_VERB = new Set(["red", "bed", "wed", "sled", "shed", "hundred", "indeed"]);

const BEGINNER_EXCLUDE = [
  /\b(would|could|should|might|must)(?:n't|'t|\s+not)?\s+have\b/i,
  /\bwould(?:n't|'t|\s+not)?\b/i,
  /\b(unless|although|though|while|whereas|since|because)\b/i,
];

const PASSIVE_PATTERN =
  /\b(am|is|are|was|were)\b(?:\s+\w+){0,2}\s+([a-z]+(?:ed|en)|built|done|made|taken|given|sold|sent|lost|found|written|held|kept|paid|cut|put)\b/i;

const PERFECT_PATTERN =
  /\b(have|has|had)(?:n't|'t)?\s+(?:not\s+|never\s+|just\s+|already\s+|ever\s+)?(been|had|done|gone|seen|taken|made|known|got|gotten|written|broken|eaten|given|heard|said|found|left|kept|read|told|met|paid|built|bought|brought|caught|chosen|drawn|driven|fallen|felt|forgotten|held|lost|put|run|sent|shown|slept|sold|spoken|spent|taught|thought|understood|won|worn|[a-z]+ed)\b/i;

const BASIC_PREPS = /\b(in|on|at|to|from|for|with)\b/i;
const BASIC_QUESTION = /^(do|does|did|is|are|am|was|were|can|will|what|where|when|who|which)\b/i;

/** 초급에 적합한 주어·동사 / 질문 / 기본 전치사 문장인지 분류 (부적합하면 null). */
export function classifyBeginnerTrack(sentence: GameSentence): BeginnerTrack | null {
  if (sentence.beginnerTrack) return sentence.beginnerTrack;

  const words = rawWords(sentence);
  if (words.length < 3 || words.length > 7) return null;
  if (words.some((w) => w.replace(/[^a-zA-Z]/g, "").length > 9)) return null;

  const cleaned = fullSentence(sentence).trim();
  if (BEGINNER_EXCLUDE.some((re) => re.test(cleaned))) return null;

  // 문장 중간의 관계대명사·간접의문문(who/which/whom/whose) 제외
  if (/\s(who|whom|whose|which)\b/i.test(cleaned)) return null;

  // 의문문이 아닌 when/if 부사절 복문 제외
  const isQuestion = cleaned.endsWith("?") || BASIC_QUESTION.test(cleaned);
  if (!isQuestion && /\b(when|if)\b/i.test(cleaned)) return null;

  const passiveMatch = cleaned.match(PASSIVE_PATTERN);
  const passiveWord = passiveMatch?.[2]?.toLowerCase();
  if (passiveWord && !SAFE_NON_PASSIVE.has(passiveWord)) return null;

  const perfectMatch = cleaned.match(PERFECT_PATTERN);
  const perfectWord = perfectMatch?.[2]?.toLowerCase();
  if (perfectWord && !SAFE_ED_NON_VERB.has(perfectWord)) return null;

  if (isQuestion) return "question";
  if (BASIC_PREPS.test(cleaned)) return "preposition";
  return "sv";
}

/** A sentence a beginner can read at a glance: SV, basic question, or basic preposition. */
export function isEasy(sentence: GameSentence): boolean {
  return sentence.chunks.length <= 5 && classifyBeginnerTrack(sentence) !== null;
}

/** Which sentences a level plays, with chunk counts capped (beginner ≤ 4, others ≤ 5). */
export function sentencesForLevel(sentences: readonly Sentence[], level: Level): Sentence[] {
  const fits = sentences.filter((s) => {
    const wc = rawWords(s).length;
    if (level === "beginner") return isEasy(s);
    if (level === "intermediate") return s.chunks.length <= 7 && wc <= 10;
    return wc <= 14;
  });

  if (fits.length > 0) {
    return fits.map((s) => normalizeSentenceForLevel(s, level));
  }

  // 초급 적합 문장이 0개일 때만 가장 짧은 문장 순으로 안전 보충
  const fallback =
    level === "beginner"
      ? [...sentences].sort((a, b) => rawWords(a).length - rawWords(b).length).slice(0, 6)
      : [...sentences];
  return fallback.map((s) => normalizeSentenceForLevel(s, level));
}

// STUDENT / PUBLIC 출처 비중 기반 덱 생성기
const SOURCE_WEIGHTS: Record<AppMode, Record<SentenceSource, number>> = {
  student: { doc: 0.4, quiz_miss: 0.2, level_core: 0.2, instatoon: 0.2, game_miss: 0 },
  public: { doc: 0, quiz_miss: 0, level_core: 0.4, instatoon: 0.4, game_miss: 0.2 },
};

const ALLOWED_SOURCES: Record<AppMode, readonly SentenceSource[]> = {
  student: ["doc", "quiz_miss", "level_core", "instatoon", "game_miss"],
  public: ["level_core", "instatoon", "game_miss"],
};

const FALLBACK_ORDER: Record<AppMode, readonly SentenceSource[]> = {
  student: ["level_core", "instatoon", "doc", "game_miss"],
  public: ["level_core", "instatoon", "game_miss"],
};

function computeQuotas(mode: AppMode, total: number): Record<SentenceSource, number> {
  const weights = SOURCE_WEIGHTS[mode];
  const keys = Object.keys(weights) as SentenceSource[];
  const quotas: Record<SentenceSource, number> = {
    doc: 0,
    quiz_miss: 0,
    level_core: 0,
    instatoon: 0,
    game_miss: 0,
  };
  const remainders: { key: SentenceSource; rem: number }[] = [];
  let assigned = 0;

  for (const key of keys) {
    const exact = weights[key] * total;
    quotas[key] = Math.floor(exact);
    assigned += quotas[key];
    remainders.push({ key, rem: exact - quotas[key] });
  }
  remainders.sort((a, b) => b.rem - a.rem);
  for (let i = 0; assigned < total; i++, assigned++) {
    const pick = remainders[i % remainders.length];
    if (pick) quotas[pick.key]++;
  }
  return quotas;
}

/** STUDENT와 PUBLIC 출처 비중을 분리해 1판 덱을 뽑는다. (태그 없는 문장은 doc 취급 → public 차단) */
export function buildWeightedDeck(
  pool: readonly GameSentence[],
  options: { mode: AppMode; level: Level; roundSize?: number; rng?: Rng },
): GameSentence[] {
  const { mode, level, roundSize = 10, rng = Math.random } = options;
  const allowed = new Set<SentenceSource>(ALLOWED_SOURCES[mode]);

  const filtered = pool
    .filter((s) => {
      const src: SentenceSource = s.source ?? "doc";
      if (!allowed.has(src)) return false;
      const wc = rawWords(s).length;
      if (level === "beginner") return isEasy(s);
      if (level === "intermediate") return s.chunks.length <= 7 && wc <= 10;
      return wc <= 14;
    })
    .map((s) => normalizeSentenceForLevel(s, level));

  const buckets = new Map<SentenceSource, GameSentence[]>();
  for (const src of ALLOWED_SOURCES[mode]) {
    buckets.set(
      src,
      shuffle(
        filtered.filter((s) => (s.source ?? "doc") === src),
        rng,
      ),
    );
  }

  const quotas = computeQuotas(mode, roundSize);
  const picked: GameSentence[] = [];
  const usedIds = new Set<string>();
  const usedEpisodes = new Set<string>();

  const takeFrom = (src: SentenceSource, count: number, strictEpisode: boolean) => {
    let left = count;
    const candidates = buckets.get(src) ?? [];
    for (const s of candidates) {
      if (left <= 0 || picked.length >= roundSize) break;
      if (usedIds.has(s.id)) continue;
      if (strictEpisode && src === "instatoon" && s.epId && usedEpisodes.has(s.epId)) continue;
      picked.push(s);
      usedIds.add(s.id);
      if (src === "instatoon" && s.epId) usedEpisodes.add(s.epId);
      left--;
    }
  };

  for (const src of ALLOWED_SOURCES[mode]) {
    const q = quotas[src];
    if (q > 0) takeFrom(src, q, true);
  }

  for (const strict of [true, false]) {
    for (const src of FALLBACK_ORDER[mode]) {
      if (picked.length >= roundSize) break;
      takeFrom(src, roundSize - picked.length, strict);
    }
  }

  return shuffle(picked, rng);
}

/** The stage after this one, or null when the sentence is fully done. */
export function nextStage(stage: Stage): Stage | null {
  return STAGES[STAGES.indexOf(stage) + 1] ?? null;
}

// 부정어 엄격 판정 세트 (긍정형과의 퍼지 오통과 방지)
const STRICT_NEGATIONS = new Set([
  "not",
  "no",
  "never",
  "none",
  "nothing",
  "nobody",
  "nowhere",
  "neither",
  "nor",
  "dont",
  "doesnt",
  "didnt",
  "cant",
  "cannot",
  "wont",
  "wouldnt",
  "couldnt",
  "shouldnt",
  "isnt",
  "arent",
  "wasnt",
  "werent",
  "hasnt",
  "havent",
  "hadnt",
  "mustnt",
  "mightnt",
]);

const NEG_SPLITS: Record<string, readonly [string, string]> = {
  dont: ["do", "not"],
  doesnt: ["does", "not"],
  didnt: ["did", "not"],
  cant: ["can", "not"],
  cannot: ["can", "not"],
  wont: ["will", "not"],
  wouldnt: ["would", "not"],
  couldnt: ["could", "not"],
  shouldnt: ["should", "not"],
  isnt: ["is", "not"],
  arent: ["are", "not"],
  wasnt: ["was", "not"],
  werent: ["were", "not"],
  hasnt: ["has", "not"],
  havent: ["have", "not"],
  hadnt: ["had", "not"],
  mustnt: ["must", "not"],
  mightnt: ["might", "not"],
};

// 힌트에서 제외할 기능어 (연결동사·관사·인칭대명사·전치사·부정어 등)
const HINT_STOP_WORDS = new Set([
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "me",
  "him",
  "her",
  "us",
  "them",
  "my",
  "your",
  "his",
  "its",
  "our",
  "their",
  "am",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "do",
  "does",
  "did",
  "have",
  "has",
  "had",
  "will",
  "would",
  "can",
  "could",
  "shall",
  "should",
  "may",
  "might",
  "must",
  "a",
  "an",
  "the",
  "to",
  "of",
  "in",
  "on",
  "at",
  "for",
  "with",
  "from",
  "by",
  "as",
  "and",
  "or",
  "but",
  "that",
  "this",
  ...STRICT_NEGATIONS,
]);

// Hints show what the sentence is about (content verb, then objects/complements);
// linking verbs, articles, subjects, auxiliaries and negations stay hidden.
const HINT_ORDER: readonly Role[] = ["V", "DO", "O", "C", "OC", "M", "IO", "S", "Q", "CONJ", "AUX"];

function hasContentWord(text: string): boolean {
  return spokenWords(text).some((w) => !HINT_STOP_WORDS.has(w));
}

/** Indexes of the places whose words stay visible in the hint stage. */
export function hintSlots(slots: readonly Slot[]): number[] {
  const count = Math.max(1, Math.floor(slots.length * 0.4));
  return slots
    .map((slot, i) => ({
      i,
      isContent: hasContentWord(slot.answer),
      rank: HINT_ORDER.indexOf(slot.role),
    }))
    .sort((a, b) => Number(b.isContent) - Number(a.isContent) || a.rank - b.rank || a.i - b.i)
    .slice(0, count)
    .map((x) => x.i)
    .sort((a, b) => a - b);
}

/** Words as a speech recogniser would hand them over: lowercase, no punctuation. */
export function spokenWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const swap = (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      row.push(Math.min((prev[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, swap));
    }
    prev = row;
  }
  return prev[b.length] ?? 0;
}

/** Close enough to count: near-misses allowed, except negations must match strictly. */
export function soundsLike(a: string, b: string): boolean {
  if (a === b) return true;
  if (STRICT_NEGATIONS.has(a) || STRICT_NEGATIONS.has(b)) {
    return (a === "cant" && b === "cannot") || (a === "cannot" && b === "cant");
  }
  const longest = Math.max(a.length, b.length);
  if (longest <= 2) return false;
  const distance = editDistance(a, b);
  return longest <= 4 ? distance <= 1 : distance / longest <= 0.4;
}

function matchesSplitNegation(contracted: string, first: string, second: string): boolean {
  const pair = NEG_SPLITS[contracted];
  return pair !== undefined && pair[0] === first && pair[1] === second;
}

/**
 * Indexes of the places covered by what was heard. Words must come in sentence order,
 * extra words are ignored, multi-word chunks count once most words are heard,
 * and every negation word in a chunk must actually be spoken.
 */
export function heardSlots(slots: readonly Slot[], heardText: string): number[] {
  const target: { word: string; slot: number; required: boolean }[] = [];
  const need = slots.map((slot, i) => {
    const words = spokenWords(slot.answer);
    for (const word of words) {
      target.push({ word, slot: i, required: STRICT_NEGATIONS.has(word) });
    }
    return Math.ceil(words.length * 0.6);
  });
  const heard = spokenWords(heardText);
  const n = target.length;
  const m = heard.length;
  const T = (i: number) => target[i]?.word ?? "";
  const H = (j: number) => heard[j] ?? "";

  const moves = (i: number, j: number): [number, number, number][] => {
    const out: [number, number, number][] = [];
    if (i < n && j < m) {
      if (soundsLike(T(i), H(j))) out.push([1, i + 1, j + 1]);
      // "don't" <-> "do not", "wouldn't" <-> "would not" 등 부정 축약은 정확 쌍만 허용
      if (j + 1 < m) {
        if (STRICT_NEGATIONS.has(T(i))) {
          if (matchesSplitNegation(T(i), H(j), H(j + 1))) out.push([1, i + 1, j + 2]);
        } else if (
          !STRICT_NEGATIONS.has(H(j)) &&
          !STRICT_NEGATIONS.has(H(j + 1)) &&
          editDistance(T(i), H(j) + H(j + 1)) <= 1
        ) {
          out.push([1, i + 1, j + 2]);
        }
      }
      if (i + 1 < n) {
        if (STRICT_NEGATIONS.has(H(j))) {
          if (matchesSplitNegation(H(j), T(i), T(i + 1))) out.push([2, i + 2, j + 1]);
        } else if (
          !STRICT_NEGATIONS.has(T(i)) &&
          !STRICT_NEGATIONS.has(T(i + 1)) &&
          editDistance(T(i) + T(i + 1), H(j)) <= 1
        ) {
          out.push([2, i + 2, j + 1]);
        }
      }
    }
    if (i < n) out.push([0, i + 1, j]);
    if (j < m) out.push([0, i, j + 1]);
    return out;
  };

  const best = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const at = (i: number, j: number) => best[i]?.[j] ?? 0;
  for (let i = n; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      let top = 0;
      for (const [gain, i2, j2] of moves(i, j)) top = Math.max(top, gain + at(i2, j2));
      const row = best[i];
      if (row) row[j] = top;
    }
  }

  const got = slots.map(() => 0);
  const matchedTarget = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const step = moves(i, j).find(([gain, i2, j2]) => gain + at(i2, j2) === at(i, j));
    if (!step) break;
    const [gain, i2, j2] = step;
    for (let k = i; k < i + gain; k++) {
      matchedTarget.add(k);
      const slot = target[k]?.slot;
      if (slot !== undefined) got[slot] = (got[slot] ?? 0) + 1;
    }
    i = i2;
    j = j2;
  }

  return slots.flatMap((_, s) => {
    if ((got[s] ?? 0) < (need[s] ?? 0)) return [];
    const missedRequired = target.some((t, idx) => t.slot === s && t.required && !matchedTarget.has(idx));
    return missedRequired ? [] : [s];
  });
}
