import { render, screen } from "@testing-library/react";
import AvailabilitySwitch from "@/components/DealerDashboard/AvailabilitySwitch";

jest.mock("@/actions/dealer-motorcycle-actions", () => ({
  SetAvailability: jest.fn(async () => null),
}));

describe("AvailabilitySwitch", () => {
  test("is locked when bookings are off and the setup is not done", () => {
    render(<AvailabilitySwitch dealerMotorcycleId="dm-1" available={false} canTurnOn={false} />);

    expect(screen.getByRole("switch")).toBeDisabled();
    expect(screen.getByText("Finish the setup first")).toBeInTheDocument();
  });

  test("can be turned on when the setup is done", () => {
    render(<AvailabilitySwitch dealerMotorcycleId="dm-1" available={false} canTurnOn />);

    expect(screen.getByRole("switch")).toBeEnabled();
    expect(screen.getByRole("switch")).toHaveTextContent("Bookings off");
  });

  test("can always be turned off", () => {
    render(<AvailabilitySwitch dealerMotorcycleId="dm-1" available canTurnOn={false} />);

    expect(screen.getByRole("switch")).toBeEnabled();
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
  });
});
