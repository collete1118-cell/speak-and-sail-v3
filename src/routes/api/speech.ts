import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const input = z.object({ text: z.string().trim().min(1).max(300), deckKey: z.string().trim().max(80).default("") });

export const Route = createFileRoute("/api/speech")({
  server: { handlers: {
    POST: async ({ request }) => {
      const origin = request.headers.get("origin");
      if ((origin && origin !== new URL(request.url).origin) || request.headers.get("sec-fetch-site") === "cross-site") {
        return Response.json({ ok: false, error: "이 게임에서만 문장을 읽을 수 있어요." }, { status: 403 });
      }
      try {
        const parsed = input.safeParse(await request.json());
        if (!parsed.success) return Response.json({ ok: false, error: "읽을 문장을 확인해 주세요." }, { status: 400 });
        const { sentenceSpeech } = await import("@/lib/speech.server");
        return Response.json(await sentenceSpeech(parsed.data.text, parsed.data.deckKey), { headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        console.error("Sentence audio request failed", error);
        return Response.json({ ok: false, error: "AI 음성을 불러오지 못했어요. 기계음으로 대체하지 않습니다." }, { status: 500 });
      }
    },
  } },
});