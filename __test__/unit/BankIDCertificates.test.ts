jest.mock("node:fs/promises", () => ({
  readFile: jest.fn(async (path: string) => Buffer.from(`file:${path.replace(/\\/g, "/").split("/").pop()}`)),
}));

import { loadBankIDCertificates } from "@/lib/bankid/client";

describe("loadBankIDCertificates", () => {
  const original = { ...process.env };

  afterEach(() => {
    process.env = { ...original };
  });

  const setEnv = (values: Record<string, string | undefined>) => {
    for (const key of ["BANKID_PFX_BASE64", "BANKID_CA_BASE64", "BANKID_PFX_PATH", "BANKID_CA_PATH"]) {
      delete process.env[key];
    }
    Object.assign(process.env, values);
  };

  test("reads the certificates from base64 environment variables", async () => {
    setEnv({
      BANKID_PFX_BASE64: Buffer.from("pfx-bytes").toString("base64"),
      BANKID_CA_BASE64: Buffer.from("ca-bytes").toString("base64"),
    });

    const { pfx, ca } = await loadBankIDCertificates();

    expect(pfx?.toString()).toBe("pfx-bytes");
    expect(ca?.toString()).toBe("ca-bytes");
  });

  test("ignores line breaks in the base64 values", async () => {
    const encoded = Buffer.from("pfx-bytes").toString("base64");
    setEnv({
      BANKID_PFX_BASE64: `${encoded.slice(0, 4)}\n${encoded.slice(4)}`,
      BANKID_CA_BASE64: Buffer.from("ca").toString("base64"),
    });

    const { pfx } = await loadBankIDCertificates();

    expect(pfx?.toString()).toBe("pfx-bytes");
  });

  test("falls back to the certificate files", async () => {
    setEnv({ BANKID_PFX_PATH: "./certs/test.p12" });

    const { pfx, ca } = await loadBankIDCertificates();

    expect(pfx?.toString()).toBe("file:test.p12");
    expect(ca?.toString()).toBe("file:bankid-test-root-ca.pem");
  });

  test("has no client certificate when nothing is set", async () => {
    setEnv({});

    const { pfx } = await loadBankIDCertificates();

    expect(pfx).toBeNull();
  });
});
