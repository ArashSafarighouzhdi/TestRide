const isLocal = (url: string) => /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url);

export const getAppUrl = () => {
  const configured = process.env.APP_URL?.trim().replace(/\/$/, "") || null;
  const onVercel = process.env.VERCEL === "1";

  if (configured && !(onVercel && isLocal(configured))) {
    return configured;
  }

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

  if (onVercel && vercelHost) {
    return `https://${vercelHost.replace(/\/$/, "")}`;
  }

  return configured;
};
