import Link from "next/link";
import type { Motorcycle } from "@/types/motorcycle";

type MotorcycleCardProps = {
  motorcycle: Motorcycle;
};

const MotorcycleCard = ({ motorcycle }: MotorcycleCardProps) => {
  const primaryImage =
    motorcycle.images?.find((image) => image.isPrimary) ??
    motorcycle.images?.[0];

  const formattedPrice = new Intl.NumberFormat("sv-SE", {
    maximumFractionDigits: 0,
  }).format(motorcycle.price.amount);

  const licenceCategories =
    motorcycle.licenceRequirements?.availableCategories?.join(" / ") ||
    motorcycle.licence ||
    "Check details";

  return (
    <article className="dt-card dt-card-link group flex h-full min-w-0 flex-col overflow-hidden">
      <Link
        href={`/motorcycles/${motorcycle.slug}`}
        className="relative m-2 mb-0 flex h-[205px] shrink-0 items-center justify-center overflow-hidden rounded-[18px] bg-[radial-gradient(ellipse_at_50%_25%,#ffffff,#f1f3f7_60%,#e7eaf0)] p-4"
      >
        {primaryImage?.url ? (
          <img
            src={primaryImage.url}
            alt={primaryImage.alt || motorcycle.displayName}
            className="h-full w-full object-contain object-center transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-xl text-sm text-[var(--text-muted)]">
            Motorcycle image unavailable
          </div>
        )}

        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--heading-ink)] shadow-sm ring-1 ring-[var(--border)]">
          {motorcycle.year}
        </span>

        {motorcycle.isFeatured && (
          <span className="absolute right-3 top-3 rounded-full bg-gradient-to-br from-orange-500 to-rose-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
        <p className="dt-eyebrow mb-1 truncate">
          {motorcycle.category}
        </p>

        <h3 className="min-h-12 text-base leading-6 text-[var(--heading-ink)]">
          {motorcycle.brand} {motorcycle.model}
        </h3>

        <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-[var(--label-ink)]">
          {motorcycle.description}
        </p>

        <div className="mt-4">
          <p className="text-[11px] font-medium text-[var(--label-ink)]">
            Starting from
          </p>
          <p className="font-display mt-0.5 text-xl text-[var(--heading-ink)]">
            {formattedPrice} kr
          </p>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[var(--value-box-bg)] p-3 ring-1 ring-[var(--border)]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Engine</p>
            <p className="mt-1 text-xs font-bold text-[var(--heading-ink)]">
              {motorcycle.engineCapacity} cc
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Power</p>
            <p className="mt-1 text-xs font-bold text-[var(--heading-ink)]">
              {motorcycle.power} kW
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Licence</p>
            <p className="mt-1 truncate text-xs font-bold text-[var(--heading-ink)]">
              {licenceCategories}
            </p>
          </div>
        </div>

        <div className="mt-auto grid grid-cols-[auto_1fr] gap-2 pt-4">
          <Link
            href={`/motorcycles/${motorcycle.slug}`}
            className="inline-flex min-h-10 items-center justify-center whitespace-nowrap text-center rounded-full bg-white px-4 text-xs font-bold text-[var(--accent-blue)]! shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--accent-blue)]"
          >
            Details
          </Link>

          <Link
            href={`/motorcycles/${motorcycle.slug}/dealers`}
            className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap text-center rounded-full bg-[var(--brand-orange)] px-3 text-xs font-bold text-white! shadow-sm transition hover:bg-[var(--brand-orange-hover)]"
          >
            Book a Test Ride
          </Link>
        </div>
      </div>
    </article>
  );
};

export default MotorcycleCard;
