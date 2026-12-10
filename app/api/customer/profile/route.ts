import { NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/serverClient";
import { adminClient } from "@/lib/supabase/adminClient";
import { decryptPersonalNumber } from "@/lib/bankid/crypto";
import { EMAIL_PATTERN } from "@/actions/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getErrorDetails(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  if (error && typeof error === "object") {
    return {
      ...error,
      serialized: JSON.stringify(error, Object.getOwnPropertyNames(error)),
    };
  }

  return { value: String(error) };
}

async function getAuthenticatedCustomer() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  const db = adminClient as any;

  const { data: account, error: accountError } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (accountError) {
    throw accountError;
  }

  if (!account || account.role !== "customer") {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Customer access required." },
        { status: 403 },
      ),
    };
  }

  return { user, error: null };
}

export async function GET() {
  let stage = "authentication";

  try {
    const { user, error: authResponse } = await getAuthenticatedCustomer();

    if (authResponse || !user) {
      return authResponse!;
    }

    const db = adminClient as any;

    stage = "customer_profiles lookup";

    const { data: profile, error: profileError } = await db
      .from("customer_profiles")
      .select("first_name, last_name, email")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      throw profileError;
    }

    if (!profile) {
      return NextResponse.json(
        { error: "Customer profile not found." },
        { status: 404 },
      );
    }

    stage = "BankID identity lookup";

    const { data: identity, error: identityError } = await db
      .from("bankid_customer_identity")
      .select("personal_number_encrypted")
      .eq("customer_id", user.id)
      .maybeSingle();

    if (identityError) {
      throw identityError;
    }

    if (!identity?.personal_number_encrypted) {
      return NextResponse.json(
        { error: "Verified identity information not found." },
        { status: 404 },
      );
    }

    stage = "Personnummer decryption";

    const personalNumber = decryptPersonalNumber(
      identity.personal_number_encrypted,
    );

    return NextResponse.json(
      {
        firstName: profile.first_name,
        lastName: profile.last_name,
        fullName: `${profile.first_name} ${profile.last_name}`.trim(),
        personalNumber,
        email: profile.email ?? "",
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Customer profile GET error:", {
      stage,
      details: getErrorDetails(error),
    });

    return NextResponse.json(
      { error: "Could not retrieve customer profile." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  let stage = "authentication";

  try {
    const { user, error: authResponse } = await getAuthenticatedCustomer();

    if (authResponse || !user) {
      return authResponse!;
    }

    stage = "request validation";

    let body: { email?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    if (typeof body.email !== "string") {
      return NextResponse.json(
        { error: "Email address is required." },
        { status: 400 },
      );
    }

    const email = body.email.trim().toLowerCase();

    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    stage = "customer email change";

    const { data: savedEmail, error: changeError } = await adminClient.rpc(
      "change_customer_email",
      { p_customer_id: user.id, p_email: email },
    );

    if (changeError) {
      if (changeError.message.includes("Customer profile not found")) {
        return NextResponse.json(
          { error: "Customer profile not found." },
          { status: 404 },
        );
      }
      throw changeError;
    }

    const data = { email: savedEmail ?? email };

    return NextResponse.json(
      {
        success: true,
        email: data.email,
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Customer profile PATCH error:", {
      stage,
      details: getErrorDetails(error),
    });

    return NextResponse.json(
      { error: "Could not save customer email." },
      { status: 500 },
    );
  }
}
