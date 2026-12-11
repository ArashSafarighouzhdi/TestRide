import { render, screen } from "@testing-library/react";
import MotorcycleCard from "@/components/MotorcycleCard";
import type { Motorcycle } from "@/types/motorcycle";

const motorcycle = {
  id: "10000000-0000-4000-8000-000000000002",
  slug: "honda-cb650r-2025",
  brand: "Honda",
  model: "CB650R",
  displayName: "Honda CB650R",
  year: 2025,
  category: "Naked",
  description: "A sporty naked bike.",
  price: { amount: 109900, currency: "SEK" },
  engineCapacity: 649,
  power: 70,
  licence: "A",
  images: [{ id: "i1", url: "/cb650r.webp", alt: "", isPrimary: true }],
} as unknown as Motorcycle;

describe("MotorcycleCard", () => {
  test("renders the brand and model", () => {
    render(<MotorcycleCard motorcycle={motorcycle} />);

    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Honda CB650R");
  });

  test("links Details to the readable address", () => {
    render(<MotorcycleCard motorcycle={motorcycle} />);

    expect(screen.getByRole("link", { name: "Details" })).toHaveAttribute(
      "href",
      "/motorcycles/honda-cb650r-2025",
    );
  });

  test("links Book a Test Ride to the dealers", () => {
    render(<MotorcycleCard motorcycle={motorcycle} />);

    expect(screen.getByRole("link", { name: "Book a Test Ride" })).toHaveAttribute(
      "href",
      "/motorcycles/honda-cb650r-2025/dealers",
    );
  });

  test("shows the engine and power", () => {
    render(<MotorcycleCard motorcycle={motorcycle} />);

    expect(screen.getByText("649 cc")).toBeInTheDocument();
    expect(screen.getByText("70 kW")).toBeInTheDocument();
  });

  test("does not show a price", () => {
    render(<MotorcycleCard motorcycle={motorcycle} />);

    expect(screen.queryByText(/kr/)).not.toBeInTheDocument();
    expect(screen.queryByText("Starting from")).not.toBeInTheDocument();
  });
});
