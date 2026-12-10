import Link from "next/link";
import type { Motorcycle } from "@/types/motorcycle";

type BookingHeaderProps = {
  motorcycle: Motorcycle;
  step: 1 | 2;
  dealerName?: string;
};

const STEPS = ["Choose a dealer", "Pick a time and confirm"];

const formatPrice = (price: number) =>
  new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 0 }).format(price);

const BookingHeader = ({
  motorcycle,
  step,
  dealerName,
}: BookingHeaderProps) => {
  const image =
    motorcycle.images?.find((item) => item.isPrimary) ?? motorcycle.images?.[0];
  const name = `${motorcycle.brand} ${motorcycle.model}`;

  return (
    <div className="space-y-4">
      <nav className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[var(--text-muted)] shadow-sm ring-1 ring-[var(--border)]">
        <Link href="/motorcycles" className="hover:text-[var(--brand-orange)]">
          Motorcycles
        </Link>
        <span>/</span>
        <Link
          href={`/motorcycles/${motorcycle.slug}`}
          className="hover:text-[var(--brand-orange)]"
        >
          {name}
        </Link>
        <span>/</span>
        {step === 2 ? (
          <>
            <Link
              href={`/motorcycles/${motorcycle.slug}/dealers`}
              className="hover:text-[var(--brand-orange)]"
            >
              Dealers
            </Link>
            <span>/</span>
            <span className="font-medium text-[var(--heading-ink)]">Book</span>
          </>
        ) : (
          <span className="font-medium text-[var(--heading-ink)]">Dealers</span>
        )}
      </nav>

      <section className="dt-panel flex flex-col gap-5 p-4 text-white sm:flex-row sm:items-center sm:p-5">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 sm:h-24 sm:w-36">
            {image?.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image.url}
                alt={image.alt || name}
                className="h-full w-full object-contain mix-blend-multiply"
              />
            ) : (
              <span className="text-[10px] text-[var(--text-muted)]">No image</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/60">
              Your test ride
            </p>
            <h1 className="mt-1 text-xl leading-tight text-white sm:text-3xl">{name}</h1>
            <p className="mt-1 text-sm text-white/70">
              {motorcycle.year} · {motorcycle.category} · from{" "}
              {formatPrice(motorcycle.price.amount)} kr
              {dealerName ? ` · ${dealerName}` : ""}
            </p>
          </div>
        </div>

        <ol className="flex shrink-0 gap-2 sm:flex-col">
          {STEPS.map((label, index) => {
            const number = index + 1;
            const done = number < step;
            const current = number === step;

            return (
              <li
                key={label}
                className={`flex flex-1 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                  current
                    ? "bg-white text-[var(--heading-ink)]"
                    : "bg-white/10 text-white/70 ring-1 ring-white/15"
                }`}
              >
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] ${
                    current
                      ? "bg-[var(--brand-orange)] text-white"
                      : done
                        ? "bg-emerald-500 text-white"
                        : "bg-white/15 text-white"
                  }`}
                >
                  {done ? "✓" : number}
                </span>
                {label}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
};

export default BookingHeader;
