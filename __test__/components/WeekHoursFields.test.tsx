import { fireEvent, render, screen } from "@testing-library/react";
import WeekHoursFields, { type DayHours } from "@/components/DealerDashboard/WeekHoursFields";

const closed = { open: false, start: "09:00", end: "17:00" };
const initial: Record<number, DayHours> = {
  0: closed,
  1: { open: true, start: "10:00", end: "16:00" },
  2: { open: true, start: "09:00", end: "17:00" },
  3: closed,
  4: closed,
  5: closed,
  6: closed,
};

describe("WeekHoursFields", () => {
  test("renders all seven days, Monday first", () => {
    render(<WeekHoursFields initial={initial} />);

    const days = screen.getAllByRole("checkbox");

    expect(days).toHaveLength(7);
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Monday");
  });

  test("shows the times of an open day", () => {
    render(<WeekHoursFields initial={initial} />);

    expect(screen.getByLabelText("Monday from")).toHaveValue("10:00");
    expect(screen.getByLabelText("Monday to")).toHaveValue("16:00");
  });

  test("shows time fields when a day is ticked", () => {
    render(<WeekHoursFields initial={initial} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Wednesday" }));

    expect(screen.getByLabelText("Wednesday from")).toBeInTheDocument();
  });

  test("copies Monday's times to the other open days", () => {
    render(<WeekHoursFields initial={initial} />);

    fireEvent.click(screen.getByRole("button", { name: "Copy Monday's times to all open days" }));

    expect(screen.getByLabelText("Tuesday from")).toHaveValue("10:00");
    expect(screen.getByLabelText("Tuesday to")).toHaveValue("16:00");
  });

  test("locks the days the showroom is closed", () => {
    const limits = { 0: null, 1: { start: "09:00", end: "17:00" }, 2: null, 3: null, 4: null, 5: null, 6: null };

    render(<WeekHoursFields initial={initial} limits={limits} />);

    expect(screen.getByRole("checkbox", { name: "Tuesday" })).toBeDisabled();
    expect(screen.getAllByText("Showroom closed")).toHaveLength(6);
    expect(screen.getByText("Open 09:00–17:00")).toBeInTheDocument();
  });
});
