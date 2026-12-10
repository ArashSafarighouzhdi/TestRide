import {
  formatDate,
  formatDateTime,
  formatDayShort,
  formatTestRideTime,
  formatTime,
} from "@/lib/booking/format";
import * as customerFormat from "@/components/CustomerBookings/format";

describe("booking format (Swedish time)", () => {
  test("shows a winter test ride one hour after UTC", () => {
    expect(formatTestRideTime("2026-12-08T15:30:00Z", "2026-12-08T16:00:00Z")).toBe(
      "Tuesday, 8 December 2026, 16:30–17:00",
    );
  });

  test("shows a summer test ride two hours after UTC", () => {
    expect(formatTime("2026-06-10T08:00:00Z")).toBe("10:00");
  });

  test("formats a date", () => {
    expect(formatDate("2026-12-24T10:00:00Z")).toBe("24 Dec 2026");
  });

  test("formats a date and time", () => {
    expect(formatDateTime("2026-12-24T10:00:00Z")).toBe("24 Dec 2026, 11:00");
  });

  test("shows a dash when there is no date", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDateTime(undefined)).toBe("—");
  });

  test("uses the Swedish day near midnight", () => {
    expect(formatDayShort("2026-12-07T23:30:00Z")).toBe("Tue 8 Dec");
  });
});

describe("customer booking format", () => {
  test("formats a date with the weekday", () => {
    expect(customerFormat.formatDate("2026-12-24T10:00:00Z")).toBe("Thu, 24 Dec 2026");
  });

  test("shows a dash for a broken date", () => {
    expect(customerFormat.formatDate("not a date")).toBe("—");
  });

  test("keeps a broken time as it is", () => {
    expect(customerFormat.formatTime("soon")).toBe("soon");
    expect(customerFormat.formatTime(null)).toBe("");
  });

  test.each([
    ["pending_dealer_confirmation", "Waiting for dealer"],
    ["confirmed", "Confirmed"],
    ["rejected", "Declined by dealer"],
    ["completed", "Completed"],
    ["cancelled", "Cancelled"],
  ])("labels %s as %s", (status, label) => {
    expect(customerFormat.getStatusLabel(status)).toBe(label);
  });

  test("shows Unknown without a status", () => {
    expect(customerFormat.getStatusLabel()).toBe("Unknown");
  });

  test("colours confirmed green and cancelled red", () => {
    expect(customerFormat.getStatusStyle("confirmed")).toContain("emerald");
    expect(customerFormat.getStatusStyle("cancelled")).toContain("red");
    expect(customerFormat.getStatusStyle("rejected")).toContain("red");
  });
});
