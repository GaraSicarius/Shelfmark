import { CalendarDays, ChevronDown } from "lucide-react";
import type { Filters } from "@/data/libraryState";

export default function SavedDateFilter({ filters, onFilters }: {
  filters: Filters;
  onFilters: (filters: Filters) => void;
}) {
  return (
    <details className="rail-section">
      <summary className="rail-disclosure">
        <CalendarDays size={16} aria-hidden="true" /> Saved date
        {(filters.from || filters.to) && <span className="rail-count">Active</span>}
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      <div className="date-fields">
        <label>
          From
          <input
            type="date"
            value={filters.from}
            onChange={(e) => onFilters({ ...filters, from: e.target.value })}
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={filters.to}
            onChange={(e) => onFilters({ ...filters, to: e.target.value })}
          />
        </label>
      </div>
    </details>
  );
}
