"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  decisionSchema,
  optionalRatingSchema,
  ratingSchema,
  statusChangeSchema,
} from "@/actions/schemas";

import { getDealerContext } from "@/lib/dealer/context";
import { sendBookingDecisionEmail } from "@/lib/booking/notifications";

export type DecisionState = { error?: string; success?: string } | null;

export const RespondToBooking = async (
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> => {
  const parsed = decisionSchema.safeParse({
    bookingId: formData.get("bookingId"),
    decision: formData.get("decision"),
    message: formData.get("message") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { bookingId, decision, message } = parsed.data;
  const { supabase, user, dealer } = await getDealerContext();

  const { data: updated, error } = await supabase
    .from("bookings")
    .update({
      status: decision === "approve" ? "confirmed" : "rejected",
      dealer_response_message: message || null,
      dealer_responded_by: user.id,
      dealer_responded_at: new Date().toISOString(),
    })
    .eq("id", bookingId)
    .eq("dealer_id", dealer.id)
    .eq("status", "pending_dealer_confirmation")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Booking decision failed:", error.message);
    return { error: "The decision could not be saved. Please try again." };
  }

  if (!updated) {
    return { error: "This request has already been handled." };
  }

  const emailSent = await sendBookingDecisionEmail(bookingId, supabase);

  revalidatePath("/dealer/dashboard", "layout");

  const result = decision === "approve" ? "approved" : "rejected";

  return {
    success: emailSent
      ? `The request was ${result} and the customer has been emailed.`
      : `The request was ${result}, but the email to the customer could not be sent.`,
  };
};

type FormState = { error?: string; success?: string } | null;

export const ChangeBookingStatus = async (
  _previous: FormState,
  formData: FormData,
): Promise<FormState> => {
  const parsed = statusChangeSchema.safeParse({
    bookingId: formData.get("bookingId"),
    change: formData.get("change"),
    reason: formData.get("reason") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { bookingId, change, reason } = parsed.data;
  const { supabase, dealer } = await getDealerContext();
  const now = new Date().toISOString();

  const base = supabase.from("bookings");
  const query =
    change === "check_in"
      ? base
          .update({ checked_in_at: now })
          .eq("status", "confirmed")
          .is("checked_in_at", null)
      : change === "complete"
        ? base
            .update({ status: "completed", completed_at: now })
            .eq("status", "confirmed")
        : base
            .update({
              status: "cancelled",
              cancelled_at: now,
              cancellation_reason: reason || null,
            })
            .in("status", ["pending_dealer_confirmation", "confirmed"]);

  const { data: updated, error } = await query
    .eq("id", bookingId)
    .eq("dealer_id", dealer.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Booking status change failed:", error.message);
    return { error: "The change could not be saved. Please try again." };
  }

  if (!updated) {
    return { error: "This booking has already been changed. Reload the page." };
  }

  revalidatePath("/dealer/dashboard", "layout");

  if (change === "check_in") {
    return { success: "The customer is checked in." };
  }

  if (change === "complete") {
    return {
      success: "The test ride is completed. The customer can now give feedback.",
    };
  }

  const emailSent = await sendBookingDecisionEmail(bookingId, supabase);

  return {
    success: emailSent
      ? "The booking is cancelled and the customer has been emailed."
      : "The booking is cancelled, but the email to the customer could not be sent.",
  };
};

export const RateCustomer = async (
  _previous: FormState,
  formData: FormData,
): Promise<FormState> => {
  const parsed = z
    .object({
      bookingId: z.guid(),
      overall: ratingSchema,
      punctuality: optionalRatingSchema,
      motorcycleCare: optionalRatingSchema,
      communication: optionalRatingSchema,
      notes: z.string().trim().max(1000, "The notes can be at most 1000 characters."),
    })
    .safeParse({
      bookingId: formData.get("bookingId"),
      overall: formData.get("overall"),
      punctuality: formData.get("punctuality") ?? "",
      motorcycleCare: formData.get("motorcycleCare") ?? "",
      communication: formData.get("communication") ?? "",
      notes: formData.get("notes") ?? "",
    });

  if (!parsed.success) {
    return { error: "Choose an overall rating from 1 to 5." };
  }

  const { supabase, user, dealer } = await getDealerContext();

  const { data: booking } = await supabase
    .from("bookings")
    .select("customer_id, status")
    .eq("id", parsed.data.bookingId)
    .eq("dealer_id", dealer.id)
    .maybeSingle();

  if (!booking || booking.status !== "completed") {
    return { error: "Customers can be rated after a completed test ride." };
  }

  const { error } = await supabase.from("dealer_customer_ratings").insert({
    booking_id: parsed.data.bookingId,
    dealer_id: dealer.id,
    customer_id: booking.customer_id,
    overall_rating: parsed.data.overall,
    punctuality_rating: parsed.data.punctuality,
    motorcycle_care_rating: parsed.data.motorcycleCare,
    communication_rating: parsed.data.communication,
    dealer_notes: parsed.data.notes || null,
    created_by: user.id,
  });

  if (error?.code === "23505") {
    return { error: "This customer has already been rated for this booking." };
  }

  if (error) {
    console.error("Customer rating failed:", error.message);
    return { error: "The rating could not be saved. Please try again." };
  }

  revalidatePath("/dealer/dashboard", "layout");
  return { success: "Thank you. The rating is saved in the customer's history." };
};
