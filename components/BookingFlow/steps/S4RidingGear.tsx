"use client";

import { useState } from "react";
import type { BookingStepProps } from "@/types/booking";

type GearRequirement = {
  equipment: string;
  requirement: "required" | "recommended";
};

type S4RidingGearProps = BookingStepProps & {
  gearRequirements?: GearRequirement[];
  initialGear?: string;
};

const GEAR_CHOICES = ["I have my own gear", "I need to borrow gear"];

const S4RidingGear = ({
  onContinue,
  gearRequirements = [],
  initialGear,
}: S4RidingGearProps) => {
  const [gear, setGear] = useState(
    initialGear && GEAR_CHOICES.includes(initialGear) ? initialGear : "",
  );

  return (
    <div>
      <h3 className="font-bold text-[var(--heading-ink)]">Riding Gear</h3>

      <p className="mt-2 text-sm text-[var(--label-ink)]">
        Please review the riding gear requirements for this test ride.
      </p>

      <div className="mt-5 space-y-3">
        {gearRequirements.map((item) => (
          <div
            key={item.equipment}
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-white p-3"
          >
            <span className="text-sm text-[var(--text-secondary)]">{item.equipment}</span>

            <span
              className={`text-xs font-semibold ${
                item.requirement === "required"
                  ? "text-[#D97706]"
                  : "text-[var(--label-ink)]"
              }`}
            >
              {item.requirement === "required" ? "Required" : "Recommended"}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-5 text-sm text-[var(--label-ink)]">
        Do you have your own riding gear?
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        {GEAR_CHOICES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setGear(item)}
            className={`rounded-xl border px-4 py-3 text-sm font-medium ${
              gear === item
                ? "border-[var(--accent-blue)] bg-[hsl(226_84%_52%/0.08)] text-[var(--accent-blue)]"
                : "border-[var(--border)] text-[var(--text-secondary)]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={!gear}
        onClick={() => onContinue({ summary: gear, answers: { gear } })}
        className="mt-6 rounded-full bg-[var(--brand-orange)] px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-orange-hover)] active:scale-95 disabled:opacity-40"
      >
        Continue
      </button>
    </div>
  );
};

export default S4RidingGear;
