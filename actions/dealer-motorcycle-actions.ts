"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { idSchema, priceSchema, settingsSchema } from "@/actions/schemas";

import { getDealerContext } from "@/lib/dealer/context";
import { getReadiness, missingText } from "@/lib/dealer/readiness";
import { getOpeningHours, outsideOpeningHours, parseWeek } from "@/lib/dealer/hours";
import { syncSlots } from "@/lib/dealer/schedule";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type FormState = { error?: string; success?: string } | null;

const failed = (action: string, error: unknown): FormState => {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : String(error);

  console.error(`${action} failed:`, message);
  return { error: "Something went wrong. Please try again." };
};

const refresh = (dealerMotorcycleId?: string) => {
  revalidatePath("/dealer/dashboard", "layout");
  if (dealerMotorcycleId) {
    revalidatePath(`/dealer/dashboard/motorcycles/${dealerMotorcycleId}`);
  }
};

const ownedDealerMotorcycle = async (dealerMotorcycleId: unknown) => {
  const parsed = idSchema.safeParse(dealerMotorcycleId);
  const context = await getDealerContext();

  if (!parsed.success) return null;

  const { data } = await context.supabase
    .from("dealer_motorcycles")
    .select("id, test_ride_duration_minutes")
    .eq("id", parsed.data)
    .eq("dealer_id", context.dealer.id)
    .maybeSingle();

  return data ? { ...context, dealerMotorcycle: data } : null;
};

export const AddDealerMotorcycle = async (
  _previous: FormState,
  formData: FormData,
): Promise<FormState> => {
  const parsed = settingsSchema
    .extend({ motorcycleId: idSchema })
    .safeParse({
      motorcycleId: formData.get("motorcycleId"),
      price: formData.get("price") ?? "",
      duration: formData.get("duration") ?? 30,
      notice: formData.get("notice") ?? 2,
    });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const defaultHours = formData.get("defaultHours") === "on";
  const { supabase, dealer } = await getDealerContext();

  const { data, error } = await supabase
    .from("dealer_motorcycles")
    .insert({
      dealer_id: dealer.id,
      motorcycle_id: parsed.data.motorcycleId,
      price_sek: parsed.data.price,
      test_ride_duration_minutes: parsed.data.duration,
      minimum_booking_notice_hours: parsed.data.notice,
      is_available_for_test_rides: false,
    })
    .select("id")
    .single();

  if (error?.code === "23505") {
    return { error: "This motorcycle is already in your list." };
  }

  if (error || !data) {
    return failed("Add dealer motorcycle", error);
  }

  let openingHours;
  try {
    openingHours = await getOpeningHours(supabase, dealer.id);
  } catch (hoursError) {
    return failed("Load opening hours", hoursError);
  }

  const openDays = Object.entries(openingHours).filter(
    (entry): entry is [string, { start: string; end: string }] => Boolean(entry[1]),
  );

  if (defaultHours && openDays.length > 0) {
    const { error: rulesError } = await supabase.from("availability_rules").insert(
      openDays.map(([day, hours]) => ({
        dealer_motorcycle_id: data.id,
        day_of_week: Number(day),
        start_time: hours.start,
        end_time: hours.end,
        slot_duration_minutes: parsed.data.duration,
      })),
    );

    if (rulesError) return failed("Add test ride times", rulesError);

    try {
      await syncSlots(supabase, data.id);
    } catch (syncError) {
      return failed("Sync slots for new motorcycle", syncError);
    }
  }

  refresh();
  redirect(`/dealer/dashboard/motorcycles/${data.id}?added=1`);
};

export const SetAvailability = async (
  _previous: FormState,
  formData: FormData,
): Promise<FormState> => {
  const owned = await ownedDealerMotorcycle(formData.get("dealerMotorcycleId"));
  if (!owned) return { error: "Motorcycle not found." };

  const available = formData.get("available") === "true";

  if (available) {
    const readiness = (await getReadiness(owned.supabase, [owned.dealerMotorcycle.id])).get(
      owned.dealerMotorcycle.id,
    );

    if (!readiness?.ready) {
      return {
        error: `Bookings can be turned on when ${readiness ? missingText(readiness) : "everything is set"}.`,
      };
    }
  }

  const { error } = await owned.supabase
    .from("dealer_motorcycles")
    .update({ is_available_for_test_rides: available })
    .eq("id", owned.dealerMotorcycle.id);

  if (error) return failed("Set availability", error);

  refresh(owned.dealerMotorcycle.id);
  return {
    success: available
      ? "Customers can now book this motorcycle."
      : "Bookings are turned off. Existing bookings are kept.",
  };
};

export const SaveTestRideSetup = async (
  _previous: FormState,
  formData: FormData,
): Promise<FormState> => {
  const owned = await ownedDealerMotorcycle(formData.get("dealerMotorcycleId"));
  if (!owned) return { error: "Motorcycle not found." };

  const settings = settingsSchema.safeParse({
    price: formData.get("price") ?? "",
    duration: formData.get("duration"),
    notice: formData.get("notice"),
  });
  if (!settings.success) return { error: settings.error.issues[0].message };

  const week = parseWeek(formData);
  if ("error" in week) return { error: week.error };

  const { supabase, dealer, dealerMotorcycle } = owned;

  let openingHours;
  try {
    openingHours = await getOpeningHours(supabase, dealer.id);
  } catch (hoursError) {
    return failed("Load opening hours", hoursError);
  }

  const outside = outsideOpeningHours(week.days, openingHours);
  if (outside) {
    const limit = openingHours[outside.day];
    const dayName = DAY_NAMES[outside.day];
    return {
      error: limit
        ? `${dayName}: test rides must be between ${limit.start} and ${limit.end} (opening hours).`
        : `${dayName}: the showroom is closed. Change the opening hours in Profile.`,
    };
  }

  const unitSchema = z.object({
    id: idSchema,
    status: z.enum(["available", "maintenance", "inactive"]),
    registration: z.string().trim().max(20),
    notes: z.string().trim().max(500),
  });
  const units = [];
  for (const unitId of formData.getAll("unitId")) {
    const unit = unitSchema.safeParse({
      id: unitId,
      status: formData.get(`status_${unitId}`),
      registration: formData.get(`registration_${unitId}`) ?? "",
      notes: formData.get(`notes_${unitId}`) ?? "",
    });
    if (!unit.success) return { error: "Check the bikes and try again." };
    units.push(unit.data);
  }

  const newRegistrations = formData.getAll("newRegistration").map((value) => String(value).trim());
  if (newRegistrations.some((value) => value.length > 20)) {
    return { error: "A registration number is at most 20 characters." };
  }

  const { error: settingsError } = await supabase
    .from("dealer_motorcycles")
    .update({
      price_sek: settings.data.price,
      test_ride_duration_minutes: settings.data.duration,
      minimum_booking_notice_hours: settings.data.notice,
    })
    .eq("id", dealerMotorcycle.id);

  if (settingsError) return failed("Save test ride settings", settingsError);

  const { error: offError } = await supabase
    .from("availability_rules")
    .update({ is_active: false })
    .eq("dealer_motorcycle_id", dealerMotorcycle.id)
    .eq("is_active", true);

  if (offError) return failed("Replace test ride times", offError);

  if (week.days.length > 0) {
    const { error } = await supabase.from("availability_rules").insert(
      week.days.map(({ day, start, end }) => ({
        dealer_motorcycle_id: dealerMotorcycle.id,
        day_of_week: day,
        start_time: start,
        end_time: end,
        slot_duration_minutes: settings.data.duration,
      })),
    );

    if (error) return failed("Save test ride times", error);
  }

  for (const unit of units) {
    const { error } = await supabase
      .from("motorcycle_inventory_units")
      .update({
        status: unit.status,
        registration_number: unit.registration || null,
        notes: unit.notes || null,
      })
      .eq("id", unit.id)
      .eq("dealer_motorcycle_id", dealerMotorcycle.id);

    if (error) return failed("Update bike", error);
  }

  if (newRegistrations.length > 0) {
    const { data: labels, error: labelsError } = await supabase
      .from("motorcycle_inventory_units")
      .select("unit_label")
      .eq("dealer_motorcycle_id", dealerMotorcycle.id);

    if (labelsError) return failed("Read bikes", labelsError);

    const taken = new Set((labels ?? []).map((row) => row.unit_label));
    const rows = [];
    let number = taken.size + 1;

    for (const registration of newRegistrations) {
      while (taken.has(`Unit ${number}`)) number += 1;
      taken.add(`Unit ${number}`);
      rows.push({
        dealer_motorcycle_id: dealerMotorcycle.id,
        unit_label: `Unit ${number}`,
        registration_number: registration || null,
      });
    }

    const { error } = await supabase.from("motorcycle_inventory_units").insert(rows);
    if (error) return failed("Add bikes", error);
  }

  try {
    const result = await syncSlots(supabase, dealerMotorcycle.id);
    refresh(dealerMotorcycle.id);
    return {
      success:
        week.days.length === 0
          ? "Saved. There are no test ride times now, so customers cannot book."
          : `Saved. ${result.open} test ride times in the next 90 days.`,
    };
  } catch (syncError) {
    return failed("Sync slots after setup", syncError);
  }
};

export const SaveVariants = async (
  _previous: FormState,
  formData: FormData,
): Promise<FormState> => {
  const owned = await ownedDealerMotorcycle(formData.get("dealerMotorcycleId"));
  if (!owned) return { error: "Motorcycle not found." };

  const variantIds = formData.getAll("variantId").map(String);
  const rows = [];

  for (const variantId of variantIds) {
    if (!idSchema.safeParse(variantId).success) continue;

    const parsedPrice = priceSchema.safeParse(
      String(formData.get(`price_${variantId}`) ?? ""),
    );

    if (!parsedPrice.success) {
      return { error: parsedPrice.error.issues[0].message };
    }

    rows.push({
      dealer_motorcycle_id: owned.dealerMotorcycle.id,
      variant_id: variantId,
      is_available: formData.get(`available_${variantId}`) === "on",
      dealer_price_sek: parsedPrice.data,
    });
  }

  const { error: configError } = await owned.supabase
    .from("dealer_motorcycles")
    .update({
      allow_customer_configuration: formData.get("allowConfiguration") === "on",
    })
    .eq("id", owned.dealerMotorcycle.id);

  if (configError) return failed("Save configuration setting", configError);

  if (rows.length > 0) {
    const { error } = await owned.supabase
      .from("dealer_motorcycle_variants")
      .upsert(rows, { onConflict: "dealer_motorcycle_id,variant_id" });

    if (error) return failed("Save variants", error);
  }

  refresh(owned.dealerMotorcycle.id);
  return { success: "Technical options saved." };
};
