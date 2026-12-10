import { RemoveDealerPhoto, SaveDealerPhoto } from "@/actions/dealer-photo-actions";
import { createFakeSupabase } from "../helpers/fakeSupabase";
import { DEALER_ID, USER_ID, dealer } from "../helpers/dealer";

const mockContext: { current: unknown } = { current: null };
jest.mock("@/lib/dealer/context", () => ({ getDealerContext: async () => mockContext.current }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const PHOTO = "a0000000-0000-4000-8000-000000000001";
const path = (name: string) => `${DEALER_ID}/${name}.webp`;

let db: ReturnType<typeof createFakeSupabase>;

const useDb = (photos: Record<string, unknown>[] = []) => {
  db = createFakeSupabase({ dealer_photos: photos });
  mockContext.current = { supabase: db.client, user: { id: USER_ID }, dealer };
};

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  useDb();
});

describe("SaveDealerPhoto", () => {
  test("saves a showroom photo with its public address", async () => {
    await SaveDealerPhoto(path("abc-1"), "showroom");

    expect(db.table("dealer_photos")).toEqual([
      expect.objectContaining({
        dealer_id: DEALER_ID,
        kind: "showroom",
        image_url: `https://storage.test/dealer-photos/${path("abc-1")}`,
        sort_order: 0,
      }),
    ]);
  });

  test("puts new showroom photos last", async () => {
    await SaveDealerPhoto(path("abc-1"), "showroom");
    await SaveDealerPhoto(path("abc-2"), "showroom");

    expect(db.table("dealer_photos").map((photo) => photo.sort_order)).toEqual([0, 1]);
  });

  test("refuses a file in another dealer's folder", async () => {
    const result = await SaveDealerPhoto("other-dealer/abc.webp", "showroom");

    expect(result).toEqual({ error: "The photo could not be saved." });
    expect(db.table("dealer_photos")).toHaveLength(0);
  });

  test("refuses a file that is not WebP", async () => {
    expect(await SaveDealerPhoto(path("abc").replace(".webp", ".exe"), "showroom")).toEqual({
      error: "The photo could not be saved.",
    });
  });

  test("allows at most six showroom photos", async () => {
    useDb(
      Array.from({ length: 6 }, (_, index) => ({
        dealer_id: DEALER_ID,
        kind: "showroom",
        path: path(`p${index}`),
        sort_order: index,
      })),
    );

    const result = await SaveDealerPhoto(path("p7"), "showroom");

    expect(result).toEqual({ error: "You can add at most 6 showroom photos." });
    expect(db.table("dealer_photos")).toHaveLength(6);
  });

  test("a new logo replaces the old one", async () => {
    useDb([{ id: PHOTO, dealer_id: DEALER_ID, kind: "logo", path: path("old-logo"), sort_order: 0 }]);

    await SaveDealerPhoto(path("new-logo"), "logo");

    const logos = db.table("dealer_photos").filter((photo) => photo.kind === "logo");
    expect(logos).toHaveLength(1);
    expect(logos[0].path).toBe(path("new-logo"));
  });
});

describe("RemoveDealerPhoto", () => {
  test("removes the dealer's own photo", async () => {
    useDb([{ id: PHOTO, dealer_id: DEALER_ID, kind: "showroom", path: path("a") }]);

    await RemoveDealerPhoto(PHOTO);

    expect(db.table("dealer_photos")).toHaveLength(0);
  });

  test("cannot remove another dealer's photo", async () => {
    useDb([{ id: PHOTO, dealer_id: "someone-else", kind: "showroom", path: "someone-else/a.webp" }]);

    expect(await RemoveDealerPhoto(PHOTO)).toEqual({ error: "Photo not found." });
    expect(db.table("dealer_photos")).toHaveLength(1);
  });

  test("refuses a wrong id", async () => {
    expect(await RemoveDealerPhoto("abc")).toEqual({ error: "Photo not found." });
  });
});
