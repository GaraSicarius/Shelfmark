# Shelfmark

A small reading workspace for the pages you want to come back to.

Save a public webpage or paste some text, organize it into collections, and find what you need. You can also ask questions about your saved content and follow citations back to the passages behind an answer.

Open it and start saving. No account needed.

> **Your library is temporary.** Everything belongs to the current tab. Refreshing or closing the page clears its bookmarks, collections, tags, and conversations.

## Contents

- [What you can do](#what-you-can-do)
- [Run locally](#run-locally)
- [Enable AI answers](#enable-ai-answers)
- [Deploy on Vercel](#deploy-on-vercel)
- [How your data is handled](#how-your-data-is-handled)
- [Development](#development)
- [FAQ](#faq)

## What you can do

- **Save pages or text.** Capture readable content from a public URL or paste something directly.
- **Keep things together.** Group bookmarks into collections and add tags.
- **Find a passage.** Search by keyword and narrow results by collection, tag, or saved date.
- **Choose a date range.** Use the sidebar calendar to select one day or a range.
- **Ask about your reading.** Get answers based on matching saved passages, with citations you can open.
- **Continue a conversation.** Revisit questions from the sidebar or start a fresh one with **New question**.

Each tab has its own library, so you can keep separate reading sessions open at the same time.

## Run locally

You'll need Node.js 22.18 or newer.

```sh
git clone https://github.com/GaraSicarius/Shelfmark.git
cd Shelfmark
npm ci
npm run dev
```

Open [localhost:3000](http://127.0.0.1:3000).

You can save content and use Find right away. To generate AI answers, configure a model provider and the shared request counter below.

## Enable AI answers

Create a `.env.local` file in the repository root using `.env.example` as a guide.

```dotenv
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_key
UPSTASH_REDIS_REST_URL=your_upstash_rest_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_rest_token

# Optional
SHELFMARK_AI_DAILY_LIMIT=30
```

Keep these credentials on the server. Environment variable names must use the names shown here, without a `NEXT_PUBLIC_` prefix.

| Variable | Purpose |
| --- | --- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Enables Gemini generation. |
| `AI_GATEWAY_API_KEY` | An alternative provider credential for Vercel AI Gateway. |
| `AI_MODEL` | Overrides the model used for answers. |
| `UPSTASH_REDIS_REST_URL` | Upstash REST endpoint for the shared request counter. |
| `UPSTASH_REDIS_REST_TOKEN` | Write-capable credential for that counter. |
| `SHELFMARK_AI_DAILY_LIMIT` | Daily model call limit, from 1 to 200. Defaults to 30. |

The current model defaults are `gemini-3.5-flash-lite` for Gemini and `openai/gpt-5.4-mini` for AI Gateway. Gateway OIDC authentication is also supported where configured.

### Request limits

The default allowance is **30 model calls per UTC day**, shared by deployments using the same Redis database. Reserved calls count even if the model provider returns an error.

Each request sends up to six matching passages, capped at 1,000 characters each. Answers have a 1,200-token output limit and a 20-second deadline.

Generation requires working quota credentials. If the counter is unavailable, Shelfmark blocks the model request. Ask can still show matching passages when generation is unavailable, and reports insufficient evidence when it finds none.

## Deploy on Vercel

1. Import this repository into Vercel.
2. Select **Import single project** for the Next.js application.
3. Keep the root directory set to `./` and the framework preset set to **Next.js**.
4. Add the server environment variables above if you want AI answers.
5. Deploy.

The public library works without a database connection. Upstash is used for the shared AI request counter.

Environment variable changes apply to the next deployment. Preview and Production deployments share the daily allowance if they use the same Redis credentials.

## How your data is handled

Bookmarks, collections, tags, and conversations live in the current page's memory.

- Opening or duplicating a tab starts a separate, empty library.
- Switching between open tabs keeps their active libraries available.
- Refreshing or closing a page clears its library.
- Restoring a closed tab reopens the URL without a saved library to load.

Shelfmark also reloads pages restored through the browser's back/forward cache. Browser and operating-system memory cleanup happens on their own schedules, so closing a tab does not guarantee immediate memory erasure.

### What leaves your browser?

Pasted saves, edits, deletion, and keyword searches run locally.

Saving a URL sends that URL to the server so it can extract the page's readable content.

Ask sends your question, the previous question in the thread when relevant, and up to six matching passages. Those passages can include source titles, domains, and capture dates. The configured model provider receives this material to generate an answer.

Shelfmark keeps the library and conversation history in the tab. The shared Redis counter stores the date and request count.

## Development

### Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

For the browser checks, install Chromium once:

```sh
npx playwright install chromium
```

Start the development server, then run this in another terminal:

```sh
node scripts/e2e-flows.mjs http://127.0.0.1:3000
```

The browser checks cover separate tab libraries, citations, editing, deletion, and conversation history using a stubbed model response. Live model generation and Upstash credentials need a separate check with your deployment configuration.

### Project structure

```text
app/          Next.js routes, API endpoints, and styles
ui/pages/     Application screens
components/   Shared interface components
data/         Browser library state, saving, search, and history
lib/          Extraction, AI, validation, and shared processing
tests/        Automated tests
scripts/      Browser checks and maintenance scripts
docs/         Architecture, API, and evaluation notes
```

Before adding a file, look for an existing place for it. Keep each authored file focused on one job and under 300 lines.

Older database modules and migrations remain available for maintaining existing data and running regression tests. The public interface uses the temporary browser library.

More details are available in the [architecture](docs/ARCHITECTURE.md), [API](docs/API.md), and [evaluation](docs/EVALUATION.md) documents.

## FAQ

### Do I need an account?

You can open Shelfmark and start saving immediately.

### Can another visitor see my bookmarks?

Each tab has its own library. Other visitors and other tabs have separate libraries.

### Will my bookmarks be there tomorrow?

The library lasts for the current page session. Refreshing or closing the page clears it. Keep an original copy of anything you want to save long term.

### Can I use it without an AI key?

Yes. Saving, organizing, editing, and keyword Find work without a model key. Generating AI answers requires a configured provider and Upstash quota credentials.

### Why does Ask say there isn't enough evidence?

Ask looks for relevant passages in your saved content. Try saving a page that covers the topic or asking a more specific question.

### Do tags and dates also filter Ask?

Tags and saved dates filter Find. Ask uses the selected collection, or the whole library when no collection is selected.

### Why has AI generation stopped?

The shared daily allowance may have been reached, or the model provider or quota service may be unavailable. Check the message in the app and your deployment configuration.

### Can I save any URL?

Shelfmark extracts readable content from public webpages. Pages that require login, block automated requests, or rely heavily on client-side rendering may fail to capture. You can paste the text instead.
