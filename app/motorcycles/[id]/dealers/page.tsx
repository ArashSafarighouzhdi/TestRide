import { notFound, permanentRedirect } from "next/navigation";
import { findMotorcycle } from "@/lib/supabase/queries";
import DealerList from "@/components/DealerList";
import DealerSearch from "@/components/DealerList/DealerSearch";
import BookingHeader from "@/components/BookingHeader";
import { dashboardThemeClass } from "@/components/DashboardTheme";

interface DealerSelectionPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{ q?: string | string[] }>;
}

const DealerSelectionPage = async ({
  params,
  searchParams,
}: DealerSelectionPageProps) => {
  const { id } = await params;
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim() : "";
  const { motorcycle, isOldAddress } = await findMotorcycle(id);

  if (!motorcycle) {
    notFound();
  }

  if (isOldAddress) {
    permanentRedirect(`/motorcycles/${motorcycle.slug}/dealers${search ? `?q=${encodeURIComponent(search)}` : ""}`);
  }

  return (
    <main className={`${dashboardThemeClass} flex-1`}>
      <div className="container-main space-y-6 py-6">
        <BookingHeader motorcycle={motorcycle} step={1} />

        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl text-[var(--heading-ink)]">Choose a dealer</h2>
              <p className="mt-1 text-sm text-[var(--label-ink)]">
                These dealers offer test rides on this motorcycle.
              </p>
            </div>

            <DealerSearch initial={search} />
          </div>

          <DealerList motorcycleId={motorcycle.id} motorcycleSlug={motorcycle.slug} postcode={search} />
        </section>
      </div>
    </main>
  );
};

export default DealerSelectionPage;
