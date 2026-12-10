"use client";

import { useState } from "react";

import type { BookingStepProps } from "@/types/booking";
import type { Motorcycle } from "@/types/motorcycle";
import { LICENCE_ORIGINS, type LicenceOrigin } from "@/lib/booking/licence";

type S3DrivingLicenceProps = BookingStepProps & {
  motorcycle: Motorcycle;
  initialOrigin?: string;
};

const S3DrivingLicence = ({
  onContinue,
  motorcycle,
  initialOrigin,
}: S3DrivingLicenceProps) => {
  const [origin, setOrigin] = useState<LicenceOrigin | "">(
    LICENCE_ORIGINS.some((item) => item.value === initialOrigin)
      ? (initialOrigin as LicenceOrigin)
      : "",
  );
  const [confirmed, setConfirmed] = useState(false);

  const licenceCategories =
    motorcycle.licenceRequirements?.availableCategories?.join(" / ") ||
    motorcycle.licence ||
    "Licence category not specified";

  const chosen = LICENCE_ORIGINS.find((item) => item.value === origin);

  const handleContinue = () => {
    if (!chosen) return;

    onContinue({
      summary: `${chosen.short} · ${licenceCategories}`,
      answers: { licenceConfirmed: true, licenceCategories, licenceOrigin: chosen.value },
    });
  };

  return (
    <div>
      <h3 className="font-bold text-[var(--heading-ink)]">Driving Licence</h3>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--value-box-bg)] px-4 py-3">
        <p className="text-sm font-medium text-[var(--text-secondary)]">
          Required motorcycle licence category
        </p>
        <p className="mt-1 text-lg font-bold text-[var(--heading-ink)]">{licenceCategories}</p>
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-[var(--heading-ink)]">
          Where is your driving licence from?
        </legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {LICENCE_ORIGINS.map((item) => {
            const selected = origin === item.value;

            return (
              <label
                key={item.value}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  selected
                    ? "border-[var(--accent-blue)] bg-[hsl(226_84%_52%/0.08)] text-[var(--accent-blue)]"
                    : "border-[var(--border)] bg-white text-[var(--heading-ink)] hover:border-[var(--accent-blue)]"
                }`}
              >
                <input
                  type="radio"
                  name="licenceOrigin"
                  value={item.value}
                  checked={selected}
                  onChange={() => setOrigin(item.value)}
                  className="h-4 w-4 shrink-0 accent-[var(--accent-blue)]"
                />
                {item.label}
              </label>
            );
          })}
        </div>

        {chosen && (
          <p
            className={`mt-3 rounded-xl px-4 py-3 text-sm ring-1 ${
              chosen.value === "outside_eu"
                ? "bg-amber-50 text-amber-900 ring-amber-200"
                : "bg-[var(--value-box-bg)] text-[var(--text-secondary)] ring-[var(--border)]"
            }`}
          >
            {chosen.value === "outside_eu" && <strong>Passport needed. </strong>}
            {chosen.note}
          </p>
        )}
      </fieldset>

      <label className="mt-5 flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent-blue)]"
        />
        <span className="text-sm leading-6 text-[var(--text-secondary)]">
          I confirm that I hold a valid motorcycle driving licence in the
          required category shown above.
        </span>
      </label>

      <p
        role="note"
        className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold leading-6 text-red-700 ring-1 ring-red-200"
      >
        The dealer checks your licence when you arrive. If there is a legal
        problem with it, the dealer has the right to refuse the test ride.
      </p>

      <button
        type="button"
        disabled={!confirmed || !chosen}
        onClick={handleContinue}
        className="mt-5 rounded-full bg-[var(--brand-orange)] px-7 py-3 text-center text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-orange-hover)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Continue
      </button>
    </div>
  );
};

export default S3DrivingLicence;
