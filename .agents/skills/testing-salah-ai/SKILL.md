---
name: testing-salah-ai
description: How to run and end-to-end test the Salah AI chat endpoint (POST /api/salah-ai) in this Next.js App Router repo, including a browser harness for visual evidence.
---

# Testing the Salah AI endpoint

## Run the app
```bash
npm install
npm run dev          # Next dev server on http://localhost:3000
```
`/` is a static informational page ("Prayer" heading + "Ask Salah AI through the POST
/api/salah-ai endpoint."). There is **no chat UI** in the app, so the endpoint must be driven
directly.

## Devin Secrets Needed
- `OPENAI_API_KEY` — optional. When unset, `app/api/salah-ai/route.ts` short-circuits to the offline
  keyword knowledge engine and returns `{ text, fallback: true }`. The OpenAI-backed branch
  (`client.responses.create`) cannot be exercised without this key; report it as untested rather
  than trying to obtain one.

## Getting visual evidence without a chat UI
`curl` is fine for fast assertions, but for a recording reviewers can watch, drop a temporary
harness page into `public/` (served same-origin, so `fetch('/api/salah-ai')` has no CORS problem):

- `public/test-harness.html` with a textarea for the raw JSON body, a "Send POST" button, and
  `<pre>` elements showing HTTP status + pretty-printed response.
- Open `http://localhost:3000/test-harness.html`, edit the body, click send, screenshot.
- **Delete the file when finished** (`rm public/test-harness.html`) — it is test scaffolding, not
  product code.

Caveat: `xdotool type` (computer-use `type`) silently drops Arabic/Bangla/RTL characters into the
textarea. Verify unicode payloads through a shell request (python `urllib`/`curl` with a JSON file)
instead of typing them in the browser.

## Behaviours worth asserting
- Keyword table lives in `lib/salah-ai.ts` (`KNOWLEDGE`): fajr, wudu, ramadan, qibla, dua, quran,
  zakat, witr, `jummah|jumuah|friday`. Matching is plain lowercase substring, so punctuation
  variants can miss — e.g. `jumu'ah` (with apostrophe) does NOT match and falls back to
  `FALLBACK_DEFAULT`. Test both spellings when touching this table.
- `SENSITIVE_KEYWORDS` (divorce, inheritance, medical, legal, …) append `SENSITIVE_NOTICE`.
- Only the LAST sanitized turn drives the offline answer; content is trimmed and truncated at
  `MAX_MESSAGE_LENGTH` (4000).
- 400s: `{}`, `{"messages":[]}`, non-user/assistant roles, non-string content, and missing fields
  all → `{"error":"Please enter a question."}`; unparseable body → `{"error":"Could not read the
  request body."}`.

## Gotcha: don't build while dev is running
Running `npm run build` while `next dev` is live overwrites `.next/` and the dev server then throws
`Error: Cannot find module './276.js'` on every page. If you see that, it is an artifact of your own
test run, not a product bug: `pkill -f "next dev" && rm -rf .next && npm run dev`. Run builds before
starting the dev server, or restart dev afterwards.

## Toolchain checks
`npm test`, `npm run coverage` (expects 100% over `lib/**` and `app/**`), `npm run typecheck`,
`npm run lint`, `npm run build`.
