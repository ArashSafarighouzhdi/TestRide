import Link from "next/link";
import { notFound } from "next/navigation";

import { getDealerContext } from "@/lib/dealer/context";
import { getOpeningHours, hasOpeningHours } from "@/lib/dealer/hours";
import { SaveVariants } from "@/actions/dealer-motorcycle-actions";
import ActionForm from "@/components/DealerDashboard/ActionForm";
import AvailabilitySwitch from "@/components/DealerDashboard/AvailabilitySwitch";
import TestRideSetupForm from "@/components/DealerDashboard/TestRideSetupForm";
import type { DayHours } from "@/components/DealerDashboard/WeekHoursFields";
import {
  NOTICE_HOURS,
  RIDE_LENGTHS,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/DealerDashboard/fields";

const noticeLabel = (hours: number) => {
  if (hours === 0) return "Any time";
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} before`;
  return `${hours / 24} day${hours === 24 ? "" : "s"} before`;
};

const DealerMotorcyclePage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ added?: string }>;
}) => {
  const { id } = await params;
  const { added } = await searchParams;

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    notFound();
  }

  const { supabase, dealer } = await getDealerContext();

  const { data: dm, error } = await supabase
    .from("dealer_motorcycles")
    .select("*")
    .eq("id", id)
    .eq("dealer_id", dealer.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the motorcycle: ${error.message}`);
  }

  if (!dm) {
    notFound();
  }

  const now = new Date().toISOString();

  const [
    motorcycleResult,
    variantsResult,
    dealerVariantsResult,
    unitsResult,
    rulesResult,
    slotCountResult,
    openingHours,
  ] = await Promise.all([
    supabase
      .from("motorcycles")
      .select("display_name, model_year, category, motorcycle_images(image_url, is_primary)")
      .eq("id", dm.motorcycle_id)
      .maybeSingle(),
    supabase
      .from("motorcycle_variants")
      .select("id, name, power_kw, licence_category, price_sek")
      .eq("motorcycle_id", dm.motorcycle_id)
      .order("name"),
    supabase
      .from("dealer_motorcycle_variants")
      .select("variant_id, is_available, dealer_price_sek")
      .eq("dealer_motorcycle_id", dm.id),
    supabase
      .from("motorcycle_inventory_units")
      .select("id, unit_label, registration_number, status, notes")
      .eq("dealer_motorcycle_id", dm.id)
      .order("created_at"),
    supabase
      .from("availability_rules")
      .select("day_of_week, start_time, end_time, valid_from, valid_until")
      .eq("dealer_motorcycle_id", dm.id)
      .eq("is_active", true)
      .order("start_time"),
    supabase
      .from("availability_slots")
      .select("id", { count: "exact", head: true })
      .eq("dealer_motorcycle_id", dm.id)
      .eq("is_open", true)
      .gt("starts_at", now),
    getOpeningHours(supabase, dealer.id),
  ]);

  const motorcycle = motorcycleResult.data;
  const image =
    motorcycle?.motorcycle_images.find((i) => i.is_primary) ??
    motorcycle?.motorcycle_images[0];
  const variants = variantsResult.data ?? [];
  const dealerVariants = new Map(
    (dealerVariantsResult.data ?? []).map((v) => [v.variant_id, v]),
  );
  const units = unitsResult.data ?? [];
  const rules = rulesResult.data ?? [];
  const openSlots = slotCountResult.count ?? 0;
  const availableUnits = units.filter((u) => u.status === "available").length;
  const name = motorcycle?.display_name ?? "Motorcycle";

  const week: Record<number, DayHours> = {};
  for (let day = 0; day <= 6; day += 1) {
    const dayRules = rules.filter((rule) => rule.day_of_week === day);
    const limit = openingHours[day];
    const fallback = limit ?? { start: "09:00", end: "17:00" };

    if (dayRules.length && limit) {
      const start = dayRules[0].start_time.slice(0, 5);
      const end = dayRules[dayRules.length - 1].end_time.slice(0, 5);
      week[day] = {
        open: true,
        start: start < limit.start ? limit.start : start,
        end: end > limit.end ? limit.end : end,
      };
    } else {
      week[day] = { open: false, ...fallback };
    }
  }
  const showroomHasHours = hasOpeningHours(openingHours);

  const problem =
    !showroomHasHours
      ? "Set your opening hours in Profile first."
      : rules.length === 0
      ? "Set the test ride times below."
      : availableUnits === 0
        ? "No bike is ready for test rides. Set one to “Ready” below."
        : openSlots === 0
          ? "There are no free times in the next 90 days."
          : !dm.is_available_for_test_rides
            ? "Bookings are turned off."
            : null;

  const setupSteps = [
    { label: "Test ride times are set", done: rules.length > 0 },
    { label: "At least one bike is ready", done: availableUnits > 0 },
    { label: "Free times in the next 90 days", done: openSlots > 0 },
  ];
  const setupDone = setupSteps.every((step) => step.done);

  const rideLengths = RIDE_LENGTHS.includes(dm.test_ride_duration_minutes)
    ? RIDE_LENGTHS
    : [...RIDE_LENGTHS, dm.test_ride_duration_minutes].sort((a, b) => a - b);
  const noticeChoices = (
    NOTICE_HOURS.includes(dm.minimum_booking_notice_hours)
      ? NOTICE_HOURS
      : [...NOTICE_HOURS, dm.minimum_booking_notice_hours].sort((a, b) => a - b)
  ).map((hours) => ({ value: hours, label: noticeLabel(hours) }));

  return (
    <div className="space-y-6">
      <Link href="/dealer/dashboard/motorcycles" className={secondaryButtonClass}>
        All motorcycles
      </Link>

      {added && (
        <p className="rounded-[22px] bg-emerald-50 px-5 py-4 text-sm text-emerald-800 ring-1 ring-emerald-200">
          <strong>{name} is added.</strong>{" "}
          {rules.length
            ? "Its test ride times are your opening hours. Check the setup below, then turn bookings on."
            : "Set the test ride times below, then turn bookings on."}
        </p>
      )}

      <section className="dt-card flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-[18px] bg-[radial-gradient(ellipse_at_50%_25%,#ffffff,#f1f3f7_60%,#e7eaf0)] p-2 sm:w-44">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.image_url} alt={name} className="h-full w-full object-contain mix-blend-multiply" />
          ) : (
            <span className="text-sm text-[var(--text-muted)]">No image</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-[var(--heading-ink)]">{name}</h1>
          <p className="text-sm text-[var(--label-ink)]">
            {[motorcycle?.model_year, motorcycle?.category].filter(Boolean).join(" · ")}
          </p>
          <p
            className={`mt-3 w-fit rounded-full px-3 py-1 text-xs font-bold ring-1 ${
              problem
                ? "bg-amber-50 text-amber-800 ring-amber-200"
                : "bg-emerald-50 text-emerald-700 ring-emerald-200"
            }`}
          >
            {problem ?? `Customers can book · ${openSlots} free times in the next 90 days`}
          </p>
        </div>

        <AvailabilitySwitch
          dealerMotorcycleId={dm.id}
          available={dm.is_available_for_test_rides}
          canTurnOn={setupDone}
        />
      </section>

      {!setupDone && (
        <section className="dt-card p-5">
          <h2 className="text-base text-[var(--heading-ink)]">Before customers can book</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {setupSteps.map((step) => (
              <li
                key={step.label}
                className={`flex items-center gap-2 rounded-2xl px-3 py-2.5 text-sm ring-1 ${
                  step.done
                    ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                    : "bg-amber-50 text-amber-900 ring-amber-200"
                }`}
              >
                <span aria-hidden className="font-bold">{step.done ? "✓" : "✗"}</span>
                {step.label}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[var(--label-ink)]">
            When all three are done, turn bookings on above.
          </p>
        </section>
      )}

      {!showroomHasHours && (
        <p className="rounded-[22px] bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <strong>Your showroom has no opening hours yet.</strong> Test ride
          times must be inside them.{" "}
          <Link href="/dealer/dashboard/profile" className="font-bold underline">
            Set opening hours in Profile
          </Link>
        </p>
      )}

      <TestRideSetupForm
        dealerMotorcycleId={dm.id}
        week={week}
        limits={openingHours}
        duration={dm.test_ride_duration_minutes}
        rideLengths={rideLengths}
        notice={dm.minimum_booking_notice_hours}
        noticeChoices={noticeChoices}
        price={dm.price_sek}
        units={units.map((unit) => ({
          id: unit.id,
          label: unit.unit_label,
          status: unit.status,
          registration: unit.registration_number,
          notes: unit.notes,
        }))}
      />

      {variants.length > 0 && (
        <details className="dt-card overflow-hidden">
          <summary className="cursor-pointer list-none px-5 py-4">
            <span className="block text-base font-bold text-[var(--heading-ink)]">Versions (optional)</span>
            <span className="mt-0.5 block text-sm text-[var(--label-ink)]">
              Let customers pick a version, e.g. an A2 licence version.
            </span>
          </summary>

          <ActionForm action={SaveVariants} className="flex flex-col gap-4 border-t border-[var(--border)] px-5 py-5">
            <input type="hidden" name="dealerMotorcycleId" value={dm.id} />

            <label className="flex items-center gap-2 text-sm font-semibold text-[var(--heading-ink)]">
              <input type="checkbox" name="allowConfiguration" defaultChecked={dm.allow_customer_configuration} />
              Customers can choose a version when booking
            </label>

            <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl ring-1 ring-[var(--border)]">
              {variants.map((variant) => {
                const offered = dealerVariants.get(variant.id);

                return (
                  <li key={variant.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <input type="hidden" name="variantId" value={variant.id} />
                    <label className="flex min-w-48 flex-1 items-center gap-2 text-sm">
                      <input type="checkbox" name={`available_${variant.id}`} defaultChecked={offered?.is_available ?? false} />
                      <span>
                        <strong className="text-[var(--heading-ink)]">{variant.name}</strong>
                        <span className="ml-2 text-[var(--label-ink)]">
                          {[variant.power_kw && `${variant.power_kw} kW`, variant.licence_category].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </label>
                    <input
                      name={`price_${variant.id}`}
                      type="number"
                      min={0}
                      step={1}
                      defaultValue={offered?.dealer_price_sek ?? ""}
                      placeholder={variant.price_sek ? `${variant.price_sek} kr` : "Price"}
                      aria-label={`${variant.name} price`}
                      className={`${inputClass} w-36`}
                    />
                  </li>
                );
              })}
            </ul>

            <div>
              <button type="submit" className={primaryButtonClass}>
                Save versions
              </button>
            </div>
          </ActionForm>
        </details>
      )}
    </div>
  );
};

export default DealerMotorcyclePage;
