import { CalendarDays, ChevronDown } from "lucide-react";
import { useState } from "react";
import SavedDateCalendar from "./SavedDateCalendar";
import type { Filters } from "@/data/libraryState";

export default function SavedDateFilter({ filters, onFilters }: {
  filters: Filters;
  onFilters: (filters: Filters) => void;
}) {
  const [opened, setOpened] = useState(false);

  return (
    <details className="rail-section" onToggle={(event) => {
      if (event.currentTarget.open) setOpened(true);
    }}>
      <summary className="rail-disclosure">
        <CalendarDays size={16} aria-hidden="true" /> Saved date
        {(filters.from || filters.to) && <span className="rail-count">Active</span>}
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      {opened && <SavedDateCalendar from={filters.from} to={filters.to}
        onChange={(from, to) => onFilters({ ...filters, from, to })} />}
    </details>
  );
}
