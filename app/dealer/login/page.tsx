"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { DealerLogIn } from "@/actions/dealer-login-action";
import AuthShell, {
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/AuthShell";

const DealerLoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    formData.set(
      "next",
      new URLSearchParams(window.location.search).get("next") ?? "",
    );
    const result = await DealerLogIn(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  };

  return (
    <AuthShell
      area="Testride Dealer Area"
      headline="Your test rides,"
      highlight="all in one place."
      intro="Log in to manage your motorcycles, opening hours and test ride bookings."
      tagline="Manage. Confirm. Ride."
      taglineNote="Everything your dealership needs for test rides."
    >
      <div className="mb-8 short:mb-3">
        <p className="dt-eyebrow">Dealer Login</p>
        <h2 className="mt-2 text-3xl text-[var(--heading-ink)] short:mt-1">Welcome back</h2>
        <p className="mt-3 text-sm short:mt-1.5 leading-6 text-[var(--label-ink)]">
          Log in with the email and password of your dealer account.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-[22px] bg-[var(--value-box-bg)] p-5 ring-1 ring-[var(--border)] sm:p-6 short:space-y-3 short:p-4!"
      >
        <div>
          <label className={authLabelClass}>Email address</label>
          <input
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="dealer@example.com"
            autoComplete="email"
            className={authInputClass}
            required
          />
        </div>

        <div>
          <label className={authLabelClass}>Password</label>
          <input
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            className={authInputClass}
            required
          />
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>
        )}

        <button type="submit" disabled={loading} className={authPrimaryButtonClass}>
          {loading ? "Logging in..." : "Login to Dealer Area"}
        </button>
      </form>

      <div className="mt-7 text-center short:mt-2">
        <p className="text-sm text-[var(--label-ink)]">
          New dealer? Don&apos;t have an account yet?
        </p>

        <Link href="/dealer/register" className={`mt-3 short:mt-2 ${authSecondaryButtonClass}`}>
          Register Your Dealership
        </Link>
      </div>
    </AuthShell>
  );
};

export default DealerLoginPage;
