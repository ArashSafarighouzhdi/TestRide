import { dashboardThemeClass } from "@/components/DashboardTheme";

const AuthShell = ({
  area,
  headline,
  highlight,
  intro,
  tagline,
  taglineNote,
  children,
}: {
  area: string;
  headline: string;
  highlight: string;
  intro: string;
  tagline: string;
  taglineNote: string;
  children: React.ReactNode;
}) => {
  return (
    <div className={`${dashboardThemeClass} flex flex-1 flex-col`}>
      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6 lg:py-8 [@media(min-width:1024px)_and_(max-height:820px)]:py-4 short:py-1">
        <div className="dt-card grid w-full max-w-5xl overflow-hidden lg:grid-cols-[0.9fr_1.1fr]">
          <section className="dt-panel flex flex-col justify-between rounded-none! p-8 text-white sm:p-10 [@media(min-width:1024px)_and_(max-height:820px)]:p-8 short:py-6!">
            <div>
              <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/85 ring-1 ring-white/15">
                {area}
              </span>

              <h1 className="mt-7 text-3xl leading-tight text-white sm:text-4xl short:mt-4">
                {headline}
                <span className="mt-1 block bg-gradient-to-r from-[hsl(20_100%_57%)] via-[hsl(32_100%_62%)] to-[hsl(45_100%_62%)] bg-clip-text text-transparent">
                  {highlight}
                </span>
              </h1>

              <p className="mt-5 max-w-sm text-sm leading-7 text-white/75 short:mt-3">
                {intro}
              </p>
            </div>

            <div className="mt-8 [@media(min-width:1024px)_and_(max-height:820px)]:mt-6 border-t border-white/15 pt-6 short:mt-4! short:pt-4">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 shadow-sm">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-5 w-5 text-white"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 16.5h14l-1.4-5.6a2 2 0 0 0-1.94-1.52H8.34A2 2 0 0 0 6.4 10.9L5 16.5Z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <circle cx="7.5" cy="17.5" r="1.5" stroke="currentColor" strokeWidth="1.7" />
                    <circle cx="16.5" cy="17.5" r="1.5" stroke="currentColor" strokeWidth="1.7" />
                    <path
                      d="M9 9.4 10.2 7h3.6L15 9.4"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div>
                  <p className="text-sm font-semibold">{tagline}</p>
                  <p className="mt-1 text-xs text-white/55">{taglineNote}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="flex flex-col justify-center p-7 sm:p-10 [@media(min-width:1024px)_and_(max-height:820px)]:px-10 [@media(min-width:1024px)_and_(max-height:820px)]:py-7 short:py-3!">
            <div className="mx-auto w-full max-w-md">{children}</div>
          </section>
        </div>
      </main>
    </div>
  );
};

export const authInputClass =
  "w-full rounded-xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--heading-ink)] outline-none transition placeholder:text-[var(--text-muted)]";

export const authLabelClass =
  "mb-1.5 block text-xs font-bold text-[var(--label-ink)]";

export const authPrimaryButtonClass =
  "inline-flex w-full items-center justify-center text-center rounded-full bg-[var(--brand-orange)] py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-orange-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60";

export const authSecondaryButtonClass =
  "inline-flex w-full items-center justify-center text-center rounded-full bg-white px-5 py-3 text-sm font-bold text-[var(--brand-navy)]! shadow-sm ring-1 ring-[var(--border)] transition hover:ring-[var(--brand-navy)]";

export default AuthShell;
