import { fireEvent, render, screen } from "@testing-library/react";
import MobileMenu from "@/components/Header/MobileMenu";

const mockPathname = { current: "/motorcycles" };
jest.mock("next/navigation", () => ({ usePathname: () => mockPathname.current }));

const menu = () => (
  <MobileMenu items={[{ href: "/customer/dashboard", label: "My Bookings" }]} hiddenFrom="lg">
    <form onSubmit={(event) => event.preventDefault()}>
      <button type="submit">Logout</button>
    </form>
  </MobileMenu>
);

describe("MobileMenu logout", () => {
  beforeEach(() => {
    mockPathname.current = "/motorcycles";
  });

  test("Logout keeps its form on the page while it is sent", () => {
    render(menu());

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Logout" }));

    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });

  test("a link still closes the menu", () => {
    render(menu());

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("link", { name: "My Bookings" }));

    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
  });

  test("the menu closes on a new page, e.g. after logging out", () => {
    const { rerender } = render(menu());

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    mockPathname.current = "/";
    rerender(menu());

    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });
});
