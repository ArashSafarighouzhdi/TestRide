import { randomBytes } from "node:crypto";
import {
  decryptBankIDSecret,
  decryptPersonalNumber,
  encryptBankIDSecret,
  encryptPersonalNumber,
} from "@/lib/bankid/crypto";

const saved = { ...process.env };

beforeEach(() => {
  process.env.BANKID_QR_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  process.env.BANKID_PERSONAL_NUMBER_ENCRYPTION_KEY = randomBytes(32).toString("base64");
});

afterAll(() => {
  process.env = saved;
});

describe("BankID encryption", () => {
  test("a personal number comes back the same after decrypting", () => {
    const encrypted = encryptPersonalNumber("199001011234");

    expect(decryptPersonalNumber(encrypted)).toBe("199001011234");
  });

  test("the encrypted value does not show the personal number", () => {
    expect(encryptPersonalNumber("199001011234")).not.toContain("199001011234");
  });

  test("the same value is encrypted differently each time", () => {
    expect(encryptBankIDSecret("secret")).not.toBe(encryptBankIDSecret("secret"));
  });

  test("a changed value cannot be decrypted", () => {
    const [version, iv, tag, data] = encryptBankIDSecret("secret").split(".");
    const changed = Buffer.from(data, "base64");
    changed[0] ^= 1;

    expect(() => decryptBankIDSecret([version, iv, tag, changed.toString("base64")].join("."))).toThrow();
  });

  test("refuses a value in the wrong format", () => {
    expect(() => decryptBankIDSecret("hello")).toThrow("Invalid encrypted value.");
  });

  test("the QR key cannot decrypt a personal number", () => {
    const encrypted = encryptPersonalNumber("199001011234");

    expect(() => decryptBankIDSecret(encrypted)).toThrow();
  });

  test("needs a configured key", () => {
    delete process.env.BANKID_QR_ENCRYPTION_KEY;

    expect(() => encryptBankIDSecret("secret")).toThrow("BANKID_QR_ENCRYPTION_KEY is not configured.");
  });

  test("needs a 32-byte key", () => {
    process.env.BANKID_QR_ENCRYPTION_KEY = randomBytes(16).toString("base64");

    expect(() => encryptBankIDSecret("secret")).toThrow("must contain a 32-byte key");
  });
});
