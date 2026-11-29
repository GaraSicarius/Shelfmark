import { useMemo, useRef, useState } from "react";
import { insufficientAnswer } from "@/lib/insufficientAnswer";
import { api, ApiError, type Answer, type Citation } from "./api";
import { findBookmarks, rankPassages } from "./tabSearch";
import { useTabLibrary } from "./tabLibrary";
import { resolveExchange, setExchange } from "./tabConversations";
import { EMPTY_FILTERS, type Filters, type Mode } from "./libraryState";

export function useLibrarySearch(filters: Filters, setAnnounce: (message: string) => void) {
  const { captures, conversations } = useTabLibrary();
  const [mode, setMode] = useState<Mode>("find");
  const [query, setQuery] = useState("");
  const [findQuery, setFindQuery] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [askLoading, setAskLoading] = useState(false);
  const lastAsk = useRef("");
  const thread = conversations.find((entry) => entry.id === conversationId);
  const exchanges = thread?.exchanges.map(resolveExchange) ?? [];
  const results = useMemo(() => findBookmarks(findQuery, filters, captures), [findQuery, filters, captures]);
  const find = { state: findQuery ? "done" : "idle", q: findQuery, results };

  function doFind() {
    const q = query.trim();
    setFindQuery(q);
    if (!q) return;
    const count = findBookmarks(q, filters, captures).length;
    setAnnounce(count ? `${count} result${count === 1 ? "" : "s"} for ${q}.` : `No results for ${q}.`);
  }

  async function doAsk(question: string) {
    if (askLoading) return;
    const q = question.trim();
    if (!q) return;
    if (q.length > 2000) {
      setAnnounce("Questions must be 2,000 characters or fewer.");
      return;
    }
    lastAsk.current = q;
    const conversation = thread ?? {
      id: crypto.randomUUID(), title: q.slice(0, 80), collectionId: filters.collectionId,
      updatedAt: new Date().toISOString(), exchanges: [],
    };
    const previousQuestion = conversation.exchanges.at(-1)?.question;
    const exchange = { id: crypto.randomUUID(), question: q };
    setConversationId(conversation.id);
    setExchange(conversation, exchange);
    setAskLoading(true);
    setAnnounce("Generating answer…");

    const hits = rankPassages([q, previousQuestion].filter(Boolean).join(" "), {
      ...EMPTY_FILTERS, collectionId: filters.collectionId ?? conversation.collectionId,
    }, captures).slice(0, 6);
    const citations: Citation[] = hits.map(({ bookmark, passage }, i) => ({
      n: i + 1, passageId: passage.id, bookmarkId: bookmark.id,
    }));
    try {
      if (hits.length === 0) {
        setExchange(conversation, { ...exchange, answer: insufficientAnswer(false, 0, "No saved passages matched your question.") });
      } else {
        const { answer } = await api<{ answer: Omit<Answer, "citations" | "retrieval"> }>("/api/ask", {
          method: "POST",
          body: JSON.stringify({
            question: q, previousQuestion,
            passages: hits.map(({ bookmark, passage }) => ({
              title: bookmark.title.slice(0, 200), text: passage.text,
              domain: bookmark.domain?.slice(0, 255),
              saved: bookmark.capturedAt?.slice(0, 10),
            })),
          }),
        });
        setExchange(conversation, { ...exchange, answer: {
          ...answer, citations, retrieval: { semantic: false, passages: hits.length },
        } });
      }
      setAnnounce("Answer ready.");
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "The request failed. Try again.";
      setExchange(conversation, { ...exchange, unavailable: { message, citations } });
      setAnnounce("The question could not be answered.");
    } finally {
      setAskLoading(false);
    }
  }

  function submitSearch() {
    if (mode === "find") doFind();
    else if (!askLoading && query.trim().length <= 2000) {
      void doAsk(query);
      setQuery("");
    }
  }

  function openConversation(id: string) {
    setMode("ask");
    setConversationId(id);
  }

  function newQuestion() {
    setMode("ask");
    setQuery("");
    setConversationId(null);
  }

  return { mode, setMode, query, setQuery, find, exchanges, askLoading, lastAsk,
    doAsk, submitSearch, openConversation, newQuestion };
}
