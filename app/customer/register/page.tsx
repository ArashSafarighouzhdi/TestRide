"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { SignUp } from "@/actions/signup-action";

const CustomerRegisterPage = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);

    const result = await SignUp(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    if (result?.message) {
      setMessage(result.message);
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-1 items-center justify-center bg-[#F4F5FA] px-4 py-8">
      <div className="w-full max-w-md rounded-[32px] border border-[#E8EAF0] bg-white px-8 py-10 shadow-[0_12px_30px_rgba(15,23,41,0.07)] sm:px-10">
        <Link
          href="/"
          className="text-xl font-extrabold text-[var(--brand-navy)]"
        >
          TEST<span className="text-[var(--brand-orange)]">RIDE</span>
        </Link>

        <p className="mt-8 text-sm font-bold uppercase tracking-wider text-[var(--brand-orange)]">
          CUSTOMER AREA
        </p>

        <h1 className="mt-2 text-3xl font-bold text-[var(--heading-ink)]">
          Create your account
        </h1>

        <p className="mt-3 text-sm leading-6 text-[#68738D]">
          Create an account to explore motorcycles and book your next test ride.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-[var(--heading-ink)]">
                First name
              </label>
              <input
                name="firstName"
                type="text"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                placeholder="First name"
                autoComplete="given-name"
                className="w-full rounded-xl border border-[#DDE1EA] bg-[#F8F9FC] px-3 py-3 text-sm outline-none transition focus:border-[#203F50] focus:ring-2 focus:ring-[#203F50]/10"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[var(--heading-ink)]">
                Last name
              </label>
              <input
                name="lastName"
                type="text"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                placeholder="Last name"
                autoComplete="family-name"
                className="w-full rounded-xl border border-[#DDE1EA] bg-[#F8F9FC] px-3 py-3 text-sm outline-none transition focus:border-[#203F50] focus:ring-2 focus:ring-[#203F50]/10"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[var(--heading-ink)]">
              Email address
            </label>
            <input
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full rounded-xl border border-[#DDE1EA] bg-[#F8F9FC] px-4 py-3 outline-none transition focus:border-[#203F50] focus:ring-2 focus:ring-[#203F50]/10"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[var(--heading-ink)]">
              Password
            </label>
            <input
              name="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              className="w-full rounded-xl border border-[#DDE1EA] bg-[#F8F9FC] px-4 py-3 outline-none transition focus:border-[#203F50] focus:ring-2 focus:ring-[#203F50]/10"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[var(--heading-ink)]">
              Confirm password
            </label>
            <input
              name="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Confirm your password"
              autoComplete="new-password"
              className="w-full rounded-xl border border-[#DDE1EA] bg-[#F8F9FC] px-4 py-3 outline-none transition focus:border-[#203F50] focus:ring-2 focus:ring-[#203F50]/10"
              required
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          {message && <p className="text-sm text-green-700">{message}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#203F50] py-4 font-bold text-white shadow-[0_10px_20px_rgba(32,63,80,0.22)] transition hover:bg-[#172F3D] hover:shadow-lg active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <div className="mt-8 border-t border-[#E5E7ED] pt-6 text-center">
          <p className="text-sm text-[#68738D]">Already have an account?</p>

          <Link
            href="/customer/login"
            className="mt-2 inline-block rounded-full px-6 py-2.5 text-center text-sm font-bold text-[#203F50] transition hover:bg-[#F0F3F6] hover:text-[var(--brand-orange)]"
          >
            Login
          </Link>
        </div>
      </div>
    </main>
  );
};

export default CustomerRegisterPage;
