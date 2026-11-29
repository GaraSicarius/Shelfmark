import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/ai", () => ({ aiConfigured: () => true }));
vi.mock("@/lib/groundedAnswer", () => ({
  generateGroundedAnswer: vi.fn(async () => ({ status: "answered" })),
}));

import { POST } from "@/app/api/ask/route";
import { generateGroundedAnswer } from "@/lib/groundedAnswer";

const input = { question: "How long does it last?", passages: [{ title: "Manual", text: "It lasts six hours." }] };

function ask(body: unknown = input) {
  return POST(new Request("http://localhost/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }), undefined);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://quota.example");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-only");
  vi.stubEnv("SHELFMARK_AI_DAILY_LIMIT", "30");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("reserves one slot, sends no content to the quota service, and returns the stateless answer", async () => {
  const fetchQuota = vi.fn<(url: string, options: RequestInit) => Promise<Response>>()
    .mockResolvedValue(Response.json({ result: 1 }));
  vi.stubGlobal("fetch", fetchQuota);
  const response = await ask({
    ...input, conversationId: "ignored",
    passages: [{ ...input.passages[0], bookmarkId: "ignored" }],
  });
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(await response.json()).toEqual({ answer: { status: "answered" } });
  expect(generateGroundedAnswer).toHaveBeenCalledExactlyOnceWith(input.question, input.passages, undefined);
  const [, options] = fetchQuota.mock.calls[0];
  const command = JSON.parse(String(options.body));
  expect(command[0]).toBe("EVAL");
  expect(command.slice(2)).toEqual([1, expect.stringMatching(/^shelfmark:public-ai:\d{4}-\d{2}-\d{2}$/), 30]);
  expect(String(options.body)).not.toContain(input.passages[0].text);
});

it("rejects an exhausted quota before contacting the model", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ result: 0 })));
  expect((await ask()).status).toBe(429);
  expect(generateGroundedAnswer).not.toHaveBeenCalled();
});

it("fails closed when quota configuration or the service is unavailable", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("unavailable"); }));
  expect((await ask()).status).toBe(503);
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  expect((await ask()).status).toBe(503);
  expect(generateGroundedAnswer).not.toHaveBeenCalled();
});

it("rejects oversized and excessive inputs before reserving quota", async () => {
  const fetchQuota = vi.fn();
  vi.stubGlobal("fetch", fetchQuota);
  expect((await ask({ ...input, extra: "x".repeat(49_200) })).status).toBe(413);
  expect((await ask({ ...input, passages: Array(7).fill(input.passages[0]) })).status).toBe(400);
  expect(fetchQuota).not.toHaveBeenCalled();
});
