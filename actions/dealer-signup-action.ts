"use server";

import { createHash, randomBytes } from "node:crypto";
import { Resend } from "resend";
import { createClient } from "@/lib/supabase/serverClient";
import { createAdminClient } from "@/lib/supabase/adminClient";
import { getAppUrl } from "@/lib/appUrl";
import { dealerSignUpSchema } from "./schemas";

const escapeHtml = (value: string) => {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
};

const hashToken = (token: string) => {
  return createHash("sha256").update(token).digest("hex");
};

export const DealerSignUp = async (formData: FormData) => {
  const validatedFields = dealerSignUpSchema.safeParse({
    dealerName: formData.get("dealerName"),
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    website: formData.get("website"),
    street: formData.get("street"),
    postcode: formData.get("postcode"),
    city: formData.get("city"),
    country: formData.get("country"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!validatedFields.success) {
    return {
      error: validatedFields.error.issues[0].message,
    };
  }

  const {
    dealerName,
    firstName,
    lastName,
    email,
    phone,
    website,
    street,
    postcode,
    city,
    country,
    password,
  } = validatedFields.data;

  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: `${firstName.trim()} ${lastName.trim()}`,
      },
    },
  });

  if (authError || !authData.user) {
    return {
      error: authError?.message ?? "Unable to create your account.",
    };
  }

  const userId = authData.user.id;

  const { data: dealer, error: dealerError } = await admin
    .from("dealers")
    .insert({
      name: dealerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      website: website?.trim() || null,
      street: street.trim(),
      postcode: postcode.trim(),
      city: city.trim(),
      country: country.trim(),
      approval_status: "pending",
    })
    .select("id")
    .single();

  if (dealerError || !dealer) {
    console.error("Dealer insert error:", dealerError);

    await admin.auth.admin.deleteUser(userId);

    return {
      error: dealerError?.message ?? "Dealer profile was not created.",
    };
  }

  const { error: memberError } = await admin.from("dealer_members").insert({
    dealer_id: dealer.id,
    user_id: userId,
    member_role: "owner",
    is_active: true,
  });

  if (memberError) {
    console.error("Dealer member insert error:", memberError);

    await admin.from("dealers").delete().eq("id", dealer.id);
    await admin.auth.admin.deleteUser(userId);

    return {
      error: memberError.message,
    };
  }

  if (authData.session) {
    await supabase.auth.signOut();
  }

  const approveToken = randomBytes(32).toString("hex");
  const rejectToken = randomBytes(32).toString("hex");

  const { error: tokenError } = await admin
    .from("dealer_approval_tokens")
    .insert({
      dealer_id: dealer.id,
      approve_token_hash: hashToken(approveToken),
      reject_token_hash: hashToken(rejectToken),
    });
  console.log("Approval token insert result:", tokenError);

  if (tokenError) {
    console.error("Approval token error:", tokenError);
    return {
      message: tokenError.message,
    };
  }

  const appUrl = getAppUrl();

  if (!appUrl) {
    return {
      message:
        "Your application was submitted, but the application URL is not configured.",
    };
  }

  const approveUrl = `${appUrl}/dealer/approval/${approveToken}?decision=approve`;
  const rejectUrl = `${appUrl}/dealer/approval/${rejectToken}?decision=reject`;

  const safe = {
    dealerName: escapeHtml(dealerName.trim()),
    firstName: escapeHtml(firstName.trim()),
    lastName: escapeHtml(lastName.trim()),
    email: escapeHtml(email.trim()),
    phone: escapeHtml(phone.trim()),
    website: escapeHtml(website?.trim() || "Not provided"),
    street: escapeHtml(street.trim()),
    postcode: escapeHtml(postcode.trim()),
    city: escapeHtml(city.trim()),
    country: escapeHtml(country.trim()),
  };

  const resend = new Resend(process.env.RESEND_API_KEY);

  const { error: emailError } = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL!,
    to: [process.env.ADMIN_EMAIL!],
    subject: `New TESTRIDE dealer application: ${dealerName.trim()}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; color: #222;">
        <h2>New TESTRIDE Dealer Application</h2>
        <p>A new dealership application is waiting for your decision.</p>

        <h3>Dealership Information</h3>
        <p><strong>Name:</strong> ${safe.dealerName}</p>
        <p><strong>Email:</strong> ${safe.email}</p>
        <p><strong>Phone:</strong> ${safe.phone}</p>
        <p><strong>Website:</strong> ${safe.website}</p>

        <h3>Business Address</h3>
        <p>${safe.street}, ${safe.postcode}, ${safe.city}, ${safe.country}</p>

        <h3>Account Owner</h3>
        <p>${safe.firstName} ${safe.lastName}</p>

        <hr />

        <p><strong>Choose an action:</strong></p>

        <a href="${approveUrl}"
          style="display:inline-block;background:#15803d;color:white;padding:12px 22px;text-decoration:none;border-radius:6px;margin-right:10px;">
          Approve
        </a>

        <a href="${rejectUrl}"
          style="display:inline-block;background:#dc2626;color:white;padding:12px 22px;text-decoration:none;border-radius:6px;">
          Reject
        </a>

        <p style="margin-top:24px;color:#666;font-size:12px;">
          These links are unique to this application and do not expire.
        </p>
      </div>
    `,
  });

  if (emailError) {
    return {
      message:
        "Your application was submitted, but the admin notification email could not be sent.",
    };
  }

  return {
    message:
      "Your dealer application has been submitted and is waiting for approval.",
  };
};
