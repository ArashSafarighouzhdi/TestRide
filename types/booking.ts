import type { LicenceCategory } from "./motorcycle";

export type BookingStatus =
  | "Pending Dealer Confirmation"
  | "Confirmed"
  | "Rejected"
  | "Cancelled"
  | "Completed";

export type BookingReason =
  | "Considering purchase"
  | "Comparing models"
  | "Trying before deciding"
  | "Upgrading motorcycle"
  | "Other";

export type PurchaseTimeframe =
  | "As soon as possible"
  | "Within 0–3 months"
  | "Within 4–6 months"
  | "Within 7–12 months"
  | "Just looking";

export type SpecialRequest = {
  languageAssistance: boolean;
  equipmentRequest: boolean;
  schedulingRequest: boolean;
  otherRequest: boolean;
  comments?: string;
};

export type Booking = {
  id: string;
  reference: string;

  customerId: string;
  dealerId: string;
  motorcycleId: string;
  variantId?: string;
  availabilityId: string;
  timeSlotId: string;

  bookingDate: string;
  testRideDate: string;
  startTime: string;
  endTime: string;
  duration: number;

  licence: {
    country: string;
    categories: LicenceCategory[];
    licenceNumber?: string;
    expiryDate?: string;
    verificationStatus: string;
  };

  safetyEquipment: {
    item: string;
    hasOwn: boolean;
    requestedFromDealer: boolean;
  }[];

  reason: BookingReason;
  otherReason?: string;

  purchasePlans: {
    timeframe: PurchaseTimeframe;
    purchaseInterest: "Yes" | "Maybe" | "No";
    interestedInTradeIn: boolean;
    wantsPriceOffer: boolean;
  };

  specialRequests: SpecialRequest;

  bankId: {
    verificationStatus: "Not Started" | "Pending" | "Verified" | "Failed";
    verifiedAt?: string;
    transactionId?: string;
  };

  status: BookingStatus;

  dealerResponse?: {
    message?: string;
    respondedAt?: string;
  };

  checkIn?: {
    checkedIn: boolean;
    dateTime?: string;
  };

  completedAt?: string;
  cancelledAt?: string;

  createdAt: string;
  updatedAt: string;
};

export type BookingAnswers = {
  licenceConfirmed?: boolean;
  licenceCategories?: string;
  licenceOrigin?: "sweden" | "eu" | "outside_eu";
  gear?: string;
  experience?: string;
  ownsMotorcycle?: boolean;
  purchaseIntention?: string;
  hasSpecialRequest?: boolean;
  specialRequest?: string;
};

export type BookingSelection = {
  summary: string;
  slotId?: string;
  answers?: BookingAnswers;
};

export type BookingSlot = {
  id: string;
  starts_at: string;
  ends_at: string;
};

export type BookingStepProps = {
  onContinue: (selection: BookingSelection) => void;
};

export type BookingRequestInput = {
  dealerMotorcycleId: string;
  availabilitySlotId: string;
  variantId?: string;
  answers: BookingAnswers;
};

export type FinalizeBookingResult = {
  bookingId: string;
  bookingReference: string;
  status: BookingStatus;
};
