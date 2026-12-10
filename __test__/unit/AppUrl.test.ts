import { getAppUrl } from "@/lib/appUrl";

describe("getAppUrl", () => {
  const original = { ...process.env };

  afterEach(() => {
    process.env = { ...original };
  });

  const setEnv = (values: Record<string, string | undefined>) => {
    for (const key of ["APP_URL", "VERCEL", "VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_URL"]) {
      delete process.env[key];
    }
    Object.assign(process.env, values);
  };

  test("uses APP_URL without a trailing slash", () => {
    setEnv({ APP_URL: "https://testride.example.com/" });
    expect(getAppUrl()).toBe("https://testride.example.com");
  });

  test("keeps localhost when running locally", () => {
    setEnv({ APP_URL: "http://localhost:3000" });
    expect(getAppUrl()).toBe("http://localhost:3000");
  });

  test("on Vercel, replaces a localhost APP_URL with the production address", () => {
    setEnv({
      APP_URL: "http://localhost:3000",
      VERCEL: "1",
      VERCEL_PROJECT_PRODUCTION_URL: "testride.vercel.app",
    });
    expect(getAppUrl()).toBe("https://testride.vercel.app");
  });

  test("on Vercel, uses the production address when APP_URL is missing", () => {
    setEnv({ VERCEL: "1", VERCEL_PROJECT_PRODUCTION_URL: "testride.vercel.app" });
    expect(getAppUrl()).toBe("https://testride.vercel.app");
  });

  test("on Vercel, keeps a real APP_URL", () => {
    setEnv({
      APP_URL: "https://testride.se",
      VERCEL: "1",
      VERCEL_PROJECT_PRODUCTION_URL: "testride.vercel.app",
    });
    expect(getAppUrl()).toBe("https://testride.se");
  });

  test("returns null when nothing is set", () => {
    setEnv({});
    expect(getAppUrl()).toBeNull();
  });
});
