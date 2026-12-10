import { fireEvent, render, screen } from "@testing-library/react";
import ShowroomHoursForm from "@/components/DealerDashboard/ShowroomHoursForm";

jest.mock("@/actions/dealer-profile-actions", () => ({
  SaveShowroomHours: jest.fn(async () => ({ success: "Saved." })),
}));

const closed = { open: false, start: "09:00", end: "17:00" };
const week = { 0: closed, 1: closed, 2: closed, 3: closed, 4: closed, 5: closed, 6: closed };

describe("ShowroomHoursForm", () => {
  test("renders one Save button", () => {
    render(<ShowroomHoursForm week={week} closedDays={[]} today="2026-12-08" />);

    expect(screen.getAllByRole("button", { name: "Save" })).toHaveLength(1);
  });

  test("says when no closed days are planned", () => {
    render(<ShowroomHoursForm week={week} closedDays={[]} today="2026-12-08" />);

    expect(screen.getByText("No closed days planned.")).toBeInTheDocument();
  });

  test("adds a row for closed days", () => {
    render(<ShowroomHoursForm week={week} closedDays={[]} today="2026-12-08" />);

    fireEvent.click(screen.getByRole("button", { name: "+ Add closed days" }));

    expect(screen.getByPlaceholderText("e.g. Christmas")).toBeInTheDocument();
    expect(screen.getByText("Not saved yet.")).toBeInTheDocument();
  });

  test("removes an existing closed day from the list", () => {
    render(
      <ShowroomHoursForm
        week={week}
        closedDays={[{ id: "a", label: "24 Dec", reason: "Christmas" }]}
        today="2026-12-08"
      />,
    );

    expect(screen.getByText("24 Dec")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(screen.queryByText("24 Dec")).not.toBeInTheDocument();
    expect(screen.getByText("Not saved yet.")).toBeInTheDocument();
  });
});
