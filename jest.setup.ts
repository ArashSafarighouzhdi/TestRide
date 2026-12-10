import "@testing-library/jest-dom";

jest.mock("server-only", () => ({}), { virtual: true });

const noRealDatabase = () => {
  throw new Error("Tests must not use the real Supabase client.");
};

jest.mock("@/lib/supabase/adminClient", () => ({
  adminClient: new Proxy({}, { get: noRealDatabase }),
  createAdminClient: noRealDatabase,
}));
jest.mock("@/lib/supabase/serverClient", () => ({ createClient: noRealDatabase }));
jest.mock("@/lib/supabase/browserClient", () => ({ createClient: noRealDatabase }));
