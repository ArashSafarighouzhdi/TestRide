import Link from "next/link";

import { getDealerContext } from "@/lib/dealer/context";
import { describeOpeningHours, getOpeningHours } from "@/lib/dealer/hours";
import { AddDealerMotorcycle } from "@/actions/dealer-motorcycle-actions";
import ActionForm from "@/components/DealerDashboard/ActionForm";
import AvailabilitySwitch from "@/components/DealerDashboard/AvailabilitySwitch";
import PageHeader from "@/components/DealerDashboard/PageHeader";
import Window from "@/components/DealerDashboard/Window";
import {
  RIDE_LENGTHS,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/DealerDashboard/fields";

const formatPrice = (value: number | null) => {
  return value === null ? null : `${new Intl.NumberFormat("sv-SE").format(value)} kr`;
};

const DealerMotorcyclesPage = async () => {
  const { supabase, dealer } = await getDealerContext();

  const [dealerMotorcyclesResult, catalogueResult, openingHours] = await Promise.all([
    supabase
      .from("dealer_motorcycles")
      .select(
        "id, motorcycle_id, price_sek, test_ride_duration_minutes, is_available_for_test_rides, availability_rules(is_active), motorcycle_inventory_units(status)",
      )
      .eq("dealer_id", dealer.id)
      .order("created_at"),
    supabase
      .from("motorcycles")
      .select("id, display_name, model_year, category, motorcycle_images(image_url, is_primary, sort_order)")
      .eq("status", "published")
      .order("display_name"),
    getOpeningHours(supabase, dealer.id),
  ]);

  const openingHoursText = describeOpeningHours(openingHours);

  if (dealerMotorcyclesResult.error) {
    throw new Error(
      `Could not load motorcycles: ${dealerMotorcyclesResult.error.message}`,
    );
  }

  const dealerMotorcycles = dealerMotorcyclesResult.data;
  const catalogue = catalogueResult.data ?? [];
  const motorcycleById = new Map(catalogue.map((m) => [m.id, m]));
  const now = new Date().toISOString();

  const openSlots = new Map(
    await Promise.all(
      dealerMotorcycles.map(async (dm) => {
        const { count } = await supabase
          .from("availability_slots")
          .select("id", { count: "exact", head: true })
          .eq("dealer_motorcycle_id", dm.id)
          .eq("is_open", true)
          .gt("starts_at", now);
        return [dm.id, count ?? 0] as const;
      }),
    ),
  );

  const added = new Set(dealerMotorcycles.map((dm) => dm.motorcycle_id));
  const notAdded = catalogue.filter((m) => !added.has(m.id));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Motorcycles"
        title="Your test ride motorcycles"
        description="Turn bookings on or off, or open a motorcycle to change its hours and closed days."
        actions={
          notAdded.length > 0 && (
            <Link href="#add" className={primaryButtonClass}>
              Add motorcycle
            </Link>
          )
        }
      />

      {dealerMotorcycles.length === 0 ? (
        <p className="dt-card px-5 py-10 text-center text-sm text-[var(--text-muted)]">
          You have no motorcycles yet. Add one below.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {dealerMotorcycles.map((dm) => {
            const motorcycle = motorcycleById.get(dm.motorcycle_id);
            const image =
              motorcycle?.motorcycle_images.find((i) => i.is_primary) ??
              motorcycle?.motorcycle_images[0];
            const hasHours = dm.availability_rules.some((rule) => rule.is_active);
            const units = dm.motorcycle_inventory_units;
            const available = units.filter((u) => u.status === "available").length;
            const slots = openSlots.get(dm.id) ?? 0;
            const problem = !hasHours
              ? "No opening hours yet"
              : available === 0
                ? "No motorcycle available"
                : slots === 0
                  ? "No free times"
                  : null;
            const bookable = dm.is_available_for_test_rides && !problem;

            return (
              <li key={dm.id} className="dt-card flex flex-col overflow-hidden">
                <Link
                  href={`/dealer/dashboard/motorcycles/${dm.id}`}
                  className="m-2 mb-0 flex h-52 items-center justify-center overflow-hidden rounded-[18px] bg-[radial-gradient(ellipse_at_50%_25%,#ffffff,#f1f3f7_60%,#e7eaf0)] p-2"
                >
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image.image_url}
                      alt={motorcycle?.display_name ?? "Motorcycle"}
                      className="h-full w-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <span className="text-sm text-[var(--text-muted)]">No image</span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <h2 className="text-lg text-[var(--heading-ink)]">
                      {motorcycle?.display_name ?? "Motorcycle"}
                    </h2>
                    <p className="text-sm text-[var(--label-ink)]">
                      {[
                        formatPrice(dm.price_sek),
                        `${dm.test_ride_duration_minutes} min rides`,
                        `${available} bike${available === 1 ? "" : "s"}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  <p
                    className={`w-fit rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${
                      bookable
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-amber-50 text-amber-800 ring-amber-200"
                    }`}
                  >
                    {bookable
                      ? `Bookable · ${slots} free times`
                      : (problem ?? "Bookings turned off")}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                    <AvailabilitySwitch
                      dealerMotorcycleId={dm.id}
                      available={dm.is_available_for_test_rides}
                      canTurnOn={!problem}
                    />
                    <Link
                      href={`/dealer/dashboard/motorcycles/${dm.id}`}
                      className={hasHours ? secondaryButtonClass : primaryButtonClass}
                    >
                      {hasHours ? "Manage" : "Set hours"}
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div id="add" className="scroll-mt-28">
        <Window
          title="Add a motorcycle"
          description="Pick a model from the TESTRIDE catalogue. You can change everything later."
        >
          {notAdded.length === 0 ? (
            <p className="px-5 py-4 text-sm text-[var(--text-muted)]">
              All catalogue motorcycles are already in your list. New models
              are added to the catalogue by TESTRIDE.
            </p>
          ) : (
            <ActionForm
              action={AddDealerMotorcycle}
              className="flex flex-wrap items-end gap-4 px-5 py-5"
            >
              <label className={`${labelClass} min-w-64 flex-1`}>
                <span>Motorcycle <span className="text-red-600">*</span></span>
                <select name="motorcycleId" required className={inputClass}>
                  {notAdded.map((motorcycle) => (
                    <option key={motorcycle.id} value={motorcycle.id}>
                      {motorcycle.display_name} ({motorcycle.model_year})
                    </option>
                  ))}
                </select>
              </label>

              <label className={labelClass}>
                Sale price (kr, optional)
                <input name="price" type="number" min={0} step={1} placeholder="e.g. 129900" className={`${inputClass} w-40`} />
              </label>

              <label className={labelClass}>
                <span>Test ride length <span className="text-red-600">*</span></span>
                <select name="duration" required defaultValue={30} className={`${inputClass} w-36`}>
                  {RIDE_LENGTHS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} minutes
                    </option>
                  ))}
                </select>
              </label>

              <input type="hidden" name="notice" value={2} />

              {openingHoursText ? (
                <label className="flex basis-full items-center gap-2 text-sm text-[var(--heading-ink)]">
                  <input type="checkbox" name="defaultHours" defaultChecked />
                  Use your opening hours as test ride times: {openingHoursText} (change them on the next page)
                </label>
              ) : (
                <p className="basis-full text-sm text-[var(--label-ink)]">
                  Your showroom has no opening hours yet.{" "}
                  <Link href="/dealer/dashboard/profile" className="font-semibold text-[var(--accent-blue)]">
                    Set them in Profile
                  </Link>{" "}
                  so customers can book this motorcycle.
                </p>
              )}

              <button type="submit" className={primaryButtonClass}>
                Add motorcycle
              </button>
            </ActionForm>
          )}
        </Window>
      </div>
    </div>
  );
};

export default DealerMotorcyclesPage;
