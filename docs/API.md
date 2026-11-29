# Public API

The public app only exposes the following data endpoints. Both accept JSON POST requests and return private, non-cacheable responses. Browser requests with a foreign Origin are rejected. Bookmark, collection, tag, search, and conversation operations run in the tab.

| Endpoint | Request | Response |
| --- | --- | --- |
| `POST /api/extract` | `{ url }`, max 2,048 characters | `{ text, title }` from a public HTTP or HTTPS source. The browser creates and stores the bookmark. |
| `POST /api/ask` | `{ question, previousQuestion?, passages: [{ text, title, domain?, saved? }] }` | `{ answer }` with segments, conflicts, gaps, and follow-ups. Citation numbers refer to submitted passages starting at 1. |

Extraction rejects addresses and redirect destinations that cannot safely be fetched, caps the response, and returns 422 when the capture fails. The tab can keep the failed bookmark and accept pasted text as a fallback.

Ask accepts 1–6 passages of at most 1,000 characters each. Each question is at most 2,000 characters. A daily shared quota is reserved before model generation. An exhausted quota returns 429. A disabled or unavailable provider or quota service returns 503. The tab can still show matching passages. When there are no matches, the tab displays an insufficient-evidence answer locally without contacting the server.

Errors use `{ error, message?, details? }`. Invalid requests are rejected with 400, oversized bodies with 413, and disallowed request origins or content types with 403. See the [README](../README.md) for the quota and environment variables.
