import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthLabel = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const dayLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "full" });

function dateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function SavedDateCalendar({ from, to, onChange }: {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}) {
  const [month, setMonth] = useState(() => {
    const initial = from ? new Date(`${from}T12:00:00`) : new Date();
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });
  const [anchor, setAnchor] = useState("");
  const selectingEnd = Boolean(anchor && anchor === from && anchor === to);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const today = dateKey(new Date());

  function selectDay(day: string) {
    if (selectingEnd) {
      onChange(day < anchor ? day : anchor, day < anchor ? anchor : day);
      setAnchor("");
    } else {
      setAnchor(day);
      onChange(day, day);
    }
  }

  return (
    <div className="saved-calendar" role="group" aria-label="Saved date range">
      <div className="calendar-header">
        <button type="button" className="rail-icon-btn" aria-label="Previous month"
          onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}>
          <ChevronLeft size={16} />
        </button>
        <strong aria-live="polite">{monthLabel.format(month)}</strong>
        <button type="button" className="rail-icon-btn" aria-label="Next month"
          onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}>
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="calendar-days">
        {weekdays.map((day) => <span key={day}>{day.slice(0, 2)}</span>)}
        {Array.from({ length: month.getDay() }, (_, i) => <span key={`blank-${i}`} />)}
        {Array.from({ length: new Date(year, monthIndex + 1, 0).getDate() }, (_, i) => {
          const date = new Date(year, monthIndex, i + 1);
          const key = dateKey(date);
          const selected = Boolean(from && to && from <= key && key <= to);
          return (
            <button key={key} type="button" aria-label={dayLabel.format(date)}
              aria-pressed={selected} aria-current={key === today ? "date" : undefined}
              data-endpoint={key === from || key === to ? true : undefined}
              onClick={() => selectDay(key)}>
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="calendar-footer">
        <span aria-live="polite">{selectingEnd ? "Pick an end date" : "Pick a start date"}</span>
        {(from || to) && (
          <button type="button" className="btn small ghost" onClick={() => {
            setAnchor("");
            onChange("", "");
          }}>Clear</button>
        )}
      </div>
    </div>
  );
}
