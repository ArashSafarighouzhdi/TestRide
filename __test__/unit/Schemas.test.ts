import {
  EMAIL_PATTERN,
  bookingRequestSchema,
  contactDetailsSchema,
  customerSignUpSchema,
  dateSchema,
  dealerSignUpSchema,
  decisionSchema,
  logInSchema,
  optionalRatingSchema,
  priceSchema,
  ratingSchema,
  settingsSchema,
  statusChangeSchema,
  timeSchema,
} from "@/actions/schemas";

const ID = "10000000-0000-4000-8000-000000000001";

describe("logInSchema", () => {
  test("accepts an email and a password", () => {
    expect(logInSchema.safeParse({ email: "anna@test.se", password: "x" }).success).toBe(true);
  });

  test("refuses a wrong email", () => {
    const result = logInSchema.safeParse({ email: "anna", password: "x" });

    expect(result.error?.issues[0].message).toBe("Please enter a valid email address.");
  });

  test("refuses an empty password", () => {
    const result = logInSchema.safeParse({ email: "anna@test.se", password: "" });

    expect(result.error?.issues[0].message).toBe("Password is required.");
  });
});

describe("customerSignUpSchema", () => {
  const customer = {
    firstName: "Anna",
    lastName: "Berg",
    email: "anna@test.se",
    password: "secret123",
    confirmPassword: "secret123",
  };

  test("accepts a correct sign up", () => {
    expect(customerSignUpSchema.safeParse(customer).success).toBe(true);
  });

  test("refuses passwords that do not match", () => {
    const result = customerSignUpSchema.safeParse({ ...customer, confirmPassword: "other123" });

    expect(result.error?.issues[0].message).toBe("Passwords do not match.");
  });

  test("refuses a short password", () => {
    const result = customerSignUpSchema.safeParse({ ...customer, password: "short", confirmPassword: "short" });

    expect(result.error?.issues[0].message).toBe("Password must be at least 8 characters.");
  });
});

describe("dealerSignUpSchema", () => {
  const dealer = {
    dealerName: "TESTDEALER",
    firstName: "Leila",
    lastName: "Azari",
    email: "dealer@test.se",
    phone: "0701234567",
    street: "Storgatan 1",
    postcode: "11122",
    city: "Stockholm",
    country: "Sweden",
    password: "secret123",
    confirmPassword: "secret123",
  };

  test("accepts a correct dealer", () => {
    expect(dealerSignUpSchema.safeParse(dealer).success).toBe(true);
  });

  test("needs a dealership name", () => {
    const result = dealerSignUpSchema.safeParse({ ...dealer, dealerName: "" });

    expect(result.error?.issues[0].message).toBe("Dealer name is required.");
  });

  test("website is optional", () => {
    expect(dealerSignUpSchema.safeParse({ ...dealer, website: undefined }).success).toBe(true);
  });
});

describe("EMAIL_PATTERN", () => {
  test.each(["anna@test.se", "a.b@c.co"])("accepts %s", (email) => {
    expect(EMAIL_PATTERN.test(email)).toBe(true);
  });

  test.each(["anna", "anna@", "anna@test", "an na@test.se"])("refuses %s", (email) => {
    expect(EMAIL_PATTERN.test(email)).toBe(false);
  });
});

describe("bookingRequestSchema", () => {
  const request = {
    dealerMotorcycleId: ID,
    availabilitySlotId: ID,
    answers: { licenceConfirmed: true, licenceOrigin: "eu" },
  };

  test("accepts a booking with a confirmed licence", () => {
    const result = bookingRequestSchema.safeParse(request);

    expect(result.success).toBe(true);
    expect(result.data?.answers.hasSpecialRequest).toBe(false);
  });

  test("accepts a chosen version", () => {
    const result = bookingRequestSchema.safeParse({ ...request, variantId: ID });

    expect(result.success).toBe(true);
    expect(result.data?.variantId).toBe(ID);
  });

  test("refuses a version that is not an id", () => {
    expect(bookingRequestSchema.safeParse({ ...request, variantId: "A2" }).success).toBe(false);
  });

  test("refuses a booking without a confirmed licence", () => {
    const result = bookingRequestSchema.safeParse({ ...request, answers: { licenceConfirmed: false } });

    expect(result.success).toBe(false);
  });

  test("refuses an unknown licence origin", () => {
    const result = bookingRequestSchema.safeParse({
      ...request,
      answers: { licenceConfirmed: true, licenceOrigin: "mars" },
    });

    expect(result.success).toBe(false);
  });

  test("refuses a special request longer than 1000 characters", () => {
    const result = bookingRequestSchema.safeParse({
      ...request,
      answers: { licenceConfirmed: true, hasSpecialRequest: true, specialRequest: "x".repeat(1001) },
    });

    expect(result.success).toBe(false);
  });

  test("refuses a slot id that is not an id", () => {
    expect(bookingRequestSchema.safeParse({ ...request, availabilitySlotId: "slot-1" }).success).toBe(false);
  });
});

describe("decisionSchema and statusChangeSchema", () => {
  test("accepts approve and reject", () => {
    expect(decisionSchema.safeParse({ bookingId: ID, decision: "approve", message: "" }).success).toBe(true);
    expect(decisionSchema.safeParse({ bookingId: ID, decision: "reject", message: "Sorry" }).success).toBe(true);
  });

  test("refuses another decision", () => {
    expect(decisionSchema.safeParse({ bookingId: ID, decision: "maybe", message: "" }).success).toBe(false);
  });

  test("accepts check in, complete and cancel", () => {
    for (const change of ["check_in", "complete", "cancel"]) {
      expect(statusChangeSchema.safeParse({ bookingId: ID, change, reason: "" }).success).toBe(true);
    }
  });

  test("refuses a reason longer than 500 characters", () => {
    const result = statusChangeSchema.safeParse({ bookingId: ID, change: "cancel", reason: "x".repeat(501) });

    expect(result.error?.issues[0].message).toBe("The reason can be at most 500 characters.");
  });
});

describe("ratings", () => {
  test("a rating is a whole number from 1 to 5", () => {
    expect(ratingSchema.safeParse("4").data).toBe(4);
    expect(ratingSchema.safeParse("0").success).toBe(false);
    expect(ratingSchema.safeParse("6").success).toBe(false);
  });

  test("an optional rating can be empty", () => {
    expect(optionalRatingSchema.safeParse("").data).toBeNull();
    expect(optionalRatingSchema.safeParse("3").data).toBe(3);
    expect(optionalRatingSchema.safeParse("9").success).toBe(false);
  });
});

describe("time, date and price", () => {
  test("a time looks like 09:00", () => {
    expect(timeSchema.safeParse("09:00").success).toBe(true);
    expect(timeSchema.safeParse("9:00").success).toBe(false);
  });

  test("a date looks like 2026-12-24", () => {
    expect(dateSchema.safeParse("2026-12-24").success).toBe(true);
    expect(dateSchema.safeParse("24/12/2026").success).toBe(false);
  });

  test("an empty price means no price", () => {
    expect(priceSchema.safeParse("").data).toBeNull();
    expect(priceSchema.safeParse(" 109900 ").data).toBe(109900);
  });

  test("a price cannot be negative", () => {
    expect(priceSchema.safeParse("-1").error?.issues[0].message).toBe("The price cannot be negative.");
  });
});

describe("settingsSchema", () => {
  test("accepts normal test ride settings", () => {
    expect(settingsSchema.safeParse({ price: "", duration: "30", notice: "2" }).data).toEqual({
      price: null,
      duration: 30,
      notice: 2,
    });
  });

  test("a test ride is at least 5 minutes", () => {
    const result = settingsSchema.safeParse({ price: "", duration: "4", notice: "2" });

    expect(result.error?.issues[0].message).toBe("A test ride is at least 5 minutes.");
  });

  test("the booking notice is at most 720 hours", () => {
    const result = settingsSchema.safeParse({ price: "", duration: "30", notice: "721" });

    expect(result.error?.issues[0].message).toBe("The booking notice is at most 720 hours.");
  });
});

describe("contactDetailsSchema", () => {
  const empty = { phone: "", street: "", postcode: "", city: "", country: "" };

  test("every field may be empty", () => {
    expect(contactDetailsSchema.safeParse(empty).success).toBe(true);
  });

  test("accepts a Swedish phone number", () => {
    expect(contactDetailsSchema.safeParse({ ...empty, phone: "+46 70 123 45 67" }).success).toBe(true);
  });

  test("refuses a phone number with letters", () => {
    const result = contactDetailsSchema.safeParse({ ...empty, phone: "call me" });

    expect(result.error?.issues[0].message).toBe("Enter a phone number like +46 70 123 45 67.");
  });

  test("refuses a postcode that is too long", () => {
    expect(contactDetailsSchema.safeParse({ ...empty, postcode: "1234567890123" }).success).toBe(false);
  });
});
