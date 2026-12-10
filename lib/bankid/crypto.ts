import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const getEncryptionKey = (envName: string): Buffer => {
  const value = process.env[envName];

  if (!value) {
    throw new Error(`${envName} is not configured.`);
  }

  const key = Buffer.from(value, "base64");

  if (key.length !== 32) {
    throw new Error(`${envName} must contain a 32-byte key.`);
  }

  return key;
};

const encryptValue = (value: string, key: Buffer): string => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);

  return [
    "v1",
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    encrypted.toString("base64"),
  ].join(".");
};

const decryptValue = (value: string, key: Buffer): string => {
  const parts = value.split(".");

  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Invalid encrypted value.");
  }

  const [, ivValue, tagValue, encryptedValue] = parts;

  if (!ivValue || !tagValue || !encryptedValue) {
    throw new Error("Invalid encrypted value.");
  }

  const iv = Buffer.from(ivValue, "base64");
  const authTag = Buffer.from(tagValue, "base64");
  const encrypted = Buffer.from(encryptedValue, "base64");

  if (iv.length !== 12 || authTag.length !== 16) {
    throw new Error("Invalid encrypted value.");
  }

  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
    "utf8",
  );
};

export const encryptBankIDSecret = (secret: string): string => {
  return encryptValue(secret, getEncryptionKey("BANKID_QR_ENCRYPTION_KEY"));
};

export const decryptBankIDSecret = (value: string): string => {
  return decryptValue(value, getEncryptionKey("BANKID_QR_ENCRYPTION_KEY"));
};

export const encryptPersonalNumber = (personalNumber: string): string => {
  return encryptValue(
    personalNumber,
    getEncryptionKey("BANKID_PERSONAL_NUMBER_ENCRYPTION_KEY"),
  );
};

export const decryptPersonalNumber = (encryptedValue: string): string => {
  return decryptValue(
    encryptedValue,
    getEncryptionKey("BANKID_PERSONAL_NUMBER_ENCRYPTION_KEY"),
  );
};
