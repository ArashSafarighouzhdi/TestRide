import { render, screen } from "@testing-library/react";
import DealerCard from "@/components/DealerCard";
import type { Dealer } from "@/types/dealer";

const dealer = {
  id: "d1",
  name: "TESTDEALER",
  description: "",
  contact: { email: "", phone: "" },
  address: { street: "Street 1", postcode: "111 22", city: "Stockholm", country: "SE" },
  openingHours: [],
  motorcycleIds: [],
  settings: {
    allowTechnicalConfiguration: false,
    allowAutomaticConfirmation: false,
    defaultTestRideDuration: 30,
    minimumBookingNoticeHours: 2,
  },
  safetyEquipmentAvailable: [],
  photos: [],
  isActive: true,
} as Dealer;

const bookingHref = "/motorcycles/honda-cb650r-2025/dealers/d1/availability";

describe("DealerCard versions", () => {
  test("links straight to booking when the dealer has no versions", () => {
    render(<DealerCard dealer={dealer} motorcycleSlug="honda-cb650r-2025" />);

    expect(screen.getByRole("link", { name: "Choose this dealer" })).toHaveAttribute("href", bookingHref);
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });

  test("names the only version and sends it with the booking", () => {
    render(
      <DealerCard
        dealer={dealer}
        motorcycleSlug="honda-cb650r-2025"
        versions={[{ id: "v1", name: "A2 35 kW" }]}
      />,
    );

    expect(screen.getByText("A2 35 kW")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Choose this dealer" })).toHaveAttribute(
      "href",
      `${bookingHref}?version=v1`,
    );
  });

  test("lets the customer choose one of several versions", () => {
    render(
      <DealerCard
        dealer={dealer}
        motorcycleSlug="honda-cb650r-2025"
        versions={[
          { id: "v1", name: "A2 35 kW" },
          { id: "v2", name: "Standard" },
        ]}
      />,
    );

    const radios = screen.getAllByRole("radio");

    expect(radios).toHaveLength(2);
    expect(screen.getByRole("radio", { name: "A2 35 kW" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Standard" })).not.toBeChecked();
    expect(radios[0]).toHaveAttribute("name", "version");
    expect(radios[1]).toHaveAttribute("value", "v2");
    expect(screen.getByRole("button", { name: "Choose this dealer" }).closest("form")).toHaveAttribute(
      "action",
      bookingHref,
    );
  });
});
