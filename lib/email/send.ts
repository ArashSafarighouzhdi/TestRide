import "server-only";

import { Resend } from "resend";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  replyTo?: string | null;
  idempotencyKey: string;
};

export const escapeHtml = (value: unknown) => {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
};

const wait = (milliseconds: number) => {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
};

export const sendEmail = async (input: SendEmailInput): Promise<boolean> => {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    console.error("Email not sent: RESEND_API_KEY or RESEND_FROM_EMAIL missing.");
    return false;
  }

  const resend = new Resend(apiKey);

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const { error } = await resend.emails.send(
        {
          from,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          ...(input.replyTo ? { replyTo: input.replyTo } : {}),
        },
        { idempotencyKey: input.idempotencyKey },
      );

      if (!error) return true;

      console.error(
        `Email not sent (attempt ${attempt}): ${input.idempotencyKey} – ${error.name}: ${error.message}`,
      );

      if (error.name !== "rate_limit_exceeded" || attempt === 2) {
        return false;
      }

      await wait(1100);
    } catch (error) {
      console.error(
        `Email not sent: ${input.idempotencyKey} – ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  return false;
};
