import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/adminClient";
import { getAppUrl } from "@/lib/appUrl";

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{
    decision?: string;
    status?: string;
  }>;
};

const DealerApprovalPage = async ({
  params,
  searchParams,
}: Props) => {
  const { token } = await params;
  const { decision, status } = await searchParams;

  const validToken = /^[a-f0-9]{64}$/.test(token);
  const validDecision = decision === "approve" || decision === "reject";

  const sendDealerApprovalEmail = async (dealerId: string) => {
    "use server";

    const admin = createAdminClient();

    const { data: dealer, error: dealerError } = await admin
      .from("dealers")
      .select("name, email")
      .eq("id", dealerId)
      .eq("approval_status", "approved")
      .single();

    if (dealerError || !dealer || !dealer.email) {
      redirect(`/dealer/approval/${token}?decision=approve&status=email_error`);
    }

    const appUrl = getAppUrl();

    if (!appUrl || !process.env.RESEND_API_KEY) {
      redirect(`/dealer/approval/${token}?decision=approve&status=email_error`);
    }

    const resend = new Resend(process.env.RESEND_API_KEY);

    const { error: emailError } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL!,
      to: [dealer.email],
      subject: "Your TESTRIDE dealer application has been approved",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222;">
          <h2>Welcome to TESTRIDE!</h2>
          <p>Hello,</p>
          <p>We're pleased to inform you that your dealership application has been approved.</p>
          <p><strong>Dealership:</strong> ${dealer.name}</p>
          <p>You can now log in to your dealer account and access your dashboard.</p>
          <a href="${appUrl}/dealer/login"
            style="display:inline-block;background:#111827;color:white;padding:13px 24px;text-decoration:none;border-radius:6px;margin-top:12px;">
            Login to TESTRIDE
          </a>
          <p style="margin-top:24px;color:#666;font-size:13px;">
            Thank you for joining TESTRIDE.
          </p>
        </div>
      `,
    });

    if (emailError) {
      console.error("Dealer approval email error:", emailError);
      redirect(`/dealer/approval/${token}?decision=approve&status=email_error`);
    }

    redirect(`/dealer/approval/${token}?decision=approve&status=resent`);
  };

  const confirmDecision = async () => {
    "use server";

    if (!validToken || !validDecision) {
      redirect("/");
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const admin = createAdminClient();

    const tokenColumn =
      decision === "approve" ? "approve_token_hash" : "reject_token_hash";

    const { data: tokenRecord, error: tokenError } = await admin
      .from("dealer_approval_tokens")
      .select("dealer_id")
      .eq(tokenColumn, tokenHash)
      .is("used_at", null)
      .maybeSingle();

    if (tokenError || !tokenRecord) {
      redirect(
        `/dealer/approval/${token}?decision=${decision}&status=invalid_or_used`,
      );
    }

    const { data, error } = await admin.rpc("process_dealer_approval", {
      p_token_hash: tokenHash,
      p_decision: decision,
    });

    if (error || data !== "success") {
      redirect(
        `/dealer/approval/${token}?decision=${decision}&status=${data ?? "error"}`,
      );
    }

    if (decision === "approve") {
      await sendDealerApprovalEmail(tokenRecord.dealer_id);
    }

    redirect(`/dealer/approval/${token}?decision=${decision}&status=success`);
  };

  const resendApprovalEmail = async () => {
    "use server";

    if (!validToken || decision !== "approve") {
      redirect("/");
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const admin = createAdminClient();

    const { data: tokenRecord, error } = await admin
      .from("dealer_approval_tokens")
      .select("dealer_id")
      .eq("approve_token_hash", tokenHash)
      .maybeSingle();

    if (error || !tokenRecord) {
      redirect(
        `/dealer/approval/${token}?decision=approve&status=invalid_or_used`,
      );
    }

    await sendDealerApprovalEmail(tokenRecord.dealer_id);
  };

  const isApprove = decision === "approve";

  return (
    <main className="flex flex-1 items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">TESTRIDE</h1>

        {status === "success" ? (
          <>
            <h2 className="mt-8 text-xl font-bold text-green-700">
              Application {isApprove ? "Approved" : "Rejected"}
            </h2>
            <p className="mt-3 text-gray-600">
              The dealer application decision has been saved successfully.
              {isApprove && " An approval email has been sent to the dealer."}
            </p>

            {isApprove && (
              <form action={resendApprovalEmail} className="mt-6">
                <button
                  type="submit"
                  className="w-full rounded-lg bg-gray-900 px-6 py-3 font-semibold text-white hover:bg-gray-800"
                >
                  Resend Approval Email
                </button>
              </form>
            )}
          </>
        ) : status === "resent" ? (
          <>
            <h2 className="mt-8 text-xl font-bold text-green-700">
              Email Sent Successfully
            </h2>
            <p className="mt-3 text-gray-600">
              The approval email has been sent to the dealer again.
            </p>
            <a
              href={`/dealer/approval/${token}?decision=approve&status=success`}
              className="mt-6 inline-block font-semibold text-blue-700 hover:underline"
            >
              Back
            </a>
          </>
        ) : status === "email_error" ? (
          <>
            <h2 className="mt-8 text-xl font-bold text-green-700">
              Application Approved
            </h2>
            <p className="mt-3 text-gray-600">
              The application was approved, but the notification email could not
              be sent.
            </p>
            <form action={resendApprovalEmail} className="mt-6">
              <button
                type="submit"
                className="w-full rounded-lg bg-gray-900 px-6 py-3 font-semibold text-white hover:bg-gray-800"
              >
                Resend Approval Email
              </button>
            </form>
          </>
        ) : status === "invalid_or_used" || status === "already_decided" ? (
          <>
            <h2 className="mt-8 text-xl font-bold text-gray-800">
              Link Already Used
            </h2>
            <p className="mt-3 text-gray-600">
              This application has already been processed or this link is
              invalid.
            </p>
          </>
        ) : status === "error" ? (
          <>
            <h2 className="mt-8 text-xl font-bold text-red-600">
              Something Went Wrong
            </h2>
            <p className="mt-3 text-gray-600">
              The decision could not be saved. Please try again.
            </p>
          </>
        ) : !validToken || !validDecision ? (
          <>
            <h2 className="mt-8 text-xl font-bold text-red-600">
              Invalid Approval Link
            </h2>
            <p className="mt-3 text-gray-600">This approval link is invalid.</p>
          </>
        ) : (
          <>
            <h2 className="mt-8 text-xl font-bold text-gray-900">
              {isApprove ? "Approve" : "Reject"} Dealer Application?
            </h2>
            <p className="mt-3 text-gray-600">
              Are you sure you want to {isApprove ? "approve" : "reject"} this
              dealer application?
            </p>
            <form action={confirmDecision} className="mt-8">
              <button
                type="submit"
                className={`w-full rounded-lg px-6 py-3 font-semibold text-white ${
                  isApprove
                    ? "bg-green-700 hover:bg-green-800"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                Confirm {isApprove ? "Approval" : "Rejection"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
};

export default DealerApprovalPage;
