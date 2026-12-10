
type LoginMetadata = { last_login_at?: unknown; previous_login_at?: unknown } | null | undefined;

const asTime = (value: unknown) =>
  typeof value === "string" && !Number.isNaN(new Date(value).getTime()) ? value : null;

export const nextLoginTimes = (metadata: LoginMetadata, now: string) => ({
  previous_login_at: asTime(metadata?.last_login_at),
  last_login_at: now,
});

export const previousLoginAt = (metadata: LoginMetadata) =>
  asTime(metadata?.previous_login_at) ?? asTime(metadata?.last_login_at);

export const isSinceLastLogin = (createdAt: string, previousLogin: string | null) =>
  previousLogin !== null && new Date(createdAt).getTime() > new Date(previousLogin).getTime();
