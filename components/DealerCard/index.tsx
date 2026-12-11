import Link from "next/link";
import type { Dealer } from "@/types/dealer";
import DealerPhotos from "./DealerPhotos";

type DealerCardProps = {
  dealer: Dealer;
  motorcycleSlug: string;
  versions?: { id: string; name: string }[];
};

const noticeText = (hours: number) => {
  if (hours <= 0) return "Book any time";
  if (hours < 24) return `Book ${hours} h ahead`;
  const days = Math.round(hours / 24);
  return `Book ${days} day${days === 1 ? "" : "s"} ahead`;
};

const DealerCard = ({ dealer, motorcycleSlug, versions = [] }: DealerCardProps) => {
  const bookingHref = `/motorcycles/${motorcycleSlug}/dealers/${dealer.id}/availability`;
  const { street, postcode, city } = dealer.address;

  return (
    <article className="dt-card dt-card-link flex flex-col p-5">
      <div className="flex items-center gap-3">
        {dealer.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={dealer.logo}
            alt={`${dealer.name} logo`}
            className="h-12 w-12 shrink-0 rounded-xl bg-white object-cover ring-1 ring-[var(--border)]"
          />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-orange)] to-amber-400 text-sm font-extrabold text-white">
            {dealer.name
              .split(/\s+/)
              .map((word) => word[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-[var(--heading-ink)]">
            {dealer.name}
          </h3>
          <p className="text-sm font-semibold text-[var(--label-ink)]">{city}</p>
        </div>
      </div>

      <DealerPhotos name={dealer.name} photos={dealer.photos ?? []} />

      {dealer.description && (
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">
          {dealer.description}
        </p>
      )}

      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex gap-2">
          <dt className="w-14 shrink-0 text-[var(--label-ink)]">Address</dt>
          <dd className="min-w-0 text-[var(--heading-ink)]">
            {street}, {postcode} {city}
          </dd>
        </div>
        {dealer.contact.phone && (
          <div className="flex gap-2">
            <dt className="w-14 shrink-0 text-[var(--label-ink)]">Phone</dt>
            <dd>
              <a
                href={`tel:${dealer.contact.phone}`}
                className="text-[var(--heading-ink)] hover:text-[var(--brand-orange)]"
              >
                {dealer.contact.phone}
              </a>
            </dd>
          </div>
        )}
        {dealer.contact.email && (
          <div className="flex gap-2">
            <dt className="w-14 shrink-0 text-[var(--label-ink)]">Email</dt>
            <dd className="min-w-0 break-all">
              <a
                href={`mailto:${dealer.contact.email}`}
                className="text-[var(--heading-ink)] hover:text-[var(--brand-orange)]"
              >
                {dealer.contact.email}
              </a>
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full bg-[hsl(226_84%_52%/0.08)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-blue)] ring-1 ring-[hsl(226_84%_52%/0.2)]">
          {dealer.settings.defaultTestRideDuration} min test ride
        </span>
        <span className="rounded-full bg-[var(--value-box-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--label-ink)] ring-1 ring-[var(--border)]">
          {noticeText(dealer.settings.minimumBookingNoticeHours)}
        </span>
      </div>

      {versions.length > 1 ? (
        <form action={bookingHref} className="mt-auto pt-5">
          <fieldset>
            <legend className="text-sm font-bold text-[var(--heading-ink)]">
              Choose a version
            </legend>
            <div className="mt-2 space-y-2">
              {versions.map((version, index) => (
                <label
                  key={version.id}
                  className="flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--value-box-bg)] px-3 py-2 text-sm font-semibold text-[var(--heading-ink)] ring-1 ring-[var(--border)] has-[:checked]:ring-2 has-[:checked]:ring-[var(--accent-blue)]"
                >
                  <input
                    type="radio"
                    name="version"
                    value={version.id}
                    defaultChecked={index === 0}
                    required
                  />
                  {version.name}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" className="btn-primary mt-4 flex! min-h-11 w-full text-sm font-bold">
            Choose this dealer
          </button>
        </form>
      ) : (
        <div className="mt-auto pt-5">
          {versions.length === 1 && (
            <p className="mb-3 text-sm text-[var(--label-ink)]">
              Version:{" "}
              <strong className="text-[var(--heading-ink)]">{versions[0].name}</strong>
            </p>
          )}
          <Link
            href={versions.length === 1 ? `${bookingHref}?version=${versions[0].id}` : bookingHref}
            className="btn-primary flex! min-h-11 w-full"
          >
            Choose this dealer
          </Link>
        </div>
      )}
    </article>
  );
};

export default DealerCard;
