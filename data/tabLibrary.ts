import { useSyncExternalStore } from "react";
import { ApiError, type Bookmark, type Collection, type ConversationSummary, type Passage } from "./api";
import type { Exchange } from "./libraryState";

export interface Capture {
  bookmark: Bookmark & { contentText: string | null };
  passages: Passage[];
}

export interface Conversation extends ConversationSummary {
  exchanges: Exchange[];
}

interface Library {
  captures: Capture[];
  collections: Collection[];
  conversations: Conversation[];
}

const EMPTY: Library = { captures: [], collections: [], conversations: [] };
let library = EMPTY;
const listeners = new Set<() => void>();

// A history-cache restore can resume the previous document and its JS heap.
if (typeof window !== "undefined") {
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) window.location.reload();
  });
}

export function readLibrary(): Library {
  return library;
}

export function updateLibrary(update: (current: Library) => Library) {
  library = update(library);
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function useTabLibrary() {
  return useSyncExternalStore(subscribe, readLibrary, () => EMPTY);
}

export function getCapture(id: string): Capture {
  const capture = readLibrary().captures.find((entry) => entry.bookmark.id === id);
  if (!capture) throw new ApiError(404, "not_found", "This bookmark is no longer in this tab.");
  return capture;
}

export function getCollection(id?: string | null) {
  if (!id) return null;
  const collection = readLibrary().collections.find((entry) => entry.id === id);
  if (!collection) throw new ApiError(404, "not_found", "This collection is no longer in this tab.");
  return { id: collection.id, name: collection.name };
}

export function saveCollection(name: string, id: string = crypto.randomUUID()) {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 200) {
    throw new ApiError(400, "validation", "Enter a collection name between 1 and 200 characters.");
  }
  if (readLibrary().collections.some((c) => c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new ApiError(409, "duplicate", "A collection with this name already exists.");
  }
  if (readLibrary().collections.length >= 100 && !readLibrary().collections.some((c) => c.id === id)) {
    throw new ApiError(400, "validation", "This tab has room for 100 collections.");
  }
  const collection = { id, name: trimmed, count: 0 };
  updateLibrary((current) => ({
    ...current,
    collections: [...current.collections.filter((c) => c.id !== id), collection],
    captures: current.captures.map((entry) => entry.bookmark.collection?.id === id
      ? { ...entry, bookmark: { ...entry.bookmark, collection } }
      : entry),
  }));
}

export function deleteCollection(id: string) {
  updateLibrary((current) => ({
    ...current,
    collections: current.collections.filter((c) => c.id !== id),
    captures: current.captures.map((entry) => entry.bookmark.collection?.id === id
      ? { ...entry, bookmark: { ...entry.bookmark, collection: null } }
      : entry),
    conversations: current.conversations.map((entry) => entry.collectionId === id
      ? { ...entry, collectionId: null }
      : entry),
  }));
}
