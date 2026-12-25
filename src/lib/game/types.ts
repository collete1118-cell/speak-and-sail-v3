export type Role = "S" | "AUX" | "V" | "O" | "IO" | "DO" | "C" | "OC" | "M" | "CONJ" | "Q";

export interface Chunk {
  /** Text as it appears mid-sentence: lowercase unless a proper noun or "I". */
  text: string;
  role: Role;
}

export interface Sentence {
  id: string;
  chunks: Chunk[];
  /** Closing punctuation. */
  end: string;
  /** Korean meaning, shown as the prompt. */
  ko?: string;
}

export type Level = "beginner" | "intermediate" | "advanced";

/** One sentence is met three times: put the words in place, say it, say it from hints only. */
export type Stage = "place" | "speak" | "hint";

export interface Slot {
  answer: string;
  role: Role;
}

export interface Tile {
  id: string;
  text: string;
}

export interface Round {
  sentence: Sentence;
  slots: Slot[];
  tiles: Tile[];
}

export interface SentenceSet {
  source: "doc" | "sample";
  sentences: Sentence[];
}
