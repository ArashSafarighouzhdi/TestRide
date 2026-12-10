import { getInitials } from "@/lib/customer/account";

describe("getInitials", () => {
  test("takes the first letter of each name", () => {
    expect(getInitials("Arash", "Safari")).toBe("AS");
  });

  test("works with one name", () => {
    expect(getInitials("anna", null)).toBe("A");
  });

  test("ignores spaces", () => {
    expect(getInitials("  leila ", " azari")).toBe("LA");
  });

  test("gives ? without a name", () => {
    expect(getInitials()).toBe("?");
  });
});
