import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/serverClient";
import { adminClient } from "@/lib/supabase/adminClient";

export const getInitials = (firstName?: string | null, lastName?: string | null) => {
  const letters = [firstName, lastName]
    .map((name) => name?.trim().charAt(0) ?? "")
    .join("")
    .toUpperCase();

  return letters || "?";
};

export const getCustomerAccount = cache(async () => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/customer/login");
  }

  const db = adminClient as any;

  const { data: account, error: accountError } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (accountError || !account || account.role !== "customer") {
    redirect("/customer/login");
  }

  const { data: profile, error: profileError } = await db
    .from("customer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Could not load customer profile: ${profileError.message}`);
  }

  if (!profile) {
    throw new Error("Customer profile not found.");
  }

  const firstName: string = profile.first_name?.trim() ?? "";
  const lastName: string = profile.last_name?.trim() ?? "";

  return {
    supabase,
    user,
    profile,
    firstName: firstName.split(/\s+/)[0] ?? "",
    fullName: `${firstName} ${lastName}`.trim(),
    initials: getInitials(firstName, lastName),
    email: (profile.email as string | null) ?? "",
    avatarUrl: (profile.avatar_url as string | null) ?? null,
  };
});
