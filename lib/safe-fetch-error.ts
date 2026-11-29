export type SafeFetchErrorCode =
  | "blocked"
  | "bad_protocol"
  | "auth"
  | "too_large"
  | "bad_content_type"
  | "timeout"
  | "network"
  | "too_many_redirects";

const PERMANENT_CODES = new Set<SafeFetchErrorCode>([
  "blocked",
  "bad_protocol",
  "auth",
  "too_large",
  "bad_content_type",
]);

export class SafeFetchError extends Error {
  readonly code: SafeFetchErrorCode;
  constructor(code: SafeFetchErrorCode, message: string) {
    super(message);
    this.name = "SafeFetchError";
    this.code = code;
  }
  get permanent(): boolean {
    return PERMANENT_CODES.has(this.code);
  }
}
