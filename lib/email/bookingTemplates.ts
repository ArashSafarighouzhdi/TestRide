import { escapeHtml } from "@/lib/email/send";
import { formatTestRideTime } from "@/lib/booking/format";
import type { BookingAnswers } from "@/types/booking";

export type BookingEmailData = {
  reference: string;
  status: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  createdAt: string;
  motorcycleName: string;
  dealer: {
    name: string;
    email: string | null;
    phone: string | null;
    address: string;
    meetingInstructions: string | null;
    cancellationPolicy: string | null;
  };
  customer: {
    fullName: string;
    email: string | null;
    phone: string | null;
  };
  answers: BookingAnswers;
};

const row = (label: string, value: unknown) => {
  const text =
    value === null || value === undefined || value === "" ? "—" : value;

  return `<tr>
    <td style="padding:6px 12px 6px 0;color:#35507A;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td>
    <td style="padding:6px 0;color:#0B1524;vertical-align:top;">${escapeHtml(text)}</td>
  </tr>`;
};

const section = (title: string, rows: string[]) => {
  return `<h3 style="margin:24px 0 8px;font-size:16px;color:#1D3557;">${escapeHtml(title)}</h3>
  <table style="border-collapse:collapse;font-size:14px;width:100%;">${rows.join("")}</table>`;
};

const layout = (heading: string, intro: string, body: string) => {
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#0B1524;">
    <h2 style="margin:0 0 12px;color:#1D3557;">${escapeHtml(heading)}</h2>
    <p style="margin:0 0 8px;line-height:1.5;">${intro}</p>
    ${body}
  </div>`;
};

const bookingRows = (data: BookingEmailData) => {
  return [
    row("Booking reference", data.reference),
    row("Motorcycle", data.motorcycleName),
    row("Test ride", formatTestRideTime(data.startsAt, data.endsAt)),
    row("Duration", `${data.durationMinutes} minutes`),
  ];
};

const confirmedDetails = (data: BookingEmailData) => {
  return [
    section("Your test ride", bookingRows(data)),
    section("Dealer", [
      row("Dealer", data.dealer.name),
      row("Address", data.dealer.address),
      row("Phone", data.dealer.phone),
      row("Email", data.dealer.email),
    ]),
    section("Before you arrive", [
      row(
        "Meeting point",
        data.dealer.meetingInstructions ??
          "Please arrive at the dealer about 10 minutes before your test ride.",
      ),
      row("Bring", "Your valid motorcycle driving licence"),
      row("Licence category", data.answers.licenceCategories),
      row("Riding gear", data.answers.gear),
      row(
        "Cancellation",
        data.dealer.cancellationPolicy ??
          "If you cannot come, please contact the dealer as soon as possible.",
      ),
    ]),
  ].join("");
};

export const customerBookingConfirmedEmail = (data: BookingEmailData) => {
  const body = confirmedDetails(data);

  return {
    subject: `Your test ride is confirmed – ${data.motorcycleName} (${data.reference})`,
    html: layout(
      "Your test ride is confirmed",
      `Hi ${escapeHtml(data.customer.fullName)}, your motorcycle test ride has been booked.`,
      body,
    ),
  };
};

export const customerBookingPendingEmail = (data: BookingEmailData) => {
  const body = [
    section("Your request", [
      ...bookingRows(data),
      row("Dealer", data.dealer.name),
      row("Special request", data.answers.specialRequest),
    ]),
    `<p style="margin-top:20px;line-height:1.5;">Because you added a special request, the dealer needs to review your booking. We will email you when the dealer approves or rejects it. Your booking is not confirmed until then.</p>`,
  ].join("");

  return {
    subject: `We received your test ride request – ${data.motorcycleName} (${data.reference})`,
    html: layout(
      "Your test ride request has been received",
      `Hi ${escapeHtml(data.customer.fullName)}, thank you for your request.`,
      body,
    ),
  };
};

const button = (href: string, label: string, background: string) => {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;background:${background};color:#ffffff;padding:12px 22px;text-decoration:none;border-radius:6px;font-weight:bold;margin:0 10px 10px 0;">${escapeHtml(label)}</a>`;
};

export const dealerNewBookingEmail = (
  data: BookingEmailData,
  reviewUrl: string | null = null,
) => {
  const pending = data.status === "pending_dealer_confirmation";
  const answers = data.answers;

  const actions = !reviewUrl
    ? ""
    : pending
      ? `<div style="margin:16px 0 8px;">
          ${button(`${reviewUrl}?decision=approve`, "Approve", "#15803d")}
          ${button(`${reviewUrl}?decision=reject`, "Reject", "#dc2626")}
        </div>
        <p style="margin:0;color:#64748B;font-size:13px;">You will confirm your decision in the TESTRIDE dealer dashboard, where you can also add a message to the customer.</p>`
      : `<div style="margin:16px 0 8px;">${button(reviewUrl, "View booking", "#FF6B2C")}</div>`;

  const body = [
    pending
      ? `<p style="line-height:1.5;"><strong>Waiting for your approval.</strong> The customer added a special request. The booking is not confirmed until you approve it.</p>`
      : `<p style="line-height:1.5;"><strong>Confirmed.</strong> The booking was confirmed automatically.</p>`,
    actions,
    section("Booking", [
      ...bookingRows(data),
      row(
        "Booked on",
        new Date(data.createdAt).toLocaleString("en-GB", {
          timeZone: "Europe/Stockholm",
        }),
      ),
    ]),
    section("Customer", [
      row("Name", `${data.customer.fullName} (verified with BankID)`),
      row("Email", data.customer.email),
      row("Phone", data.customer.phone),
    ]),
    section("Booking answers", [
      row(
        "Driving licence",
        answers.licenceConfirmed
          ? `Confirmed valid licence · ${answers.licenceCategories ?? ""}`
          : null,
      ),
      row("Riding gear", answers.gear),
      row("Riding experience", answers.experience),
      row(
        "Owns a motorcycle",
        answers.ownsMotorcycle === undefined
          ? null
          : answers.ownsMotorcycle
            ? "Yes"
            : "No",
      ),
      row("Planning to buy", answers.purchaseIntention),
      row(
        "Special request",
        answers.hasSpecialRequest
          ? answers.specialRequest || "Yes (no details provided)"
          : "No special requests",
      ),
    ]),
  ].join("");

  return {
    subject: pending
      ? `Approval needed: test ride request ${data.reference} – ${data.motorcycleName}`
      : `New test ride booking ${data.reference} – ${data.motorcycleName}`,
    html: layout(
      pending ? "New test ride request – approval needed" : "New test ride booking",
      `A customer has booked a test ride at ${escapeHtml(data.dealer.name)}.`,
      body,
    ),
  };
};

export const customerBookingApprovedEmail = (
  data: BookingEmailData,
  dealerMessage: string | null,
) => {
  const message = dealerMessage
    ? section("Message from the dealer", [row("Message", dealerMessage)])
    : "";

  return {
    subject: `Your test ride request was approved – ${data.motorcycleName} (${data.reference})`,
    html: layout(
      "Your test ride request was approved",
      `Hi ${escapeHtml(data.customer.fullName)}, ${escapeHtml(data.dealer.name)} has approved your request. Your test ride is now confirmed.`,
      message + confirmedDetails(data),
    ),
  };
};

export const customerBookingRejectedEmail = (
  data: BookingEmailData,
  dealerMessage: string | null,
) => {
  const body = [
    section("Your request", [
      ...bookingRows(data),
      row("Dealer", data.dealer.name),
    ]),
    dealerMessage
      ? section("Message from the dealer", [row("Message", dealerMessage)])
      : "",
    `<p style="margin-top:20px;line-height:1.5;">You are welcome to book another time or another motorcycle on TESTRIDE.</p>`,
  ].join("");

  return {
    subject: `Your test ride request was not approved – ${data.motorcycleName} (${data.reference})`,
    html: layout(
      "Your test ride request was not approved",
      `Hi ${escapeHtml(data.customer.fullName)}, unfortunately ${escapeHtml(data.dealer.name)} could not approve your test ride request.`,
      body,
    ),
  };
};

export const customerBookingCancelledEmail = (
  data: BookingEmailData,
  reason: string | null,
) => {
  const body = [
    section("Cancelled test ride", [
      ...bookingRows(data),
      row("Dealer", data.dealer.name),
      row("Reason", reason),
    ]),
    `<p style="margin-top:20px;line-height:1.5;">We are sorry for the inconvenience. You are welcome to book another time on TESTRIDE. If you have questions, reply to this email to contact the dealer.</p>`,
  ].join("");

  return {
    subject: `Your test ride has been cancelled – ${data.motorcycleName} (${data.reference})`,
    html: layout(
      "Your test ride has been cancelled",
      `Hi ${escapeHtml(data.customer.fullName)}, ${escapeHtml(data.dealer.name)} has cancelled your test ride.`,
      body,
    ),
  };
};
