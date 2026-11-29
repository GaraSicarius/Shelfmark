import { Loader2, Search } from "lucide-react";
import type { Ref } from "react";
import type { Mode } from "@/data/libraryState";

export default function SearchBar({
  mode, setMode, query, setQuery, searchRef, submitBusy, submitSearch,
}: {
  mode: Mode;
  setMode: (mode: Mode) => void;
  query: string;
  setQuery: (query: string) => void;
  searchRef: Ref<HTMLInputElement>;
  submitBusy: boolean;
  submitSearch: () => void;
}) {
  return (
    <div className="search-row">
      <div className="mode-switch" role="radiogroup" aria-label="Search mode">
        {(["find", "ask"] as const).map((m) => (
          <label key={m}>
            <input
              type="radio"
              name="mode"
              value={m}
              checked={mode === m}
              onChange={() => setMode(m)}
            />
            {m === "find" ? "Find" : "Ask"}
          </label>
        ))}
      </div>
      <input
        ref={searchRef}
        className="search-input"
        type="search"
        autoComplete="off"
        maxLength={2000}
        value={query}
        placeholder={
          mode === "find" ? "Find a saved page…" : "Ask about your saved pages…"
        }
        aria-label={mode === "find" ? "Find a saved page" : "Ask about your saved pages"}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submitSearch();
        }}
      />
      <button
        type="button"
        className="btn primary"
        disabled={submitBusy}
        aria-busy={submitBusy || undefined}
        onClick={submitSearch}
      >
        {submitBusy ? <Loader2 size={15} className="spin" /> : <Search size={15} />}{" "}
        {mode === "find" ? (submitBusy ? "Finding…" : "Find") : submitBusy ? "Asking…" : "Ask"}
      </button>
    </div>
  );
}
