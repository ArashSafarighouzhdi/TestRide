import { DealerLogIn } from "@/actions/dealer-login-action";
import { createFakeSupabase } from "../helpers/fakeSupabase";
import { DEALER_ID, USER_ID, dealer, form } from "../helpers/dealer";

jest.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

const mockClient = { current: null as unknown };
jest.mock("@/lib/supabase/serverClient", () => ({ createClient: async () => mockClient.current }));

const setup = (metadata: Record<string, unknown>, updateError: { message: string } | null = null) => {
  const db = createFakeSupabase({
    dealer_members: [{ user_id: USER_ID, dealer_id: DEALER_ID, is_active: true }],
    dealers: [dealer],
  });
  const updateUser = jest.fn(async () => ({ data: {}, error: updateError }));
  db.client.auth.signInWithPassword = async () => ({
    data: { user: { id: USER_ID, user_metadata: metadata } },
    error: null,
  });
  db.client.auth.updateUser = updateUser;
  db.client.auth.signOut = jest.fn();
  mockClient.current = db.client;
  return updateUser;
};

const login = () => DealerLogIn(form({ email: "dealer@test.se", password: "secret123" }));

describe("DealerLogIn", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-08T09:00:00Z"), doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("saves this login and keeps the one before it", async () => {
    const updateUser = setup({ last_login_at: "2026-12-05T08:00:00.000Z" });

    await expect(login()).rejects.toThrow("REDIRECT /dealer/dashboard");

    expect(updateUser).toHaveBeenCalledWith({
      data: { previous_login_at: "2026-12-05T08:00:00.000Z", last_login_at: "2026-12-08T09:00:00.000Z" },
    });
  });

  test("still logs in when saving the time fails", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    setup({}, { message: "network" });

    await expect(login()).rejects.toThrow("REDIRECT /dealer/dashboard");
  });
});
