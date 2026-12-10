"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/serverClient";

export const SendFeedback = async (formData: FormData) => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/customer/login");
  }

  const bookingId = String(formData.get("bookingId") || "");
  const motorcycleRating = Number(formData.get("motorcycleRating"));
  const dealerServiceRating = Number(formData.get("dealerServiceRating"));
  const motorcycleComments = String(formData.get("motorcycleComments") || "").trim();
  const additionalComments = String(formData.get("additionalComments") || "").trim();

  if (
    !bookingId ||
    !Number.isInteger(motorcycleRating) ||
    motorcycleRating < 1 ||
    motorcycleRating > 5 ||
    !Number.isInteger(dealerServiceRating) ||
    dealerServiceRating < 1 ||
    dealerServiceRating > 5
  ) {
    throw new Error("Please provide valid feedback ratings.");
  }

  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select("id, status")
    .eq("id", bookingId)
    .eq("customer_id", user.id)
    .maybeSingle();

  if (bookingError || !booking || booking.status !== "completed") {
    throw new Error("Feedback is only available for your completed bookings.");
  }

  const { data: existingFeedback, error: existingError } = await supabase
    .from("booking_feedback")
    .select("id")
    .eq("booking_id", bookingId)
    .maybeSingle();

  if (existingError) {
    throw new Error(`Could not verify existing feedback: ${existingError.message}`);
  }

  if (existingFeedback) {
    throw new Error("Feedback has already been submitted for this booking.");
  }

  const overallRating = Math.round((motorcycleRating + dealerServiceRating) / 2);

  const { error: insertError } = await supabase.from("booking_feedback").insert({
    booking_id: bookingId,
    customer_id: user.id,
    motorcycle_rating: motorcycleRating,
    dealer_service_rating: dealerServiceRating,
    overall_rating: overallRating,
    motorcycle_comments: motorcycleComments || null,
    additional_comments: additionalComments || null,
  });

  if (insertError) {
    throw new Error(`Could not submit feedback: ${insertError.message}`);
  }

  revalidatePath("/customer/dashboard");
  revalidatePath("/customer/garage");
  redirect("/customer/garage");
};
