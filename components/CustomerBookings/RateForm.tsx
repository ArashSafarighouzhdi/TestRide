import { SendFeedback } from "@/actions/customer-feedback-action";
import StarInput from "@/components/DealerDashboard/StarInput";
import { primaryButtonClass } from "@/components/DealerDashboard/fields";

const textareaClass =
  "w-full rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 text-sm text-[var(--heading-ink)] outline-none";

const RateForm = ({ bookingId }: { bookingId: string }) => {
  return (
    <form action={SendFeedback} className="flex flex-col gap-3">
      <input type="hidden" name="bookingId" value={bookingId} />
      <StarInput name="motorcycleRating" label="The motorcycle" required />
      <StarInput name="dealerServiceRating" label="The dealer" required />

      <details className="group">
        <summary className="cursor-pointer list-none text-sm font-bold text-[var(--accent-blue)]">
          <span className="group-open:hidden">+ Add a comment (optional)</span>
          <span className="hidden group-open:inline">Comments (optional)</span>
        </summary>
        <div className="mt-3 grid gap-3">
          <textarea
            name="motorcycleComments"
            rows={2}
            placeholder="About the motorcycle"
            aria-label="Comments about the motorcycle"
            className={textareaClass}
          />
          <textarea
            name="additionalComments"
            rows={2}
            placeholder="Anything else"
            aria-label="Other comments or suggestions"
            className={textareaClass}
          />
        </div>
      </details>

      <div>
        <button type="submit" className={primaryButtonClass}>
          Send rating
        </button>
      </div>
    </form>
  );
};

export default RateForm;
