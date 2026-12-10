import Link from "next/link";

import { getSiteNav } from "@/lib/auth/siteNav";

const Footer = async () => {
  const { homeLink } = await getSiteNav();

  return (
    <footer className="border-t border-[var(--window-border)] bg-[var(--brand-navy)] text-white">
      <div className="container-main flex min-h-[var(--footer-height)] flex-col items-center justify-center gap-1.5 py-3 text-center text-xs md:grid md:grid-cols-3 md:gap-6">
        <Link href={homeLink} className="text-base font-extrabold tracking-tight md:justify-self-start">
          TEST<span className="text-[var(--brand-orange)]">RIDE</span>
        </Link>

        <p className="md:justify-self-center">© {new Date().getFullYear()} TestRide</p>

        <p className="md:justify-self-end md:text-right">
          A motorcycle test ride booking platform, built by{" "}
          <a
            href="https://safariarash.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[var(--brand-orange)]! hover:underline"
          >
            Arash
          </a>
          .
        </p>
      </div>
    </footer>
  );
};

export default Footer;
