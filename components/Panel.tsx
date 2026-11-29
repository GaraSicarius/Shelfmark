"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Bookmark, Collection } from "@/data/api";
import { useTabLibrary } from "@/data/tabLibrary";
import BookmarkDetail from "./BookmarkDetail";
import BookmarkSource from "./BookmarkSource";
import type { PanelState } from "./types";

export default function Panel({
  state,
  collections,
  onClose,
  onOpenDetail,
  onSaved,
  onDeleted,
  onRetry,
}: {
  state: NonNullable<PanelState>;
  collections: Collection[];
  onClose: () => void;
  onOpenDetail: (bookmarkId: string, focusPassageId?: string) => void;
  onSaved: (b: Bookmark) => void;
  onDeleted: (id: string) => void;
  onRetry: (id: string, text?: string) => Promise<void>;
}) {
  const { captures } = useTabLibrary();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const bookmarkId = state.kind === "source" ? state.citation.bookmarkId : state.bookmarkId;
  const detail = captures.find(({ bookmark }) => bookmark.id === bookmarkId) ?? null;
  const citation = state.kind === "source"
    ? detail ? state.citation : { ...state.citation, deleted: true as const }
    : null;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const title =
    state.kind === "source"
      ? (state.citation.title ?? detail?.bookmark.title ?? "Source")
      : (detail?.bookmark.title ?? "Bookmark");

  return (
    <aside
      className="panel"
      aria-label={state.kind === "source" ? "Source" : "Bookmark details"}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="panel-head">
        <h2 className="panel-title" ref={headingRef} tabIndex={-1}>
          {title}
        </h2>
        <button type="button" className="rail-icon-btn" aria-label="Close panel" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <div className="panel-body">
        {citation ? (
          <BookmarkSource
            citation={citation}
            detail={detail}
            onOpenDetail={(pid) => onOpenDetail(bookmarkId, pid)}
          />
        ) : detail ? (
          <BookmarkDetail
            detail={detail}
            collections={collections}
            focusPassageId={state.kind === "detail" ? state.focusPassageId : undefined}
            onSaved={onSaved}
            onDelete={() => onDeleted(bookmarkId)}
            onRetry={onRetry}
          />
        ) : (
          <p className="status-line">This bookmark is no longer in this tab.</p>
        )}
      </div>
    </aside>
  );
}
