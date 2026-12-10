import { ChangeBookingStatus, RateCustomer, RespondToBooking } from "@/actions/dealer-booking-actions";
import { sendBookingDecisionEmail } from "@/lib/booking/notifications";
import { createFakeSupabase } from "../helpers/fakeSupabase";
import { DEALER_ID, USER_ID, dealer, form } from "../helpers/dealer";

const mockContext: { current: unknown } = { current: null };
jest.mock("@/lib/dealer/context", () => ({ getDealerContext: async () => mockContext.current }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("@/lib/booking/notifications", () => ({ sendBookingDecisionEmail: jest.fn(async () => true) }));

const BOOKING = "80000000-0000-4000-8000-000000000001";
const CUSTOMER = "90000000-0000-4000-8000-000000000001";

let db: ReturnType<typeof createFakeSupabase>;

const withBooking = (booking: Record<string, unknown>, options = {}) => {
  db = createFakeSupabase(
    {
      bookings: [
        { id: BOOKING, dealer_id: DEALER_ID, customer_id: CUSTOMER, status: "confirmed", checked_in_at: null, ...booking },
      ],
      dealer_customer_ratings: [],
    },
    options,
  );
  mockContext.current = { supabase: db.client, user: { id: USER_ID }, dealer };
};

const booking = () => db.table("bookings")[0];

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  (sendBookingDecisionEmail as jest.Mock).mockClear().mockResolvedValue(true);
  withBooking({});
});

describe("ChangeBookingStatus", () => {
  test("checks the customer in", async () => {
    const result = await ChangeBookingStatus(null, form({ bookingId: BOOKING, change: "check_in" }));

    expect(result).toEqual({ success: "The customer is checked in." });
    expect(booking().checked_in_at).toEqual(expect.any(String));
  });

  test("cannot check in twice", async () => {
    withBooking({ checked_in_at: "2026-12-08T09:00:00Z" });

    const result = await ChangeBookingStatus(null, form({ bookingId: BOOKING, change: "check_in" }));

    expect(result).toEqual({ error: "This booking has already been changed. Reload the page." });
  });

  test("marks the ride as done", async () => {
    const result = await ChangeBookingStatus(null, form({ bookingId: BOOKING, change: "complete" }));

    expect(result?.success).toBe("The test ride is completed. The customer can now give feedback.");
    expect(booking().status).toBe("completed");
  });

  test("cancels and emails the customer", async () => {
    const result = await ChangeBookingStatus(
      null,
      form({ bookingId: BOOKING, change: "cancel", reason: "Bike in service" }),
    );

    expect(result).toEqual({ success: "The booking is cancelled and the customer has been emailed." });
    expect(booking()).toEqual(expect.objectContaining({ status: "cancelled", cancellation_reason: "Bike in service" }));
    expect(sendBookingDecisionEmail).toHaveBeenCalledWith(BOOKING, db.client);
  });

  test("says when the cancel email could not be sent", async () => {
    (sendBookingDecisionEmail as jest.Mock).mockResolvedValue(false);

    const result = await ChangeBookingStatus(null, form({ bookingId: BOOKING, change: "cancel" }));

    expect(result).toEqual({
      success: "The booking is cancelled, but the email to the customer could not be sent.",
    });
  });

  test("cannot change a booking of another dealer", async () => {
    withBooking({ dealer_id: "someone-else" });

    const result = await ChangeBookingStatus(null, form({ bookingId: BOOKING, change: "complete" }));

    expect(result?.error).toBeDefined();
    expect(booking().status).toBe("confirmed");
  });

  test("cannot complete a cancelled booking", async () => {
    withBooking({ status: "cancelled" });

    const result = await ChangeBookingStatus(null, form({ bookingId: BOOKING, change: "complete" }));

    expect(result).toEqual({ error: "This booking has already been changed. Reload the page." });
  });

  test("refuses an unknown change", async () => {
    const result = await ChangeBookingStatus(null, form({ bookingId: BOOKING, change: "delete" }));

    expect(result?.error).toBeDefined();
  });

  test("shows a friendly error when the database fails", async () => {
    withBooking({}, { fail: { table: "bookings", op: "update" } });

    const result = await ChangeBookingStatus(null, form({ bookingId: BOOKING, change: "complete" }));

    expect(result).toEqual({ error: "The change could not be saved. Please try again." });
  });
});

describe("RespondToBooking", () => {
  beforeEach(() => withBooking({ status: "pending_dealer_confirmation" }));

  test("approves a request and emails the customer", async () => {
    const result = await RespondToBooking(
      null,
      form({ bookingId: BOOKING, decision: "approve", message: "See you!" }),
    );

    expect(result).toEqual({ success: "The request was approved and the customer has been emailed." });
    expect(booking()).toEqual(
      expect.objectContaining({ status: "confirmed", dealer_response_message: "See you!", dealer_responded_by: USER_ID }),
    );
  });

  test("rejects a request", async () => {
    await RespondToBooking(null, form({ bookingId: BOOKING, decision: "reject", message: "" }));

    expect(booking()).toEqual(expect.objectContaining({ status: "rejected", dealer_response_message: null }));
  });

  test("cannot answer the same request twice", async () => {
    await RespondToBooking(null, form({ bookingId: BOOKING, decision: "approve" }));

    const second = await RespondToBooking(null, form({ bookingId: BOOKING, decision: "reject" }));

    expect(second).toEqual({ error: "This request has already been handled." });
    expect(booking().status).toBe("confirmed");
  });

  test("refuses a message longer than 1000 characters", async () => {
    const result = await RespondToBooking(
      null,
      form({ bookingId: BOOKING, decision: "approve", message: "x".repeat(1001) }),
    );

    expect(result).toEqual({ error: "The message can be at most 1000 characters." });
  });
});

describe("RateCustomer", () => {
  test("saves a rating after a completed ride", async () => {
    withBooking({ status: "completed" });

    const result = await RateCustomer(
      null,
      form({ bookingId: BOOKING, overall: "5", punctuality: "4", notes: "Very careful" }),
    );

    expect(result).toEqual({ success: "Thank you. The rating is saved in the customer's history." });
    expect(db.table("dealer_customer_ratings")[0]).toEqual(
      expect.objectContaining({
        customer_id: CUSTOMER,
        overall_rating: 5,
        punctuality_rating: 4,
        motorcycle_care_rating: null,
        dealer_notes: "Very careful",
      }),
    );
  });

  test("cannot rate before the ride is completed", async () => {
    const result = await RateCustomer(null, form({ bookingId: BOOKING, overall: "5" }));

    expect(result).toEqual({ error: "Customers can be rated after a completed test ride." });
  });

  test("needs an overall rating", async () => {
    withBooking({ status: "completed" });

    expect(await RateCustomer(null, form({ bookingId: BOOKING, overall: "" }))).toEqual({
      error: "Choose an overall rating from 1 to 5.",
    });
  });

  test("cannot rate the same booking twice", async () => {
    withBooking({ status: "completed" }, { unique: { dealer_customer_ratings: [["booking_id"]] } });

    await RateCustomer(null, form({ bookingId: BOOKING, overall: "5" }));
    const second = await RateCustomer(null, form({ bookingId: BOOKING, overall: "4" }));

    expect(second).toEqual({ error: "This customer has already been rated for this booking." });
  });
});
