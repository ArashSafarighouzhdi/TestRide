"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/serverClient";
import { customerSignUpSchema } from "./schemas";

export const SignUp = async (formData: FormData) => {
  const validatedFields = customerSignUpSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!validatedFields.success) {
    return {
      error: validatedFields.error.issues[0].message,
    };
  }

  const { firstName, lastName, email, password } = validatedFields.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        display_name: `${firstName.trim()} ${lastName.trim()}`,
        role: "customer",
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session && data.user) {
    const { error: profileError } = await supabase
      .from("customer_profiles")
      .insert({
        user_id: data.user.id,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      });

    if (profileError) {
      return { error: profileError.message };
    }

    redirect("/motorcycles");
  }

  return {
    message: "Your account has been created. Please log in.",
  };
};
