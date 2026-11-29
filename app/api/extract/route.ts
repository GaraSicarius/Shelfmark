import { z } from "zod";
import { assertMutation } from "@/lib/mutation";
import { apiError, route } from "@/lib/errors";
import { readBoundedJson } from "@/lib/readBoundedJson";
import { parseBody } from "@/lib/validate";
import { safeFetch, SafeFetchError } from "@/lib/safe-fetch";
import { extractReadable } from "@/lib/extract";
import { CAPTURE_LIMIT, normalizeWhitespace } from "@/lib/captureText";

export const maxDuration = 15;
const schema = z.object({ url: z.string().trim().min(1).max(2048) });

export const POST = route(async (request) => {
  assertMutation(request);
  const { url } = parseBody(schema, await readBoundedJson(request, 12 * 1024));
  try {
    const fetched = await safeFetch(url);
    const extracted = extractReadable(fetched.body, fetched.contentType);
    const text = normalizeWhitespace(extracted.text).slice(0, CAPTURE_LIMIT);
    if (text.length < 200) {
      throw apiError(422, "validation", "Could not extract enough readable text. Paste the text instead.");
    }
    return Response.json({ text, title: extracted.title.slice(0, 200) });
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof SafeFetchError) throw apiError(422, "validation", error.message);
    throw apiError(422, "validation", "Could not read this page. Paste the text instead.");
  }
});
