import { render, screen } from "@testing-library/react";
import BookingDayAction from "@/components/DealerDashboard/BookingDayAction";
import type { DealerBookingRow } from "@/lib/dealer/bookings";

jest.mock("@/lib/dealer/context", () => ({ getDealerContext: jest.fn() }));
jest.mock("@/actions/dealer-booking-actions", () => ({
  ChangeBookingStatus: jest.fn(async () => null),
}));

const booking = (change: Partial<DealerBookingRow>): DealerBookingRow => ({
  id: "b1",
  reference: "TR-1",
  status: "confirmed",
  startsAt: "2026-12-08T13:00:00Z",
  endsAt: "2026-12-08T13:30:00Z",
  createdAt: "2026-12-01T10:00:00Z",
  checkedInAt: null,
  motorcycleName: "Honda CB650R",
  customerName: "Anna Andersson",
  customerPhone: null,
  hasSpecialRequest: false,
  specialRequest: null,
  ...change,
});

describe("BookingDayAction", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-08T09:00:00Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("shows Check in on the day of the test ride", () => {
    render(<BookingDayAction booking={booking({})} />);

    expect(screen.getByRole("button", { name: "Check in" })).toBeInTheDocument();
  });

  test("shows Ride done after check-in", () => {
    render(<BookingDayAction booking={booking({ checkedInAt: "2026-12-08T09:00:00Z" })} />);

    expect(screen.getByRole("button", { name: "Ride done" })).toBeInTheDocument();
  });

  test("shows nothing for a test ride on a later day", () => {
    const { container } = render(
      <BookingDayAction booking={booking({ startsAt: "2026-12-15T13:00:00Z", endsAt: "2026-12-15T13:30:00Z" })} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  test("shows Ride done for a past ride that was never marked", () => {
    render(
      <BookingDayAction booking={booking({ startsAt: "2026-12-05T13:00:00Z", endsAt: "2026-12-05T13:30:00Z" })} />,
    );

    expect(screen.getByRole("button", { name: "Ride done" })).toBeInTheDocument();
  });

  test("shows nothing for a cancelled booking", () => {
    const { container } = render(<BookingDayAction booking={booking({ status: "cancelled" })} />);

    expect(container).toBeEmptyDOMElement();
  });
});
