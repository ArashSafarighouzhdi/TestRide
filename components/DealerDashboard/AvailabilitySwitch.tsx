"use client";

import { useActionState } from "react";

import { SetAvailability } from "@/actions/dealer-motorcycle-actions";

const AvailabilitySwitch = ({
  dealerMotorcycleId,
  available,
  canTurnOn = true,
}: {
  dealerMotorcycleId: string;
  available: boolean;
  canTurnOn?: boolean;
}) => {
  const locked = !available && !canTurnOn;

  const [state, formAction, pending] = useActionState(SetAvailability, null);

  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <input type="hidden" name="dealerMotorcycleId" value={dealerMotorcycleId} />
      <input type="hidden" name="available" value={available ? "false" : "true"} />
      <button
        type="submit"
        disabled={pending || locked}
        title={locked ? "Finish the setup first" : undefined}
        role="switch"
        aria-checked={available}
        className="group inline-flex items-center gap-3 text-sm font-bold text-[var(--heading-ink)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span
          className={`relative h-7 w-12 rounded-full transition ${
            available ? "bg-emerald-500" : "bg-slate-300"
          }`}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
              available ? "left-6" : "left-1"
            }`}
          />
        </span>
        {pending ? "Saving..." : available ? "Bookings on" : "Bookings off"}
      </button>
      {locked && (
        <span className="text-xs text-[var(--label-ink)]">Finish the setup first</span>
      )}
      {state?.error && (
        <span className="text-xs font-semibold text-red-600">{state.error}</span>
      )}
    </form>
  );
};

export default AvailabilitySwitch;
