"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/serverClient";
import { AVATAR_BUCKET } from "@/lib/customer/avatar";

type AvatarResult = { error?: string } | void;

const pathFromUrl = (url: string | null | undefined) => {
  const marker = `/${AVATAR_BUCKET}/`;
  return url && url.includes(marker) ? url.split(marker)[1] : null;
};

const getCustomer = async () => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Please log in again.");

  const { data: profile } = await (supabase as any)
    .from("customer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  return { supabase, user, oldPath: pathFromUrl(profile?.avatar_url) };
};

export const SaveAvatar = async (path: string): Promise<AvatarResult> => {
  const { supabase, user, oldPath } = await getCustomer();

  const ownFile = new RegExp(`^${user.id}/[a-z0-9-]+\.(webp|jpg|png)$`);

  if (!ownFile.test(path)) {
    return { error: "The photo could not be saved." };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);

  const { error } = await (supabase as any)
    .from("customer_profiles")
    .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);

  if (error) {
    console.error("Avatar save failed:", error.message);
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    return { error: "The photo could not be saved. Please try again." };
  }

  if (oldPath && oldPath !== path) {
    await supabase.storage.from(AVATAR_BUCKET).remove([oldPath]);
  }

  revalidatePath("/", "layout");
};

export const RemoveAvatar = async (): Promise<AvatarResult> => {
  const { supabase, user, oldPath } = await getCustomer();

  const { error } = await (supabase as any)
    .from("customer_profiles")
    .update({ avatar_url: null, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);

  if (error) {
    console.error("Avatar remove failed:", error.message);
    return { error: "The photo could not be removed. Please try again." };
  }

  if (oldPath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([oldPath]);
  }

  revalidatePath("/", "layout");
};
