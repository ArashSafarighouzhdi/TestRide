"use client";

import { useActionState, useState } from "react";

import { SaveShowroomHours } from "@/actions/dealer-profile-actions";
import type { FormState } from "@/actions/dealer-motorcycle-actions";
import WeekHoursFields, { type DayHours } from "./WeekHoursFields";
import { inputClass, primaryButtonClass } from "./fields";

type ClosedDays = { id: string; label: string; reason: string | null };

const Step = ({ number, title, text }: { number: number; title: string; text: string }) => (
  <div className="flex items-start gap-3">
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--navy)] text-xs font-extrabold text-white">
      {number}
    </span>
    <div>
      <h3 className="text-sm font-bold text-[var(--heading-ink)]">{title}</h3>
      <p className="text-xs text-[var(--label-ink)]">{text}</p>
    </div>
  </div>
);

const ShowroomHoursForm = ({
  week,
  closedDays,
  today,
}: {
  week: Record<number, DayHours>;
  closedDays: ClosedDays[];
  today: string;
}) => {
  const [removed, setRemoved] = useState<string[]>([]);
  const [newRows, setNewRows] = useState<number[]>([]);
  const [nextKey, setNextKey] = useState(1);

  const [state, formAction, pending] = useActionState(
    async (previous: FormState, formData: FormData) => {
      const result = await SaveShowroomHours(previous, formData);
      if (result?.success) {
        setRemoved([]);
        setNewRows([]);
      }
      return result;
    },
    null,
  );

  const addRow = () => {
    setNewRows((rows) => [...rows, nextKey]);
    setNextKey((key) => key + 1);
  };

  const shown = closedDays.filter((item) => !removed.includes(item.id));
  const changedClosed = removed.length > 0 || newRows.length > 0;

  return (
    <form action={formAction}>
      <fieldset disabled={pending} className="contents">
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <Step
            number={1}
            title="Opening hours"
            text="Tick the days you are open. Test ride times of every motorcycle stay inside these hours."
          />
          <WeekHoursFields initial={week} />
        </div>

        <div className="space-y-3 border-t border-[var(--border)] px-5 py-5 sm:px-6">
          <Step
            number={2}
            title="Closed days"
            text="Holidays or events. Nobody can book a test ride on these days."
          />

          {shown.length === 0 && newRows.length === 0 && (
            <p className="rounded-2xl bg-[var(--value-box-bg)] px-4 py-3 text-sm text-[var(--text-muted)] ring-1 ring-[var(--border)]">
              No closed days planned.
            </p>
          )}

          {(shown.length > 0 || newRows.length > 0) && (
            <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl ring-1 ring-[var(--border)]">
              {shown.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 bg-white px-4 py-3 text-sm">
                  <input type="hidden" name="keepClosed" value={item.id} />
                  <span className="min-w-0">
                    <strong className="text-[var(--heading-ink)]">{item.label}</strong>
                    {item.reason && (
                      <span className="ml-2 text-[var(--label-ink)]">{item.reason}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRemoved((ids) => [...ids, item.id])}
                    className="shrink-0 text-xs font-bold text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}

              {newRows.map((key) => (
                <li
                  key={key}
                  className="grid items-end gap-3 bg-amber-50/60 px-4 py-3 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto]"
                >
                  <input type="hidden" name="newClosed" value={key} />
                  <label className="flex flex-col gap-1 text-xs font-bold text-[var(--label-ink)]">
                    <span>
                      From <span className="text-red-600">*</span>
                    </span>
                    <input name={`closedFrom_${key}`} type="date" required min={today} className={inputClass} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-bold text-[var(--label-ink)]">
                    To (optional)
                    <input name={`closedTo_${key}`} type="date" min={today} className={inputClass} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-bold text-[var(--label-ink)]">
                    Reason (optional)
                    <input
                      name={`closedReason_${key}`}
                      maxLength={200}
                      placeholder="e.g. Christmas"
                      className={inputClass}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setNewRows((rows) => rows.filter((row) => row !== key))}
                    className="pb-2.5 text-xs font-bold text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={addRow}
            className="text-sm font-bold text-[var(--accent-blue)] hover:underline"
          >
            + Add closed days
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border)] bg-[var(--value-box-bg)] px-5 py-4 sm:px-6">
          {pending && <p className="mr-auto text-sm text-[var(--label-ink)]">Saving...</p>}
          {!pending && state?.error && (
            <p className="mr-auto text-sm font-semibold text-red-600">{state.error}</p>
          )}
          {!pending && state?.success && !changedClosed && (
            <p className="mr-auto text-sm font-semibold text-green-700">{state.success}</p>
          )}
          {!pending && !state?.error && changedClosed && (
            <p className="mr-auto text-sm text-amber-700">Not saved yet.</p>
          )}
          <button type="submit" className={primaryButtonClass}>
            {pending ? "Saving..." : "Save"}
          </button>
        </div>
      </fieldset>
    </form>
  );
};

export default ShowroomHoursForm;
