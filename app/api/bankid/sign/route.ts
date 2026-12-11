import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/serverClient";
import { adminClient } from "@/lib/supabase/adminClient";
import { bankidRequest } from "@/lib/bankid/client";
import { encryptBankIDSecret } from "@/lib/bankid/crypto";
import {
  bookingRequestSchema,
  EMAIL_PATTERN,
  type BookingRequest,
} from "@/actions/schemas";
import { formatTestRideTime } from "@/lib/booking/format";
import { getOfferedVersions } from "@/lib/booking/versions";

export const runtime = "nodejs";

type BankIDSignResponse = {
  orderRef: string;
  autoStartToken: string;
  qrStartToken: string;
  qrStartSecret: string;
};

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

async function checkBookingRequest(
  supabase: SupabaseServerClient,
  request: BookingRequest,
): Promise<{ error: string } | { visibleText: string }> {
  const { data: dealerMotorcycle, error: dmError } = await supabase
    .from("dealer_motorcycles")
    .select(
      "id, dealer_id, motorcycle_id, is_available_for_test_rides",
    )
    .eq("id", request.dealerMotorcycleId)
    .maybeSingle();

  if (dmError) throw dmError;

  if (!dealerMotorcycle || !dealerMotorcycle.is_available_for_test_rides) {
    return { error: "This motorcycle is not available for test rides." };
  }

  const [slotResult, dealerResult, motorcycleResult] = await Promise.all([
    supabase
      .from("availability_slots")
      .select("id, starts_at, ends_at, dealer_motorcycle_id")
      .eq("id", request.availabilitySlotId)
      .maybeSingle(),
    supabase
      .from("dealers")
      .select("name, city, is_active")
      .eq("id", dealerMotorcycle.dealer_id)
      .maybeSingle(),
    supabase
      .from("motorcycles")
      .select("display_name")
      .eq("id", dealerMotorcycle.motorcycle_id)
      .maybeSingle(),
  ]);

  if (slotResult.error) throw slotResult.error;
  if (dealerResult.error) throw dealerResult.error;
  if (motorcycleResult.error) throw motorcycleResult.error;

  const slot = slotResult.data;
  const dealer = dealerResult.data;

  if (!dealer?.is_active) {
    return { error: "This dealer is not available for test rides." };
  }

  const versions =
    (await getOfferedVersions(supabase, [dealerMotorcycle.id])).get(dealerMotorcycle.id) ?? [];
  const version = versions.find((item) => item.id === request.variantId);

  if ((versions.length > 0 && !version) || (versions.length === 0 && request.variantId)) {
    return {
      error: "This version is no longer offered by the dealer. Please go back and choose again.",
    };
  }

  const { data: bookable, error: bookableError } = await supabase.rpc(
    "is_slot_bookable",
    { p_slot_id: request.availabilitySlotId },
  );

  if (bookableError) throw bookableError;

  if (
    !slot ||
    !bookable ||
    slot.dealer_motorcycle_id !== dealerMotorcycle.id
  ) {
    return {
      error:
        "Sorry, this time has just been booked. Please go back and choose another time.",
    };
  }

  const visibleText = [
    "TESTRIDE motorcycle test ride booking",
    "",
    `Motorcycle: ${motorcycleResult.data?.display_name ?? "Motorcycle"}${version ? ` (${version.name})` : ""}`,
    `Dealer: ${[dealer.name, dealer.city].filter(Boolean).join(", ")}`,
    `Time: ${formatTestRideTime(slot.starts_at, slot.ends_at)}`,
    "",
    "I confirm that I have reviewed my booking details and consent to submitting this test ride booking.",
  ].join("\n");

  return { visibleText };
}

export async function POST(request: NextRequest) {
  let orderRef: string | null = null;

  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonError("Authentication required.", 401);
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || profile?.role !== "customer") {
      return jsonError("Only customers can sign.", 403);
    }

    const { data: customerProfile, error: customerProfileError } =
      await adminClient
        .from("customer_profiles")
        .select("email")
        .eq("user_id", user.id)
        .maybeSingle();

    if (customerProfileError) {
      throw customerProfileError;
    }

    if (
      !customerProfile?.email ||
      !EMAIL_PATTERN.test(customerProfile.email)
    ) {
      return jsonError("Please save a valid contact email before signing.", 400);
    }

    let body: { bookingRequest?: unknown };

    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid request body.", 400);
    }

    const parsed = bookingRequestSchema.safeParse(body.bookingRequest);

    if (!parsed.success) {
      console.error("Invalid booking request:", parsed.error.issues);

      return jsonError(
        "Some booking information is missing. Please complete all steps.",
        400,
      );
    }

    const bookingRequest = parsed.data;
    const check = await checkBookingRequest(supabase, bookingRequest);

    if ("error" in check) {
      return jsonError(check.error, 409);
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const realIp = request.headers.get("x-real-ip");

    const endUserIp = forwardedFor?.split(",")[0]?.trim() || realIp?.trim();

    if (!endUserIp) {
      return jsonError("Could not determine the user's IP address.", 400);
    }

    const bookingRequestHash = createHash("sha256")
      .update(JSON.stringify(bookingRequest))
      .digest("hex");

    const result = await bankidRequest<BankIDSignResponse>("sign", {
      endUserIp,
      userVisibleData: Buffer.from(check.visibleText, "utf8").toString("base64"),
      userNonVisibleData: Buffer.from(bookingRequestHash, "utf8").toString(
        "base64",
      ),
    });

    orderRef = result.orderRef;

    const { data: verification, error: insertError } = await adminClient
      .from("bankid_verifications")
      .insert({
        customer_id: user.id,
        purpose: "booking_sign",
        status: "pending",
        verification_stage: "sign",
        provider_reference: result.orderRef,
        qr_start_token: result.qrStartToken,
        qr_start_secret_encrypted: encryptBankIDSecret(result.qrStartSecret),
        qr_started_at: new Date().toISOString(),
        end_user_ip: endUserIp,
        booking_request: bookingRequest,
        booking_request_hash: bookingRequestHash,
      })
      .select("id")
      .single();

    if (insertError || !verification) {
      throw insertError ?? new Error("Could not save BankID signing transaction.");
    }

    return NextResponse.json(
      {
        verificationId: verification.id,
        autoStartToken: result.autoStartToken,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error) {
    if (orderRef) {
      try {
        await bankidRequest("cancel", { orderRef });
      } catch {
      }
    }

    console.error("BankID sign initialization failed:", errorMessage(error));

    return jsonError("Could not start BankID signing.", 500);
  }
}
