"use client";

import { Plus, SlidersHorizontal } from "lucide-react";
import Brand from "@/components/Brand";
import { useEffect, useRef, useState } from "react";
import { deleteCollection, saveCollection } from "@/data/tabLibrary";
import { useLibrary } from "@/data/useLibrary";
import { useLibrarySearch } from "@/data/useLibrarySearch";
import SearchBar from "@/components/SearchBar";
import AnswerView from "@/components/AnswerView";
import Panel from "@/components/Panel";
import Rail from "@/components/Rail";
import Rows from "@/components/Rows";
import SaveDialog from "@/components/SaveDialog";
import { EMPTY_FILTERS, type Filters } from "@/data/libraryState";
import type { PanelState } from "@/components/types";

export default function HomePage() {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [panel, setPanel] = useState<PanelState>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [announce, setAnnounce] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const filtersDialogRef = useRef<HTMLDialogElement>(null);
  const restoreFocusRef = useRef<Element | null>(null);

  const { collections, tags, conversations, empty, visibleBookmarks, failedCount, retryBookmark } =
    useLibrary(filters, setAnnounce);
  const { mode, setMode, query, setQuery, find, exchanges, askLoading, lastAsk,
    doAsk, submitSearch, openConversation, newQuestion } = useLibrarySearch(filters, setAnnounce);

  // "/" focuses the search field unless already typing.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable], dialog")) return;
      e.preventDefault();
      searchRef.current?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const d = filtersDialogRef.current;
    if (!d) return;
    if (filtersOpen && !d.open) d.showModal();
    else if (!filtersOpen && d.open) d.close();
  }, [filtersOpen]);

  function openPanel(next: NonNullable<PanelState>) {
    restoreFocusRef.current = document.activeElement;
    setPanel(next);
  }

  function closePanel() {
    setPanel(null);
    const el = restoreFocusRef.current;
    if (el instanceof HTMLElement) el.focus();
  }

  const collectionName = filters.collectionId
    ? (collections.find((c) => c.id === filters.collectionId)?.name ?? "collection")
    : null;

  const rail = (
    <Rail
      collections={collections}
      tags={tags}
      conversations={conversations}
      filters={filters}
      mode={mode}
      failedCount={failedCount}
      onFilters={setFilters}
      onCreateCollection={async (name) => saveCollection(name)}
      onRenameCollection={async (id, name) => saveCollection(name, id)}
      onDeleteCollection={async (id) => {
        deleteCollection(id);
        if (filters.collectionId === id) setFilters((f) => ({ ...f, collectionId: null }));
        setAnnounce("Collection deleted.");
      }}
      onOpenConversation={openConversation}
      onNewQuestion={newQuestion}
    />
  );

  const showingAsk = mode === "ask";
  const showingFindResults = mode === "find" && find.state !== "idle";
  const submitBusy = mode === "ask" && askLoading;

  return (
    <div className="site-frame workspace-frame">
      <header className="app-header">
        <button
          type="button"
          className="btn small filters-open"
          aria-label="Open filters"
          onClick={() => setFiltersOpen(true)}
        >
          <SlidersHorizontal size={15} /> Filters
        </button>
        <Brand />
        <nav className="header-nav" aria-label="Workspace views">
          <button type="button" aria-pressed={mode === "find"} onClick={() => {
            setMode("find");
            searchRef.current?.focus();
          }}>Find</button>
          <button type="button" aria-pressed={mode === "ask"} onClick={() => {
            setMode("ask");
            searchRef.current?.focus();
          }}>Ask</button>
        </nav>
        <button type="button" className="btn primary" onClick={() => setSaveOpen(true)}>
          <Plus size={16} /> Save
        </button>
      </header>

      <div className="app-body">
        <nav className="rail" aria-label="Library filters">
          {rail}
        </nav>

        <main className="main">
          <SearchBar
            mode={mode}
            setMode={setMode}
            query={query}
            setQuery={setQuery}
            searchRef={searchRef}
            submitBusy={submitBusy}
            submitSearch={submitSearch}
          />
          {showingAsk ? (
            <p className="ask-scope">
              {collectionName
                ? `Asking within: ${collectionName}`
                : "Asking across your whole library"}
            </p>
          ) : null}

          {showingAsk ? (
            exchanges.length === 0 && !askLoading ? (
              <p className="status-line">
                Ask a question about your saved pages. Answers cite the passages they come from.
              </p>
            ) : (
              <AnswerView
                exchanges={exchanges}
                onCitation={(c) => openPanel({ kind: "source", citation: c })}
                onFollowUp={(q) => {
                  setQuery(q);
                  void doAsk(q);
                }}
                onRetry={() => void doAsk(lastAsk.current)}
              />
            )
          ) : showingFindResults ? (
            find.results.length === 0 ? (
              <div className="empty-state">
                <h2>Nothing in your library matches “{find.q}”.</h2>
                <p>Try different words, or clear the collection, tag and date filters.</p>
              </div>
            ) : (
              <>
                <p className="semantic-note">Showing keyword matches in this tab.</p>
                <Rows
                  results={find.results}
                  q={find.q}
                  onOpen={(id) => openPanel({ kind: "detail", bookmarkId: id })}
                  onRetry={retryBookmark}
                />
              </>
            )
          ) : visibleBookmarks.length === 0 ? (
            <div className="empty-state">
              <h2>
                {empty ? "Your library is empty" : "Nothing matches these filters"}
              </h2>
              <p>
                {empty
                  ? "Save a page or paste text. Your library lasts while this page stays open."
                  : "Clear a filter to see more of your library."}
              </p>
              {empty ? (
                <button type="button" className="btn primary" onClick={() => setSaveOpen(true)}>
                  <Plus size={16} /> Save your first page
                </button>
              ) : null}
            </div>
          ) : (
            <Rows
              bookmarks={visibleBookmarks}
              onOpen={(id) => openPanel({ kind: "detail", bookmarkId: id })}
              onRetry={retryBookmark}
            />
          )}
        </main>

        {panel ? (
          <>
            <button
              type="button"
              className="panel-backdrop"
              aria-label="Close panel"
              tabIndex={-1}
              onClick={closePanel}
            />
            <Panel
              key={
                panel.kind === "source"
                  ? `source-${panel.citation.passageId}`
                  : `detail-${panel.bookmarkId}-${panel.focusPassageId ?? ""}`
              }
              state={panel}
              collections={collections}
              onClose={closePanel}
              onOpenDetail={(id, pid) => setPanel({ kind: "detail", bookmarkId: id, focusPassageId: pid })}
              onSaved={() => setAnnounce("Changes saved.")}
              onDeleted={() => {
                setPanel(null);
                setAnnounce("Bookmark deleted.");
              }}
              onRetry={retryBookmark}
            />
          </>
        ) : null}
      </div>

      <SaveDialog
        open={saveOpen}
        collections={collections}
        onClose={() => setSaveOpen(false)}
        onSaved={(b) => {
          setSaveOpen(false);
          setAnnounce(b.status === "failed" ? "Saved. Page capture failed." : "Saved in this tab.");
        }}
        onOpenBookmark={(id) => {
          setSaveOpen(false);
          openPanel({ kind: "detail", bookmarkId: id });
        }}
      />

      <dialog
        ref={filtersDialogRef}
        aria-label="Filters"
        onClose={() => setFiltersOpen(false)}
        onCancel={() => setFiltersOpen(false)}
      >
        <div className="dialog-inner">{rail}</div>
      </dialog>

      <div aria-live="polite" className="visually-hidden">
        {announce}
      </div>
    </div>
  );
}
