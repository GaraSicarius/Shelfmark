function charsetFromHeader(header: string): string | null {
  const match = /charset\s*=\s*"?([a-zA-Z0-9._-]+)"?/i.exec(header);
  return match ? match[1] : null;
}

function sniffMetaCharset(buf: Buffer): string | null {
  const head = buf.subarray(0, 2048).toString("latin1");
  const match = /<meta[^>]+charset\s*=\s*["']?\s*([a-zA-Z0-9._-]+)/i.exec(head);
  return match ? match[1] : null;
}

// Honors the declared charset (header first, then a <meta charset> in the
// first 2 KB of HTML); anything unknown falls back to utf-8.
export function decodeBody(buf: Buffer, contentTypeHeader: string, mime: string): string {
  const label =
    charsetFromHeader(contentTypeHeader) ??
    (mime === "text/html" || mime === "application/xhtml+xml" ? sniffMetaCharset(buf) : null) ??
    "utf-8";
  try {
    return new TextDecoder(label).decode(buf);
  } catch {
    return new TextDecoder("utf-8").decode(buf);
  }
}
