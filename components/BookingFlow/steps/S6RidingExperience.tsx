"use client";

import { useState } from "react";
import type { BookingAnswers, BookingStepProps } from "@/types/booking";

const EXPERIENCE_CHOICES = [
  "Beginner",
  "Less than 1 year",
  "1–3 years",
  "3–5 years",
  "More than 5 years",
];

const INTENTION_CHOICES = [
  "Yes, within 1 month",
  "Yes, within 3 months",
  "Yes, within 6 months",
  "Maybe later",
  "Just exploring",
];

type S6RidingExperienceProps = BookingStepProps & {
  initial?: BookingAnswers;
};

const S6RidingExperience = ({
  onContinue,
  initial,
}: S6RidingExperienceProps) => {
  const [experience, setExperience] = useState(
    initial?.experience && EXPERIENCE_CHOICES.includes(initial.experience)
      ? initial.experience
      : "",
  );
  const [motorcycleOwnership, setMotorcycleOwnership] = useState(
    initial?.ownsMotorcycle === undefined
      ? ""
      : initial.ownsMotorcycle
        ? "Yes"
        : "No",
  );
  const [intention, setIntention] = useState(
    initial?.purchaseIntention &&
      INTENTION_CHOICES.includes(initial.purchaseIntention)
      ? initial.purchaseIntention
      : "",
  );

  return (
    <div>
      <h3 className="font-bold text-[var(--heading-ink)]">
        Riding Experience & Purchase Plans
      </h3>

      <div className="mt-5 space-y-5">
        <div>
          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            How long have you been riding motorcycles?
          </label>

          <select
            value={experience}
            onChange={(event) => setExperience(event.target.value)}
            className="mt-2 w-full rounded-xl border border-[var(--border)] bg-white p-3 text-sm"
          >
            <option value="">Select experience</option>
            {EXPERIENCE_CHOICES.map((choice) => (
              <option key={choice} value={choice}>
                {choice}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            Do you currently own a motorcycle?
          </label>

          <select
            value={motorcycleOwnership}
            onChange={(event) => setMotorcycleOwnership(event.target.value)}
            className="mt-2 w-full rounded-xl border border-[var(--border)] bg-white p-3 text-sm"
          >
            <option value="">Select an option</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            Are you planning to buy a motorcycle?
          </label>

          <select
            value={intention}
            onChange={(event) => setIntention(event.target.value)}
            className="mt-2 w-full rounded-xl border border-[var(--border)] bg-white p-3 text-sm"
          >
            <option value="">Select an option</option>
            {INTENTION_CHOICES.map((choice) => (
              <option key={choice} value={choice}>
                {choice}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        disabled={!experience || !motorcycleOwnership || !intention}
        onClick={() =>
          onContinue({
            summary: `${experience} riding experience · ${
              motorcycleOwnership === "Yes"
                ? "Owns a motorcycle"
                : "Does not own a motorcycle"
            } · ${intention}`,
            answers: {
              experience,
              ownsMotorcycle: motorcycleOwnership === "Yes",
              purchaseIntention: intention,
            },
          })
        }
        className="mt-6 rounded-full bg-[var(--brand-orange)] px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-orange-hover)] active:scale-95 disabled:opacity-40"
      >
        Continue
      </button>
    </div>
  );
};

export default S6RidingExperience;
