"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { EMAIL_PATTERN } from "@/actions/schemas";
import { emailChangeNotice } from "@/lib/customer/emailChange";

const EmailEditor = ({ email }: { email: string }) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(email);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const next = value.trim();
  const valid = EMAIL_PATTERN.test(next);
  const changed = next.toLowerCase() !== email.trim().toLowerCase();

  const close = () => {
    setEditing(false);
    setConfirming(false);
    setValue(email);
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: next }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not save your email.");
      }

      setEditing(false);
      setConfirming(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your email.");
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="break-all">{email || "No email yet"}</span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rounded-full bg-white px-3 py-1 text-center text-xs font-bold text-[var(--accent-blue)] shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--accent-blue)]"
        >
          {email ? "Change" : "Add"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <input
        type="email"
        value={value}
        autoComplete="email"
        onChange={(event) => {
          setValue(event.target.value);
          setConfirming(false);
          setError("");
        }}
        aria-label="New email address"
        className="w-full rounded-xl border border-[var(--value-box-border)] bg-white px-3.5 py-2.5 text-sm font-normal outline-none"
      />

      {confirming ? (
        <div className="rounded-xl bg-amber-50 p-3 text-sm font-normal leading-6 text-amber-900 ring-1 ring-amber-200">
          {email ? emailChangeNotice(email, next) : `Your emails will go to ${next}.`}
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="rounded-full bg-[var(--brand-orange)] px-4 py-2 text-center text-xs font-bold text-white disabled:opacity-60"
            >
              {saving ? "Saving..." : "Yes, change my email"}
            </button>
            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="rounded-full bg-white px-4 py-2 text-center text-xs font-bold text-[var(--heading-ink)] ring-1 ring-[var(--border)]"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={!valid || !changed}
            className="rounded-full bg-[var(--brand-orange)] px-4 py-2 text-center text-xs font-bold text-white disabled:opacity-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={close}
            className="rounded-full bg-white px-4 py-2 text-center text-xs font-bold text-[var(--heading-ink)] ring-1 ring-[var(--border)]"
          >
            Cancel
          </button>
        </div>
      )}

      {next && !valid && (
        <p className="text-xs font-normal text-red-600">Please enter a valid email address.</p>
      )}
      {error && <p className="text-xs font-normal text-red-600">{error}</p>}
    </div>
  );
};

export default EmailEditor;
