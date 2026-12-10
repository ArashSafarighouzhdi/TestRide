import { fireEvent, render, screen } from "@testing-library/react";
import DealerPhotos from "@/components/DealerCard/DealerPhotos";

const photos = ["/1.webp", "/2.webp", "/3.webp", "/4.webp", "/5.webp", "/6.webp"];

describe("DealerPhotos", () => {
  test("renders nothing without photos", () => {
    const { container } = render(<DealerPhotos name="TESTDEALER" photos={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  test("shows four small photos and how many more there are", () => {
    render(<DealerPhotos name="TESTDEALER" photos={photos} />);

    expect(screen.getAllByRole("button", { name: /Show photo/ })).toHaveLength(4);
    expect(screen.getByText("+2")).toBeInTheDocument();
  });

  test("opens a photo large and steps to the next one", () => {
    render(<DealerPhotos name="TESTDEALER" photos={photos} />);

    fireEvent.click(screen.getByRole("button", { name: "Show photo 1 of TESTDEALER" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("1 / 6")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByText("2 / 6")).toBeInTheDocument();
  });

  test("closes with the Close button and with Escape", () => {
    render(<DealerPhotos name="TESTDEALER" photos={photos} />);

    fireEvent.click(screen.getByRole("button", { name: "Show photo 1 of TESTDEALER" }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show photo 2 of TESTDEALER" }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
