import { query, transaction } from "./db";
import type { Answer, Citation } from "@/lib/rag";
import { toIso } from "@/lib/serialize";

interface ConversationRow {
  id: string;
  user_id: string;
  collection_id: string | null;
  title: string | null;
  created_at: unknown;
  updated_at: unknown;
}

export async function getConversation(userId: string, conversationId: string) {
  const rows = await query<ConversationRow>(
    "SELECT * FROM conversations WHERE id = $1 AND user_id = $2",
    [conversationId, userId],
  );
  return rows[0] ?? null;
}

export async function createConversation(userId: string, collectionId: string | null, title: string) {
  const rows = await query<ConversationRow>(
    `INSERT INTO conversations (user_id, collection_id, title)
     VALUES ($1, $2, $3) RETURNING *`,
    [userId, collectionId, title],
  );
  return rows[0];
}

export function getPreviousQuestion(conversationId: string) {
  return query<{ content: string }>(
    `SELECT content FROM messages
     WHERE conversation_id = $1 AND role = 'user'
     ORDER BY created_at DESC LIMIT 1`,
    [conversationId],
  );
}

export function saveExchange(conversationId: string, question: string, answer: Answer) {
  const stored = {
    ...answer,
    citations: answer.citations.map((c) => ({
      n: c.n,
      passageId: c.passageId,
      bookmarkId: c.bookmarkId,
    })),
  };
  const assistantText = answer.segments.map((s) => s.text).join("\n\n");

  return transaction(async (tx) => {
    await tx("INSERT INTO messages (conversation_id, role, content) VALUES ($1, 'user', $2)", [
      conversationId,
      question,
    ]);
    const rows = await tx<{ id: string }>(
      "INSERT INTO messages (conversation_id, role, content, payload) VALUES ($1, 'assistant', $2, $3::jsonb) RETURNING id",
      [conversationId, assistantText, JSON.stringify({ answer: stored })],
    );
    await tx("UPDATE conversations SET updated_at = now() WHERE id = $1", [conversationId]);
    return rows[0].id;
  });
}

interface MessageRow {
  id: string;
  role: "user" | "assistant";
  content: string;
  payload: { answer?: Answer } | null;
  created_at: unknown;
}

// Citations store passage references only; quotes are re-resolved on read so a
// deleted bookmark drops its text from history too (rendered as deleted).
export async function readConversation(
  userId: string,
  conversationId: string,
): Promise<{ conversation: Record<string, unknown>; messages: Record<string, unknown>[] } | null> {
  const conv = await getConversation(userId, conversationId);
  if (!conv) return null;
  const messages = await query<MessageRow>(
    "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at, id",
    [conversationId],
  );

  const passageIds = new Set<string>();
  for (const m of messages) {
    for (const c of m.payload?.answer?.citations ?? []) passageIds.add(c.passageId);
  }
  const citationMap = new Map<string, Citation>();
  if (passageIds.size > 0) {
    const rows = await query<{
      id: string;
      bookmark_id: string;
      text: string;
      title: string;
      url: string | null;
      domain: string | null;
      captured_at: unknown;
      created_at: unknown;
    }>(
      `SELECT p.id, p.bookmark_id, p.text, b.title, b.url, b.domain, b.captured_at, b.created_at
       FROM passages p JOIN bookmarks b ON b.id = p.bookmark_id
       WHERE p.id = ANY (string_to_array($1, ',')::uuid[])`,
      [[...passageIds].join(",")],
    );
    for (const row of rows) {
      citationMap.set(row.id, {
        n: 0,
        passageId: row.id,
        bookmarkId: row.bookmark_id,
        title: row.title,
        url: row.url,
        domain: row.domain,
        capturedAt: toIso(row.captured_at) ?? toIso(row.created_at),
        quote: row.text,
      });
    }
  }

  return {
    conversation: {
      id: conv.id,
      title: conv.title,
      collectionId: conv.collection_id,
      createdAt: toIso(conv.created_at),
      updatedAt: toIso(conv.updated_at),
    },
    messages: messages.map((m) => {
      const payloadAnswer = m.payload?.answer;
      const answer = payloadAnswer
        ? {
            ...payloadAnswer,
            citations: payloadAnswer.citations.map((c) => {
              const resolved = citationMap.get(c.passageId);
              if (!resolved) {
                return { n: c.n, passageId: c.passageId, bookmarkId: c.bookmarkId, deleted: true as const };
              }
              return { ...resolved, n: c.n };
            }),
          }
        : undefined;
      return {
        id: m.id,
        role: m.role,
        content: m.content,
        ...(answer ? { answer } : {}),
        createdAt: toIso(m.created_at),
      };
    }),
  };
}
