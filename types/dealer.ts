export type OpeningHours = {
  day: string;
  open: string | null;
  close: string | null;
  closed: boolean;
};

export type Dealer = {
  id: string;
  name: string;
  description: string;

  contact: {
    email: string;
    phone: string;
    website?: string;
  };

  address: {
    street: string;
    postcode: string;
    city: string;
    country: string;
    latitude?: number;
    longitude?: number;
  };

  openingHours: OpeningHours[];

  motorcycleIds: string[];

  settings: {
    allowTechnicalConfiguration: boolean;
    allowAutomaticConfirmation: boolean;
    defaultTestRideDuration: number;
    minimumBookingNoticeHours: number;
  };

  safetyEquipmentAvailable: string[];

  image?: string;
  logo?: string;
  photos?: string[];
  isActive: boolean;
};
