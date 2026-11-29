import type { Answer } from "@/data/api";

export const INSUFFICIENT_PHRASE = "Insufficient data to verify";

export function insufficientAnswer(semantic: boolean, passages: number, reason?: string): Answer {
  return {
    status: "insufficient",
    segments: [
      {
        kind: "interpretation",
        text: reason
          ? `${INSUFFICIENT_PHRASE}. ${reason}`
          : `${INSUFFICIENT_PHRASE}.`,
        citations: [],
        uncited: true,
      },
    ],
    conflicts: [],
    gaps: [],
    followUps: [],
    citations: [],
    retrieval: { semantic, passages },
  };
}

