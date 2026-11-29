import { readLibrary, updateLibrary, type Conversation } from "./tabLibrary";
import type { Citation } from "./api";
import type { Exchange } from "./libraryState";

export function setExchange(conversation: Conversation, exchange: Exchange) {
  updateLibrary((current) => {
    const active = current.conversations.find((item) => item.id === conversation.id) ?? conversation;
    const exchanges = active.exchanges.some((entry) => entry.id === exchange.id)
      ? active.exchanges.map((entry) => entry.id === exchange.id ? exchange : entry)
      : [...active.exchanges, exchange];
    return { ...current, conversations: [
      { ...active, exchanges: exchanges.slice(-50), updatedAt: new Date().toISOString() },
      ...current.conversations.filter((item) => item.id !== active.id).slice(0, 49),
    ] };
  });
}

export function resolveExchange(exchange: Exchange): Exchange {
  function resolve(citation: Citation): Citation {
    const capture = readLibrary().captures.find(({ bookmark }) => bookmark.id === citation.bookmarkId);
    const passage = capture?.passages.find((entry) => entry.id === citation.passageId);
    if (!capture || !passage) return { ...citation, deleted: true };
    const { bookmark } = capture;
    return { ...citation, title: bookmark.title, url: bookmark.url, domain: bookmark.domain,
      capturedAt: bookmark.capturedAt, quote: passage.text };
  }
  return {
    ...exchange,
    ...(exchange.answer && { answer: { ...exchange.answer, citations: exchange.answer.citations.map(resolve) } }),
    ...(exchange.unavailable && { unavailable: { ...exchange.unavailable, citations: exchange.unavailable.citations.map(resolve) } }),
  };
}
