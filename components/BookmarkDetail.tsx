import { ExternalLink, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError, type Bookmark, type Collection, type Passage } from "@/data/api";
import { deleteBookmark, editBookmark } from "@/data/tabBookmarks";
import { STATUS_LABEL } from "./Rows";
import { formatDate } from "./util";

export interface Detail {
  bookmark: Bookmark & { contentText: string | null };
  passages: Passage[];
}

export default function BookmarkDetail({
  detail,
  collections,
  focusPassageId,
  onSaved,
  onDelete,
  onRetry,
}: {
  detail: Detail;
  collections: Collection[];
  focusPassageId?: string;
  onSaved: (b: Bookmark) => void;
  onDelete: () => void;
  onRetry: (id: string, text?: string) => Promise<void>;
}) {
  const { bookmark, passages } = detail;
  const [title, setTitle] = useState(bookmark.title);
  const [note, setNote] = useState(bookmark.note ?? "");
  const [collectionId, setCollectionId] = useState(bookmark.collection?.id ?? "");
  const [tagsText, setTagsText] = useState(bookmark.tags.join(", "));
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const highlightRef = useRef<HTMLElement>(null);

  const focus = focusPassageId ? passages.find((p) => p.id === focusPassageId) : undefined;

  useEffect(() => {
    highlightRef.current?.scrollIntoView({ block: "center" });
  }, [focusPassageId]);

  function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      onSaved(editBookmark(bookmark.id, {
        title: title.trim() || bookmark.title,
        note: note.trim() || null,
        collectionId: collectionId || null,
        tags,
      }));
      setFeedback({ ok: true, text: "Changes saved." });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof ApiError ? err.message : "Could not save changes. Try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    deleteDialog.current?.close();
    try {
      deleteBookmark(bookmark.id);
      onDelete();
    } catch {
      setFeedback({ ok: false, text: "Could not delete. Try again." });
    }
  }

  let captured = null;
  if (bookmark.contentText) {
    if (focus) {
      const before = bookmark.contentText.slice(0, focus.charStart);
      const marked = bookmark.contentText.slice(focus.charStart, focus.charEnd);
      const after = bookmark.contentText.slice(focus.charEnd);
      captured = (
        <div className="capture-text reading">
          {before}
          <mark className="sweep" ref={highlightRef}>
            {marked}
          </mark>
          {after}
        </div>
      );
    } else {
      captured = <div className="capture-text reading">{bookmark.contentText}</div>;
    }
  }

  return (
    <>
      <form className="detail-form" autoComplete="off" onSubmit={save}>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Note
          <textarea value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <label>
          Collection
          <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
            <option value="">No collection</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tags (comma-separated)
          <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} />
        </label>
        <div className="row-actions">
          <button type="submit" className="btn primary small" disabled={busy}>
            Save changes
          </button>
        </div>
        {feedback ? (
          <p className={`form-feedback ${feedback.ok ? "ok" : "err"}`} role="status">
            {feedback.text}
          </p>
        ) : null}
      </form>

      <div className="panel-meta">
        <span>{bookmark.domain ?? "Pasted text"}</span>
        <span>Saved {formatDate(bookmark.capturedAt)}</span>
        <span className="row-status">
          <span className={`status-dot ${bookmark.status}`} aria-hidden="true" />
          <span className={`status-text ${bookmark.status}`}>
            {STATUS_LABEL[bookmark.status]}
          </span>
        </span>
      </div>
      {bookmark.url ? (
        <a href={bookmark.url} target="_blank" rel="noopener noreferrer">
          Open original <ExternalLink size={13} aria-hidden="true" />
        </a>
      ) : null}

      {bookmark.status === "failed" ? (
        <div>
          <p className="row-error">{bookmark.error ?? "Processing failed."}</p>
          <div className="row-actions">
            <button
              type="button"
              className="btn small"
              disabled={busy}
              onClick={() => void onRetry(bookmark.id)}
            >
              <RotateCcw size={14} /> Retry
            </button>
            <button type="button" className="btn small" onClick={() => setPasteOpen((v) => !v)}>
              Paste text
            </button>
          </div>
          {pasteOpen ? (
            <div className="paste-area">
              <label className="visually-hidden" htmlFor="panel-paste">
                Paste the page text
              </label>
              <textarea
                id="panel-paste"
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
              <button
                type="button"
                className="btn primary small"
                disabled={busy || !pasteText.trim()}
                onClick={() => void onRetry(bookmark.id, pasteText)}
              >
                Save pasted text
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {captured ?? (bookmark.status !== "failed" ? <p className="status-line">No captured text yet.</p> : null)}

      <div>
        <button
          type="button"
          className="btn danger small"
          onClick={() => deleteDialog.current?.showModal()}
        >
          Delete this bookmark
        </button>
      </div>

      <dialog
        ref={deleteDialog}
        aria-labelledby="delete-title"
        onKeyDown={(e) => {
          if (e.key === "Escape") e.stopPropagation();
        }}
      >
        <div className="dialog-inner">
          <h2 className="dialog-title" id="delete-title">
            Delete “{bookmark.title}”?
          </h2>
          <p className="confirm-text">
            The saved page and its passages will be removed. It will no longer appear in Find or
            Ask.
          </p>
          <div className="dialog-actions">
            <button
              type="button"
              className="btn"
              onClick={() => deleteDialog.current?.close()}
            >
              Keep it
            </button>
            <button type="button" className="btn danger" onClick={() => void confirmDelete()}>
              Delete
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
