import MotorcycleList from "@/components/MotorcycleList";
import { getMotorcycles } from "@/lib/supabase/queries";
import { dashboardThemeClass } from "@/components/DashboardTheme";

const MotorcyclesPage = async () => {
  const motorcycles = await getMotorcycles();

  return (
    <main className={`${dashboardThemeClass} flex-1`}>
      <div className="container-main py-6">
        <div className="mb-5">
          <p className="dt-eyebrow">Test rides</p>
          <h1 className="mt-1 text-3xl text-[var(--heading-ink)] sm:text-4xl">
            Explore Motorcycles
          </h1>
          <p className="mt-2 text-sm text-[var(--label-ink)]">
            Find your next motorcycle and book a test ride.
          </p>
        </div>

        <MotorcycleList motorcycles={motorcycles} />
      </div>
    </main>
  );
};

export default MotorcyclesPage;
