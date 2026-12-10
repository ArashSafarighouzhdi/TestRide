"use server";

import { revalidatePath } from "next/cache";

import { idSchema } from "@/actions/schemas";
import { getDealerContext } from "@/lib/dealer/context";
import {
  DEALER_PHOTOS_BUCKET,
  MAX_SHOWROOM_PHOTOS,
  type DealerPhotoKind,
} from "@/lib/dealer/photos";

type PhotoResult = { error?: string } | void;

const refresh = () => {
  revalidatePath("/dealer/dashboard/profile");
  revalidatePath("/motorcycles", "layout");
};

export const SaveDealerPhoto = async (
  path: string,
  kind: DealerPhotoKind,
): Promise<PhotoResult> => {
  const { supabase, dealer } = await getDealerContext();
  const storage = supabase.storage.from(DEALER_PHOTOS_BUCKET);

  const ownFile = new RegExp(`^${dealer.id}/[a-z0-9-]+\.webp$`);
  if (!ownFile.test(path) || (kind !== "logo" && kind !== "showroom")) {
    return { error: "The photo could not be saved." };
  }

  const { data: existing, error: readError } = await supabase
    .from("dealer_photos")
    .select("id, path, sort_order")
    .eq("dealer_id", dealer.id)
    .eq("kind", kind);

  if (readError) {
    console.error("Read dealer photos failed:", readError.message);
    await storage.remove([path]);
    return { error: "The photo could not be saved. Please try again." };
  }

  if (kind === "showroom" && (existing ?? []).length >= MAX_SHOWROOM_PHOTOS) {
    await storage.remove([path]);
    return { error: `You can add at most ${MAX_SHOWROOM_PHOTOS} showroom photos.` };
  }

  if (kind === "logo" && existing?.length) {
    await supabase.from("dealer_photos").delete().eq("dealer_id", dealer.id).eq("kind", "logo");
    await storage.remove(existing.map((photo) => photo.path));
  }

  const {
    data: { publicUrl },
  } = storage.getPublicUrl(path);

  const { error } = await supabase.from("dealer_photos").insert({
    dealer_id: dealer.id,
    kind,
    path,
    image_url: publicUrl,
    sort_order:
      kind === "showroom"
        ? Math.max(0, ...(existing ?? []).map((photo) => photo.sort_order + 1))
        : 0,
  });

  if (error) {
    console.error("Save dealer photo failed:", error.message);
    await storage.remove([path]);
    return { error: "The photo could not be saved. Please try again." };
  }

  refresh();
};

export const RemoveDealerPhoto = async (photoId: string): Promise<PhotoResult> => {
  const id = idSchema.safeParse(photoId);
  if (!id.success) return { error: "Photo not found." };

  const { supabase, dealer } = await getDealerContext();

  const { data: photo } = await supabase
    .from("dealer_photos")
    .select("id, path")
    .eq("id", id.data)
    .eq("dealer_id", dealer.id)
    .maybeSingle();

  if (!photo) return { error: "Photo not found." };

  const { error } = await supabase.from("dealer_photos").delete().eq("id", photo.id);
  if (error) {
    console.error("Remove dealer photo failed:", error.message);
    return { error: "The photo could not be removed. Please try again." };
  }

  await supabase.storage.from(DEALER_PHOTOS_BUCKET).remove([photo.path]);
  refresh();
};
