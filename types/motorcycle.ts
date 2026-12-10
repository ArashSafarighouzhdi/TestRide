export type LicenceCategory = "A1" | "A2" | "A";

export type MotorcycleImage = {
  id: string;
  url: string;
  alt: string;
  isPrimary: boolean;
};

export type MotorcycleVariant = {
  id: string;
  name: string;
  powerKw: number;
  licenceCategory: LicenceCategory;
  transmission: "Manual" | "Automatic";
  priceSek: number;
};

export type SafetyEquipment = {
  item: string;
  required: boolean;
};

export type MotorcycleSpecs = {
  engineType: string;
  cylinders: number;
  cooling: string;
  fuelSystem: string;
  transmission: string;
  gearbox: string;
  fuelType: string;
  fuelConsumption: number;
  fuelTankCapacity: number;
  weight: number;
  seatHeight: number;
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  frontBrake: string;
  rearBrake: string;
  abs: boolean;
};

export type Motorcycle = {
  id: string;
  slug: string;
  brand: string;
  model: string;
  displayName: string;
  year: number;
  category: string;

  price: {
    amount: number;
    currency: "SEK";
    priceType: "Starting from";
  };

  engineCapacity: number;
  power: number;
  torque: number;

  specs: MotorcycleSpecs;

  description: string;
  technicalDetails: string[];

  licence: string;

  licenceRequirements: {
    availableCategories: LicenceCategory[];
    minimumAge: number;
    notes: string;
  };

  safetyEquipment: SafetyEquipment[];
  images: MotorcycleImage[];
  variants: MotorcycleVariant[];
  features: string[];

  source: {
    name: string;
    url: string;
    modelYear: number;
    verifiedFields: string[];
  };

  isActive: boolean;
  isFeatured: boolean;
};
