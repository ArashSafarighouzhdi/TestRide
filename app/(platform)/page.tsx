import Link from "next/link";
import { redirect } from "next/navigation";

import { getSiteNav } from "@/lib/auth/siteNav";

const HomePage = async () => {
  const { homeLink } = await getSiteNav();
  if (homeLink !== "/") redirect(homeLink);

  return (
    <section className="home-hero">
      <div className="home-hero-background" aria-hidden="true">
        <div className="home-hero-overlay" />
      </div>

      <div className="container-main home-hero-content">
        <div className="home-hero-content-inner">
          <div className="home-hero-badge">
            <span className="home-hero-badge-dot" />
            MOTORCYCLE TEST RIDE PLATFORM
          </div>

          <h1 className="home-hero-title">
            Find your next
            <br />
            motorcycle.
            <span className="home-hero-title-accent">
              Experience
              <br />
              the ride.
            </span>
          </h1>

          <p className="home-hero-description">
            Explore motorcycles, compare models and book your next test ride
            with a participating dealer.
          </p>

          <div className="home-hero-actions">
            <Link href="/customer/login" className="home-hero-primary-button">
              Customer Login
            </Link>

            <Link href="/dealer/login" className="home-hero-secondary-button">
              Dealer Portal
            </Link>
          </div>

          <p className="home-hero-caption">
            Your next ride starts with one simple booking.
          </p>
        </div>
      </div>
    </section>
  );
};

export default HomePage;
