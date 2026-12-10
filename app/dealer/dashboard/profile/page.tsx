import { getDealerContext } from "@/lib/dealer/context";
import { getOpeningHours } from "@/lib/dealer/hours";
import { stockholmToday } from "@/lib/dealer/schedule";
import { formatDate } from "@/lib/booking/format";
import DealerPhotosEditor from "@/components/DealerDashboard/DealerPhotosEditor";
import Window from "@/components/DealerDashboard/Window";
import ShowroomHoursForm from "@/components/DealerDashboard/ShowroomHoursForm";
import type { DayHours } from "@/components/DealerDashboard/WeekHoursFields";

export const dynamic = "force-dynamic";

const Fact = ({ label, value }: { label: string; value?: string | null }) => (
  <div className="min-w-0">
    <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{label}</dt>
    <dd className="mt-1 whitespace-pre-line break-words text-sm font-semibold text-[var(--heading-ink)]">
      {value || "—"}
    </dd>
  </div>
);

const DealerProfilePage = async () => {
  const { supabase, user, dealer: current } = await getDealerContext();
  const adminEmail = process.env.ADMIN_EMAIL;
  const today = stockholmToday();

  const [dealerResult, hours, closedResult, photosResult, managerResult] = await Promise.all([
    supabase.from("dealers").select("*").eq("id", current.id).single(),
    getOpeningHours(supabase, current.id),
    supabase
      .from("dealer_closed_days")
      .select("id, starts_on, ends_on, reason")
      .eq("dealer_id", current.id)
      .gte("ends_on", today)
      .order("starts_on"),
    supabase
      .from("dealer_photos")
      .select("id, kind, image_url")
      .eq("dealer_id", current.id)
      .order("sort_order"),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);

  if (dealerResult.error) {
    throw new Error(`Could not load the dealer: ${dealerResult.error.message}`);
  }

  const dealer = dealerResult.data;
  const photos = photosResult.data ?? [];
  const logo = photos.find((photo) => photo.kind === "logo");
  const manager = managerResult.data?.display_name?.trim() || null;

  const week: Record<number, DayHours> = {};
  for (let day = 0; day <= 6; day += 1) {
    const limit = hours[day];
    week[day] = limit
      ? { open: true, ...limit }
      : { open: false, start: "09:00", end: "17:00" };
  }
  const noHours = Object.values(hours).every((value) => !value);

  const closedDays = (closedResult.data ?? []).map((item) => ({
    id: item.id,
    label:
      item.starts_on === item.ends_on
        ? formatDate(item.starts_on)
        : `${formatDate(item.starts_on)} – ${formatDate(item.ends_on)}`,
    reason: item.reason,
  }));

  const address = [dealer.street, [dealer.postcode, dealer.city].filter(Boolean).join(" "), dealer.country]
    .filter(Boolean)
    .join("\n");

  const initials = dealer.name
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const mailto = adminEmail
    ? `mailto:${adminEmail}?subject=${encodeURIComponent(`Change details for ${dealer.name}`)}`
    : null;

  return (
    <div className="space-y-6">
      <section className="dt-panel flex flex-wrap items-center gap-5 px-6 py-5 text-white sm:px-8">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo.image_url}
            alt={`${dealer.name} logo`}
            className="h-16 w-16 shrink-0 rounded-2xl bg-white object-cover"
          />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-orange)] to-amber-400 text-xl font-extrabold text-white">
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/60">Dealership</p>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">{dealer.name}</h1>
          <p className="text-sm text-white/70">
            {[dealer.street, dealer.city].filter(Boolean).join(", ")}
          </p>
        </div>
      </section>

      {noHours && (
        <p className="rounded-[22px] bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <strong>Set your opening hours below.</strong> Customers can only book
          test rides when the showroom is open.
        </p>
      )}

      <Window title="When is the showroom open? *" description="Set your hours, add closed days, then press Save.">
        <ShowroomHoursForm week={week} closedDays={closedDays} today={today} />
      </Window>

      <Window title="Photos" description="Customers see your logo and showroom photos when they choose a dealer.">
        <DealerPhotosEditor
          dealerId={dealer.id}
          dealerName={dealer.name}
          logo={logo ? { id: logo.id, url: logo.image_url } : null}
          photos={photos
            .filter((photo) => photo.kind === "showroom")
            .map((photo) => ({ id: photo.id, url: photo.image_url }))}
        />
      </Window>

      <Window
        title="Showroom details"
        description={
          <>
            🔒 Locked.{" "}
            {mailto ? (
              <>
                To change them, email{" "}
                <a href={mailto} className="font-bold text-[var(--accent-blue)] hover:underline">
                  {adminEmail}
                </a>
                .
              </>
            ) : (
              "To change them, contact the TESTRIDE team."
            )}
          </>
        }
      >
        <dl className="grid gap-x-6 gap-y-5 px-5 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
          <Fact label="Dealership name" value={dealer.name} />
          <Fact label="Manager" value={manager} />
          <Fact label="Email" value={dealer.email} />
          <Fact label="Phone" value={dealer.phone} />
          <Fact label="Website" value={dealer.website} />
          <Fact label="Address" value={address} />
        </dl>
      </Window>
    </div>
  );
};

export default DealerProfilePage;
