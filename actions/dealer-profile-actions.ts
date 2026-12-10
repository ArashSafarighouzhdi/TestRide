"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { dateSchema, idSchema } from "@/actions/schemas";
import type { FormState } from "@/actions/dealer-motorcycle-actions";
import { getDealerContext } from "@/lib/dealer/context";
import { parseWeek } from "@/lib/dealer/hours";
import { stockholmToday, syncSlots } from "@/lib/dealer/schedule";

const failed = (action: string, error: unknown): FormState => {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : String(error);

  console.error(`${action} failed:`, message);
  return { error: "Something went wrong. Please try again." };
};

const closedRowSchema = z
  .object({
    fromDate: dateSchema,
    toDate: dateSchema,
    reason: z.string().trim().max(200, "A reason can be at most 200 characters."),
  })
  .refine((row) => row.toDate >= row.fromDate, {
    message: "A closed period must end on or after the day it starts.",
  });

export const SaveShowroomHours = async (
  _previous: FormState,
  formData: FormData,
): Promise<FormState> => {
  const parsed = parseWeek(formData);
  if ("error" in parsed) return { error: parsed.error };

  const newRows = [];
  for (const key of formData.getAll("newClosed").map(String)) {
    const row = closedRowSchema.safeParse({
      fromDate: formData.get(`closedFrom_${key}`),
      toDate: formData.get(`closedTo_${key}`) || formData.get(`closedFrom_${key}`),
      reason: formData.get(`closedReason_${key}`) ?? "",
    });
    if (!row.success) {
      return { error: `Closed days: ${row.error.issues[0].message}` };
    }
    newRows.push(row.data);
  }

  const keep = formData
    .getAll("keepClosed")
    .map(String)
    .filter((id) => idSchema.safeParse(id).success);

  const { supabase, dealer, user } = await getDealerContext();

  const { error: deleteError } = await supabase
    .from("dealer_opening_hours")
    .delete()
    .eq("dealer_id", dealer.id);

  if (deleteError) return failed("Clear opening hours", deleteError);

  if (parsed.days.length > 0) {
    const { error } = await supabase.from("dealer_opening_hours").insert(
      parsed.days.map(({ day, start, end }) => ({
        dealer_id: dealer.id,
        day_of_week: day,
        opens_at: start,
        closes_at: end,
      })),
    );

    if (error) return failed("Save opening hours", error);
  }

  let removeQuery = supabase
    .from("dealer_closed_days")
    .delete()
    .eq("dealer_id", dealer.id)
    .gte("ends_on", stockholmToday());
  if (keep.length) removeQuery = removeQuery.not("id", "in", `(${keep.join(",")})`);

  const { error: removeError } = await removeQuery;
  if (removeError) return failed("Remove closed days", removeError);

  if (newRows.length) {
    const { error } = await supabase.from("dealer_closed_days").insert(
      newRows.map((row) => ({
        dealer_id: dealer.id,
        starts_on: row.fromDate,
        ends_on: row.toDate,
        reason: row.reason || null,
        created_by: user.id,
      })),
    );

    if (error) return failed("Add closed days", error);
  }

  const { data: motorcycles, error: listError } = await supabase
    .from("dealer_motorcycles")
    .select("id")
    .eq("dealer_id", dealer.id);

  if (listError) return failed("List motorcycles", listError);

  try {
    for (const motorcycle of motorcycles ?? []) {
      await syncSlots(supabase, motorcycle.id);
    }
  } catch (syncError) {
    return failed("Sync slots after opening hours", syncError);
  }

  revalidatePath("/dealer/dashboard", "layout");
  return {
    success:
      parsed.days.length === 0
        ? "Saved. The showroom has no opening hours now, so customers cannot book."
        : "Saved. Existing bookings are kept.",
  };
};
