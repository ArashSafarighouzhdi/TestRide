"use client";

import { useState } from "react";
import type { BookingStepProps } from "@/types/booking";

const S7SpecialRequests = ({ onContinue }: BookingStepProps) => {
  const [hasRequest, setHasRequest] = useState<boolean | null>(null);
  const [request, setRequest] = useState("");

  const handleContinue = () => {
    onContinue({
      summary: hasRequest
        ? request.trim()
          ? `Special request: ${request.trim()}`
          : "Special request (no details provided)"
        : "No special requests",
      answers: {
        hasSpecialRequest: Boolean(hasRequest),
        specialRequest: hasRequest ? request.trim() : "",
      },
    });
  };

  return (
    <div>
      <h3 className="font-bold text-[var(--heading-ink)]">Special Requests</h3>

      <p className="mt-2 text-sm leading-6 text-[var(--label-ink)]">
        If you have any special requests, your booking will be finalised after
        the dealer reviews and approves your request. Otherwise, your booking
        will be completed online.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setHasRequest(true)}
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            hasRequest === true
              ? "border-[var(--accent-blue)] bg-[hsl(226_84%_52%/0.08)] text-[var(--accent-blue)]"
              : "border-[var(--border)] text-[var(--text-secondary)]"
          }`}
        >
          I have a special request
        </button>

        <button
          type="button"
          onClick={() => {
            setHasRequest(false);
            setRequest("");
          }}
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            hasRequest === false
              ? "border-[var(--accent-blue)] bg-[hsl(226_84%_52%/0.08)] text-[var(--accent-blue)]"
              : "border-[var(--border)] text-[var(--text-secondary)]"
          }`}
        >
          No special requests
        </button>
      </div>

      {hasRequest === true && (
        <div className="mt-5">
          <label
            htmlFor="special-request"
            className="mb-2 block text-sm font-medium text-[var(--text-secondary)]"
          >
            Please describe your request
          </label>

          <textarea
            id="special-request"
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            maxLength={1000}
            rows={5}
            placeholder="Write your request here..."
            className="w-full rounded-xl border border-[var(--border)] p-3 text-sm text-[var(--text-secondary)] outline-none focus:border-[var(--accent-blue)]"
          />

          <p className="mt-1 text-right text-xs text-[var(--label-ink)]">
            {request.length}/1000
          </p>
        </div>
      )}

      <button
        type="button"
        disabled={hasRequest === null}
        onClick={handleContinue}
        className="mt-6 rounded-full bg-[var(--brand-orange)] px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-orange-hover)] active:scale-95 transition hover:bg-[var(--brand-orange-hover)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        Continue
      </button>
    </div>
  );
};

export default S7SpecialRequests;
