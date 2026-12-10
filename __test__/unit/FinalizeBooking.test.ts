import { finalizeBooking } from "@/lib/booking/finalizeBooking";

const respond = (ok: boolean, body: unknown) => {
  global.fetch = jest.fn().mockResolvedValue({ ok, json: async () => body }) as unknown as typeof fetch;
};

describe("finalizeBooking", () => {
  test("returns the booking", async () => {
    respond(true, { bookingId: "b1", bookingReference: "TR-1", status: "confirmed" });

    await expect(finalizeBooking("v1")).resolves.toEqual({
      bookingId: "b1",
      bookingReference: "TR-1",
      status: "confirmed",
    });
  });

  test("sends the verification id to the server", async () => {
    respond(true, { bookingId: "b1", bookingReference: "TR-1", status: "confirmed" });

    await finalizeBooking("v1");

    expect(global.fetch).toHaveBeenCalledWith(
      "/api/bookings/finalize",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ verificationId: "v1" }) }),
    );
  });

  test("shows the server's error", async () => {
    respond(false, { error: "The time is no longer free." });

    await expect(finalizeBooking("v1")).rejects.toThrow("The time is no longer free.");
  });

  test("refuses an incomplete answer", async () => {
    respond(true, { bookingId: "b1" });

    await expect(finalizeBooking("v1")).rejects.toThrow("Invalid booking response.");
  });
});
