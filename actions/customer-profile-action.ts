"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/serverClient";
import { contactDetailsSchema } from "@/actions/schemas";

export type ContactDetailsState = { error?: string; success?: string } | null;

export const UpdateContactDetails = async (
  _previous: ContactDetailsState,
  formData: FormData,
): Promise<ContactDetailsState> => {
  const parsed = contactDetailsSchema.safeParse({
    phone: formData.get("phone") ?? "",
    street: formData.get("street") ?? "",
    postcode: formData.get("postcode") ?? "",
    city: formData.get("city") ?? "",
    country: formData.get("country") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the fields." };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Please log in again." };
  }

  const value = (text: string) => (text === "" ? null : text);
  const { phone, street, postcode, city, country } = parsed.data;

  const { error } = await supabase
    .from("customer_profiles")
    .update({
      phone: value(phone),
      street: value(street),
      postcode: value(postcode),
      city: value(city),
      country: value(country),
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", user.id);

  if (error) {
    console.error("Contact details update failed:", error.message);
    return { error: "Your details could not be saved. Please try again." };
  }

  revalidatePath("/customer/profile");

  return { success: "Saved." };
};
