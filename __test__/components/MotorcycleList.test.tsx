import { fireEvent, render, screen } from "@testing-library/react";
import MotorcycleList from "@/components/MotorcycleList";
import type { Motorcycle } from "@/types/motorcycle";

const bike = (brand: string, model: string, category: string, licences: string[], isActive = true) =>
  ({
    id: `${brand}-${model}`,
    slug: `${brand}-${model}`.toLowerCase(),
    brand,
    model,
    displayName: `${brand} ${model}`,
    year: 2025,
    category,
    description: "",
    price: { amount: 100000, currency: "SEK" },
    engineCapacity: 650,
    power: 70,
    licence: licences.join(" / "),
    licenceRequirements: { availableCategories: licences },
    images: [],
    isActive,
  }) as unknown as Motorcycle;

const motorcycles = [
  bike("Honda", "CB650R", "Naked", ["A2", "A"]),
  bike("Honda", "CB125F", "Commuter", ["A1", "A2", "A"]),
  bike("Kawasaki", "Z900", "Naked", ["A"]),
  bike("Yamaha", "R1", "Sport", ["A"], false),
];

const titles = () => screen.queryAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);

describe("MotorcycleList", () => {
  test("shows only active motorcycles", () => {
    render(<MotorcycleList motorcycles={motorcycles} />);

    expect(screen.getByText("3 bikes found")).toBeInTheDocument();
    expect(screen.queryByText("Yamaha R1")).not.toBeInTheDocument();
  });

  test("searches by name", () => {
    render(<MotorcycleList motorcycles={motorcycles} />);

    fireEvent.change(screen.getByLabelText("Search motorcycles"), { target: { value: "z900" } });

    expect(screen.getByText("1 bikes found")).toBeInTheDocument();
    expect(titles()).toContain("Kawasaki Z900");
  });

  test("filters by brand", () => {
    render(<MotorcycleList motorcycles={motorcycles} />);

    fireEvent.click(screen.getByRole("button", { name: "Honda" }));

    expect(screen.getByText("2 bikes found")).toBeInTheDocument();
  });

  test("filters by licence A1", () => {
    render(<MotorcycleList motorcycles={motorcycles} />);

    fireEvent.click(screen.getByRole("button", { name: "A1" }));

    expect(screen.getByText("1 bikes found")).toBeInTheDocument();
    expect(titles()).toContain("Honda CB125F");
  });

  test("shows a message and clears the filters", () => {
    render(<MotorcycleList motorcycles={motorcycles} />);

    fireEvent.change(screen.getByLabelText("Search motorcycles"), { target: { value: "vespa" } });
    expect(screen.getByText("No motorcycles found")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("3 bikes found")).toBeInTheDocument();
  });
});
