import { useTabLibrary } from "./tabLibrary";
import { matchesFilters } from "./tabSearch";
import { retryBookmark as retry } from "./tabBookmarks";
import type { Filters } from "./libraryState";

export function useLibrary(filters: Filters, setAnnounce: (message: string) => void) {
  const library = useTabLibrary();
  const collections = [...library.collections].sort((a, b) => a.name.localeCompare(b.name)).map((collection) => ({
    ...collection,
    count: library.captures.filter(({ bookmark }) => bookmark.collection?.id === collection.id).length,
  }));
  const counts = new Map<string, number>();
  for (const { bookmark } of library.captures) {
    for (const tag of bookmark.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const tags = [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([name, count]) => ({ name, count }));
  const visibleBookmarks = library.captures.filter((entry) => matchesFilters(entry, filters)).map(({ bookmark }) => bookmark);
  const failedCount = library.captures.filter(({ bookmark }) => bookmark.status === "failed").length;

  async function retryBookmark(id: string, text?: string) {
    await retry(id, text);
    setAnnounce("Retry finished.");
  }

  return { collections, tags, conversations: library.conversations,
    empty: library.captures.length === 0, visibleBookmarks, failedCount, retryBookmark };
}
