import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/serverClient";
import { adminClient } from "@/lib/supabase/adminClient";
import { getInitials } from "@/lib/customer/account";

export type SiteNavItem = {
  href: string;
  label: string;
  badge?: number;
  exact?: boolean;
};

export type SiteNavAvatar = {
  url: string | null;
  initials: string;
  name: string;
};

export type SiteNav = {
  greeting: string | null;
  avatar: SiteNavAvatar | null;
  dashboardLink: string;
  homeLink: string;
  navItems: SiteNavItem[];
};

export const getSiteNav = cache(async (): Promise<SiteNav> => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const db = adminClient;

  let greeting: string | null = null;
  let avatar: SiteNavAvatar | null = null;
  let dashboardLink = "/";
  let homeLink = "/";
  let navItems: SiteNavItem[] = [];

  const { data: membership } = user
    ? await supabase
        .from("dealer_members")
        .select("dealer_id")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle()
    : { data: null };

  if (user && membership) {
    const { data: dealer } = await supabase
      .from("dealers")
      .select("name")
      .eq("id", membership.dealer_id)
      .maybeSingle();

    const { count: pendingCount } = await supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("dealer_id", membership.dealer_id)
      .eq("status", "pending_dealer_confirmation");

    const { data: ownProfile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle();

    const firstName = ownProfile?.display_name?.trim().split(/\s+/)[0];
    const name = firstName || dealer?.name;

    greeting = name ? `Hi, ${name}` : "Hi, Dealer";

    const { data: logo } = await supabase
      .from("dealer_photos")
      .select("image_url")
      .eq("dealer_id", membership.dealer_id)
      .eq("kind", "logo")
      .maybeSingle();
    const dealerName = dealer?.name ?? "Dealer";
    avatar = {
      url: logo?.image_url ?? null,
      initials: dealerName
        .split(/\s+/)
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      name: dealerName,
    };
    dashboardLink = "/dealer/dashboard/profile";
    homeLink = "/dealer/dashboard";
    navItems = [
      { href: "/dealer/dashboard", label: "Overview", exact: true },
      {
        href: "/dealer/dashboard/bookings",
        label: "Bookings",
        badge: pendingCount ?? 0,
      },
      { href: "/dealer/dashboard/calendar", label: "Calendar" },
      { href: "/dealer/dashboard/motorcycles", label: "Motorcycles" },
      { href: "/dealer/dashboard/feedback", label: "Reviews" },
      { href: "/dealer/dashboard/profile", label: "Profile" },
    ];
  } else if (user) {
    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Site nav profile error:", profileError);
    }

    if (profile?.role === "customer") {
      const { data: customer, error: customerError } = await (db as any)
        .from("customer_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (customerError) {
        console.error("Site nav customer error:", customerError);
      }

      const firstName = customer?.first_name?.trim().split(/\s+/)[0];

      greeting = firstName ? `Hi, ${firstName}` : "Hi, Customer";
      avatar = {
        url: customer?.avatar_url ?? null,
        initials: getInitials(customer?.first_name, customer?.last_name),
        name:
          `${customer?.first_name ?? ""} ${customer?.last_name ?? ""}`.trim() || "My Profile",
      };
      dashboardLink = "/customer/profile";
      homeLink = "/motorcycles";
      navItems = [
        { href: "/motorcycles", label: "Motorcycles" },
        { href: "/customer/dashboard", label: "My Bookings" },
        { href: "/customer/garage", label: "My Garage" },
        { href: "/customer/profile", label: "My Profile" },
      ];
    }
  }

  return { greeting, avatar, dashboardLink, homeLink, navItems };
});
