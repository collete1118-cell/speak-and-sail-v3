<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Game rules live as pure functions in `src/lib/game/engine.ts` (tested in `src/test/game-engine.test.ts`); `src/components/game/Game.tsx` only renders and animates. Why: rules stay testable without a browser.
- A sentence is a flat list of chunks with a grammar role (`src/lib/game/types.ts`); every sentence source (built-in samples, the teacher's document) must produce that shape. Why: all levels derive their slots from it.
- Falling word blocks are moved by one requestAnimationFrame loop writing each block's `transform` through refs, not React state; the sentence frame (slots) sits at the bottom of the well on top of the pile. Why: avoids re-rendering the board every frame on phones, and the teacher asked for blocks falling onto fixed places.
- Doc sentences are cached per doc line in the `doc_lines` table (`src/lib/sentences.server.ts`): a line is analysed by AI once, and lines that are not usable sentences are stored with a null sentence. Why: the doc grows by appending, and re-analysing it on every visit is slow and costly.
- `syncSentences` takes no input and writes only rows derived from the doc. Why: it is callable without sign-in, so a visitor must not be able to choose what gets stored or analysed.
- `doc_lines` has no visitor access (no policies, no anon/authenticated grants); server code reads and writes it with the admin client and returns only analysed sentences. Why: the rows are students' own writing.
