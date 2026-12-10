import { fireEvent, render, screen } from "@testing-library/react";
import CustomerAvatar from "@/components/CustomerAvatar";
import Footer from "@/components/Footer";
import MobileMenu from "@/components/Header/MobileMenu";
import RateForm from "@/components/CustomerBookings/RateForm";

jest.mock("next/navigation", () => ({ usePathname: () => "/dealer/dashboard/bookings" }));
jest.mock("@/actions/customer-feedback-action", () => ({ SendFeedback: jest.fn() }));
jest.mock("@/lib/auth/siteNav", () => ({ getSiteNav: async () => ({ homeLink: "/motorcycles" }) }));

describe("CustomerAvatar", () => {
  test("shows the photo when there is one", () => {
    render(<CustomerAvatar url="/me.webp" initials="AB" name="Anna Berg" />);

    expect(screen.getByRole("img", { name: "Anna Berg" })).toHaveAttribute("src", "/me.webp");
  });

  test("shows the initials without a photo", () => {
    render(<CustomerAvatar url={null} initials="AB" name="Anna Berg" />);

    expect(screen.getByLabelText("Anna Berg")).toHaveTextContent("AB");
  });
});

describe("Footer", () => {
  test("renders the footer with this year's copyright", async () => {
    render(await Footer());

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByText(`© ${new Date().getFullYear()} TestRide`)).toBeInTheDocument();
  });

  test("the logo leads to the visitor's start page", async () => {
    render(await Footer());

    expect(screen.getByRole("link", { name: /TEST ?RIDE/ })).toHaveAttribute("href", "/motorcycles");
  });
});

describe("MobileMenu", () => {
  const items = [
    { href: "/dealer/dashboard", label: "Overview", exact: true },
    { href: "/dealer/dashboard/bookings", label: "Bookings", badge: 2 },
  ];

  test("is closed at first", () => {
    render(<MobileMenu items={items} hiddenFrom="lg"><button>Logout</button></MobileMenu>);

    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: /Overview/ })).not.toBeInTheDocument();
  });

  test("opens with the links and the waiting count", () => {
    render(<MobileMenu items={items} hiddenFrom="lg"><button>Logout</button></MobileMenu>);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));

    expect(screen.getByRole("link", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Bookings 2" })).toBeInTheDocument();
  });

  test("closes after a link is clicked", () => {
    render(<MobileMenu items={items} hiddenFrom="lg"><button>Logout</button></MobileMenu>);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("link", { name: "Overview" }));

    expect(screen.getByRole("button", { name: "Open menu" })).toBeInTheDocument();
  });
});

describe("RateForm", () => {
  test("has two star rows and a Send button", () => {
    render(<RateForm bookingId="b1" />);

    expect(screen.getAllByRole("radio")).toHaveLength(10);
    expect(screen.getByRole("button", { name: "Send rating" })).toBeInTheDocument();
  });

  test("the comments are optional and folded away", () => {
    render(<RateForm bookingId="b1" />);

    expect(screen.getByText("+ Add a comment (optional)")).toBeInTheDocument();
    expect(screen.getByLabelText("Comments about the motorcycle")).not.toBeRequired();
  });
});
