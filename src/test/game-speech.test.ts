import { afterEach, describe, expect, it, vi } from "vitest";
import { say, STAGE_VOICE } from "@/lib/game/speech";

function voice(name: string, lang = "en-US"): SpeechSynthesisVoice {
  return { name, lang, voiceURI: name, localService: true, default: false };
}

function mockSpeech(voices: SpeechSynthesisVoice[]) {
  const speak = vi.fn((utterance: SpeechSynthesisUtterance) => utterance.onend?.({} as SpeechSynthesisEvent));
  vi.stubGlobal("SpeechSynthesisUtterance", class {
    constructor(public text: string) {}
    onend: (() => void) | null = null;
  });
  vi.stubGlobal("speechSynthesis", { getVoices: () => voices, speak, speaking: false, pending: false });
  return speak;
}

afterEach(() => vi.unstubAllGlobals());

describe("natural female sentence voices", () => {
  it("uses female profiles in every stage and keeps pitch within 0.95–1.05", async () => {
    const speak = mockSpeech([voice("Samantha"), voice("Google UK English Female", "en-GB")]);
    expect(STAGE_VOICE).toEqual({ place: "us-female", speak: "us-female", hint: "uk" });
    for (const stage of ["place", "speak", "hint"] as const) {
      await say("Can you help me?", { stage, delayMs: 0 });
    }
    expect(speak.mock.calls.map(([u]) => u.voice?.name)).toEqual([
      "Samantha", "Samantha", "Google UK English Female",
    ]);
    for (const [utterance] of speak.mock.calls) {
      expect(utterance.pitch).toBeGreaterThanOrEqual(0.95);
      expect(utterance.pitch).toBeLessThanOrEqual(1.05);
    }
  });

  it.each(["Ava", "Zoe", "Google US English", "Samantha"])("accepts %s", async (name) => {
    const speak = mockSpeech([voice(name)]);
    await say("Hello", { delayMs: 0 });
    expect(speak.mock.calls[0]?.[0].voice?.name).toBe(name);
  });

  it.each(["Fred", "Ralph", "Albert", "Zarvox", "Bubbles", "Daniel", "Google UK English Male", "Unknown Neural"])(
    "never uses %s or the browser default", async (name) => {
      const speak = mockSpeech([voice(name), voice(name, "en-GB")]);
      await say("Hello", { stage: "hint", delayMs: 0 });
      expect(speak).not.toHaveBeenCalled();
    },
  );

  it("falls back across accents only to a verified female voice", async () => {
    const speak = mockSpeech([voice("Fred"), voice("Daniel", "en-GB"), voice("Ava")]);
    await say("Hello", { stage: "hint", delayMs: 0 });
    expect(speak.mock.calls[0]?.[0].voice?.name).toBe("Ava");
  });

  it("on iOS uses the system voice with en-US instead of picking one", async () => {
    const original = navigator.userAgent;
    Object.defineProperty(window.navigator, "userAgent", {
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
      configurable: true,
    });
    try {
      const speak = mockSpeech([voice("Fred")]);
      await say("Can you help me?", { stage: "speak", delayMs: 0 });
      expect(speak).toHaveBeenCalledTimes(1);
      const utterance = speak.mock.calls[0]?.[0];
      expect(utterance?.voice).toBeUndefined();
      expect(utterance?.lang).toBe("en-US");
    } finally {
      Object.defineProperty(window.navigator, "userAgent", {
        value: original,
        configurable: true,
      });
    }
  });
});