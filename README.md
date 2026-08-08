# prayer

Prayer-time app with **Salah AI**, an Islamic study companion exposed as a Next.js App Router API route.

## Getting started

```bash
npm install
npm run dev
```

## Salah AI endpoint

`POST /api/salah-ai`

```json
{ "messages": [{ "role": "user", "content": "When does Fajr end?" }] }
```

Only `user` and `assistant` turns are accepted; each is trimmed and capped at 4000 characters.

| Environment variable | Purpose                                              |
| -------------------- | ---------------------------------------------------- |
| `OPENAI_API_KEY`     | Enables live model answers. Optional.                |
| `OPENAI_MODEL`       | Overrides the default `gpt-4o-mini` model. Optional. |

When `OPENAI_API_KEY` is missing, or the model call fails, the route answers from the offline
keyword-based knowledge engine in `lib/salah-ai.ts` and sets `"fallback": true` in the response.

## Scripts

| Command             | Description                    |
| ------------------- | ------------------------------ |
| `npm test`          | Run the Vitest unit tests      |
| `npm run coverage`  | Run the tests with coverage    |
| `npm run typecheck` | `tsc --noEmit`                 |
| `npm run lint`      | ESLint                         |
| `npm run build`     | Production build               |
