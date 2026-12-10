"use client";

import { useEffect, useState } from "react";
import type { BookingSelection } from "@/types/booking";
import { EMAIL_PATTERN } from "@/actions/schemas";
import { emailChangeNotice } from "@/lib/customer/emailChange";

type Props = {
  completedSteps: Record<number, BookingSelection>;
  onConfirm: () => void;
};

type CustomerProfile = {
  firstName: string;
  lastName: string;
  fullName: string;
  personalNumber: string;
  email: string;
};

const steps = [
  "Date & Time",
  "Driving Licence",
  "Riding Gear",
  "Riding Experience & Purchase Plans",
  "Special Requests",
];


const S8Review = ({ completedSteps, onConfirm }: Props) => {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [email, setEmail] = useState("");
  const [savedEmail, setSavedEmail] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmChange, setConfirmChange] = useState(false);
  const [identityConfirmed, setIdentityConfirmed] = useState(false);
  const [emailSaved, setEmailSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const allStepsCompleted = steps.every((_, index) =>
    Boolean(completedSteps[index]?.summary?.trim()),
  );

  const normalizedEmail = email.trim();
  const emailIsValid = EMAIL_PATTERN.test(normalizedEmail);
  const showEmailError = normalizedEmail.length > 0 && !emailIsValid;

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const response = await fetch("/api/customer/profile", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Could not load your profile.");
        }

        if (cancelled) return;

        setProfile(data);
        setEmail(data.email || "");
        setSavedEmail(data.email || "");
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load your profile.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const requestSave = () => {
    if (!emailIsValid) {
      setError("Please enter a valid email address.");
      return;
    }

    const changed =
      savedEmail &&
      normalizedEmail.toLowerCase() !== savedEmail.trim().toLowerCase();

    if (savedEmail && !changed) {
      setEmailSaved(true);
      setEditing(false);
      return;
    }

    if (changed && !confirmChange) {
      setConfirmChange(true);
      return;
    }

    void saveEmail();
  };

  const saveEmail = async () => {

    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not save your email.");
      }

      setEmail(data.email || normalizedEmail);
      setSavedEmail(data.email || normalizedEmail);
      setEmailSaved(true);
      setEditing(false);
      setConfirmChange(false);
    } catch (err) {
      setEmailSaved(false);
      setError(
        err instanceof Error ? err.message : "Could not save your email.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div>
        <h3 className="font-bold text-[var(--heading-ink)]">Review Your Booking</h3>

        <p className="mt-2 text-sm leading-6 text-[var(--label-ink)]">
          Please review all your personal and booking information before
          confirming and signing with BankID.
        </p>
      </div>

      <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--value-box-bg)] p-4">
        <h4 className="text-sm font-bold text-[var(--heading-ink)]">
          BankID Verified Identity
        </h4>

        {loading ? (
          <p className="mt-3 text-sm text-[var(--label-ink)]">
            Loading your verified information...
          </p>
        ) : profile ? (
          <div className="mt-4 space-y-3">
            <div>
              <p className="text-xs font-medium text-[var(--label-ink)]">Full name</p>
              <p className="mt-1 text-sm font-semibold text-[var(--heading-ink)]">
                {profile.fullName}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--label-ink)]">
                Personal identity number (Personnummer)
              </p>
              <p className="mt-1 font-mono text-sm font-semibold tracking-wide text-[var(--heading-ink)]">
                {profile.personalNumber}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-red-600">
            Could not retrieve your verified identity information.
          </p>
        )}
      </div>

      <div className="mt-5 divide-y divide-[var(--border)]">
        <h4 className="pb-2 text-sm font-bold text-[var(--heading-ink)]">
          Booking Details
        </h4>

        {steps.map((label, index) => (
          <div
            key={label}
            className="flex items-start justify-between gap-4 py-2.5"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--heading-ink)]">{label}</p>

              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--label-ink)]">
                {completedSteps[index]?.summary || "Not completed"}
              </p>
            </div>

            <span
              className={`shrink-0 text-xs font-semibold ${
                completedSteps[index]?.summary
                  ? "text-green-700"
                  : "text-red-600"
              }`}
            >
              {completedSteps[index]?.summary ? "Completed" : "Missing"}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-[var(--border)] bg-white p-4">
        {savedEmail && !editing ? (
          <>
            <p className="text-sm font-semibold text-[var(--heading-ink)]">
              Email address
            </p>
            <p className="mt-1 text-xs leading-5 text-[var(--label-ink)]">
              Your booking confirmation and messages go to:
            </p>
            <p className="mt-3 break-all rounded-xl bg-[var(--value-box-bg)] px-4 py-3 text-sm font-semibold text-[var(--heading-ink)] ring-1 ring-[var(--border)]">
              {savedEmail}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setEmail(savedEmail);
                  setEmailSaved(true);
                  setError("");
                }}
                disabled={emailSaved}
                className="w-full rounded-xl bg-[var(--accent-blue)] px-4 py-3 text-center text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-default disabled:bg-emerald-600 disabled:opacity-100"
              >
                {emailSaved ? "Email confirmed ✓" : "Use this email"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setEmailSaved(false);
                  setIdentityConfirmed(false);
                  setError("");
                }}
                className="w-full rounded-xl border border-[var(--accent-blue)] px-4 py-3 text-center text-sm font-semibold text-[var(--accent-blue)] transition hover:bg-[hsl(226_84%_52%/0.06)]"
              >
                Change email
              </button>
            </div>
          </>
        ) : (
          <>
            <label
              htmlFor="customer-email"
              className="block text-sm font-semibold text-[var(--heading-ink)]"
            >
              Email address
            </label>

            <p className="mt-1 text-xs leading-5 text-[var(--label-ink)]">
              We will use this email for your booking confirmation and
              communication.
            </p>

            <input
              id="customer-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailSaved(false);
                setConfirmChange(false);
                setError("");
              }}
              placeholder="Enter your email address"
              aria-invalid={showEmailError}
              className={`mt-3 w-full rounded-xl border px-4 py-3 text-sm text-[var(--heading-ink)] outline-none transition focus:ring-2 focus:ring-[var(--accent-blue)]/10 ${
                showEmailError
                  ? "border-red-500 focus:border-red-500"
                  : "border-[var(--border)] focus:border-[var(--accent-blue)]"
              }`}
            />

            {showEmailError && (
              <p className="mt-2 text-xs text-red-600" role="alert">
                Please enter a valid email address.
              </p>
            )}

            {confirmChange ? (
              <div className="mt-3 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
                <p className="text-sm leading-6 text-amber-900">
                  {emailChangeNotice(savedEmail, normalizedEmail)}
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={requestSave}
                    disabled={saving}
                    className="w-full rounded-xl bg-[var(--accent-blue)] px-4 py-3 text-center text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Yes, change my email"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmChange(false);
                      setEditing(false);
                      setEmail(savedEmail);
                    }}
                    disabled={saving}
                    className="w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 text-center text-sm font-semibold text-[var(--heading-ink)] transition hover:bg-[var(--value-box-bg)]"
                  >
                    Keep {savedEmail}
                  </button>
                </div>
              </div>
            ) : (
              <div className={`mt-3 grid gap-2 ${savedEmail ? "sm:grid-cols-2" : ""}`}>
                <button
                  type="button"
                  onClick={requestSave}
                  disabled={saving || !emailIsValid || emailSaved}
                  className="w-full rounded-xl border border-[var(--accent-blue)] px-4 py-3 text-center text-sm font-semibold text-[var(--accent-blue)] transition hover:bg-[hsl(226_84%_52%/0.06)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : emailSaved ? "Email Saved ✓" : "Save Email"}
                </button>
                {savedEmail && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setEmail(savedEmail);
                      setError("");
                    }}
                    className="w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 text-center text-sm font-semibold text-[var(--heading-ink)] transition hover:bg-[var(--value-box-bg)]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--value-box-bg)] p-4">
        <input
          type="checkbox"
          checked={identityConfirmed}
          onChange={(event) => setIdentityConfirmed(event.target.checked)}
          disabled={!profile || loading || !allStepsCompleted || !emailSaved}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-blue)]"
        />

        <span className="text-sm leading-6 text-[var(--heading-ink)]">
          I confirm that all the information provided above, including my
          verified identity details and booking information, is correct.
        </span>
      </label>

      {error && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {!allStepsCompleted && (
        <p className="mt-4 text-sm text-red-600">
          Please complete all booking steps before continuing.
        </p>
      )}

      <button
        type="button"
        onClick={onConfirm}
        disabled={
          !allStepsCompleted ||
          !profile ||
          !identityConfirmed ||
          !emailSaved ||
          !emailIsValid ||
          loading ||
          saving
        }
        className="mt-6 flex h-[62px] w-full items-center justify-center gap-4 rounded-[22px] bg-[#203F50] px-6 text-white shadow-[0_12px_22px_rgba(24,62,79,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#183747] hover:shadow-[0_15px_26px_rgba(24,62,79,0.28)] active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <img
          src="/bankid-logo-white.svg"
          alt="BankID"
          className="h-12 w-auto shrink-0 object-contain"
        />

        <span className="text-[15px] font-extrabold tracking-[-0.2px]">
          Continue with BankID Sign
        </span>
      </button>
    </div>
  );
};

export default S8Review;
