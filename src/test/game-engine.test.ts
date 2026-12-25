import { describe, expect, it } from "vitest";
import {
  buildSlots,
  clearsStackRow,
  isCorrect,
  fallSeconds,
  heardSlots,
  hintSlots,
  nextStage,
  isEasy,
  isGameOver,
  makeRound,
  MAX_ROWS,
  requeueMissed,
  sentencesForLevel,
  wrongSlots,
} from "@/lib/game/engine";
import type { Sentence } from "@/lib/game/types";

const s: Sentence = {
  id: "t1",
  end: ".",
  chunks: [
    { text: "you", role: "S" },
    { text: "should", role: "AUX" },
    { text: "keep", role: "V" },
    { text: "your room", role: "O" },
    { text: "clean", role: "OC" },
  ],
};
const other = (id: string): Sentence => ({ ...s, id });

describe("sentence tetris rules", () => {
  it("beginner gets one labelled place per sentence part, in sentence order", () => {
    expect(buildSlots(s, "beginner").map((x) => x.role)).toEqual(["S", "AUX", "V", "O", "OC"]);
  });

  it("the top level plays with single words", () => {
    expect(buildSlots(s, "advanced").map((x) => x.answer)).toEqual([
      "you",
      "should",
      "keep",
      "your",
      "room",
      "clean",
    ]);
  });

  it("a sentence is perfect only when every place holds the right words", () => {
    const slots = buildSlots(s, "intermediate");
    expect(wrongSlots(slots, ["you", "should", "keep", "your room", "clean"])).toEqual([]);
    expect(wrongSlots(slots, ["should", "you", "keep", "your room", "clean"])).toEqual([0, 1]);
    expect(wrongSlots(slots, ["you", "should", "keep", "your room", null])).toEqual([4]);
  });

  it("the verb does not fit in the subject place", () => {
    const slots = buildSlots(s, "beginner");
    expect(isCorrect(slots[0], "keep")).toBe(false);
    expect(isCorrect(slots[0], "You")).toBe(true);
  });

  it("words never arrive already in order", () => {
    for (let i = 0; i < 30; i++) {
      const r = makeRound(s, "intermediate");
      expect(r.tiles.map((t) => t.text)).not.toEqual(r.slots.map((x) => x.answer));
    }
  });

  it("a missed sentence comes back soon", () => {
    const q = requeueMissed([other("a"), other("b"), other("c")], s);
    expect(q.map((x) => x.id)).toEqual(["a", "b", "t1", "c"]);
  });

  it("the game ends when the blocks reach the top", () => {
    expect(isGameOver(MAX_ROWS - 1)).toBe(false);
    expect(isGameOver(MAX_ROWS)).toBe(true);
  });

  it("three perfect sentences in a row blast one stacked row", () => {
    expect([1, 2, 3, 4, 6].map(clearsStackRow)).toEqual([false, false, true, false, true]);
  });

  it("beginners only get short sentences", () => {
    const long: Sentence = { ...s, id: "long", chunks: [...s.chunks, ...s.chunks] };
    const pool = [other("a"), other("b"), other("c"), long];
    expect(sentencesForLevel(pool, "beginner").map((x) => x.id)).toEqual(["a", "b", "c"]);
  });

  it("beginners do not get long parts or long, hard words", () => {
    const longPart: Sentence = {
      id: "p",
      end: ".",
      chunks: [
        { text: "I", role: "S" },
        { text: "like", role: "V" },
        { text: "the book on the desk", role: "O" },
      ],
    };
    const hardWord: Sentence = {
      id: "h",
      end: ".",
      chunks: [
        { text: "they", role: "S" },
        { text: "are", role: "V" },
        { text: "enthusiastic", role: "C" },
      ],
    };
    expect([s, longPart, hardWord].map(isEasy)).toEqual([true, false, false]);
  });

  it("blocks fall faster as more sentences are completed", () => {
    expect(fallSeconds(5, "beginner", 6)).toBeLessThan(fallSeconds(5, "beginner", 0));
  });
});

describe("speaking stages", () => {
  const drink: Sentence = {
    id: "d1",
    end: "?",
    chunks: [
      { text: "can", role: "AUX" },
      { text: "you", role: "S" },
      { text: "get", role: "V" },
      { text: "me", role: "IO" },
      { text: "something to drink", role: "DO" },
    ],
  };

  it("a sentence goes from placing, to saying it, to saying it from hints, then it is done", () => {
    expect(nextStage("place")).toBe("speak");
    expect(nextStage("speak")).toBe("hint");
    expect(nextStage("hint")).toBeNull();
  });

  it("a word that is roughly right is accepted", () => {
    const slots = buildSlots(s, "intermediate");
    expect(heardSlots(slots, "you shood keep you room clean")).toEqual([0, 1, 2, 3, 4]);
  });

  it("only the words that were heard go in; the rest wait to be said again", () => {
    const slots = buildSlots(s, "intermediate");
    expect(heardSlots(slots, "you should banana")).toEqual([0, 1]);
    expect(heardSlots(slots, "")).toEqual([]);
  });

  it("words said in the wrong order do not complete the sentence", () => {
    const slots = buildSlots(s, "intermediate");
    expect(heardSlots(slots, "clean your room keep should you")).not.toEqual([0, 1, 2, 3, 4]);
  });

  it("extra words and contractions heard differently still count", () => {
    const slots = buildSlots({ ...s, chunks: [{ text: "I'm", role: "S" }, { text: "happy", role: "C" }] }, "beginner");
    expect(heardSlots(slots, "um I am very happy")).toEqual([0, 1]);
  });

  it("blocks fall more slowly in the speaking stages", () => {
    expect(fallSeconds(5, "beginner", 0, "speak")).toBeGreaterThan(fallSeconds(5, "beginner", 0, "place"));
    expect(fallSeconds(5, "beginner", 0, "hint")).toBeGreaterThan(fallSeconds(5, "beginner", 0, "place"));
  });

  it("the hint stage shows only get and something of 'Can you get me something to drink?'", () => {
    const slots = buildSlots(drink, "advanced");
    expect(hintSlots(slots).map((i) => slots[i]?.answer)).toEqual(["get", "something"]);
  });
});
