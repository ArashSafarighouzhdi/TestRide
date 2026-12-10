export const LICENCE_ORIGINS = [
  {
    value: "sweden",
    label: "Swedish licence",
    short: "Swedish licence",
    note: "Bring your driving licence.",
  },
  {
    value: "eu",
    label: "EU/EEA licence",
    short: "EU/EEA licence",
    note: "A licence from an EU/EEA country is valid in Sweden. Bring your driving licence.",
  },
  {
    value: "outside_eu",
    label: "Licence from outside the EU/EEA",
    short: "Licence from outside the EU/EEA",
    note: "Bring your driving licence and your passport.",
  },
] as const;

export type LicenceOrigin = (typeof LICENCE_ORIGINS)[number]["value"];

export const licenceOriginLabel = (value?: string | null) =>
  LICENCE_ORIGINS.find((origin) => origin.value === value)?.short ?? null;
