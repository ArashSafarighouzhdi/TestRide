import { getCustomerAccount } from "@/lib/customer/account";
import { getCustomerCounts } from "@/lib/customer/bookings";
import { adminClient } from "@/lib/supabase/adminClient";
import { decryptPersonalNumber } from "@/lib/bankid/crypto";
import CustomerShell from "@/components/CustomerShell";
import AvatarEditor from "@/components/CustomerProfile/AvatarEditor";
import EmailEditor from "@/components/CustomerProfile/EmailEditor";
import ContactEditor from "@/components/CustomerProfile/ContactEditor";
import { formatDate } from "@/components/CustomerBookings/format";

export const dynamic = "force-dynamic";

const factClass = "rounded-2xl bg-[var(--value-box-bg)] px-4 py-3 ring-1 ring-[var(--border)]";
const factLabelClass = "text-[10px] font-bold uppercase tracking-wider text-[var(--label-ink)]";

const CustomerProfilePage = async () => {
  const { supabase, user, profile, firstName, fullName, initials, email, avatarUrl } =
    await getCustomerAccount();

  const [counts, identityResult, historyResult] = await Promise.all([
    getCustomerCounts(user.id),
    (adminClient as any)
      .from("bankid_customer_identity")
      .select("personal_number_encrypted")
      .eq("customer_id", user.id)
      .maybeSingle(),
    supabase
      .from("customer_email_history")
      .select("id, email, valid_from, valid_until")
      .eq("customer_id", user.id)
      .order("valid_from", { ascending: false }),
  ]);

  if (identityResult.error) {
    throw new Error(`Could not load BankID identity: ${identityResult.error.message}`);
  }

  if (!identityResult.data?.personal_number_encrypted) {
    throw new Error("Verified BankID identity not found.");
  }

  const personalNumber = decryptPersonalNumber(identityResult.data.personal_number_encrypted);
  const emailHistory = historyResult.data ?? [];

  return (
    <CustomerShell
      active="profile"
      firstName={firstName}
      upcoming={counts.upcoming}
      toRate={counts.toRate}
    >
      <section className="dt-card overflow-hidden">
        <div className="border-b border-[var(--border)] px-5 py-4">
          <h1 className="text-lg text-[var(--heading-ink)]">My Profile</h1>
          <p className="mt-0.5 text-sm text-[var(--label-ink)]">Your details from BankID</p>
        </div>

        <div className="border-b border-[var(--border)] p-5">
          <AvatarEditor
            userId={user.id}
            url={avatarUrl}
            initials={initials}
            name={fullName || "Your photo"}
          />
        </div>

        <dl className="grid gap-3 p-5 sm:grid-cols-3">
          <div className={factClass}>
            <dt className={factLabelClass}>Full name</dt>
            <dd className="mt-1 break-words text-sm font-semibold text-[var(--heading-ink)]">
              {fullName || "Not available"}
            </dd>
          </div>
          <div className={factClass}>
            <dt className={factLabelClass}>Personal identity number</dt>
            <dd className="mt-1 font-mono text-sm font-semibold tracking-wide text-[var(--heading-ink)]">
              {personalNumber}
            </dd>
          </div>
          <div className={factClass}>
            <dt className={factLabelClass}>Email address</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--heading-ink)]">
              <EmailEditor email={email} />
            </dd>
          </div>
        </dl>

        <div className="border-t border-[var(--border)] px-5 py-4">
          <ContactEditor
            contact={{
              phone: profile.phone ?? "",
              street: profile.street ?? "",
              postcode: profile.postcode ?? "",
              city: profile.city ?? "",
              country: profile.country ?? "",
            }}
          />
        </div>

        {emailHistory.length > 0 && (
          <div className="border-t border-[var(--border)] px-5 py-4">
            <h2 className="text-sm text-[var(--heading-ink)]">Email history</h2>
            <p className="mt-0.5 text-xs text-[var(--label-ink)]">
              Emails always go to your current address. Each booking shows the
              email it was made with.
            </p>
            <ul className="mt-3 divide-y divide-[var(--border)] overflow-hidden rounded-2xl ring-1 ring-[var(--border)]">
              {emailHistory.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 text-sm"
                >
                  <span className="break-all font-semibold text-[var(--heading-ink)]">
                    {entry.email}
                    {!entry.valid_until && (
                      <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        Current
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-[var(--label-ink)]">
                    {formatDate(entry.valid_from)} –{" "}
                    {entry.valid_until ? formatDate(entry.valid_until) : "now"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </CustomerShell>
  );
};

export default CustomerProfilePage;
