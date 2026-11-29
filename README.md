# Shelfmark

Save a public webpage or pasted text, find it again, and ask questions about the passages you saved. Shelfmark opens directly without an account.

## What stays in this tab

Each tab starts empty and keeps its bookmarks, collections, tags, and conversations in page memory. Opening another tab, duplicating the tab, refreshing, or closing it gives you a fresh library. Switching between open tabs keeps each active library intact.

**Restore closed tab** can reopen the URL. Shelfmark has no saved library for the browser to reload. A browser may also resume a live page from its back/forward cache, so Shelfmark forces a fresh load when it receives a cached-page restore event. Browsers control tab restoration and memory reclamation. Closing a tab does not guarantee immediate erasure of browser or operating-system memory. [MDN on page restore events](https://developer.mozilla.org/en-US/docs/Web/API/Window/pageshow_event)

Pasted saves, edits, deletes, and keyword Find run locally. Saving a URL sends the URL to Shelfmark for extraction. Ask sends the question, the previous question in that thread when applicable, and up to six matching passages with source titles, domains, and capture dates. The configured model provider receives that material. Shelfmark keeps the answer and source links in the tab and does not save visitor content on the server.

## Run locally

Use Node.js 22.18 or newer.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. Save and Find work with no environment variables. Ask can show matching passages when generation is unavailable and reports insufficient evidence when it finds none.

## Vercel environment variables

The public deployment requires no database connection or access gateway. In **Project Settings → Environment Variables**, add the following only if you want to enable AI generation. Use server-side values without the `NEXT_PUBLIC_` prefix. Environment changes apply to the next deployment. [Vercel environment variables](https://vercel.com/docs/environment-variables)

| Variable | Value |
| --- | --- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini API key. Use this or an AI Gateway key. |
| `AI_GATEWAY_API_KEY` | Optional alternative to Gemini. Gateway OIDC is also supported where configured. |
| `AI_MODEL` | Optional. Defaults to `gemini-3.5-flash-lite` with Gemini or `openai/gpt-5.4-mini` with AI Gateway. |
| `UPSTASH_REDIS_REST_URL` | REST endpoint of an Upstash Redis database used for the shared AI counter. |
| `UPSTASH_REDIS_REST_TOKEN` | Write-capable REST token for that database. |
| `SHELFMARK_AI_DAILY_LIMIT` | Optional whole number from 1 to 200. Defaults to 30 model calls per UTC day across instances sharing the same Redis database. |

AI stays disabled without quota credentials, and quota service failures block model calls. Redis stores only the date and count. The counter resets at midnight UTC and every reserved call counts, including provider failures. Each call allows up to six 1,000-character passages and 1,200 output tokens, with a 20-second deadline and no automatic model retries. Set a provider-side spending limit where available for a separate billing safeguard. [Upstash REST credentials](https://upstash.com/docs/redis/features/restapi)

Use the same values in `.env.local` for local AI testing. Leave the paid configuration off Preview unless you want those builds to run it too. Previews using the same Redis database share its daily budget.

## Existing data

The public app has no database-backed library routes. Existing database files, rows, and migrations stay intact and are excluded from the public UI. Keep the database or its backup separately. There is no public data migration. The existing migration command and database tests are retained for legacy data maintenance.

## Verify before publishing

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
```

With `npm run dev` running in another terminal:

```sh
node scripts/e2e-flows.mjs http://127.0.0.1:3000
```

The browser check uses two tabs and a stubbed model reply to verify isolation, citations, edits, deletion and conversation history. To check live AI after configuring a model and quota service, open two tabs and save different passages. Run Find and Ask in each, open a citation, and verify that a third tab starts empty.

After reviewing, configure the desired environments in Vercel and publish the reviewed code when ready. If the existing project has deployment protection enabled on the production domain, adjust that setting only when you intend to make the new version public. Keep any older deployment with database-backed library routes private.

## Where to work

- `ui/pages/` contains screens and `app/` contains the Next.js route entry points and styles.
- `components/` contains shared UI.
- `data/tab*.ts` contains the browser library, saving, search, and history.
- `lib/` contains shared processing, extraction, AI, and request validation.

Before adding a file, check for an existing home. Give each authored file one job and keep it under 300 lines. Dependency lockfiles are generated by npm.

See [architecture](docs/ARCHITECTURE.md), [public API](docs/API.md), and [evaluation](docs/EVALUATION.md).
