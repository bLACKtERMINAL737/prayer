# prayer

Salah AI — a gentle Islamic study companion for a prayer-time app, built on Next.js.

## Getting started

Requires Node 22 or newer.

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000 and ask a question.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | No | Enables the conversational model. Without it the API answers from the built-in offline knowledge engine. |
| `OPENAI_MODEL` | No | Model name passed to the OpenAI Responses API. Defaults to `gpt-4o-mini`. |

## API

`POST /api/salah`

```json
{ "messages": [{ "role": "user", "content": "How many rak'ahs is Maghrib?" }] }
```

Responds with `{ "text": "..." }`, plus `"offline": true` when the answer came from the
offline knowledge engine. Only `user` and `assistant` roles are accepted, so callers
cannot override the system instructions. Conversations are capped at the most recent
20 turns, 4000 characters per message and 24000 characters in total.

## Checks

```bash
npm run typecheck
npm run build
```
