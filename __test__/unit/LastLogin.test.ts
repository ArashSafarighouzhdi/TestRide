import { isSinceLastLogin, nextLoginTimes, previousLoginAt } from "@/lib/dealer/lastLogin";

describe("nextLoginTimes", () => {
  test("the first login has no previous login", () => {
    expect(nextLoginTimes({}, "2026-12-08T09:00:00Z")).toEqual({
      previous_login_at: null,
      last_login_at: "2026-12-08T09:00:00Z",
    });
  });

  test("the last login becomes the previous one", () => {
    expect(nextLoginTimes({ last_login_at: "2026-12-05T08:00:00Z" }, "2026-12-08T09:00:00Z")).toEqual({
      previous_login_at: "2026-12-05T08:00:00Z",
      last_login_at: "2026-12-08T09:00:00Z",
    });
  });

  test("ignores a broken saved time", () => {
    expect(nextLoginTimes({ last_login_at: "yesterday" }, "2026-12-08T09:00:00Z").previous_login_at).toBeNull();
  });
});

describe("previousLoginAt", () => {
  test("reads the saved previous login", () => {
    expect(previousLoginAt({ previous_login_at: "2026-12-05T08:00:00Z" })).toBe("2026-12-05T08:00:00Z");
  });

  test("the first time, counting starts at this login", () => {
    expect(previousLoginAt({ previous_login_at: null, last_login_at: "2026-12-08T09:00:00Z" })).toBe(
      "2026-12-08T09:00:00Z",
    );
  });

  test("is null without metadata", () => {
    expect(previousLoginAt(undefined)).toBeNull();
  });
});

describe("isSinceLastLogin", () => {
  test("a booking made after the previous login counts", () => {
    expect(isSinceLastLogin("2026-12-06T10:00:00Z", "2026-12-05T08:00:00Z")).toBe(true);
  });

  test("a booking made before it does not", () => {
    expect(isSinceLastLogin("2026-12-04T10:00:00Z", "2026-12-05T08:00:00Z")).toBe(false);
  });

  test("nothing counts before the first saved login", () => {
    expect(isSinceLastLogin("2026-12-06T10:00:00Z", null)).toBe(false);
  });
});
