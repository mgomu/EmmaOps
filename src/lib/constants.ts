export const STAGES = [
  "recibido",
  "lavando",
  "secando",
  "doblado",
  "listo",
  "finalizado",
] as const;

export type Stage = (typeof STAGES)[number];

export const STAGE_DISPLAY_NAMES: Record<Stage, string> = {
  recibido: "Recibido",
  lavando: "Lavando",
  secando: "Secando",
  doblado: "Doblado y Empacado",
  listo: "Listo para Recoger",
  finalizado: "Finalizado",
};

export const KANBAN_STAGES = STAGES.filter(
  (s) => s !== "finalizado"
) as Stage[];

export const MACHINE_REQUIRED_STAGES: Stage[] = ["lavando", "secando"];

export const SKIPPABLE_STAGES: Stage[] = ["secando"];

export const ALLOWED_TRANSITIONS: Record<Stage, Stage[]> = {
  recibido: ["lavando"],
  lavando: ["secando", "doblado"],
  secando: ["doblado"],
  doblado: ["listo"],
  listo: ["finalizado"],
  finalizado: [],
};

export type BusinessUnit = "walkin" | "b2b" | "subscription";

export const BUSINESS_UNIT_LABELS: Record<BusinessUnit, string> = {
  walkin: "Walk-in",
  b2b: "B2B",
  subscription: "Suscripción",
};

export const BUSINESS_UNIT_COLORS: Record<BusinessUnit, string> = {
  walkin: "#3b6b3f",
  b2b: "#8a8a3b",
  subscription: "#b08a2e",
};

export type PaymentMethod = "efectivo" | "tarjeta" | "transferencia";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
};

export type DeliveryMethod = "pickup" | "delivery";

export type MachineType = "washer" | "dryer";
