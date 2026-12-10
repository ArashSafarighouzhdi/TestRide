import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/serverClient";

export const getDealerContext = cache(async () => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/dealer/login");
  }

  const { data: membership, error: membershipError } = await supabase
    .from("dealer_members")
    .select("dealer_id, member_role")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    console.error("Dealer membership error:", membershipError.message);
  }

  if (!membership) {
    redirect("/dealer/login");
  }

  const { data: dealer, error: dealerError } = await supabase
    .from("dealers")
    .select("id, name, city, email, approval_status, is_active")
    .eq("id", membership.dealer_id)
    .maybeSingle();

  if (dealerError) {
    console.error("Dealer load error:", dealerError.message);
  }

  if (!dealer || !dealer.is_active || dealer.approval_status !== "approved") {
    redirect("/dealer/login");
  }

  return { supabase, user, dealer, memberRole: membership.member_role };
});
