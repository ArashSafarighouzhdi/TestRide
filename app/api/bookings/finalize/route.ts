import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/serverClient";
import { adminClient } from "@/lib/supabase/adminClient";
import {
  BookingUnavailableError,
  completeBookingFromVerification,
} from "@/lib/booking/completeBooking";

export const runtime = "nodejs";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    let body: { verificationId?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const verificationId = body.verificationId;

    if (typeof verificationId !== "string" || !UUID_PATTERN.test(verificationId)) {
      return NextResponse.json(
        { error: "Invalid verification ID." },
        { status: 400 },
      );
    }

    const { data: verification, error: verificationError } = await adminClient
      .from("bankid_verifications")
      .select("id")
      .eq("id", verificationId)
      .eq("customer_id", user.id)
      .eq("purpose", "booking_sign")
      .eq("status", "verified")
      .eq("verification_stage", "complete")
      .maybeSingle();

    if (verificationError || !verification) {
      return NextResponse.json(
        { error: "A completed BankID signature is required." },
        { status: 403 },
      );
    }

    const booking = await completeBookingFromVerification(verification.id);

    return NextResponse.json(booking);
  } catch (error) {
    if (error instanceof BookingUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error(
      "Booking finalization error:",
      error instanceof Error ? error.message : error,
    );

    return NextResponse.json(
      { error: "The booking could not be completed. Please try again." },
      { status: 500 },
    );
  }
}
