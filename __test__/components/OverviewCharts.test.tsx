import { render, screen } from "@testing-library/react";
import { BarList, ProgressRing, StackedBar } from "@/components/DealerDashboard/OverviewCharts";

describe("OverviewCharts", () => {
  test("ProgressRing shows the percent", () => {
    render(<ProgressRing percent={80} />);

    expect(screen.getByText("80%")).toBeInTheDocument();
  });

  test("StackedBar shows each part as a percent", () => {
    render(
      <StackedBar
        parts={[
          { label: "Completed", value: 3, color: "bg-emerald-500" },
          { label: "Cancelled", value: 1, color: "bg-rose-500" },
        ]}
      />,
    );

    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
  });

  test("StackedBar says when there is nothing to show", () => {
    render(<StackedBar parts={[{ label: "Completed", value: 0, color: "bg-emerald-500" }]} />);

    expect(screen.getByText("No finished test rides yet.")).toBeInTheDocument();
  });

  test("BarList lists the motorcycles with their numbers", () => {
    render(<BarList data={[{ label: "Honda CB650R", value: 5 }]} empty="No bookings yet." />);

    expect(screen.getByText("Honda CB650R")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
  });
});
