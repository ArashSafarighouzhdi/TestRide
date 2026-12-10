import { fireEvent, render, screen } from "@testing-library/react";
import StatusBadge, { statusLabel } from "@/components/DealerDashboard/StatusBadge";
import Stars from "@/components/DealerDashboard/Stars";
import StarInput from "@/components/DealerDashboard/StarInput";
import PageHeader from "@/components/DealerDashboard/PageHeader";
import Window from "@/components/DealerDashboard/Window";
import BookingItem from "@/components/DealerDashboard/BookingItem";
import DecisionForm from "@/components/DealerDashboard/DecisionForm";
import type { DealerBookingRow } from "@/lib/dealer/bookings";

jest.mock("@/actions/dealer-booking-actions", () => ({ RespondToBooking: jest.fn(async () => null) }));

describe("StatusBadge", () => {
  test("shows a dealer-friendly label", () => {
    render(<StatusBadge status="pending_dealer_confirmation" />);

    expect(screen.getByText("Waiting for you")).toBeInTheDocument();
  });

  test("shows an unknown status as it is", () => {
    expect(statusLabel("on_hold")).toBe("on_hold");
  });
});

describe("Stars", () => {
  test("shows four of five stars", () => {
    render(<Stars value={4} />);

    expect(screen.getByTitle("4 of 5")).toHaveTextContent("★★★★★ 4/5");
  });

  test("shows one decimal for an average", () => {
    render(<Stars value={4.25} />);

    expect(screen.getByText("4.3/5")).toBeInTheDocument();
  });

  test("shows a dash without a rating", () => {
    render(<Stars value={null} />);

    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

describe("StarInput", () => {
  test("renders five stars", () => {
    render(<StarInput name="overall" label="Overall" />);

    expect(screen.getAllByRole("radio")).toHaveLength(5);
  });

  test("selects the clicked star", () => {
    render(<StarInput name="overall" label="Overall" />);

    fireEvent.click(screen.getByLabelText(/4 of 5/));

    expect(screen.getByLabelText(/4 of 5/)).toBeChecked();
  });
});

describe("PageHeader and Window", () => {
  test("PageHeader renders the title as the main heading", () => {
    render(<PageHeader eyebrow="Bookings" title="Test ride bookings" description="All of them" />);

    expect(screen.getByRole("heading", { level: 1, name: "Test ride bookings" })).toBeInTheDocument();
    expect(screen.getByText("All of them")).toBeInTheDocument();
  });

  test("Window renders its title and content", () => {
    render(
      <Window title="Photos" description="Your showroom">
        <p>Content</p>
      </Window>,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Photos" })).toBeInTheDocument();
    expect(screen.getByText("Content")).toBeInTheDocument();
  });
});

describe("BookingItem", () => {
  const booking: DealerBookingRow = {
    id: "b1",
    reference: "TR-1",
    status: "confirmed",
    startsAt: "2026-12-08T13:00:00Z",
    endsAt: "2026-12-08T13:30:00Z",
    createdAt: "2026-12-01T10:00:00Z",
    checkedInAt: "2026-12-08T12:55:00Z",
    motorcycleName: "Honda CB650R",
    customerName: "Anna Berg",
    customerPhone: null,
    hasSpecialRequest: true,
    specialRequest: "Extra helmet",
  };

  test("links to the booking", () => {
    render(<BookingItem booking={booking} />);

    expect(screen.getByRole("link")).toHaveAttribute("href", "/dealer/dashboard/bookings/b1");
  });

  test("shows time, customer, motorcycle and badges", () => {
    render(<BookingItem booking={booking} />);

    expect(screen.getByText("14:00")).toBeInTheDocument();
    expect(screen.getByText("Anna Berg")).toBeInTheDocument();
    expect(screen.getByText("Honda CB650R")).toBeInTheDocument();
    expect(screen.getByText("Checked in")).toBeInTheDocument();
    expect(screen.getByText("Special request")).toBeInTheDocument();
  });

  test("shows the action next to the booking", () => {
    render(<BookingItem booking={booking} action={<button>Ride done</button>} />);

    expect(screen.getByRole("button", { name: "Ride done" })).toBeInTheDocument();
  });
});

describe("DecisionForm", () => {
  test("renders Approve and Reject", () => {
    render(<DecisionForm bookingId="b1" />);

    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reject" })).toBeInTheDocument();
  });

  test("reminds the dealer of the choice from the email", () => {
    render(<DecisionForm bookingId="b1" chosenDecision="reject" />);

    expect(screen.getByText(/You chose/)).toHaveTextContent("You chose Reject in the email.");
  });

  test("asks before rejecting", () => {
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(false);
    render(<DecisionForm bookingId="b1" />);

    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    expect(confirm).toHaveBeenCalledWith("Reject this test ride request? The customer gets an email.");
  });
});
