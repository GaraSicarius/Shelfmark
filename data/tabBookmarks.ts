import { chunkText } from "@/lib/chunk";
import { CAPTURE_LIMIT, normalizeWhitespace } from "@/lib/captureText";
import { normalizeUrl } from "@/lib/url";
import { api, ApiError, type Bookmark } from "./api";
import { getCapture, getCollection, readLibrary, updateLibrary, type Capture } from "./tabLibrary";

interface Metadata {
  title?: string;
  note?: string | null;
  collectionId?: string | null;
  tags?: string[];
}

function duplicate(bookmark: Bookmark) {
  throw new ApiError(409, "duplicate", "Already saved.", { bookmark });
}

function tagsFor(tags: string[] = []) {
  const canonical = new Map(readLibrary().captures.flatMap(({ bookmark }) =>
    bookmark.tags.map((tag) => [tag.toLowerCase(), tag] as const)));
  const unique = new Map<string, string>();
  for (const raw of tags) {
    const tag = raw.trim().slice(0, 80);
    if (tag) unique.set(tag.toLowerCase(), canonical.get(tag.toLowerCase()) ?? tag);
  }
  return [...unique.values()].slice(0, 20);
}

function completeCapture(bookmark: Bookmark, text: string): Capture {
  const now = new Date().toISOString();
  return {
    bookmark: { ...bookmark, contentText: text, excerpt: text.slice(0, 240),
      status: "ready", error: null, capturedAt: now, updatedAt: now },
    passages: chunkText(text).map((chunk, ordinal) => ({ ...chunk, ordinal, id: crypto.randomUUID() })),
  };
}

async function captureUrl(bookmark: Bookmark): Promise<Capture> {
  try {
    const { text, title } = await api<{ text: string; title: string }>("/api/extract", {
      method: "POST", body: JSON.stringify({ url: bookmark.url }),
    });
    const usePageTitle = bookmark.title === bookmark.domain || bookmark.title === bookmark.url;
    return completeCapture({ ...bookmark, title: (usePageTitle && title) || bookmark.title }, text);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not capture this page.";
    return { bookmark: { ...bookmark, contentText: null, status: "failed", error: message }, passages: [] };
  }
}

export async function saveBookmark(input: Metadata & { url?: string; text?: string }) {
  const url = input.url?.trim();
  const normalized = url !== undefined ? normalizeUrl(url) : null;
  if (input.url !== undefined && !normalized) {
    throw new ApiError(400, "validation", "Enter a valid HTTP or HTTPS URL.");
  }
  const text = normalizeWhitespace(input.text ?? "").slice(0, CAPTURE_LIMIT);
  if (!normalized && (!text || !input.title?.trim())) {
    throw new ApiError(400, "validation", "Enter a title and some text.");
  }
  const checkDuplicate = () => {
    const existing = readLibrary().captures.find(({ bookmark }) => normalized
      ? bookmark.url && normalizeUrl(bookmark.url)?.url === normalized.url
      : bookmark.sourceType === "text" && bookmark.contentText === text);
    if (existing) duplicate(existing.bookmark);
  };
  checkDuplicate();
  if (readLibrary().captures.length >= 100) {
    throw new ApiError(400, "validation", "This tab has room for 100 bookmarks. Delete one before saving another.");
  }

  const now = new Date().toISOString();
  const bookmark: Bookmark = {
    id: crypto.randomUUID(), sourceType: normalized ? "url" : "text",
    url: url ?? null, domain: normalized?.domain ?? null,
    title: input.title?.trim().slice(0, 200) || normalized?.domain || "Untitled",
    note: input.note?.slice(0, 4000) ?? null, collection: getCollection(input.collectionId), tags: tagsFor(input.tags),
    status: "pending", error: null, attempts: 1, semanticIndexed: false,
    excerpt: null, capturedAt: null, createdAt: now, updatedAt: now,
  };
  const capture = normalized ? await captureUrl(bookmark) : completeCapture(bookmark, text);
  checkDuplicate();
  if (readLibrary().captures.length >= 100) {
    throw new ApiError(400, "validation", "This tab has room for 100 bookmarks. Delete one before saving another.");
  }
  capture.bookmark.collection = readLibrary().collections.find((c) => c.id === input.collectionId) ?? null;
  updateLibrary((current) => ({ ...current, captures: [capture, ...current.captures] }));
  return capture.bookmark;
}

export function editBookmark(id: string, input: Required<Metadata>) {
  const { bookmark } = getCapture(id);
  const updated = { ...bookmark, title: input.title.trim().slice(0, 200) || bookmark.title,
    note: input.note?.slice(0, 4000) ?? null, collection: getCollection(input.collectionId), tags: tagsFor(input.tags),
    updatedAt: new Date().toISOString() };
  updateLibrary((current) => ({ ...current, captures: current.captures.map((entry) =>
    entry.bookmark.id === id ? { ...entry, bookmark: updated } : entry) }));
  return updated;
}

export function deleteBookmark(id: string) {
  updateLibrary((current) => ({ ...current, captures: current.captures.filter((entry) => entry.bookmark.id !== id) }));
}

export async function retryBookmark(id: string, pasted?: string) {
  const original = getCapture(id);
  const bookmark = { ...original.bookmark, attempts: original.bookmark.attempts + 1 };
  const text = normalizeWhitespace(pasted ?? "").slice(0, CAPTURE_LIMIT);
  if ((pasted !== undefined || !bookmark.url) && !text) {
    throw new ApiError(400, "validation", "Paste the text to retry this bookmark.");
  }
  const capture = pasted !== undefined ? completeCapture(bookmark, text) : await captureUrl(bookmark);
  updateLibrary((current) => ({
    ...current,
    captures: current.captures.map((entry) => {
      if (entry.bookmark.id !== id || entry.passages !== original.passages) return entry;
      const { note, tags, collection, title } = entry.bookmark;
      return {
        ...capture,
        bookmark: { ...capture.bookmark, note, tags, collection,
          title: title === original.bookmark.title ? capture.bookmark.title : title },
      };
    }),
  }));
}
