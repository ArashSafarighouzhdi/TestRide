"use client";

import { useActionState } from "react";

import {
  RespondToBooking,
  type DecisionState,
} from "@/actions/dealer-booking-actions";
import { dangerButtonClass, successButtonClass } from "./fields";

const DecisionForm = ({
  bookingId,
  chosenDecision = null,
}: {
  bookingId: string;
  chosenDecision?: "approve" | "reject" | null;
}) => {
  const [state, formAction, pending] = useActionState<DecisionState, FormData>(
    RespondToBooking,
    null,
  );

  if (state?.success) {
    return (
      <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
        {state.success}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="bookingId" value={bookingId} />

      {chosenDecision && (
        <p className="rounded-2xl bg-[var(--value-box-bg)] px-4 py-3 text-sm text-[var(--heading-ink)] ring-1 ring-[var(--border)]">
          You chose <strong>{chosenDecision === "approve" ? "Approve" : "Reject"}</strong>{" "}
          in the email. Click it below to confirm.
        </p>
      )}

      <details className="group" open={chosenDecision === "reject"}>
        <summary className="cursor-pointer list-none text-sm font-bold text-[var(--accent-blue)]">
          <span className="group-open:hidden">+ Add a message to the customer</span>
          <span className="hidden group-open:inline">Message to the customer (optional)</span>
        </summary>
        <textarea
          name="message"
          rows={2}
          maxLength={1000}
          placeholder="e.g. We can help with that. See you then!"
          className="mt-2 block w-full rounded-xl border border-[var(--value-box-border)] bg-white px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
        />
      </details>

      {state?.error && (
        <p className="text-sm font-semibold text-red-600">{state.error}</p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          name="decision"
          value="approve"
          disabled={pending}
          autoFocus={chosenDecision === "approve"}
          className={`${successButtonClass} ${chosenDecision === "approve" ? "ring-4 ring-emerald-200" : ""}`}
        >
          {pending ? "Saving..." : "Approve"}
        </button>

        <button
          type="submit"
          name="decision"
          value="reject"
          disabled={pending}
          onClick={(event) => {
            if (!window.confirm("Reject this test ride request? The customer gets an email.")) {
              event.preventDefault();
            }
          }}
          autoFocus={chosenDecision === "reject"}
          className={`${dangerButtonClass} px-5! py-2.5! ${chosenDecision === "reject" ? "ring-4 ring-red-200" : ""}`}
        >
          Reject
        </button>
      </div>
    </form>
  );
};

export default DecisionForm;
