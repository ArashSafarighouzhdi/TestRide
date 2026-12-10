import { fireEvent, render, screen } from "@testing-library/react";
import TestRideSetupForm from "@/components/DealerDashboard/TestRideSetupForm";

jest.mock("@/actions/dealer-motorcycle-actions", () => ({
  SaveTestRideSetup: jest.fn(async () => ({ success: "Saved." })),
}));

const closed = { open: false, start: "09:00", end: "17:00" };
const props = {
  dealerMotorcycleId: "dm-1",
  week: { 0: closed, 1: { open: true, start: "09:00", end: "17:00" }, 2: closed, 3: closed, 4: closed, 5: closed, 6: closed },
  limits: { 0: null, 1: { start: "09:00", end: "17:00" }, 2: null, 3: null, 4: null, 5: null, 6: null },
  duration: 30,
  rideLengths: [30, 60],
  notice: 2,
  noticeChoices: [{ value: 2, label: "2 hours before" }],
  price: null,
  units: [{ id: "u1", label: "Unit 1", status: "available", registration: "ABC123", notes: null }],
};

describe("TestRideSetupForm", () => {
  test("renders one Save button", () => {
    render(<TestRideSetupForm {...props} />);

    expect(screen.getAllByRole("button", { name: "Save" })).toHaveLength(1);
  });

  test("shows the bike with its status", () => {
    render(<TestRideSetupForm {...props} />);

    expect(screen.getByDisplayValue("ABC123")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Ready")).toBeInTheDocument();
  });

  test("offers Ready, In service and Not in use", () => {
    render(<TestRideSetupForm {...props} />);

    for (const status of ["Ready", "In service", "Not in use"]) {
      expect(screen.getByRole("option", { name: status })).toBeInTheDocument();
    }
  });

  test("adds and removes a new bike row", () => {
    render(<TestRideSetupForm {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "+ Add another bike" }));
    expect(screen.getAllByPlaceholderText("Registration (optional)")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.getAllByPlaceholderText("Registration (optional)")).toHaveLength(1);
  });
});
