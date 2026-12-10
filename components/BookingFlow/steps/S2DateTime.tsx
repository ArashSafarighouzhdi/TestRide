"use client";

import { useMemo, useState } from "react";
import type { BookingStepProps, BookingSlot } from "@/types/booking";
import { createClient } from "@/lib/supabase/browserClient";

type Props = BookingStepProps & {
  slots: BookingSlot[];
  duration: number;
};

const TIME_ZONE = "Europe/Stockholm";

const getDateKey = (value: string) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
};

const formatTime = (value: string) => {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
};

const formatDate = (value: string) => {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00Z`));
};

const getCalendarDays = (year: number, month: number) => {
  const firstDay = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const startingDay = (firstDay.getUTCDay() + 6) % 7;

  return [
    ...Array.from({ length: startingDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
};

const S2DateTime = ({ slots, duration, onContinue }: Props) => {
  const today = getDateKey(new Date().toISOString());

  const [selectedDate, setSelectedDate] = useState(
    slots.length > 0 ? getDateKey(slots[0].starts_at) : today,
  );

  const [selectedSlotId, setSelectedSlotId] = useState("");

  const [takenSlotIds, setTakenSlotIds] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [slotError, setSlotError] = useState("");

  const [viewMonth, setViewMonth] = useState(() => {
    const initialDate = new Date(`${selectedDate}T12:00:00Z`);

    return new Date(
      Date.UTC(initialDate.getUTCFullYear(), initialDate.getUTCMonth(), 1),
    );
  });

  const slotsByDate = useMemo(() => {
    const result = new Map<string, BookingSlot[]>();

    slots.forEach((slot) => {
      if (takenSlotIds.includes(slot.id)) return;

      const key = getDateKey(slot.starts_at);

      result.set(key, [...(result.get(key) ?? []), slot]);
    });

    return result;
  }, [slots, takenSlotIds]);

  const selectedSlots = slotsByDate.get(selectedDate) ?? [];

  const selectedSlot = selectedSlots.find((slot) => slot.id === selectedSlotId);

  const year = viewMonth.getUTCFullYear();
  const month = viewMonth.getUTCMonth();

  const monthLabel = new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(viewMonth);

  const calendarDays = getCalendarDays(year, month);

  const firstDate = new Date(`${today}T12:00:00Z`);
  const lastDate = new Date(firstDate);
  lastDate.setUTCDate(lastDate.getUTCDate() + 90);

  const firstMonthKey =
    firstDate.getUTCFullYear() * 12 + firstDate.getUTCMonth();

  const lastMonthKey = lastDate.getUTCFullYear() * 12 + lastDate.getUTCMonth();

  const currentMonthKey = year * 12 + month;

  const changeMonth = (amount: number) => {
    setViewMonth(new Date(Date.UTC(year, month + amount, 1)));
  };

  const selectDate = (date: string) => {
    if (!slotsByDate.has(date)) return;

    setSelectedDate(date);
    setSelectedSlotId("");
    setSlotError("");
  };

  const continueToNextStep = async () => {
    if (!selectedSlot || checking) return;

    setChecking(true);
    setSlotError("");

    const { data: bookable, error } = await createClient().rpc(
      "is_slot_bookable",
      { p_slot_id: selectedSlot.id },
    );

    setChecking(false);

    if (error) {
      setSlotError("Could not check this time. Please try again.");
      return;
    }

    if (!bookable) {
      setTakenSlotIds((previous) => [...previous, selectedSlot.id]);
      setSelectedSlotId("");
      setSlotError(
        "Sorry, this time has just been booked. Please choose another time.",
      );
      return;
    }

    onContinue({
      slotId: selectedSlot.id,
      summary: `${formatDate(selectedDate)} · ${formatTime(
        selectedSlot.starts_at,
      )} – ${formatTime(selectedSlot.ends_at)}`,
    });
  };

  return (
    <div>
      <p className="mb-4 inline-flex rounded-full bg-[hsl(226_84%_52%/0.08)] px-3 py-1 text-xs font-bold text-[var(--accent-blue)] ring-1 ring-[hsl(226_84%_52%/0.2)]">
        Test ride: {duration} minutes
      </p>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-[var(--heading-ink)]">Select a Date</h3>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                disabled={currentMonthKey <= firstMonthKey}
                aria-label="Previous month"
                className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[var(--accent-blue)] shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--accent-blue)] disabled:opacity-30"
              >
                Previous
              </button>

              <span className="min-w-24 text-center text-sm font-semibold text-[var(--text-secondary)] sm:min-w-28">
                {monthLabel}
              </span>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                disabled={currentMonthKey >= lastMonthKey}
                aria-label="Next month"
                className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[var(--accent-blue)] shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--accent-blue)] disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center sm:gap-1.5">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <div
                key={day}
                className="py-1 text-xs font-semibold text-[var(--label-ink)]"
              >
                {day}
              </div>
            ))}

            {calendarDays.map((day, index) => {
              if (!day) {
                return <div key={`empty-${index}`} />;
              }

              const date = `${year}-${String(month + 1).padStart(
                2,
                "0",
              )}-${String(day).padStart(2, "0")}`;

              const hasSlots = slotsByDate.has(date);
              const isSelected = selectedDate === date;

              return (
                <button
                  key={date}
                  type="button"
                  disabled={!hasSlots}
                  onClick={() => selectDate(date)}
                  className={`flex h-11 flex-col items-center justify-center rounded-xl border text-sm transition sm:h-12 ${
                    isSelected
                      ? "border-[var(--accent-blue)] bg-[var(--accent-blue)] font-bold text-white"
                      : hasSlots
                        ? "border-[var(--border)] bg-white font-semibold text-[var(--heading-ink)] hover:border-[var(--accent-blue)] hover:bg-[hsl(226_84%_52%/0.08)]"
                        : "cursor-not-allowed border-transparent bg-[var(--value-box-bg)] text-[#C2C8D3]"
                  }`}
                >
                  {day}

                  {hasSlots && (
                    <span
                      className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-white" : "bg-[var(--accent-blue)]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs text-[var(--label-ink)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-blue)]" />
            Available dates
          </div>
        </section>

        <section className="min-w-0">
          <h3 className="font-bold text-[var(--heading-ink)]">Available Times</h3>

          <p className="mt-1 text-sm text-[var(--label-ink)]">
            {formatDate(selectedDate)}
          </p>

          {selectedSlots.length > 0 ? (
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-3">
              {selectedSlots.map((slot) => {
                const isSelected = selectedSlotId === slot.id;

                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => {
                      setSelectedSlotId(slot.id);
                      setSlotError("");
                    }}
                    className={`rounded-xl border px-2 py-2.5 text-center text-sm font-semibold transition ${
                      isSelected
                        ? "border-[var(--accent-blue)] bg-[var(--accent-blue)] text-white"
                        : "border-[var(--border)] bg-white text-[var(--heading-ink)] hover:border-[var(--accent-blue)] hover:bg-[hsl(226_84%_52%/0.08)]"
                    }`}
                  >
                    {formatTime(slot.starts_at)}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--value-box-bg)] px-4 py-6 text-center">
              <p className="text-sm font-semibold text-[var(--heading-ink)]">
                No available times
              </p>

              <p className="mt-2 text-sm text-[var(--label-ink)]">
                Please select another date.
              </p>
            </div>
          )}
        </section>
      </div>

      {selectedSlot && (
        <button
          type="button"
          onClick={continueToNextStep}
          disabled={checking}
          className="mt-5 flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--accent-blue)] bg-[hsl(226_84%_52%/0.08)] px-4 py-3 text-left transition hover:bg-[hsl(226_84%_52%/0.14)]"
        >
          <div>
            <p className="text-sm font-semibold text-[var(--heading-ink)]">
              Selected Time
            </p>

            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {formatDate(selectedDate)}
            </p>

            <p className="mt-1 text-lg font-bold text-[var(--accent-blue)]">
              {formatTime(selectedSlot.starts_at)} –{" "}
              {formatTime(selectedSlot.ends_at)}
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-[var(--brand-orange)] px-5 py-2.5 text-center text-sm font-bold text-white shadow-sm">
            {checking ? "Checking..." : "Continue"}
          </span>
        </button>
      )}

      {slotError && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {slotError}
        </p>
      )}

      {slots.length === 0 && (
        <p className="mt-6 rounded-lg bg-[var(--value-box-bg)] p-5 text-center text-sm text-[var(--label-ink)]">
          No availability found for this motorcycle.
        </p>
      )}
    </div>
  );
};

export default S2DateTime;
