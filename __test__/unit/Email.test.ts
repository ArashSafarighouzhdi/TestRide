import { escapeHtml, sendEmail } from "@/lib/email/send";
import {
  customerBookingCancelledEmail,
  customerBookingConfirmedEmail,
  customerBookingPendingEmail,
  customerBookingRejectedEmail,
  dealerNewBookingEmail,
  type BookingEmailData,
} from "@/lib/email/bookingTemplates";

const send = jest.fn();
jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({ emails: { send } })),
}));

const data: BookingEmailData = {
  reference: "TR-1001",
  status: "confirmed",
  startsAt: "2026-12-08T15:30:00Z",
  endsAt: "2026-12-08T16:00:00Z",
  durationMinutes: 30,
  createdAt: "2026-12-01T10:00:00Z",
  motorcycleName: "Honda CB650R",
  dealer: {
    name: "TESTDEALER",
    email: "dealer@test.se",
    phone: "0701234567",
    address: "Storgatan 1, Stockholm",
    meetingInstructions: null,
    cancellationPolicy: null,
  },
  customer: { fullName: "Anna Berg", email: "anna@test.se", phone: null },
  answers: { licenceConfirmed: true, licenceCategories: "A", hasSpecialRequest: false },
};

describe("escapeHtml", () => {
  test("makes HTML harmless", () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
  });

  test("turns null into an empty text", () => {
    expect(escapeHtml(null)).toBe("");
  });
});

describe("booking emails", () => {
  test("the confirmation has the motorcycle and reference in the subject", () => {
    expect(customerBookingConfirmedEmail(data).subject).toBe(
      "Your test ride is confirmed – Honda CB650R (TR-1001)",
    );
  });

  test("the confirmation shows the test ride in Swedish time", () => {
    expect(customerBookingConfirmedEmail(data).html).toContain("Tuesday, 8 December 2026, 16:30–17:00");
  });

  test("a customer name with HTML is escaped", () => {
    const email = customerBookingConfirmedEmail({
      ...data,
      customer: { ...data.customer, fullName: "<b>Anna</b>" },
    });

    expect(email.html).toContain("&lt;b&gt;Anna&lt;/b&gt;");
    expect(email.html).not.toContain("<b>Anna</b>");
  });

  test("the pending email says the booking is not confirmed yet", () => {
    expect(customerBookingPendingEmail(data).html).toContain("not confirmed until then");
  });

  test("the dealer gets Approve and Reject buttons for a request", () => {
    const email = dealerNewBookingEmail({ ...data, status: "pending_dealer_confirmation" }, "https://app.test/b/1");

    expect(email.subject).toBe("Approval needed: test ride request TR-1001 – Honda CB650R");
    expect(email.html).toContain("https://app.test/b/1?decision=approve");
    expect(email.html).toContain("https://app.test/b/1?decision=reject");
  });

  test("the dealer gets View booking for a confirmed booking", () => {
    const email = dealerNewBookingEmail(data, "https://app.test/b/1");

    expect(email.subject).toBe("New test ride booking TR-1001 – Honda CB650R");
    expect(email.html).toContain("View booking");
    expect(email.html).not.toContain("decision=approve");
  });

  test("the rejected email includes the dealer's message", () => {
    expect(customerBookingRejectedEmail(data, "Fully booked").html).toContain("Fully booked");
  });

  test("the cancelled email includes the reason", () => {
    const email = customerBookingCancelledEmail(data, "Bike in service");

    expect(email.subject).toBe("Your test ride has been cancelled – Honda CB650R (TR-1001)");
    expect(email.html).toContain("Bike in service");
  });
});

describe("sendEmail", () => {
  const saved = { ...process.env };
  const input = { to: "anna@test.se", subject: "Hi", html: "<p>Hi</p>", idempotencyKey: "key-1" };

  beforeEach(() => {
    send.mockReset();
    jest.spyOn(console, "error").mockImplementation(() => {});
    process.env.RESEND_API_KEY = "test-key";
    process.env.RESEND_FROM_EMAIL = "TESTRIDE <noreply@test.se>";
  });

  afterAll(() => {
    process.env = saved;
  });

  test("returns true when the email is sent", async () => {
    send.mockResolvedValue({ error: null });

    await expect(sendEmail(input)).resolves.toBe(true);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ to: ["anna@test.se"], subject: "Hi" }),
      { idempotencyKey: "key-1" },
    );
  });

  test("returns false without settings and sends nothing", async () => {
    delete process.env.RESEND_API_KEY;

    await expect(sendEmail(input)).resolves.toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  test("tries again once after the rate limit", async () => {
    send
      .mockResolvedValueOnce({ error: { name: "rate_limit_exceeded", message: "slow down" } })
      .mockResolvedValueOnce({ error: null });

    await expect(sendEmail(input)).resolves.toBe(true);
    expect(send).toHaveBeenCalledTimes(2);
  });

  test("never throws when sending fails", async () => {
    send.mockRejectedValue(new Error("network down"));

    await expect(sendEmail(input)).resolves.toBe(false);
  });
});
