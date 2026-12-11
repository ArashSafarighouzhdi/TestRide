import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { findMotorcycle } from "@/lib/supabase/queries";
import { getDealerPrices, type DealerPrices } from "@/lib/supabase/dealerPrices";
import { dashboardThemeClass } from "@/components/DashboardTheme";

type MotorcycleDetailsPageProps = {
  params: Promise<{ id: string }>;
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat("sv-SE", {
    maximumFractionDigits: 0,
  }).format(price);

const VISIBLE_DEALERS = 5;

const DealerPriceItem = ({ dealer }: { dealer: DealerPrices }) => (
  <li className="rounded-2xl bg-[var(--value-box-bg)] px-4 py-3 ring-1 ring-[var(--border)]">
    <p className="font-bold text-[var(--heading-ink)]">
      {dealer.name}
      {dealer.city && (
        <span className="font-normal text-[var(--label-ink)]"> · {dealer.city}</span>
      )}
    </p>
    <ul className="mt-1.5 space-y-1">
      {dealer.rows.map((row) => (
        <li key={row.href + (row.label ?? "")}>
          <Link
            href={row.href}
            className="flex items-center justify-between gap-3 text-sm hover:text-[var(--brand-orange)]"
          >
            <span className="text-[var(--label-ink)]">{row.label ?? "Price"}</span>
            <span className="font-display text-base text-[var(--brand-orange)]">
              {formatPrice(row.amount)} kr
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </li>
);

const MotorcycleDetailsPage = async ({
  params,
}: MotorcycleDetailsPageProps) => {
  const { id } = await params;
  const { motorcycle, isOldAddress } = await findMotorcycle(id);

  if (!motorcycle) {
    notFound();
  }

  if (isOldAddress) {
    permanentRedirect(`/motorcycles/${motorcycle.slug}`);
  }

  const dealerPrices = await getDealerPrices(motorcycle.id, motorcycle.slug);
  const lowerSections = [
    motorcycle.variants?.length > 0,
    dealerPrices.length > 0,
    motorcycle.safetyEquipment?.length > 0,
  ].filter(Boolean).length;

  const primaryImage =
    motorcycle.images?.find((image) => image.isPrimary) ??
    motorcycle.images?.[0];

  const specs = motorcycle.specs;

  const technicalSpecs = [
    ["Engine type", specs.engineType],
    ["Cylinders", specs.cylinders],
    ["Cooling", specs.cooling],
    ["Fuel system", specs.fuelSystem],
    ["Transmission", specs.transmission],
    ["Gearbox", specs.gearbox],
    ["Fuel type", specs.fuelType],
    ["Fuel consumption", `${specs.fuelConsumption} L/100 km`],
    ["Fuel tank", `${specs.fuelTankCapacity} L`],
    ["Weight", `${specs.weight} kg`],
    ["Seat height", `${specs.seatHeight} mm`],
    ["Length", `${specs.length} mm`],
    ["Width", `${specs.width} mm`],
    ["Height", `${specs.height} mm`],
    ["Wheelbase", `${specs.wheelbase} mm`],
    ["Front brake", specs.frontBrake],
    ["Rear brake", specs.rearBrake],
    ["ABS", specs.abs ? "Yes" : "No"],
  ];

  const bookHref = `/motorcycles/${motorcycle.slug}/dealers`;
  const licence = motorcycle.licenceRequirements;

  return (
    <main className={`${dashboardThemeClass} flex-1`}>
      <div className="container-main space-y-6 py-6">
        <nav className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[var(--text-muted)] shadow-sm ring-1 ring-[var(--border)]">
          <Link href="/" className="hover:text-[var(--brand-orange)]">
            Home
          </Link>
          <span>/</span>
          <Link href="/motorcycles" className="hover:text-[var(--brand-orange)]">
            Motorcycles
          </Link>
          <span>/</span>
          <span className="font-medium text-[var(--heading-ink)]">
            {motorcycle.brand} {motorcycle.model}
          </span>
        </nav>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex">
            <section className="dt-card flex w-full flex-col overflow-hidden p-2">
              <div className="flex h-[260px] items-center justify-center rounded-[18px] bg-[radial-gradient(ellipse_at_50%_25%,#ffffff,#f1f3f7_60%,#e7eaf0)] p-4 sm:h-[380px] lg:relative lg:h-auto lg:min-h-[320px] lg:flex-1">
                {primaryImage?.url ? (
                  <img
                    src={primaryImage.url}
                    alt={primaryImage.alt || motorcycle.displayName}
                    className="h-full max-h-[520px] w-full object-contain mix-blend-multiply lg:absolute lg:inset-0 lg:m-auto lg:p-4"
                  />
                ) : (
                  <span className="text-sm text-[var(--text-muted)]">
                    Motorcycle image unavailable
                  </span>
                )}
              </div>

              {motorcycle.images && motorcycle.images.length > 1 && (
                <div className="grid grid-cols-4 gap-2 p-2 pt-3 sm:grid-cols-5">
                  {motorcycle.images.map((image) => (
                    <div
                      key={image.id}
                      className="flex h-16 items-center justify-center overflow-hidden rounded-2xl bg-[var(--value-box-bg)] p-2 ring-1 ring-[var(--border)]"
                    >
                      <img
                        src={image.url}
                        alt={image.alt}
                        className="h-full w-full object-contain mix-blend-multiply"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="space-y-4">
            <section className="dt-panel p-6 text-white sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[var(--heading-ink)]">
                  {motorcycle.year}
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white/85 ring-1 ring-white/15">
                  {motorcycle.category}
                </span>
              </div>

              <h1 className="mt-3 text-3xl text-white sm:text-4xl">
                {motorcycle.brand} {motorcycle.model}
              </h1>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-display bg-gradient-to-r from-[hsl(20_100%_57%)] via-[hsl(32_100%_62%)] to-[hsl(45_100%_62%)] bg-clip-text text-3xl text-transparent">
                    {formatPrice(motorcycle.price.amount)} kr
                  </p>
                  <p className="text-sm text-white/60">Catalogue price, from</p>
                </div>
                <Link href={bookHref} className="btn-primary min-h-12 px-7! text-base!">
                  Book a Test Ride
                </Link>
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Engine", value: `${motorcycle.engineCapacity} cc` },
                { label: "Power", value: `${motorcycle.power} kW` },
                { label: "Torque", value: `${motorcycle.torque} Nm` },
                { label: "Licence", value: licence.availableCategories.join(" / ") },
              ].map((item) => (
                <div key={item.label} className="dt-card p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {item.label}
                  </p>
                  <p className="font-display mt-1.5 text-lg text-[var(--heading-ink)]">
                    {item.value}
                  </p>
                </div>
              ))}
            </section>

            <section className="dt-card p-6">
              <h2 className="text-lg text-[var(--heading-ink)]">About this motorcycle</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[var(--text-secondary)]">
                {motorcycle.description}
              </p>

              <div className="mt-4 rounded-2xl bg-[var(--value-box-bg)] px-4 py-3 text-sm text-[var(--text-secondary)] ring-1 ring-[var(--border)]">
                <strong className="text-[var(--heading-ink)]">Licence:</strong>{" "}
                {licence.availableCategories.join(" / ")} · minimum age{" "}
                {licence.minimumAge}
                {licence.notes && (
                  <span className="mt-1 block leading-6">{licence.notes}</span>
                )}
              </div>

              {motorcycle.features?.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {motorcycle.features.map((feature) => (
                    <li
                      key={feature}
                      className="rounded-full bg-[hsl(226_84%_52%/0.08)] px-3 py-1.5 text-xs font-bold text-[var(--accent-blue)] ring-1 ring-[hsl(226_84%_52%/0.2)]"
                    >
                      {feature}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>

        <section className="dt-card p-6">
          <h2 className="text-lg text-[var(--heading-ink)]">Technical specifications</h2>
          <dl className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {technicalSpecs.map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4 border-b border-[var(--border)] py-2.5"
              >
                <dt className="text-sm text-[var(--text-secondary)]">{label}</dt>
                <dd className="text-right text-sm font-bold text-[var(--heading-ink)]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {lowerSections > 0 && (
          <div
            className={`grid items-start gap-6 ${
              lowerSections > 1 ? "lg:grid-cols-2" : ""
            }`}
          >
            {motorcycle.variants?.length > 0 && (
              <section className="dt-card p-6">
                <h2 className="text-lg text-[var(--heading-ink)]">Available versions</h2>
                <p className="mt-1 text-sm text-[var(--label-ink)]">Catalogue prices</p>
                <ul
                  className={`mt-4 grid gap-3 ${
                    lowerSections > 1 ? "" : "md:grid-cols-2"
                  }`}
                >
                  {motorcycle.variants.map((variant) => (
                    <li
                      key={variant.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--value-box-bg)] px-4 py-3 ring-1 ring-[var(--border)]"
                    >
                      <div>
                        <p className="font-bold text-[var(--heading-ink)]">{variant.name}</p>
                        <p className="text-sm text-[var(--label-ink)]">
                          {variant.powerKw} kW · Licence {variant.licenceCategory} ·{" "}
                          {variant.transmission}
                        </p>
                      </div>
                      <p className="font-display text-lg text-[var(--brand-orange)]">
                        {formatPrice(variant.priceSek)} kr
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {dealerPrices.length > 0 && (
              <section className="dt-card p-6">
                <h2 className="text-lg text-[var(--heading-ink)]">Dealer prices</h2>
                <p className="mt-1 text-sm text-[var(--label-ink)]">
                  Lowest price first. Choose a price to book a test ride with that dealer.
                </p>
                <ul className="mt-4 space-y-3">
                  {dealerPrices.slice(0, VISIBLE_DEALERS).map((dealer) => (
                    <DealerPriceItem key={dealer.dealerId} dealer={dealer} />
                  ))}
                </ul>
                {dealerPrices.length > VISIBLE_DEALERS && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-bold text-[var(--accent-blue)]">
                      Show all {dealerPrices.length} dealers
                    </summary>
                    <ul className="mt-3 space-y-3">
                      {dealerPrices.slice(VISIBLE_DEALERS).map((dealer) => (
                        <DealerPriceItem key={dealer.dealerId} dealer={dealer} />
                      ))}
                    </ul>
                  </details>
                )}
              </section>
            )}

            {motorcycle.safetyEquipment?.length > 0 && (
              <section className="dt-card p-6">
                <h2 className="text-lg text-[var(--heading-ink)]">Safety equipment</h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {motorcycle.safetyEquipment.map((item) => (
                    <li
                      key={item.item}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--value-box-bg)] px-4 py-2.5 ring-1 ring-[var(--border)]"
                    >
                      <span className="text-sm font-medium text-[var(--text-secondary)]">
                        {item.item}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${
                          item.required
                            ? "bg-red-100 text-red-700 ring-red-200"
                            : "bg-slate-100 text-slate-600 ring-slate-200"
                        }`}
                      >
                        {item.required ? "Required" : "Optional"}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        <div className="dt-panel flex flex-col items-center justify-between gap-4 px-7 py-6 text-center sm:flex-row sm:text-left">
          <div>
            <h2 className="text-xl font-bold text-white">
              Want to ride the {motorcycle.brand} {motorcycle.model}?
            </h2>
            <p className="mt-1 text-sm text-white/70">
              Choose a dealer and a time. It takes a few minutes.
            </p>
          </div>
          <Link href={bookHref} className="btn-primary min-h-12 shrink-0">
            Book a Test Ride
          </Link>
        </div>

        {motorcycle.source?.url && (
          <p className="text-xs text-[var(--text-muted)]">
            Motorcycle information source:{" "}
            <a
              href={motorcycle.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--accent-blue)] hover:underline"
            >
              {motorcycle.source.name}
            </a>
          </p>
        )}
      </div>
    </main>
  );
};

export default MotorcycleDetailsPage;
