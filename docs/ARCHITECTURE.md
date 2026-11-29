# Architecture

Shelfmark is a public Next.js app with an independent in-memory library in every loaded browser document.

| Responsibility | Location |
| --- | --- |
| Library screen | `ui/pages/HomePage.tsx`, mounted by `app/page.tsx` |
| Shared UI | `components/` |
| Tab state and collections | `data/tabLibrary.ts` |
| Bookmark save, edit, delete and retry | `data/tabBookmarks.ts` |
| Keyword filtering and ranking | `data/tabSearch.ts` |
| Ask and locally resolved citations | `data/useLibrarySearch.ts` and `data/tabConversations.ts` |
| Stateless URL extraction | `app/api/extract/route.ts` |
| Stateless model generation | `app/api/ask/route.ts` and `lib/groundedAnswer.ts` |
| Shared AI limit | `lib/publicAiQuota.ts` |

## Capture and search

Pasted text is normalized and split into passages in the browser. Public URL captures use the existing safe-fetch and readability pipeline on the server and return the extracted text and title. The browser chunks the result with offsets so a citation can highlight the exact passage. Failed captures support retry and the pasted-text fallback.

Find ranks overlapping keywords in local titles and passages and applies the selected collection, tags, dates, and status filters. Each result represents a bookmark's highest-ranking passage. There are no embedding calls in the public app.

## Ask

The browser searches the selected collection, builds a shortlist from the current question and its previous question when available, and sends only the bounded evidence required for generation. Bookmark IDs, URLs and conversation IDs stay in the browser. The server validates citation numbers against the submitted list and returns structured answer text. The browser maps these numbers to its own references and resolves them on display. Deleted captures have unavailable citations.

## Storage and limits

The browser document owns the data, with no cross-tab channel or persistence. Refresh and fresh tabs start empty. A detected history-cache restore reloads the page. The app retains up to 100 bookmarks, 100 collections, and the latest 50 conversations with up to 50 exchanges each during the page's lifetime.

The only shared write made by public route code is the expiring Redis quota counter. It is atomic across server instances and contains no visitor content or identifier. The app does not invoke SQL migrations or open the legacy database. Legacy SQL and database modules remain available for existing data and regression tests.
