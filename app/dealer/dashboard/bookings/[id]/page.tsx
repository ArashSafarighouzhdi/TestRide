import Link from "next/link";
import { notFound } from "next/navigation";

import { getDealerContext } from "@/lib/dealer/context";
import {
  formatDate,
  formatDateTime,
  formatTestRideTime,
  withVersion,
} from "@/lib/booking/format";
import StatusBadge from "@/components/DealerDashboard/StatusBadge";
import Window from "@/components/DealerDashboard/Window";
import DecisionForm from "@/components/DealerDashboard/DecisionForm";
import ActionForm from "@/components/DealerDashboard/ActionForm";
import BookingActionButton from "@/components/DealerDashboard/BookingActionButton";
import StarInput from "@/components/DealerDashboard/StarInput";
import Stars from "@/components/DealerDashboard/Stars";
import {
  dangerButtonClass,
  inputClass,
  navyButtonClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/DealerDashboard/fields";
import {
  ChangeBookingStatus,
  RateCustomer,
} from "@/actions/dealer-booking-actions";
import type { BookingAnswers } from "@/types/booking";
import { licenceOriginLabel } from "@/lib/booking/licence";

type Snapshot = Record<string, unknown>;

type CustomerHistory = {
  total: number;
  completed: number;
  cancelled: number;
  rejected: number;
  no_shows: number;
  dealers: number;
  ratings: number;
  average_rating: number | null;
  notes: { created_at: string; dealer: string; overall: number; note: string }[];
};

const average = (values: (number | null)[]) => {
  const numbers = values.filter((value): value is number => value !== null);
  return numbers.length
    ? numbers.reduce((sum, value) => sum + value, 0) / numbers.length
    : null;
};

const listText = (value: unknown) => {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  if (typeof value === "string") return value;
  return null;
};

const Fact = ({ label, value }: { label: string; value: React.ReactNode }) => {
  const empty = value === null || value === undefined || value === "";

  return (
    <div className="rounded-2xl bg-[var(--value-box-bg)] px-4 py-3 ring-1 ring-[var(--border)]">
      <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--label-ink)]">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-semibold text-[var(--heading-ink)]">
        {empty ? "—" : value}
      </dd>
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => {
  if (value === null || value === undefined || value === "") return null;

  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-5 py-2.5 text-sm">
      <dt className="text-[var(--label-ink)]">{label}</dt>
      <dd className="text-right font-semibold text-[var(--heading-ink)]">{value}</dd>
    </div>
  );
};

const DealerBookingDetailsPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ decision?: string | string[] }>;
}) => {
  const { id } = await params;
  const { decision } = await searchParams;
  const chosenDecision =
    decision === "approve" || decision === "reject" ? decision : null;

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    notFound();
  }

  const { supabase, dealer } = await getDealerContext();

  const { data: booking, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", id)
    .eq("dealer_id", dealer.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the booking: ${error.message}`);
  }

  if (!booking) {
    notFound();
  }

  const [
    customerResult,
    historyResult,
    feedbackResult,
    ratingsResult,
    customerBookingsResult,
    overallHistoryResult,
  ] = await Promise.all([
    supabase
      .from("customer_profiles")
      .select(
        "first_name, last_name, date_of_birth, email, phone, street, postcode, city, country",
      )
      .eq("user_id", booking.customer_id)
      .maybeSingle(),
    supabase
      .from("booking_status_history")
      .select("id, new_status, change_note, changed_at")
      .eq("booking_id", booking.id)
      .order("changed_at", { ascending: true }),
    supabase
      .from("booking_feedback")
      .select("overall_rating, motorcycle_rating, dealer_service_rating, motorcycle_comments, additional_comments, created_at")
      .eq("booking_id", booking.id)
      .maybeSingle(),
    supabase
      .from("dealer_customer_ratings")
      .select("booking_id, overall_rating, punctuality_rating, motorcycle_care_rating, communication_rating, dealer_notes, created_at")
      .eq("customer_id", booking.customer_id)
      .eq("dealer_id", dealer.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("bookings")
      .select("id, status, test_ride_ends_at, checked_in_at")
      .eq("customer_id", booking.customer_id)
      .eq("dealer_id", dealer.id),
    supabase.rpc("get_customer_history", {
      p_customer_id: booking.customer_id,
    }),
  ]);

  if (customerResult.error) {
    console.error("Could not load customer:", customerResult.error.message);
  }
  if (overallHistoryResult.error) {
    console.error("Could not load customer history:", overallHistoryResult.error.message);
  }

  const customer = customerResult.data;
  const feedback = feedbackResult.data;
  const ratings = ratingsResult.data ?? [];
  const thisRating = ratings.find((r) => r.booking_id === booking.id);
  const customerBookings = customerBookingsResult.data ?? [];
  const nowMs = new Date().getTime();
  const noShows = customerBookings.filter(
    (b) =>
      b.status === "confirmed" &&
      !b.checked_in_at &&
      new Date(b.test_ride_ends_at).getTime() < nowMs,
  ).length;
  const overall = overallHistoryResult.data as CustomerHistory | null;
  const history = historyResult.data ?? [];
  const motorcycle = (booking.motorcycle_snapshot ?? {}) as Snapshot;
  const answers = (booking.form_answers ?? {}) as BookingAnswers & Snapshot;
  const status = booking.status;
  const pending = status === "pending_dealer_confirmation";
  const confirmed = status === "confirmed";
  const canCancel = pending || confirmed;
  const specialRequest = booking.additional_comments || answers.specialRequest || null;
  const customerName =
    `${customer?.first_name ?? ""} ${customer?.last_name ?? ""}`.trim() ||
    "Customer";
  const average_here = average(ratings.map((r) => r.overall_rating));

  return (
    <div className="space-y-6">
      <Link href="/dealer/dashboard/bookings" className={secondaryButtonClass}>
        All bookings
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <section className="dt-card p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={status} />
            <span className="font-mono text-xs text-[var(--label-ink)]">
              {booking.booking_reference}
            </span>
          </div>

          <h1 className="mt-3 text-[var(--heading-ink)]">{customerName}</h1>
          <p className="mt-1 text-[var(--label-ink)]">
            {withVersion(String(motorcycle.display_name ?? "Motorcycle"), motorcycle)}
          </p>
          <p className="font-display mt-4 text-lg text-[var(--heading-ink)]">
            {formatTestRideTime(booking.test_ride_starts_at, booking.test_ride_ends_at)}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {customer?.phone && (
              <a href={`tel:${customer.phone}`} className={secondaryButtonClass}>
                Call {customer.phone}
              </a>
            )}
            {customer?.email && (
              <a href={`mailto:${customer.email}`} className={secondaryButtonClass}>
                Email
              </a>
            )}
          </div>

          {booking.checked_in_at && (
            <p className="mt-4 text-sm font-semibold text-emerald-700">
              Checked in {formatDateTime(booking.checked_in_at)}
            </p>
          )}
          {booking.dealer_response_message && (
            <p className="mt-4 text-sm text-[var(--text-secondary)]">
              <strong>Your message:</strong> {booking.dealer_response_message}
            </p>
          )}
          {booking.cancellation_reason && (
            <p className="mt-4 text-sm text-[var(--text-secondary)]">
              <strong>Cancellation reason:</strong> {booking.cancellation_reason}
            </p>
          )}
        </section>

        <section
          className={`dt-card p-6 ${pending || confirmed ? "ring-2 ring-[var(--brand-orange)]" : ""}`}
        >
          <p className="dt-eyebrow">Next step</p>

          {pending && (
            <>
              <h2 className="mt-1 text-lg text-[var(--heading-ink)]">Answer the request</h2>
              <p className="mt-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                “{specialRequest || "No details provided."}”
              </p>
              <div className="mt-4">
                <DecisionForm bookingId={booking.id} chosenDecision={chosenDecision} />
              </div>
            </>
          )}

          {confirmed && (
            <>
              <h2 className="mt-1 text-lg text-[var(--heading-ink)]">
                {booking.checked_in_at ? "Customer is out riding" : "When the customer arrives"}
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {!booking.checked_in_at && (
                  <BookingActionButton
                    bookingId={booking.id}
                    change="check_in"
                    label="Check in"
                    className={primaryButtonClass}
                  />
                )}
                <BookingActionButton
                  bookingId={booking.id}
                  change="complete"
                  label="Ride done"
                  className={navyButtonClass}
                  confirmMessage={
                    booking.checked_in_at
                      ? undefined
                      : "The customer is not checked in. Mark the ride as done anyway?"
                  }
                />
              </div>
            </>
          )}

          {status === "completed" &&
            (thisRating ? (
              <>
                <h2 className="mt-1 text-lg text-[var(--heading-ink)]">Ride done</h2>
                <p className="mt-2 text-sm text-[var(--label-ink)]">
                  Your rating of the customer: <Stars value={thisRating.overall_rating} />
                </p>
                {thisRating.dealer_notes && (
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">“{thisRating.dealer_notes}”</p>
                )}
              </>
            ) : (
              <>
                <h2 className="mt-1 text-lg text-[var(--heading-ink)]">How did it go?</h2>
                <p className="mt-1 text-sm text-[var(--label-ink)]">
                  Rate the customer. Other dealers see the average, not your name.
                </p>
                <ActionForm action={RateCustomer} className="mt-4 flex flex-col gap-3">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <StarInput name="overall" label="Overall" required />
                  <details className="group">
                    <summary className="cursor-pointer list-none text-sm font-bold text-[var(--accent-blue)]">
                      <span className="group-open:hidden">+ More ratings and a note</span>
                      <span className="hidden group-open:inline">More ratings (optional)</span>
                    </summary>
                    <div className="mt-3 flex flex-col gap-3">
                      <StarInput name="punctuality" label="Punctuality" />
                      <StarInput name="motorcycleCare" label="Motorcycle care" />
                      <StarInput name="communication" label="Communication" />
                      <textarea
                        name="notes"
                        rows={2}
                        maxLength={1000}
                        placeholder="Note (professional, about the test ride)"
                        className={inputClass}
                      />
                    </div>
                  </details>
                  <div>
                    <button type="submit" className={primaryButtonClass}>
                      Save rating
                    </button>
                  </div>
                </ActionForm>
              </>
            ))}

          {(status === "cancelled" || status === "rejected") && (
            <p className="mt-1 text-sm text-[var(--label-ink)]">
              Nothing to do. This booking is {status}.
            </p>
          )}

          {canCancel && (
            <details className="mt-6 border-t border-[var(--border)] pt-4">
              <summary className="cursor-pointer list-none text-sm font-bold text-red-600">
                Cancel this booking
              </summary>
              <ActionForm
                action={ChangeBookingStatus}
                confirmMessage="Cancel this booking? The customer gets an email."
                className="mt-3 flex flex-col gap-3"
              >
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="change" value="cancel" />
                <input
                  name="reason"
                  maxLength={500}
                  placeholder="Reason for the customer (optional)"
                  className={inputClass}
                />
                <div>
                  <button type="submit" className={dangerButtonClass}>
                    Cancel booking
                  </button>
                </div>
              </ActionForm>
            </details>
          )}
        </section>
      </div>

      <Window title="About the rider">
        <dl className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Fact
            label="Licence"
            value={
              [
                licenceOriginLabel(answers.licenceOrigin as string | undefined),
                listText(answers.licenceCategories) ||
                  (answers.licenceConfirmed ? "Confirmed valid licence" : null),
                answers.licenceOrigin === "outside_eu" ? "Check passport too" : null,
              ]
                .filter(Boolean)
                .join(" · ") || null
            }
          />
          <Fact label="Riding gear" value={listText(answers.gear)} />
          <Fact label="Experience" value={listText(answers.experience)} />
          <Fact
            label="Owns a motorcycle"
            value={
              answers.ownsMotorcycle === undefined ? null : answers.ownsMotorcycle ? "Yes" : "No"
            }
          />
          <Fact label="Planning to buy" value={listText(answers.purchaseIntention)} />
          <Fact label="Special request" value={specialRequest ?? "No"} />
        </dl>
      </Window>

      <Window title="Customer history">
        <dl className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <Fact label="Test rides with you" value={customerBookings.length} />
          <Fact
            label="Completed with you"
            value={customerBookings.filter((b) => b.status === "completed").length}
          />
          <Fact label="No-shows with you" value={noShows} />
          <Fact
            label="Your rating"
            value={average_here ? <Stars value={average_here} /> : "Not rated yet"}
          />
          {overall && (
            <>
              <Fact
                label="Test rides at all dealers"
                value={`${overall.total} at ${overall.dealers} dealer${overall.dealers === 1 ? "" : "s"}`}
              />
              <Fact label="Completed (all)" value={overall.completed} />
              <Fact label="No-shows (all)" value={overall.no_shows} />
              <Fact
                label="Rating from dealers"
                value={
                  overall.ratings ? (
                    <Stars value={Number(overall.average_rating)} />
                  ) : (
                    "Not rated yet"
                  )
                }
              />
            </>
          )}
        </dl>

        {(overall?.notes.length ?? 0) > 0 && (
          <details className="border-t border-[var(--border)] px-5 py-3">
            <summary className="cursor-pointer list-none text-sm font-bold text-[var(--accent-blue)]">
              Notes from dealers ({overall?.notes.length})
            </summary>
            <ul className="mt-3 space-y-2 text-sm">
              {overall?.notes.map((note) => (
                <li key={note.created_at} className="text-[var(--text-secondary)]">
                  <strong className="text-[var(--heading-ink)]">
                    {note.dealer}, {formatDate(note.created_at)}:
                  </strong>{" "}
                  {note.note}
                </li>
              ))}
            </ul>
          </details>
        )}
      </Window>

      {status === "completed" && (
        <Window title="Customer feedback">
          {feedback ? (
            <div className="space-y-3 p-5 text-sm">
              <div className="flex flex-wrap gap-x-8 gap-y-2">
                <span>Overall <Stars value={feedback.overall_rating} /></span>
                <span>Motorcycle <Stars value={feedback.motorcycle_rating} /></span>
                <span>Service <Stars value={feedback.dealer_service_rating} /></span>
              </div>
              {feedback.motorcycle_comments && (
                <p className="text-[var(--text-secondary)]">“{feedback.motorcycle_comments}”</p>
              )}
              {feedback.additional_comments && (
                <p className="text-[var(--text-secondary)]">“{feedback.additional_comments}”</p>
              )}
            </div>
          ) : (
            <p className="px-5 py-4 text-sm text-[var(--text-muted)]">
              The customer has not given feedback yet.
            </p>
          )}
        </Window>
      )}

      <details className="dt-card overflow-hidden">
        <summary className="cursor-pointer list-none px-5 py-4 text-sm font-bold text-[var(--heading-ink)]">
          More details
        </summary>
        <dl className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
          <Row label="Booked on" value={formatDateTime(booking.created_at)} />
          <Row label="Test ride length" value={`${booking.duration_minutes} minutes`} />
          <Row
            label="Signed with BankID"
            value={booking.bankid_verified_at ? formatDateTime(booking.bankid_verified_at) : booking.bankid_status}
          />
          <Row label="Completed" value={booking.completed_at && formatDateTime(booking.completed_at)} />
          <Row label="Email" value={customer?.email} />
          <Row label="Date of birth" value={customer?.date_of_birth && formatDate(customer.date_of_birth)} />
          <Row
            label="Address"
            value={[
              customer?.street,
              [customer?.postcode, customer?.city].filter(Boolean).join(" "),
              customer?.country,
            ]
              .filter(Boolean)
              .join(", ")}
          />
          {thisRating && (
            <>
              <Row label="Punctuality" value={thisRating.punctuality_rating && <Stars value={thisRating.punctuality_rating} />} />
              <Row label="Motorcycle care" value={thisRating.motorcycle_care_rating && <Stars value={thisRating.motorcycle_care_rating} />} />
              <Row label="Communication" value={thisRating.communication_rating && <Stars value={thisRating.communication_rating} />} />
            </>
          )}
          {history.length > 0 && (
            <div className="px-5 py-3">
              <dt className="text-sm text-[var(--label-ink)]">Status history</dt>
              <dd>
                <ol className="mt-2 space-y-1.5">
                  {history.map((entry) => (
                    <li key={entry.id} className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="w-36 text-[var(--label-ink)]">{formatDateTime(entry.changed_at)}</span>
                      <StatusBadge status={entry.new_status} />
                      {entry.change_note && (
                        <span className="text-[var(--text-secondary)]">“{entry.change_note}”</span>
                      )}
                    </li>
                  ))}
                </ol>
              </dd>
            </div>
          )}
        </dl>
      </details>
    </div>
  );
};

export default DealerBookingDetailsPage;
