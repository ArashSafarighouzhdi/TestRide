import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { bankidRequest } from "@/lib/bankid/client";
import { encryptBankIDSecret } from "@/lib/bankid/crypto";

export const runtime = "nodejs";

const LOGIN_COOKIE_NAME = "bankid_login_session";
const LOGIN_SESSION_MINUTES = 10;

type BankIDAuthResponse = {
  orderRef: string;
  autoStartToken: string;
  qrStartToken: string;
  qrStartSecret: string;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: NextRequest) {
  let bankidOrderRef: string | null = null;
  let verificationId: string | null = null;

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Supabase server configuration is missing.");
    }

    const admin = createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const forwardedFor = request.headers.get("x-forwarded-for");
    const realIp = request.headers.get("x-real-ip");
    const endUserIp = forwardedFor?.split(",")[0]?.trim() || realIp?.trim();

    if (!endUserIp) {
      return NextResponse.json(
        { error: "Could not determine the user's IP address." },
        { status: 400 },
      );
    }

    const bankid = await bankidRequest<BankIDAuthResponse>("auth", {
      endUserIp,
    });

    bankidOrderRef = bankid.orderRef;

    const qrStartedAt = new Date().toISOString();

    const { data: verification, error: verificationError } = await admin
      .from("bankid_verifications")
      .insert({
        customer_id: null,
        status: "pending",
        verification_stage: "auth",
        provider_reference: bankid.orderRef,
        qr_start_token: bankid.qrStartToken,
        qr_start_secret_encrypted: encryptBankIDSecret(bankid.qrStartSecret),
        qr_started_at: qrStartedAt,
        end_user_ip: endUserIp,
      })
      .select("id")
      .single();

    if (verificationError || !verification) {
      throw new Error("Could not save BankID verification.");
    }

    verificationId = verification.id;

    const browserToken = randomBytes(32).toString("hex");
    const tokenHash = hashToken(browserToken);

    const expiresAt = new Date(
      Date.now() + LOGIN_SESSION_MINUTES * 60 * 1000,
    ).toISOString();

    const { error: sessionError } = await admin
      .from("bankid_login_sessions")
      .insert({
        verification_id: verification.id,
        token_hash: tokenHash,
        expires_at: expiresAt,
      });

    if (sessionError) {
      console.error("BankID login session database error:", {
        code: sessionError.code,
        message: sessionError.message,
        details: sessionError.details,
        hint: sessionError.hint,
      });

      throw new Error(
        `Could not create temporary BankID login session: ${sessionError.message}`,
      );
    }
    const response = NextResponse.json(
      {
        verificationId: verification.id,
        orderRef: bankid.orderRef,
        autoStartToken: bankid.autoStartToken,
        qrStartToken: bankid.qrStartToken,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      },
    );

    response.cookies.set({
      name: LOGIN_COOKIE_NAME,
      value: browserToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: LOGIN_SESSION_MINUTES * 60,
    });

    return response;
  } catch (error) {
    if (bankidOrderRef) {
      try {
        await bankidRequest("cancel", {
          orderRef: bankidOrderRef,
        });
      } catch {
      }
    }

    if (verificationId) {
      try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (supabaseUrl && serviceRoleKey) {
          const admin = createSupabaseClient(supabaseUrl, serviceRoleKey, {
            auth: {
              autoRefreshToken: false,
              persistSession: false,
            },
          });

          await admin
            .from("bankid_verifications")
            .delete()
            .eq("id", verificationId);
        }
      } catch {
      }
    }

    console.error(
      "BankID authentication initialization failed:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return NextResponse.json(
      { error: "Could not start BankID authentication." },
      { status: 500 },
    );
  }
}
