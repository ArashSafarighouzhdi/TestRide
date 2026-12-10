import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/serverClient";
import { getSiteNav } from "@/lib/auth/siteNav";

import CustomerAvatar from "@/components/CustomerAvatar";

import HeaderNav, { NavPills } from "./HeaderNav";
import MobileMenu from "./MobileMenu";

const primaryButton =
  "inline-flex items-center justify-center whitespace-nowrap rounded-full bg-[var(--brand-orange)] px-4 py-2.5 text-sm font-bold text-white! shadow-sm transition hover:bg-[var(--brand-orange-hover)] sm:px-5";

const secondaryButton =
  "inline-flex items-center justify-center whitespace-nowrap rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[var(--brand-navy)]! shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--brand-navy)] sm:px-5";

const logout = async () => {
  "use server";

  const supabase = await createClient();
  await supabase.auth.signOut();

  redirect("/");
};

const Header = async () => {
  const { greeting, avatar, dashboardLink, homeLink, navItems } = await getSiteNav();

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-white">
      <div className="container-main flex h-[var(--header-height)] items-center justify-between gap-4">
        <Link
          href={homeLink}
          className="shrink-0 text-2xl font-extrabold tracking-tight text-[var(--brand-navy)] transition-colors duration-[180ms] hover:text-[var(--brand-orange)]!"
        >
          TEST<span className="text-[var(--brand-orange)]">RIDE</span>
        </Link>

        {navItems.length > 0 && (
          <div className="hidden lg:block">
            <Suspense fallback={<NavPills items={navItems} />}>
              <HeaderNav items={navItems} />
            </Suspense>
          </div>
        )}

        <div
          className={`items-center gap-2 sm:gap-3 ${
            greeting ? "hidden lg:flex" : "hidden sm:flex"
          }`}
        >
          {greeting ? (
            <>
              {avatar ? (
                <Link
                  href={dashboardLink}
                  title={`${avatar.name} · Profile`}
                  aria-label="Profile"
                  className="rounded-full transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-orange)]"
                >
                  <CustomerAvatar url={avatar.url} initials={avatar.initials} name={avatar.name} />
                </Link>
              ) : (
                <Link href={dashboardLink} className={primaryButton}>
                  {greeting}
                </Link>
              )}

              <form action={logout}>
                <button type="submit" className={`${secondaryButton} text-sm! font-bold!`}>
                  Logout
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/customer/login" className={primaryButton}>
                Customer Login
              </Link>

              <Link href="/dealer/login" className={secondaryButton}>
                Dealer Login
              </Link>
            </>
          )}
        </div>

        <MobileMenu items={navItems} hiddenFrom={greeting ? "lg" : "sm"}>
          {greeting ? (
            <>
              {avatar ? (
                <Link
                  href={dashboardLink}
                  className="flex items-center gap-3 rounded-full bg-[var(--value-box-bg)] p-1.5 pr-4 text-sm font-bold text-[var(--heading-ink)] ring-1 ring-[var(--border)]"
                >
                  <CustomerAvatar url={avatar.url} initials={avatar.initials} name={avatar.name} />
                  {avatar.name}
                </Link>
              ) : (
                <Link href={dashboardLink} className={`${primaryButton} w-full`}>
                  {greeting}
                </Link>
              )}

              <form action={logout}>
                <button type="submit" className={`${secondaryButton} w-full text-sm! font-bold!`}>
                  Logout
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/customer/login" className={`${primaryButton} w-full`}>
                Customer Login
              </Link>

              <Link href="/dealer/login" className={`${secondaryButton} w-full`}>
                Dealer Login
              </Link>
            </>
          )}
        </MobileMenu>
      </div>
    </header>
  );
};

export default Header;
