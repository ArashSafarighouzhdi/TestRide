"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { DealerSignUp } from "@/actions/dealer-signup-action";
import AuthShell, {
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/AuthShell";

const DealerRegisterPage = () => {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    setError("");
    setMessage("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);

    try {
      const result = await DealerSignUp(formData);

      if (result?.error) {
        setError(result.error);
        return;
      }

      if (result?.message) {
        setMessage(result.message);
        setSubmitted(true);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = authInputClass;
  const labelClass = authLabelClass;

  return (
    <AuthShell
      area="Testride Dealer Area"
      headline="Offer test rides"
      highlight="to new riders."
      intro="Register your dealership, add your motorcycles and opening hours, and receive test ride bookings."
      tagline="Register. Get approved. Ride."
      taglineNote="Applications are reviewed before activation."
    >

        {submitted ? (
          <div className="py-12 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-sm">
              <svg
                className="h-8 w-8 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>

            <h2 className="mt-6 text-2xl text-[var(--heading-ink)]">
              Application Submitted!
            </h2>

            <p className="mt-4 text-sm leading-6 text-[var(--label-ink)]">{message}</p>

            <p className="mt-3 text-sm leading-6 text-[var(--label-ink)]">
              We&apos;ll notify you by email once your application has been
              reviewed.
            </p>

            <Link
              href="/"
              className={`mt-8 ${authSecondaryButtonClass}`}
            >
              Back to Home
            </Link>
          </div>
        ) : (
          <>
            <p className="dt-eyebrow">Register Dealership</p>

            <h2 className="mt-2 text-3xl text-[var(--heading-ink)]">
              Create your account
            </h2>

            <p className="mt-3 text-sm leading-6 text-[var(--label-ink)]">
              Register your dealership to join TESTRIDE and offer motorcycle
              test rides.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <section className="space-y-4 rounded-[22px] bg-[var(--value-box-bg)] p-5 ring-1 ring-[var(--border)]">
                <h3 className="dt-eyebrow">
                  Account Owner
                </h3>

                <div>
                  <label className={labelClass}>First Name</label>
                  <input
                    name="firstName"
                    required
                    minLength={2}
                    autoComplete="given-name"
                    className={inputClass}
                    placeholder="First name"
                  />
                </div>

                <div>
                  <label className={labelClass}>Last Name</label>
                  <input
                    name="lastName"
                    required
                    minLength={2}
                    autoComplete="family-name"
                    className={inputClass}
                    placeholder="Last name"
                  />
                </div>

                <div>
                  <label className={labelClass}>Email address</label>
                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    className={inputClass}
                    placeholder="dealer@example.com"
                  />
                </div>

                <div>
                  <label className={labelClass}>Password</label>
                  <input
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={inputClass}
                    placeholder="At least 8 characters"
                  />
                </div>

                <div>
                  <label className={labelClass}>Confirm Password</label>
                  <input
                    name="confirmPassword"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={inputClass}
                    placeholder="Confirm your password"
                  />
                </div>
              </section>

              <section className="space-y-4 rounded-[22px] bg-[var(--value-box-bg)] p-5 ring-1 ring-[var(--border)]">
                <h3 className="dt-eyebrow">
                  Dealership Information
                </h3>

                <div>
                  <label className={labelClass}>Dealership Name</label>
                  <input
                    name="dealerName"
                    required
                    minLength={2}
                    className={inputClass}
                    placeholder="Your dealership name"
                  />
                </div>

                <div>
                  <label className={labelClass}>Phone Number</label>
                  <input
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    className={inputClass}
                    placeholder="+46 ..."
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Website{" "}
                    <span className="font-normal text-[var(--text-muted)]">
                      (Optional)
                    </span>
                  </label>
                  <input
                    name="website"
                    type="url"
                    className={inputClass}
                    placeholder="https://example.com"
                  />
                </div>
              </section>

              <section className="space-y-4 rounded-[22px] bg-[var(--value-box-bg)] p-5 ring-1 ring-[var(--border)]">
                <h3 className="dt-eyebrow">
                  Business Address
                </h3>

                <div>
                  <label className={labelClass}>Street Address</label>
                  <input
                    name="street"
                    required
                    className={inputClass}
                    placeholder="Street and number"
                  />
                </div>

                <div>
                  <label className={labelClass}>Postcode</label>
                  <input
                    name="postcode"
                    required
                    autoComplete="postal-code"
                    className={inputClass}
                    placeholder="Postcode"
                  />
                </div>

                <div>
                  <label className={labelClass}>City</label>
                  <input
                    name="city"
                    required
                    autoComplete="address-level2"
                    className={inputClass}
                    placeholder="City"
                  />
                </div>

                <div>
                  <label className={labelClass}>Country</label>
                  <input
                    name="country"
                    required
                    defaultValue="Sweden"
                    autoComplete="country-name"
                    className={inputClass}
                  />
                </div>
              </section>

              {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className={authPrimaryButtonClass}
              >
                {loading ? "Creating account..." : "Create Account"}
              </button>

              <div className="pt-2 text-center">
                <p className="text-sm text-[var(--label-ink)]">
                  Already have an account?
                </p>

                <Link
                  href="/dealer/login"
                  className={`mt-3 ${authSecondaryButtonClass}`}
                >
                  Login
                </Link>
              </div>
            </form>
          </>
        )}
    </AuthShell>
  );
};

export default DealerRegisterPage;
