import { getDealerContext } from "@/lib/dealer/context";
import { dashboardThemeClass } from "@/components/DashboardTheme";

const DealerDashboardLayout = async ({
  children,
}: {
  children: React.ReactNode;
}) => {
  await getDealerContext();

  return (
    <div
      className={`${dashboardThemeClass} flex-1`}
    >
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:py-6">{children}</div>
    </div>
  );
};

export default DealerDashboardLayout;
