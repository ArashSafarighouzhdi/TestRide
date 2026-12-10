"use client";

import { useActionState, useState } from "react";

import {
  UpdateContactDetails,
  type ContactDetailsState,
} from "@/actions/customer-profile-action";

type Contact = {
  phone: string;
  street: string;
  postcode: string;
  city: string;
  country: string;
};

const inputClass =
  "w-full rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm text-[var(--heading-ink)] outline-none focus:border-[var(--accent-blue)]";
const labelClass = "text-xs font-bold text-[var(--label-ink)]";
const factClass = "rounded-2xl bg-[var(--value-box-bg)] px-4 py-3 ring-1 ring-[var(--border)]";
const factLabelClass = "text-[10px] font-bold uppercase tracking-wider text-[var(--label-ink)]";

const ContactEditor = ({ contact }: { contact: Contact }) => {
  const [editing, setEditing] = useState(false);

  const save = async (previous: ContactDetailsState, formData: FormData) => {
    const result = await UpdateContactDetails(previous, formData);
    if (result?.success) setEditing(false);
    return result;
  };

  const [state, action, pending] = useActionState(save, null);

  const address = [
    contact.street,
    [contact.postcode, contact.city].filter(Boolean).join(" "),
    contact.country,
  ]
    .filter(Boolean)
    .join(", ");

  if (!editing) {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm text-[var(--heading-ink)]">Phone and address</h2>
            <p className="mt-0.5 text-xs text-[var(--label-ink)]">
              Optional. The dealer can call you about your test ride.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-full bg-white px-4 py-1.5 text-center text-xs font-bold text-[var(--accent-blue)] shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--accent-blue)]"
          >
            {contact.phone || address ? "Edit" : "Add"}
          </button>
        </div>

        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className={factClass}>
            <dt className={factLabelClass}>Phone</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--heading-ink)]">
              {contact.phone || <span className="font-normal text-[var(--text-muted)]">Not added</span>}
            </dd>
          </div>
          <div className={factClass}>
            <dt className={factLabelClass}>Address</dt>
            <dd className="mt-1 break-words text-sm font-semibold text-[var(--heading-ink)]">
              {address || <span className="font-normal text-[var(--text-muted)]">Not added</span>}
            </dd>
          </div>
        </dl>
        {state?.success && <p className="mt-2 text-xs font-semibold text-emerald-700">{state.success}</p>}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <h2 className="text-sm text-[var(--heading-ink)]">Phone and address</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 sm:col-span-2">
          <span className={labelClass}>Phone</span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            defaultValue={contact.phone}
            placeholder="+46 70 123 45 67"
            className={inputClass}
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className={labelClass}>Street address</span>
          <input
            name="street"
            autoComplete="street-address"
            defaultValue={contact.street}
            className={inputClass}
          />
        </label>
        <label className="block space-y-1">
          <span className={labelClass}>Postcode</span>
          <input
            name="postcode"
            autoComplete="postal-code"
            defaultValue={contact.postcode}
            className={inputClass}
          />
        </label>
        <label className="block space-y-1">
          <span className={labelClass}>City</span>
          <input
            name="city"
            autoComplete="address-level2"
            defaultValue={contact.city}
            className={inputClass}
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className={labelClass}>Country</span>
          <input
            name="country"
            autoComplete="country-name"
            defaultValue={contact.country}
            placeholder="Sweden"
            className={inputClass}
          />
        </label>
      </div>

      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-[var(--brand-orange)] px-5 py-2 text-center text-xs font-bold text-white disabled:opacity-60"
        >
          {pending ? "Saving..." : "Save"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          disabled={pending}
          className="rounded-full bg-white px-5 py-2 text-center text-xs font-bold text-[var(--heading-ink)] ring-1 ring-[var(--border)]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default ContactEditor;
