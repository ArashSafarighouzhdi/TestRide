import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/serverClient";
import { adminClient } from "@/lib/supabase/adminClient";
import { bankidRequest } from "@/lib/bankid/client";
import { createOrGetBankIDCustomer } from "@/lib/bankid/customerSession";
import {
  BookingUnavailableError,
  completeBookingFromVerification,
} from "@/lib/booking/completeBooking";

export const runtime = "nodejs";

const LOGIN_COOKIE = "bankid_login_session";

type CollectBody = {
  verificationId?: unknown;
};

type BankIDCollectResponse = {
  orderRef: string;
  status: "pending" | "complete" | "failed";
  hintCode?: string;
  completionData?: {
    user: {
      name: string;
      givenName: string;
      surname: string;
      personalNumber?: string;
    };
    signature: string;
    ocspResponse: string;
  };
};

export async function POST(request: NextRequest) {
  try {
    let body: CollectBody;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const verificationId = body.verificationId;

    if (
      typeof verificationId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        verificationId,
      )
    ) {
      return NextResponse.json(
        { error: "Invalid verification ID." },
        { status: 400 },
      );
    }

    const db = adminClient as any;
    const browserToken = request.cookies.get(LOGIN_COOKIE)?.value;

    let loginSessionId: string | null = null;
    let customerId: string | null = null;

    let query = db
      .from("bankid_verifications")
      .select("id, customer_id, provider_reference, status, verification_stage")
      .eq("id", verificationId);

    if (browserToken) {
      const tokenHash = createHash("sha256").update(browserToken).digest("hex");

      const { data: loginSession, error: sessionError } = await db
        .from("bankid_login_sessions")
        .select("id")
        .eq("verification_id", verificationId)
        .eq("token_hash", tokenHash)
        .is("consumed_at", null)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (sessionError || !loginSession) {
        return NextResponse.json(
          { error: "Login session is invalid or expired." },
          { status: 401 },
        );
      }

      loginSessionId = loginSession.id;
      query = query.is("customer_id", null);
    } else {
      const supabase = await createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 },
        );
      }

      customerId = user.id;
      query = query.eq("customer_id", user.id);
    }

    const { data: verification, error: lookupError } =
      await query.maybeSingle();

    if (
      lookupError ||
      !verification ||
      verification.status !== "pending" ||
      !verification.provider_reference
    ) {
      console.error("BankID Collect lookup:", {
        error: lookupError?.message,
        verificationId,
        found: Boolean(verification),
        stage: verification?.verification_stage,
      });

      return NextResponse.json(
        { error: "Active BankID transaction not found." },
        { status: 404 },
      );
    }

    const stage = verification.verification_stage;

    if (
      (browserToken && stage !== "auth") ||
      (!browserToken && stage !== "sign")
    ) {
      return NextResponse.json(
        { error: "Invalid BankID transaction stage." },
        { status: 409 },
      );
    }

    const result = await bankidRequest<BankIDCollectResponse>("collect", {
      orderRef: verification.provider_reference,
    });

    if (result.status === "pending") {
      return NextResponse.json({
        status: "pending",
        hintCode: result.hintCode ?? null,
      });
    }

    if (result.status === "failed") {
      const { error: updateError } = await db
        .from("bankid_verifications")
        .update({
          status: "failed",
          failure_reason: result.hintCode ?? "BankID operation failed.",
          qr_start_token: null,
          qr_start_secret_encrypted: null,
        })
        .eq("id", verificationId)
        .eq("status", "pending");

      if (updateError) throw updateError;

      const response = NextResponse.json({
        status: "failed",
        hintCode: result.hintCode ?? null,
      });

      if (stage === "auth") {
        response.cookies.set(LOGIN_COOKIE, "", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          path: "/",
          maxAge: 0,
        });
      }

      return response;
    }

    if (!result.completionData) {
      throw new Error("BankID completion data is missing.");
    }

    const completion = result.completionData;

    const userInfo = {
      name: completion.user.name,
      givenName: completion.user.givenName,
      surname: completion.user.surname,
    };

    if (stage === "auth") {
      if (!loginSessionId) {
        throw new Error("Temporary login session is missing.");
      }

      const customer = await createOrGetBankIDCustomer({
        personalNumber: completion.user.personalNumber,
        givenName: completion.user.givenName,
        surname: completion.user.surname,
      });

      const { error: updateError } = await db
        .from("bankid_verifications")
        .update({
          customer_id: customer.customerId,
          verification_stage: "auth_completed",
          auth_user_info: userInfo,
          auth_signature: completion.signature,
          auth_ocsp_response: completion.ocspResponse,
          qr_start_token: null,
          qr_start_secret_encrypted: null,
        })
        .eq("id", verificationId)
        .is("customer_id", null)
        .eq("status", "pending")
        .eq("verification_stage", "auth");

      if (updateError) throw updateError;

      const supabase = await createClient();

      const { data: linkData, error: linkError } =
        await adminClient.auth.admin.generateLink({
          type: "magiclink",
          email: customer.email,
        });

      if (linkError || !linkData.properties?.hashed_token) {
        throw new Error("Could not establish customer session.");
      }

      const { error: verifyError } = await supabase.auth.verifyOtp({
        token_hash: linkData.properties.hashed_token,
        type: "magiclink",
      });

      if (verifyError) {
        throw new Error("Could not establish customer session.");
      }

      const { error: consumeError } = await db
        .from("bankid_login_sessions")
        .update({ consumed_at: new Date().toISOString() })
        .eq("id", loginSessionId)
        .is("consumed_at", null);

      if (consumeError) throw consumeError;

      const response = NextResponse.json({
        status: "complete",
        stage: "auth_completed",
        displayName: completion.user.name,
      });

      response.cookies.set(LOGIN_COOKIE, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 0,
      });

      return response;
    }

    if (stage === "sign" && customerId) {
      const { error: updateError } = await db
        .from("bankid_verifications")
        .update({
          status: "verified",
          verification_stage: "complete",
          verified_at: new Date().toISOString(),
          sign_user_info: userInfo,
          sign_signature: completion.signature,
          sign_ocsp_response: completion.ocspResponse,
          qr_start_token: null,
          qr_start_secret_encrypted: null,
        })
        .eq("id", verificationId)
        .eq("customer_id", customerId)
        .eq("status", "pending")
        .eq("verification_stage", "sign");

      if (updateError) throw updateError;

      try {
        const booking = await completeBookingFromVerification(verificationId);

        return NextResponse.json({
          status: "verified",
          displayName: completion.user.name,
          booking,
        });
      } catch (bookingError) {
        console.error(
          "Booking creation after signing failed:",
          bookingError instanceof Error ? bookingError.message : bookingError,
        );

        return NextResponse.json({
          status: "verified",
          displayName: completion.user.name,
          bookingError:
            bookingError instanceof BookingUnavailableError
              ? bookingError.message
              : "Your signature was saved, but the booking could not be completed. Please try again.",
          retryable: !(bookingError instanceof BookingUnavailableError),
        });
      }
    }

    return NextResponse.json(
      { error: "Unexpected BankID transaction stage." },
      { status: 409 },
    );
  } catch (error: unknown) {
    console.error("BankID collect detailed error:", {
      isError: error instanceof Error,
      name: error instanceof Error ? error.name : undefined,
      message: error instanceof Error ? error.message : undefined,
      error:
        error && typeof error === "object"
          ? JSON.stringify(error, Object.getOwnPropertyNames(error))
          : String(error),
    });

    return NextResponse.json(
      { error: "Could not retrieve BankID status." },
      { status: 500 },
    );
  }
}
