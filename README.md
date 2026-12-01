# Shelfmark

A small reading workspace for the pages you want to come back to.

Save a public webpage or paste some text, organize it into collections, and find what you need. You can also ask questions about your saved content and open the passages behind an answer.

**[Open Shelfmark](https://shelfmark-omega.vercel.app/)** — no account or installation needed.

> Your library is temporary. It belongs to the current tab and clears when you refresh or close the page.

## What you can do

- **Save a page or text.** Add a public webpage or paste content directly.
- **Organize your reading.** Use collections and tags to keep related items together.
- **Find something again.** Search by keyword and filter by collection, tag, or saved date.
- **Ask a question.** Get answers based on matching passages from your library, with citations you can open.
- **Pick up a conversation.** Open a recent question or start a new one.

## Try it

1. Open [shelfmark-omega.vercel.app](https://shelfmark-omega.vercel.app/).
2. Select **Save** and add a public URL or paste some text.
3. Use **Find** to search your library, or switch to **Ask** to ask about what you saved.

Each browser tab has its own library. You can keep separate reading sessions open, but refreshing or closing a tab clears its content. Keep the original link or a copy of anything you need long term.

## How your data is handled

Bookmarks, collections, tags, and conversations stay in the current tab’s page memory. Opening another tab starts an empty library.

Saving a URL sends it to Shelfmark’s server to extract readable content. Pasted text, edits, deletion, and keyword search run in your browser.

When you use **Ask**, Shelfmark sends your question and up to six matching passages to the configured AI provider. It may also send the previous question in the conversation, along with source titles, domains, and capture dates. Your library and conversation history stay in the tab.

## FAQ

### Do I need to install anything or make an account?

No. Open the [website](https://shelfmark-omega.vercel.app/) in your browser.

### Can other visitors see my bookmarks?

No. Each visitor’s tab has a separate temporary library.

### Will my bookmarks still be there tomorrow?

Only if you keep the same page open. Refreshing or closing it clears the library.

### Can I save any webpage?

Shelfmark works with public webpages that allow their content to be extracted. If a page requires a login or blocks extraction, you can paste its text instead.

### What if Ask cannot answer my question?

Try saving content that covers the topic or asking a more specific question. AI generation may also be unavailable if the shared daily limit has been reached.

## For developers

To run Shelfmark locally, use Node.js 22.18 or newer:

```sh
git clone https://github.com/GaraSicarius/Shelfmark.git
cd Shelfmark
npm ci
npm run dev
```

Open `http://127.0.0.1:3000`. Saving and Find work without environment variables. AI generation requires a model provider and Upstash credentials; see [.env.example](.env.example).

Run the project checks with:

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

For more technical detail, see the [architecture](docs/ARCHITECTURE.md), [API](docs/API.md), and [evaluation](docs/EVALUATION.md) documents.
