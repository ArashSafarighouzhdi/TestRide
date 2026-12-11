import { notFound, permanentRedirect, redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/serverClient";
import { getOfferedVersions } from "@/lib/booking/versions";
import { findMotorcycle } from "@/lib/supabase/queries";
import BookingFlow from "@/components/BookingFlow";
import BookingHeader from "@/components/BookingHeader";
import { dashboardThemeClass } from "@/components/DashboardTheme";

import type { BookingAnswers, BookingSlot } from "@/types/booking";

type AvailabilityPageProps = {
  params: Promise<{
    id: string;
    dealerId: string;
  }>;
  searchParams: Promise<{ version?: string | string[] }>;
};

const AvailabilityPage = async ({
  params,
  searchParams,
}: AvailabilityPageProps) => {
  const { id, dealerId } = await params;
  const { version: versionParam } = await searchParams;

  const supabase = await createClient();

  const { motorcycle, isOldAddress } = await findMotorcycle(id);

  if (!motorcycle) {
    notFound();
  }

  const versionQuery = typeof versionParam === "string" ? `?version=${encodeURIComponent(versionParam)}` : "";

  if (isOldAddress) {
    permanentRedirect(`/motorcycles/${motorcycle.slug}/dealers/${dealerId}/availability${versionQuery}`);
  }

  const { data: dealerMotorcycle, error: dealerMotorcycleError } =
    await supabase
      .from("dealer_motorcycles")
      .select("id, test_ride_duration_minutes")
      .eq("dealer_id", dealerId)
      .eq("motorcycle_id", motorcycle.id)
      .eq("is_available_for_test_rides", true)
      .maybeSingle();

  if (dealerMotorcycleError) {
    throw new Error(dealerMotorcycleError.message);
  }

  if (!dealerMotorcycle) {
    notFound();
  }

  const versions =
    (await getOfferedVersions(supabase, [dealerMotorcycle.id])).get(dealerMotorcycle.id) ?? [];
  const version =
    versions.find((item) => item.id === versionParam) ??
    (versions.length === 1 ? versions[0] : undefined);

  if (versions.length > 0 && !version) {
    redirect(`/motorcycles/${motorcycle.slug}/dealers`);
  }

  const { data: dealer } = await supabase
    .from("dealers")
    .select("name")
    .eq("id", dealerId)
    .maybeSingle();

  const now = new Date();
  const endDate = new Date();

  endDate.setDate(endDate.getDate() + 90);

  const { data: slots, error: slotsError } = await supabase.rpc(
    "get_bookable_slots",
    {
      p_dealer_motorcycle_id: dealerMotorcycle.id,
      p_from: now.toISOString(),
      p_to: endDate.toISOString(),
    },
  );

  if (slotsError) {
    throw new Error(slotsError.message);
  }

  let previousAnswers: BookingAnswers | undefined;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: lastBooking } = await supabase
      .from("bookings")
      .select("form_answers")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lastBooking?.form_answers && typeof lastBooking.form_answers === "object") {
      previousAnswers = lastBooking.form_answers as BookingAnswers;
    }
  }

  const availableSlots: BookingSlot[] = (slots ?? []).map((slot) => ({
    id: slot.id,
    starts_at: slot.starts_at,
    ends_at: slot.ends_at,
  }));

  return (
    <main className={`${dashboardThemeClass} flex-1`}>
      <div className="container-main space-y-6 py-6">
        <BookingHeader
          motorcycle={motorcycle}
          step={2}
          dealerName={dealer?.name ?? undefined}
          versionName={version?.name}
        />

        <BookingFlow
          dealerMotorcycleId={dealerMotorcycle.id}
          slots={availableSlots}
          duration={dealerMotorcycle.test_ride_duration_minutes}
          motorcycle={motorcycle}
          previousAnswers={previousAnswers}
          dealerName={dealer?.name ?? undefined}
          version={version ? { id: version.id, name: version.name } : undefined}
        />
      </div>
    </main>
  );
};

export default AvailabilityPage;
