"use client";

import { useActionState, useState } from "react";

import { SaveTestRideSetup } from "@/actions/dealer-motorcycle-actions";
import WeekHoursFields, { type DayHours, type DayLimit } from "./WeekHoursFields";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "./fields";

export type SetupUnit = {
  id: string;
  label: string;
  status: string;
  registration: string | null;
  notes: string | null;
};

const STATUSES = [
  { value: "available", label: "Ready" },
  { value: "maintenance", label: "In service" },
  { value: "inactive", label: "Not in use" },
];

const Required = () => <span className="text-red-600">*</span>;

const Part = ({ title, hint, children }: { title: React.ReactNode; hint?: string; children: React.ReactNode }) => (
  <section className="space-y-3 border-b border-[var(--border)] px-5 py-5 last:border-b-0">
    <div>
      <h3 className="text-sm font-bold text-[var(--heading-ink)]">{title}</h3>
      {hint && <p className="mt-0.5 text-xs text-[var(--label-ink)]">{hint}</p>}
    </div>
    {children}
  </section>
);

const TestRideSetupForm = ({
  dealerMotorcycleId,
  week,
  limits,
  duration,
  rideLengths,
  notice,
  noticeChoices,
  price,
  units,
}: {
  dealerMotorcycleId: string;
  week: Record<number, DayHours>;
  limits: Record<number, DayLimit>;
  duration: number;
  rideLengths: number[];
  notice: number;
  noticeChoices: { value: number; label: string }[];
  price: number | null;
  units: SetupUnit[];
}) => {
  const [newBikes, setNewBikes] = useState<number[]>([]);

  const save = async (previous: Parameters<typeof SaveTestRideSetup>[0], formData: FormData) => {
    const result = await SaveTestRideSetup(previous, formData);
    if (result?.success) setNewBikes([]);
    return result;
  };

  const [state, formAction, pending] = useActionState(save, null);

  return (
    <form action={formAction} className="dt-card overflow-hidden">
      <input type="hidden" name="dealerMotorcycleId" value={dealerMotorcycleId} />

      <div className="border-b border-[var(--border)] px-5 pb-3 pt-4">
        <h2 className="text-base text-[var(--heading-ink)]">Test ride setup</h2>
      </div>

      <fieldset disabled={pending} className="contents">
        <Part
          title={<>Test ride times <Required /></>}
          hint="When customers can test ride this motorcycle. Only inside your opening hours (change them in Profile)."
        >
          <WeekHoursFields initial={week} limits={limits} />
        </Part>

        <Part title="Booking">
          <div className="flex flex-wrap items-end gap-4">
            <label className={labelClass}>
              <span>Test ride length <Required /></span>
              <select name="duration" required defaultValue={duration} className={`${inputClass} w-40`}>
                {rideLengths.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} minutes
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Customers book at least
              <select name="notice" defaultValue={notice} className={`${inputClass} w-44`}>
                {noticeChoices.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Sale price (kr, optional)
              <input
                name="price"
                type="number"
                min={0}
                step={1}
                defaultValue={price ?? ""}
                placeholder="e.g. 129900"
                className={`${inputClass} w-40`}
              />
            </label>
          </div>
        </Part>

        <Part
          title={<>Bikes for test rides <Required /></>}
          hint="Each bike takes one customer at a time. Set a bike to “In service” or “Not in use” to take it out of test rides."
        >
          <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl ring-1 ring-[var(--border)]">
            {units.map((unit) => (
              <li key={unit.id} className="flex flex-wrap items-center gap-3 bg-white px-4 py-3">
                <input type="hidden" name="unitId" value={unit.id} />
                <strong className="w-20 text-sm text-[var(--heading-ink)]">{unit.label}</strong>
                <select
                  name={`status_${unit.id}`}
                  defaultValue={unit.status}
                  aria-label={`${unit.label} status`}
                  className={inputClass}
                >
                  {STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
                <input
                  name={`registration_${unit.id}`}
                  maxLength={20}
                  defaultValue={unit.registration ?? ""}
                  placeholder="Registration (optional)"
                  aria-label={`${unit.label} registration`}
                  className={`${inputClass} w-48`}
                />
                <input
                  name={`notes_${unit.id}`}
                  maxLength={500}
                  defaultValue={unit.notes ?? ""}
                  placeholder="Notes (optional)"
                  aria-label={`${unit.label} notes`}
                  className={`${inputClass} min-w-40 flex-1`}
                />
              </li>
            ))}

            {newBikes.map((key) => (
              <li key={key} className="flex flex-wrap items-center gap-3 bg-emerald-50/50 px-4 py-3">
                <strong className="w-20 text-sm text-[var(--heading-ink)]">New bike</strong>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  Ready
                </span>
                <input
                  name="newRegistration"
                  maxLength={20}
                  placeholder="Registration (optional)"
                  aria-label="New bike registration"
                  className={`${inputClass} w-48`}
                />
                <button
                  type="button"
                  onClick={() => setNewBikes((rows) => rows.filter((row) => row !== key))}
                  className="text-xs font-bold text-red-600 hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <button type="button" onClick={() => setNewBikes((rows) => [...rows, Date.now()])} className={secondaryButtonClass}>
            + Add another bike
          </button>
        </Part>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 bg-[var(--value-box-bg)] px-5 py-4">
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Saving..." : "Save"}
        </button>
        {!pending && state?.error && (
          <span className="text-sm font-semibold text-red-600">{state.error}</span>
        )}
        {!pending && state?.success && (
          <span className="text-sm font-semibold text-emerald-700">{state.success}</span>
        )}
      </div>
    </form>
  );
};

export default TestRideSetupForm;
