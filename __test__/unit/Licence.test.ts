import { LICENCE_ORIGINS, licenceOriginLabel } from "@/lib/booking/licence";

describe("licence origin", () => {
  test("has three choices", () => {
    expect(LICENCE_ORIGINS.map((origin) => origin.value)).toEqual(["sweden", "eu", "outside_eu"]);
  });

  test("asks for a passport only outside the EU/EEA", () => {
    const withPassport = LICENCE_ORIGINS.filter((origin) => origin.note.includes("passport"));

    expect(withPassport.map((origin) => origin.value)).toEqual(["outside_eu"]);
  });

  test("gives the label of an origin", () => {
    expect(licenceOriginLabel("eu")).toBe("EU/EEA licence");
  });

  test("gives null for an unknown origin", () => {
    expect(licenceOriginLabel("mars")).toBeNull();
    expect(licenceOriginLabel(null)).toBeNull();
  });
});
