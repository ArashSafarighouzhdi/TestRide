jest.mock("@/lib/supabase/serverClient", () => ({ createClient: jest.fn() }));

import { buildDealerPrices, type DealerOffer } from "@/lib/supabase/dealerPrices";
import { groupOfferedVersions } from "@/lib/booking/versions";
import { withVersion } from "@/lib/booking/format";

const slug = "honda-cb650r-2025";
const offer = (values: Partial<DealerOffer>): DealerOffer => ({
  dealerId: "d1",
  name: "Dealer",
  city: "Stockholm",
  salePrice: null,
  versions: [],
  ...values,
});

describe("buildDealerPrices", () => {
  test("lists each priced version with a link that books it", () => {
    const [dealer] = buildDealerPrices(
      [
        offer({
          versions: [
            { id: "v1", name: "A2 35 kW", price: 121900 },
            { id: "v2", name: "Standard", price: 119900 },
          ],
        }),
      ],
      slug,
    );

    expect(dealer.rows).toEqual([
      { label: "A2 35 kW", amount: 121900, href: `/motorcycles/${slug}/dealers/d1/availability?version=v1` },
      { label: "Standard", amount: 119900, href: `/motorcycles/${slug}/dealers/d1/availability?version=v2` },
    ]);
  });

  test("uses the sale price when the dealer has no versions", () => {
    const [dealer] = buildDealerPrices([offer({ salePrice: 124500 })], slug);

    expect(dealer.rows).toEqual([
      { label: null, amount: 124500, href: `/motorcycles/${slug}/dealers/d1/availability` },
    ]);
  });

  test("sends the customer to choose a version when versions have no price", () => {
    const [dealer] = buildDealerPrices(
      [
        offer({
          salePrice: 124500,
          versions: [
            { id: "v1", name: "A2", price: null },
            { id: "v2", name: "Standard", price: null },
          ],
        }),
      ],
      slug,
    );

    expect(dealer.rows[0].href).toBe(`/motorcycles/${slug}/dealers`);
  });

  test("leaves out dealers without a price and sorts by lowest price", () => {
    const result = buildDealerPrices(
      [
        offer({ dealerId: "a", name: "Expensive", salePrice: 130000 }),
        offer({ dealerId: "b", name: "No price" }),
        offer({ dealerId: "c", name: "Cheap", versions: [{ id: "v", name: "A2", price: 99000 }] }),
      ],
      slug,
    );

    expect(result.map((dealer) => dealer.name)).toEqual(["Cheap", "Expensive"]);
  });
});

describe("groupOfferedVersions", () => {
  test("groups versions per dealer motorcycle and skips inactive ones", () => {
    const result = groupOfferedVersions([
      { dealer_motorcycle_id: "dm1", variant_id: "v2", dealer_price_sek: null, motorcycle_variants: { name: "Standard", is_active: true } },
      { dealer_motorcycle_id: "dm1", variant_id: "v1", dealer_price_sek: 100, motorcycle_variants: { name: "A2", is_active: true } },
      { dealer_motorcycle_id: "dm1", variant_id: "v3", dealer_price_sek: 100, motorcycle_variants: { name: "Old", is_active: false } },
    ]);

    expect(result.get("dm1")).toEqual([
      { id: "v1", name: "A2", price: 100 },
      { id: "v2", name: "Standard", price: null },
    ]);
  });
});

describe("withVersion", () => {
  test("adds the booked version to the motorcycle name", () => {
    expect(withVersion("Honda CB650R", { variant_name: "A2 35 kW" })).toBe("Honda CB650R · A2 35 kW");
  });

  test("keeps the name when no version was booked", () => {
    expect(withVersion("Honda CB650R", { variant_name: null })).toBe("Honda CB650R");
    expect(withVersion("Honda CB650R", null)).toBe("Honda CB650R");
  });
});
