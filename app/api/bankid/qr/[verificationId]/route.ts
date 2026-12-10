import { createHash, createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/serverClient";
import { adminClient } from "@/lib/supabase/adminClient";
import { decryptBankIDSecret } from "@/lib/bankid/crypto";

export const runtime = "nodejs";

const LOGIN_COOKIE = "bankid_login_session";

type RouteContext = {
  params: Promise<{ verificationId: string }>;
};

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const { verificationId } = await params;

    const browserToken = request.cookies.get(LOGIN_COOKIE)?.value;
    const db = adminClient as any;

    let query = db
      .from("bankid_verifications")
      .select(
        "id, customer_id, qr_start_token, qr_start_secret_encrypted, qr_started_at, status, verification_stage",
      )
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

      query = query.is("customer_id", null);
    } else {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }

      query = query.eq("customer_id", user.id);
    }

    const { data, error } = await query.maybeSingle();

    if (error || !data) {
      console.error("BankID QR lookup:", {
        error: error?.message,
        verificationId,
      });

      return NextResponse.json(
        { error: "Verification not found." },
        { status: 404 },
      );
    }

    if (
      data.status !== "pending" ||
      !data.qr_start_token ||
      !data.qr_start_secret_encrypted ||
      !data.qr_started_at
    ) {
      return NextResponse.json(
        { error: "QR code is not available." },
        { status: 409 },
      );
    }

    if (browserToken && data.verification_stage !== "auth") {
      return NextResponse.json(
        { error: "Invalid authentication transaction." },
        { status: 403 },
      );
    }

    if (!browserToken && data.verification_stage !== "sign") {
      return NextResponse.json(
        { error: "Invalid signing transaction." },
        { status: 403 },
      );
    }

    const startedAt = new Date(data.qr_started_at).getTime();
    const elapsedMilliseconds = Date.now() - startedAt;

    if (!Number.isFinite(startedAt) || elapsedMilliseconds < 0) {
      throw new Error("Invalid QR start timestamp.");
    }

    const elapsedSeconds = Math.floor(elapsedMilliseconds / 1000);

    const secret = decryptBankIDSecret(data.qr_start_secret_encrypted);

    const qrAuthCode = createHmac("sha256", secret)
      .update(String(elapsedSeconds), "utf8")
      .digest("hex");

    const qrCode = [
      "bankid",
      data.qr_start_token,
      String(elapsedSeconds),
      qrAuthCode,
    ].join(".");

    return NextResponse.json(
      { qrCode, elapsedSeconds },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      },
    );
  } catch (error) {
    console.error(
      "BankID QR generation failed:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return NextResponse.json(
      { error: "Could not generate BankID QR code." },
      { status: 500 },
    );
  }
}
