import { SendFeedback } from "@/actions/customer-feedback-action";
import { UpdateContactDetails } from "@/actions/customer-profile-action";
import { createFakeSupabase } from "../helpers/fakeSupabase";
import { form } from "../helpers/dealer";

const mockClient: { current: unknown } = { current: null };
jest.mock("@/lib/supabase/serverClient", () => ({ createClient: async () => mockClient.current }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

const CUSTOMER = "90000000-0000-4000-8000-000000000001";
const BOOKING = "80000000-0000-4000-8000-000000000001";

let db: ReturnType<typeof createFakeSupabase>;

const useDb = (tables: Record<string, Record<string, unknown>[]>, user: { id: string } | null = { id: CUSTOMER }) => {
  db = createFakeSupabase(tables, { user });
  mockClient.current = db.client;
};

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
});

describe("UpdateContactDetails", () => {
  beforeEach(() => useDb({ customer_profiles: [{ user_id: CUSTOMER, phone: null, city: "Malmö" }] }));

  const details = { phone: "+46 70 123 45 67", street: "Storgatan 1", postcode: "11122", city: "Stockholm", country: "" };

  test("saves the phone and address", async () => {
    expect(await UpdateContactDetails(null, form(details))).toEqual({ success: "Saved." });
    expect(db.table("customer_profiles")[0]).toEqual(
      expect.objectContaining({ phone: "+46 70 123 45 67", city: "Stockholm", country: null }),
    );
  });

  test("refuses a wrong phone number and changes nothing", async () => {
    const result = await UpdateContactDetails(null, form({ ...details, phone: "abc" }));

    expect(result).toEqual({ error: "Enter a phone number like +46 70 123 45 67." });
    expect(db.table("customer_profiles")[0].city).toBe("Malmö");
  });

  test("asks to log in again without a session", async () => {
    useDb({ customer_profiles: [] }, null);

    expect(await UpdateContactDetails(null, form(details))).toEqual({ error: "Please log in again." });
  });
});

describe("SendFeedback", () => {
  const feedback = { bookingId: BOOKING, motorcycleRating: "5", dealerServiceRating: "4", motorcycleComments: " Great " };

  test("saves feedback for a completed ride and opens the garage", async () => {
    useDb({ bookings: [{ id: BOOKING, customer_id: CUSTOMER, status: "completed" }], booking_feedback: [] });

    await expect(SendFeedback(form(feedback))).rejects.toThrow("REDIRECT /customer/garage");

    expect(db.table("booking_feedback")[0]).toEqual(
      expect.objectContaining({ overall_rating: 5, motorcycle_rating: 5, dealer_service_rating: 4, motorcycle_comments: "Great" }),
    );
  });

  test("refuses feedback before the ride is completed", async () => {
    useDb({ bookings: [{ id: BOOKING, customer_id: CUSTOMER, status: "confirmed" }], booking_feedback: [] });

    await expect(SendFeedback(form(feedback))).rejects.toThrow("Feedback is only available for your completed bookings.");
  });

  test("refuses feedback on someone else's booking", async () => {
    useDb({ bookings: [{ id: BOOKING, customer_id: "someone-else", status: "completed" }], booking_feedback: [] });

    await expect(SendFeedback(form(feedback))).rejects.toThrow("Feedback is only available for your completed bookings.");
  });

  test("allows only one feedback per booking", async () => {
    useDb({
      bookings: [{ id: BOOKING, customer_id: CUSTOMER, status: "completed" }],
      booking_feedback: [{ booking_id: BOOKING }],
    });

    await expect(SendFeedback(form(feedback))).rejects.toThrow("Feedback has already been submitted for this booking.");
  });

  test("refuses a rating of 6", async () => {
    useDb({ bookings: [], booking_feedback: [] });

    await expect(SendFeedback(form({ ...feedback, motorcycleRating: "6" }))).rejects.toThrow(
      "Please provide valid feedback ratings.",
    );
  });

  test("sends a logged-out visitor to the login", async () => {
    useDb({ bookings: [], booking_feedback: [] }, null);

    await expect(SendFeedback(form(feedback))).rejects.toThrow("REDIRECT /customer/login");
  });
});
