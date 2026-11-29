import { apiError } from "./errors";

// The counter contains only a UTC day and a count. The check and increment are atomic.
const RESERVE = `
local used = tonumber(redis.call('GET', KEYS[1]) or '0')
if used >= tonumber(ARGV[1]) then return 0 end
redis.call('INCR', KEYS[1])
redis.call('EXPIRE', KEYS[1], 172800)
return 1
`;

export async function reserveAiRequest() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const limit = Number(process.env.SHELFMARK_AI_DAILY_LIMIT ?? "30");
  if (!url || !token || !Number.isInteger(limit) || limit < 1 || limit > 200) {
    throw apiError(503, "ai_unavailable", "AI generation is disabled until its daily quota is configured.");
  }

  const day = new Date().toISOString().slice(0, 10);
  let allowed: unknown;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", RESERVE, 1, `shelfmark:public-ai:${day}`, limit]),
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (response.ok) allowed = (await response.json()).result;
  } catch {
    // A quota outage must never allow a model call.
  }
  if (allowed === 0) throw apiError(429, "rate_limited", "Today's shared AI limit has been reached. Try again after midnight UTC.");
  if (allowed !== 1) throw apiError(503, "ai_unavailable", "The AI quota service is temporarily unavailable.");
}
