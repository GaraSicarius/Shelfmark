import { z } from "zod";
import { aiConfigured } from "@/lib/ai";
import { assertMutation } from "@/lib/mutation";
import { apiError, route } from "@/lib/errors";
import { generateGroundedAnswer } from "@/lib/groundedAnswer";
import { reserveAiRequest } from "@/lib/publicAiQuota";
import { readBoundedJson } from "@/lib/readBoundedJson";
import { parseBody } from "@/lib/validate";

export const maxDuration = 30;

const question = z.string().trim().min(1).max(2000);
const askSchema = z.object({
  question,
  previousQuestion: question.optional(),
  passages: z.array(z.object({
    text: z.string().min(1).max(1000),
    title: z.string().max(200),
    domain: z.string().max(255).optional(),
    saved: z.string().max(10).optional(),
  })).min(1).max(6),
});

export const POST = route(async (request) => {
  assertMutation(request);
  const input = parseBody(askSchema, await readBoundedJson(request, 48 * 1024));
  if (!aiConfigured()) {
    throw apiError(503, "ai_unavailable", "AI is not configured. You can still read the matching passages.");
  }
  await reserveAiRequest();
  try {
    return Response.json({ answer: await generateGroundedAnswer(input.question, input.passages, input.previousQuestion) });
  } catch {
    throw apiError(503, "ai_unavailable", "The AI service could not generate an answer. You can still read the matching passages.");
  }
});
