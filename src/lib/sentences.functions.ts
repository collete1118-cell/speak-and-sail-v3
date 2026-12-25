import { createServerFn } from "@tanstack/react-start";

import { SAMPLE_SENTENCES } from "./game/sample-sentences";
import type { SentenceSet } from "./game/types";
import { loadSentences, syncDocSentences } from "./sentences.server";

/** Sentences for the game: from the teacher's doc when there are enough, otherwise the samples. */
export const getSentenceSet = createServerFn({ method: "GET" }).handler(
  async (): Promise<SentenceSet> => {
    try {
      const sentences = await loadSentences();
      if (sentences.length >= 3) return { source: "doc", sentences };
    } catch (error) {
      console.error(error);
    }
    return { source: "sample", sentences: SAMPLE_SENTENCES };
  },
);

/** Checks the doc for new lines. Takes no input: a visitor can only trigger the check. */
export const syncSentences = createServerFn({ method: "POST" }).handler(async () => {
  try {
    return { ok: true as const, ...(await syncDocSentences()) };
  } catch (error) {
    console.error(error);
    return { ok: false as const, added: 0, remaining: 0 };
  }
});
