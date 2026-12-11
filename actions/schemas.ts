import { z } from "zod";

export const logInSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const customerSignUpSchema = z
  .object({
    firstName: z.string().min(2, "First name must be at least 2 characters."),
    lastName: z.string().min(2, "Last name must be at least 2 characters."),
    email: z.string().email("Please enter a valid email address."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const dealerSignUpSchema = z
  .object({
    dealerName: z.string().min(2, "Dealer name is required."),
    firstName: z.string().min(2, "First name must be at least 2 characters."),
    lastName: z.string().min(2, "Last name must be at least 2 characters."),
    email: z.string().email("Please enter a valid email address."),
    phone: z.string().min(5, "Please enter a valid phone number."),
    website: z.string().optional(),
    street: z.string().min(2, "Street address is required."),
    postcode: z.string().min(2, "Postcode is required."),
    city: z.string().min(2, "City is required."),
    country: z.string().min(2, "Country is required."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const optionalText = (max: number) => z.string().trim().max(max).optional();

export const bookingRequestSchema = z.object({
  dealerMotorcycleId: z.guid(),
  availabilitySlotId: z.guid(),
  variantId: z.guid().optional(),
  answers: z.object({
    licenceConfirmed: z.literal(true),
    licenceCategories: optionalText(100),
    licenceOrigin: z.enum(["sweden", "eu", "outside_eu"]).optional(),
    gear: optionalText(100),
    experience: optionalText(100),
    ownsMotorcycle: z.boolean().optional(),
    purchaseIntention: optionalText(100),
    hasSpecialRequest: z.boolean().default(false),
    specialRequest: optionalText(1000),
  }),
});

export type BookingRequest = z.output<typeof bookingRequestSchema>;

export const decisionSchema = z.object({
  bookingId: z.guid(),
  decision: z.enum(["approve", "reject"]),
  message: z
    .string()
    .trim()
    .max(1000, "The message can be at most 1000 characters."),
});

export const statusChangeSchema = z.object({
  bookingId: z.guid(),
  change: z.enum(["check_in", "complete", "cancel"]),
  reason: z.string().trim().max(500, "The reason can be at most 500 characters."),
});

export const ratingSchema = z.coerce.number().int().min(1).max(5);
export const optionalRatingSchema = z
  .string()
  .transform((value) => (value === "" ? null : Number(value)))
  .pipe(z.number().int().min(1).max(5).nullable());

export const idSchema = z.guid();
export const timeSchema = z.string().regex(/^\d{2}:\d{2}$/, "Enter a time like 09:00.");
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date.");
export const priceSchema = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : Number(value)))
  .pipe(z.number().min(0, "The price cannot be negative.").nullable());

export const settingsSchema = z.object({
  price: priceSchema,
  duration: z.coerce
    .number()
    .int()
    .min(5, "A test ride is at least 5 minutes.")
    .max(480, "A test ride is at most 480 minutes."),
  notice: z.coerce
    .number()
    .int()
    .min(0, "The booking notice cannot be negative.")
    .max(720, "The booking notice is at most 720 hours."),
});

const optionalField = (max: number, message: string) =>
  z.string().trim().max(max, message);

export const contactDetailsSchema = z.object({
  phone: optionalField(30, "The phone number is too long.").refine(
    (value) => value === "" || /^\+?[0-9\s()-]{6,25}$/.test(value),
    "Enter a phone number like +46 70 123 45 67.",
  ),
  street: optionalField(100, "The street address is too long."),
  postcode: optionalField(12, "The postcode is too long."),
  city: optionalField(60, "The city name is too long."),
  country: optionalField(60, "The country name is too long."),
});
