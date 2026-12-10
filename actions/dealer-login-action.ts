"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/serverClient";
import { nextLoginTimes } from "@/lib/dealer/lastLogin";
import { logInSchema } from "./schemas";

export const DealerLogIn = async (formData: FormData) => {
  const validatedFields = logInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return {
      error: validatedFields.error.issues[0].message,
    };
  }

  const supabase = await createClient();

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email: validatedFields.data.email,
      password: validatedFields.data.password,
    });

  if (authError || !authData.user) {
    return {
      error: "Invalid email or password.",
    };
  }

  const { data: membership, error: membershipError } = await supabase
    .from("dealer_members")
    .select("dealer_id")
    .eq("user_id", authData.user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (membershipError || !membership) {
    await supabase.auth.signOut();

    return {
      error: "No active dealer account was found.",
    };
  }

  const { data: dealer, error: dealerError } = await supabase
    .from("dealers")
    .select("approval_status, is_active")
    .eq("id", membership.dealer_id)
    .single();

  if (dealerError || !dealer || !dealer.is_active) {
    await supabase.auth.signOut();

    return {
      error: "This dealer account is not active.",
    };
  }

  if (dealer.approval_status !== "approved") {
    await supabase.auth.signOut();

    const messages = {
      pending: "Your dealer application is still waiting for approval.",
      rejected: "Your dealer application has been rejected.",
      suspended: "Your dealer account has been suspended.",
    };

    return {
      error:
        messages[dealer.approval_status as keyof typeof messages] ??
        "Your dealer account is not approved.",
    };
  }

  const { error: loginTimeError } = await supabase.auth.updateUser({
    data: nextLoginTimes(authData.user.user_metadata, new Date().toISOString()),
  });
  if (loginTimeError) {
    console.error("Dealer login time error:", loginTimeError.message);
  }

  const next = String(formData.get("next") ?? "");
  const safeNext =
    next.startsWith("/dealer/dashboard") && !next.includes("//") ? next : null;

  redirect(safeNext ?? "/dealer/dashboard");
};
