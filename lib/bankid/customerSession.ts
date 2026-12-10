import "server-only";

import { createCipheriv, createHmac, randomBytes } from "node:crypto";

import { adminClient } from "@/lib/supabase/adminClient";

type BankIDIdentity = {
  personalNumber?: string;
  givenName: string;
  surname: string;
};

const encryptPersonalNumber = (personalNumber: string): string => {
  const keyValue = process.env.BANKID_PERSONAL_NUMBER_ENCRYPTION_KEY;

  if (!keyValue) {
    throw new Error("BANKID_PERSONAL_NUMBER_ENCRYPTION_KEY is not configured.");
  }

  const key = Buffer.from(keyValue, "base64");

  if (key.length !== 32) {
    throw new Error("BANKID_PERSONAL_NUMBER_ENCRYPTION_KEY must be 32 bytes.");
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(personalNumber, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return [
    "v1",
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(".");
};

export const createOrGetBankIDCustomer = async (identity: BankIDIdentity) => {
  const hmacSecret = process.env.BANKID_IDENTITY_HMAC_SECRET;

  if (!hmacSecret) {
    throw new Error("BANKID_IDENTITY_HMAC_SECRET is not configured.");
  }

  if (!identity.personalNumber) {
    throw new Error("BankID personal number is missing.");
  }

  const normalizedPersonalNumber = identity.personalNumber.replace(/\D/g, "");

  if (normalizedPersonalNumber.length !== 12) {
    throw new Error("Invalid BankID personal number.");
  }

  const identityHash = createHmac("sha256", hmacSecret)
    .update(normalizedPersonalNumber)
    .digest("hex");

  const internalEmail = `${identityHash}@bankid.invalid`;

  const encryptedPersonalNumber = encryptPersonalNumber(
    normalizedPersonalNumber,
  );

  const db = adminClient as any;

  const { data: existingIdentity, error: lookupError } = await db
    .from("bankid_customer_identity")
    .select("customer_id")
    .eq("identity_hash", identityHash)
    .maybeSingle();

  if (lookupError) {
    throw lookupError;
  }

  let customerId: string;

  if (existingIdentity) {
    customerId = existingIdentity.customer_id;

    const { data, error } =
      await adminClient.auth.admin.getUserById(customerId);

    if (error || !data.user) {
      throw new Error("Could not retrieve the existing customer account.");
    }

    if (data.user.email !== internalEmail) {
      throw new Error("Customer identity does not match the account.");
    }

    const { error: identityUpdateError } = await db
      .from("bankid_customer_identity")
      .update({
        personal_number_encrypted: encryptedPersonalNumber,
      })
      .eq("customer_id", customerId);

    if (identityUpdateError) {
      throw identityUpdateError;
    }
  } else {
    const { data, error } = await adminClient.auth.admin.createUser({
      email: internalEmail,
      email_confirm: true,
      user_metadata: {
        display_name: `${identity.givenName} ${identity.surname}`.trim(),
        auth_provider: "bankid",
      },
    });

    if (error || !data.user) {
      throw new Error(
        error?.message || "Could not create the customer account.",
      );
    }

    customerId = data.user.id;

    const { error: identityInsertError } = await db
      .from("bankid_customer_identity")
      .insert({
        customer_id: customerId,
        identity_hash: identityHash,
        personal_number_encrypted: encryptedPersonalNumber,
      });

    if (identityInsertError) {
      const { data: concurrentIdentity, error: concurrentLookupError } =
        await db
          .from("bankid_customer_identity")
          .select("customer_id")
          .eq("identity_hash", identityHash)
          .maybeSingle();

      if (concurrentLookupError || !concurrentIdentity) {
        await adminClient.auth.admin.deleteUser(customerId);
        throw identityInsertError;
      }

      await adminClient.auth.admin.deleteUser(customerId);
      customerId = concurrentIdentity.customer_id;

      const { data: existingUser, error: existingUserError } =
        await adminClient.auth.admin.getUserById(customerId);

      if (
        existingUserError ||
        !existingUser.user ||
        existingUser.user.email !== internalEmail
      ) {
        throw new Error("Could not retrieve the existing customer account.");
      }

      const { error: identityUpdateError } = await db
        .from("bankid_customer_identity")
        .update({
          personal_number_encrypted: encryptedPersonalNumber,
        })
        .eq("customer_id", customerId);

      if (identityUpdateError) {
        throw identityUpdateError;
      }
    }
  }

  const { error: profileError } = await adminClient
    .from("customer_profiles")
    .upsert(
      {
        user_id: customerId,
        first_name: identity.givenName,
        last_name: identity.surname,
      },
      { onConflict: "user_id" },
    );

  if (profileError) {
    throw profileError;
  }

  return {
    customerId,
    email: internalEmail,
  };
};
