---
name: testing-salah-ai
description: How to run and end-to-end test the Salah AI Next.js chat app locally, including the offline knowledge path and browser input quirks.
---

# Testing the Salah AI app

## Running it
- Requires Node 22 (system Node may be 20; the openai SDK declares `engines: node>=22`).
  `export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh"` (nvm 22 is aliased default).
- `npm install`, then `npx next dev -p 3111`. Checks: `npm run typecheck`, `npm run build`.
- Check for an already-running server before starting a new one: `ss -ltnp | grep 3111`.

## Offline vs online mode
- Without `OPENAI_API_KEY` (and also when the upstream OpenAI call fails), `POST /api/salah`
  returns `200 {text, offline: true}` from `app/api/salah/knowledge.ts`. This is the default
  path in a sandbox — do not try to obtain a key to test the UI.
- `answerOffline()` matches lowercase substrings from a fixed keyword list. Matching is
  literal, so punctuation inside a word (e.g. `rak'ah` vs `rakah`) can silently fall through
  to the generic default answer. When testing keyword topics, always try both the
  apostrophe and non-apostrophe spellings — a "generic default" reply may be a matching bug
  rather than correct fallback behaviour.

## UI path
- `app/page.tsx`: input has `aria-label="Your question"`, submit button is `Ask`, becomes
  `Thinking…` and `disabled` while pending. `draft.trim().length === 0` keeps it disabled,
  so whitespace-only input cannot be submitted, and Enter inside the form submits.

## Browser input gotchas (computer-use)
- `type` cannot emit emoji or Arabic; xdotool Arabic keysyms are unavailable too. Workaround:
  write the text into a local HTML file, open `file:///tmp/x.html` in a new tab, Ctrl+A /
  Ctrl+C, close the tab, then Ctrl+V into the field. Same trick for >4000-char payloads.
- The offline response returns in ~5 ms, so the `Thinking…` state is not visually
  observable. To capture it, temporarily insert `await new Promise(r => setTimeout(r, 3000))`
  before the `apiKey` lookup in `app/api/salah/route.ts` (dev server hot-reloads), screenshot,
  then revert and confirm `git status` is clean.

## API abuse cases worth curling
`{"messages":"nope"}` -> 400 "Please enter a question."; a `system`-role-only array -> 400
(client cannot inject a system prompt); non-JSON body -> 400 "Could not read the request
body."; 100 x 4000-char messages -> 200 and capped.

## Devin Secrets Needed
None. `OPENAI_API_KEY` is optional and the offline branch is the intended local test path.
