import { ExternalLink } from "lucide-react";
import type { Citation } from "@/data/api";
import type { Detail } from "./BookmarkDetail";
import { formatDate } from "./util";

export default function BookmarkSource({
  citation,
  detail,
  onOpenDetail,
}: {
  citation: Citation;
  detail: Detail | null;
  onOpenDetail: (focusPassageId: string) => void;
}) {
  if (citation.deleted) {
    return <p className="deleted-note">This source was deleted.</p>;
  }
  const cited = detail?.passages.find((p) => p.id === citation.passageId);
  const neighbours = detail && cited
    ? detail.passages.filter((p) => Math.abs(p.ordinal - cited.ordinal) <= 1)
    : [];
  return (
    <>
      <div className="panel-meta">
        <span>{citation.domain ?? detail?.bookmark.domain ?? "Pasted text"}</span>
        <span>Saved {formatDate(citation.capturedAt ?? detail?.bookmark.capturedAt)}</span>
      </div>
      {citation.url ? (
        <a href={citation.url} target="_blank" rel="noopener noreferrer">
          Open original <ExternalLink size={13} aria-hidden="true" />
        </a>
      ) : null}
      {detail === null ? (
        <p className="status-line">Loading source…</p>
      ) : neighbours.length > 0 ? (
        <div>
          {neighbours.map((p) => (
            <div className={`passage${p.id === citation.passageId ? " cited" : ""}`} key={p.id}>
              {p.text}
            </div>
          ))}
        </div>
      ) : citation.quote ? (
        <div className="passage cited">{citation.quote}</div>
      ) : (
        <p className="status-line">The cited passage could not be found in this capture.</p>
      )}
      <div>
        <button
          type="button"
          className="btn small"
          onClick={() => onOpenDetail(citation.passageId)}
        >
          Open full capture
        </button>
      </div>
    </>
  );
}
