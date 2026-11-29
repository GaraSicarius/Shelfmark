import { forbidden } from "./errors";

function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw forbidden("Bad Origin header.");
  }
  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (originHost !== host) throw forbidden("Cross-origin request rejected.");
}

// Mutations must be JSON and same-origin.
// DELETE may omit a body, so it is exempt from the content-type check.
export function assertMutation(request: Request): void {
  assertSameOrigin(request);
  if (request.method === "DELETE") return;
  const ct = request.headers.get("content-type") ?? "";
  if (!ct.toLowerCase().startsWith("application/json")) {
    throw forbidden("Mutations require Content-Type: application/json.");
  }
}
