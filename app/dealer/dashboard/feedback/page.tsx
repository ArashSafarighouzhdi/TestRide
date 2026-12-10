import Link from "next/link";

import { getDealerContext } from "@/lib/dealer/context";
import { loadDealerBookings } from "@/lib/dealer/bookings";
import { formatDate } from "@/lib/booking/format";
import Window from "@/components/DealerDashboard/Window";
import Stars from "@/components/DealerDashboard/Stars";

const average = (values: number[]) => {
  return values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;
};

const DealerFeedbackPage = async () => {
  const { supabase } = await getDealerContext();
  const bookings = await loadDealerBookings();
  const bookingById = new Map(bookings.map((b) => [b.id, b]));
  const ids = bookings.map((b) => b.id);

  const { data, error } = ids.length
    ? await supabase
        .from("booking_feedback")
        .select("id, booking_id, overall_rating, motorcycle_rating, dealer_service_rating, motorcycle_comments, additional_comments, created_at")
        .in("booking_id", ids)
        .order("created_at", { ascending: false })
    : { data: [], error: null };

  if (error) {
    throw new Error(`Could not load feedback: ${error.message}`);
  }

  const feedback = data ?? [];
  const completed = bookings.filter((b) => b.status === "completed").length;

  const summary = [
    { label: "Overall experience", value: average(feedback.map((f) => f.overall_rating)) },
    { label: "Motorcycles", value: average(feedback.map((f) => f.motorcycle_rating)) },
    { label: "Dealer service", value: average(feedback.map((f) => f.dealer_service_rating)) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="dt-eyebrow">Reviews</p>
        <h1 className="mt-1 text-[var(--heading-ink)]">What customers say</h1>
        <p className="text-sm text-[var(--label-ink)]">
          Feedback from customers after completed test rides. {feedback.length} of{" "}
          {completed} completed test rides have feedback.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {summary.map((item) => (
          <div key={item.label} className="dt-card p-5">
            <p className="text-lg">
              <Stars value={item.value} />
            </p>
            <p className="mt-1 text-xs font-semibold text-[var(--label-ink)]">
              {item.label} (average)
            </p>
          </div>
        ))}
      </div>

      <Window title={`All feedback (${feedback.length})`}>
        {feedback.length === 0 ? (
          <p className="px-4 py-6 text-sm text-[var(--text-muted)]">
            No feedback yet. Customers can give feedback after you mark a test
            ride as completed.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {feedback.map((item) => {
              const booking = bookingById.get(item.booking_id);

              return (
                <li key={item.id} className="space-y-2 px-4 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/dealer/dashboard/bookings/${item.booking_id}`}
                      className="font-semibold text-[var(--accent-blue)]! hover:underline"
                    >
                      {booking?.motorcycleName ?? "Booking"} · {booking?.customerName ?? ""} ·{" "}
                      {booking?.reference}
                    </Link>
                    <span className="text-xs text-[var(--label-ink)]">{formatDate(item.created_at)}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-1">
                    <span>Overall <Stars value={item.overall_rating} /></span>
                    <span>Motorcycle <Stars value={item.motorcycle_rating} /></span>
                    <span>Service <Stars value={item.dealer_service_rating} /></span>
                  </div>
                  {item.motorcycle_comments && (
                    <p><strong className="text-[var(--label-ink)]">Motorcycle:</strong> {item.motorcycle_comments}</p>
                  )}
                  {item.additional_comments && (
                    <p><strong className="text-[var(--label-ink)]">Comments:</strong> {item.additional_comments}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Window>
    </div>
  );
};

export default DealerFeedbackPage;
