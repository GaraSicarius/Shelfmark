import { aiConfigured } from "@/lib/ai";
import { generateGroundedAnswer } from "@/lib/groundedAnswer";
import { insufficientAnswer } from "@/lib/insufficientAnswer";
export { buildSystemPrompt } from "@/lib/groundedAnswer";
export { INSUFFICIENT_PHRASE } from "@/lib/insufficientAnswer";
import {
  createConversation, getConversation, getPreviousQuestion, saveExchange,
} from "@/data/conversations";
import { apiError, notFound } from "@/lib/errors";
import { collectionOwned } from "@/data/library";
import { passagesForAsk, type RankedPassage } from "@/data/retrieval";
import { toIso } from "@/lib/serialize";

export interface Segment {
  kind: "fact" | "suggestion" | "interpretation";
  text: string;
  citations: number[];
  uncited?: true;
}

export interface Citation {
  n: number;
  passageId: string;
  bookmarkId: string;
  title?: string;
  url?: string | null;
  domain?: string | null;
  capturedAt?: string | null;
  quote?: string;
  deleted?: true;
}

export interface Answer {
  status: "answered" | "insufficient";
  segments: Segment[];
  conflicts: { description: string; citations: number[] }[];
  gaps: string[];
  followUps: string[];
  citations: Citation[];
  retrieval: { semantic: boolean; passages: number };
}

function fullCitations(passages: RankedPassage[]): Citation[] {
  return passages.map((p, i) => ({
    n: i + 1,
    passageId: p.id,
    bookmarkId: p.bookmarkId,
    title: p.title,
    url: p.url,
    domain: p.domain,
    capturedAt: toIso(p.capturedAt) ?? toIso(p.createdAt),
    quote: p.text,
  }));
}

export interface AskResult {
  conversationId: string;
  messageId: string;
  answer: Answer;
}

export async function ask(
  userId: string,
  input: { question: string; conversationId?: string; collectionId?: string },
): Promise<AskResult> {
  if (input.collectionId && !(await collectionOwned(userId, input.collectionId))) {
    throw notFound();
  }
  const conversation = input.conversationId
    ? await getConversation(userId, input.conversationId)
    : await createConversation(userId, input.collectionId ?? null, input.question.slice(0, 80));
  if (!conversation) throw notFound();
  const collectionFilter = input.collectionId ?? conversation.collection_id ?? null;

  const previous = await getPreviousQuestion(conversation.id);
  const retrievalQuery = previous.length
    ? `${input.question} ${previous[0].content}`
    : input.question;

  const { passages, semantic } = await passagesForAsk(userId, retrievalQuery, {
    collectionId: collectionFilter,
  });

  let answer: Answer;
  if (passages.length === 0) {
    answer = insufficientAnswer(semantic, 0, "No saved passages matched your question.");
  } else if (!aiConfigured()) {
    throw apiError(
      503,
      "ai_unavailable",
      "AI is not configured, so no answer could be generated.",
      {
        citations: fullCitations(passages),
        retrieval: { semantic, passages: passages.length },
      },
    );
  } else {
    try {
      const generated = await generateGroundedAnswer(input.question, passages.map((p) => ({
        text: p.text,
        title: p.title,
        domain: p.domain ?? undefined,
        saved: (toIso(p.capturedAt) ?? toIso(p.createdAt) ?? "").slice(0, 10),
      })), previous[0]?.content);
      answer = { ...generated, citations: fullCitations(passages), retrieval: { semantic, passages: passages.length } };
    } catch {
      throw apiError(503, "ai_unavailable", "The AI service request failed.", {
        citations: fullCitations(passages), retrieval: { semantic, passages: passages.length },
      });
    }
  }

  const messageId = await saveExchange(conversation.id, input.question, answer);

  return { conversationId: conversation.id, messageId, answer };
}
