import {
  CONSUMPTION_RECORDS,
  FACILITIES,
  INITIAL_BATCHES,
  MEDICINES,
} from "@/data/seed";

const VALID_FACILITY_IDS = new Set(FACILITIES.map((f) => f.id));
const VALID_MEDICINE_IDS = new Set(MEDICINES.map((m) => m.id));

/**
 * Validates that a facility ID belongs to the known facility registry.
 */
export function isValidFacilityId(id: string): boolean {
  return typeof id === "string" && VALID_FACILITY_IDS.has(id);
}

/**
 * Validates that a medicine ID belongs to the known medicine registry.
 */
export function isValidMedicineId(id: string): boolean {
  return typeof id === "string" && VALID_MEDICINE_IDS.has(id);
}

/**
 * Clamps a numeric input to an inclusive integer range.
 */
export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

/**
 * Generates a collision-resistant ID without relying on Math.random().
 */
export function createSecureId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}`;
}

export { CONSUMPTION_RECORDS, INITIAL_BATCHES };
