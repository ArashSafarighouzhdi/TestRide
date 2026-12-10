"use client";

import { useState } from "react";

export const DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" },
];

export type DayHours = { open: boolean; start: string; end: string };
export type DayLimit = { start: string; end: string } | null;

const WeekHoursFields = ({
  initial,
  limits,
}: {
  initial: Record<number, DayHours>;
  limits?: Record<number, DayLimit>;
}) => {
  const [week, setWeek] = useState(initial);

  const update = (day: number, change: Partial<DayHours>) =>
    setWeek((current) => ({ ...current, [day]: { ...current[day], ...change } }));

  const limitOf = (day: number) => (limits ? limits[day] : undefined);

  const copyMonday = () =>
    setWeek((current) => {
      const next = { ...current };
      for (const { value } of DAYS) {
        if (value === 1 || !next[value].open) continue;
        const limit = limitOf(value);
        const start = limit && current[1].start < limit.start ? limit.start : current[1].start;
        const end = limit && current[1].end > limit.end ? limit.end : current[1].end;
        next[value] = { ...next[value], start, end };
      }
      return next;
    });

  const canCopy = week[1].open && !(limits && !limits[1]);

  return (
    <div className="space-y-2">
      {canCopy && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={copyMonday}
            className="text-xs font-bold text-[var(--accent-blue)] hover:underline"
          >
            Copy Monday&apos;s times to all open days
          </button>
        </div>
      )}

      <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl ring-1 ring-[var(--border)]">
        {DAYS.map(({ value, label }) => {
          const day = week[value];
          const limit = limitOf(value);
          const showroomClosed = limits !== undefined && !limit;

          return (
            <li
              key={value}
              className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 ${
                day.open && !showroomClosed ? "bg-white" : "bg-[var(--value-box-bg)]"
              }`}
            >
              <label
                className={`flex w-36 items-center gap-3 text-sm font-bold text-[var(--heading-ink)] ${
                  showroomClosed ? "opacity-50" : "cursor-pointer"
                }`}
              >
                <input
                  type="checkbox"
                  name={`open_${value}`}
                  checked={day.open && !showroomClosed}
                  disabled={showroomClosed}
                  onChange={(event) => update(value, { open: event.target.checked })}
                />
                {label}
              </label>

              {showroomClosed ? (
                <span className="text-sm text-[var(--text-muted)]">Showroom closed</span>
              ) : day.open ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <input
                    type="time"
                    name={`start_${value}`}
                    value={day.start}
                    min={limit?.start}
                    max={limit?.end}
                    onChange={(event) => update(value, { start: event.target.value })}
                    required
                    aria-label={`${label} from`}
                    className="rounded-xl border border-[var(--value-box-border)] bg-white px-3 py-2"
                  />
                  <span className="text-[var(--label-ink)]">to</span>
                  <input
                    type="time"
                    name={`end_${value}`}
                    value={day.end}
                    min={limit?.start}
                    max={limit?.end}
                    onChange={(event) => update(value, { end: event.target.value })}
                    required
                    aria-label={`${label} to`}
                    className="rounded-xl border border-[var(--value-box-border)] bg-white px-3 py-2"
                  />
                  {limit && (
                    <span className="text-xs text-[var(--text-muted)]">
                      Open {limit.start}–{limit.end}
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-sm text-[var(--text-muted)]">
                  {limits ? "No test rides" : "Closed"}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default WeekHoursFields;
