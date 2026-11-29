import type { Capture } from "./tabLibrary";
import type { Filters } from "./libraryState";

const STOP_WORDS = new Set("a an and are about be can could do does for from how i in is it me my of on or say tell that the their these this to was were what when where which who with would you your".split(" "));

function terms(text: string) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .map((word) => word.length > 4 ? word.replace(/s$/, "") : word)
    .filter((word) => !STOP_WORDS.has(word));
}

export function matchesFilters({ bookmark }: Capture, filters: Filters) {
  const day = bookmark.createdAt.slice(0, 10);
  return (filters.view !== "failed" || bookmark.status === "failed")
    && (!filters.collectionId || bookmark.collection?.id === filters.collectionId)
    && filters.tags.every((tag) => bookmark.tags.includes(tag))
    && (!filters.from || day >= filters.from)
    && (!filters.to || day <= filters.to);
}

export function rankPassages(query: string, filters: Filters, captures: Capture[]) {
  const queryTerms = [...new Set(terms(query.slice(0, 4000)))];
  if (queryTerms.length === 0) return [];
  return captures.flatMap(({ bookmark, passages }) => {
    if (!matchesFilters({ bookmark, passages }, filters)) return [];
    const title = new Set(terms(bookmark.title));
    return passages.map((passage) => {
      const words = new Set(terms(passage.text));
      const score = queryTerms.reduce((total, term) =>
        total + (words.has(term) ? 2 : 0) + (title.has(term) ? 1 : 0), 0);
      return { bookmark, passage, score };
    }).filter((hit) => hit.score > 0);
  }).sort((a, b) => b.score - a.score);
}

export function findBookmarks(query: string, filters: Filters, captures: Capture[]) {
  const seen = new Set<string>();
  return rankPassages(query, filters, captures).flatMap(({ bookmark, passage, score }) => {
    if (seen.has(bookmark.id)) return [];
    seen.add(bookmark.id);
    return [{ bookmark, score, excerpt: passage.text.slice(0, 240),
      passageId: passage.id, matched: "keyword" as const }];
  });
}
