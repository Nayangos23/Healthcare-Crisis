import {
  ConsumptionRecord,
  Facility,
  InventoryBatch,
  Medicine,
  SupplierProfile,
} from "@/types/supply-chain";

export const FACILITIES: Facility[] = [
  {
    id: "fac-a",
    name: "Facility A — Metro General Hospital",
    shortCode: "Facility A",
    type: "Hospital",
    location: { lat: 28.6139, lng: 77.209, region: "Central District" },
    coldChainSupported: true,
  },
  {
    id: "fac-b",
    name: "Facility B — Northside Regional Clinic",
    shortCode: "Facility B",
    type: "Clinic",
    location: { lat: 28.6692, lng: 77.2215, region: "North District" },
    coldChainSupported: true,
  },
  {
    id: "fac-c",
    name: "Facility C — Eastview Community Health",
    shortCode: "Facility C",
    type: "Community Health Center",
    location: { lat: 28.6289, lng: 77.285, region: "East District" },
    coldChainSupported: true,
  },
];

export const MEDICINES: Medicine[] = [
  {
    id: "med-x",
    name: "Medicine X (Amoxicillin 500mg)",
    category: "Antibiotic",
    unit: "units",
    minSafetyDays: 7,
    storageRequirement: "Ambient",
    unitCost: 12,
  },
  {
    id: "med-y",
    name: "Medicine Y (Insulin Glargine)",
    category: "Cold-Chain",
    unit: "units",
    minSafetyDays: 10,
    storageRequirement: "Cold-Chain",
    unitCost: 45,
  },
  {
    id: "med-z",
    name: "Medicine Z (Epinephrine Auto-Injector)",
    category: "Emergency",
    unit: "units",
    minSafetyDays: 7,
    storageRequirement: "Ambient",
    unitCost: 85,
  },
];

/**
 * Seeded to match the realistic example in README.md:
 * - Medicine X: Facility A = 5 units (runs out in ~4 days), Facility B = 100 units (part expiring soon), Facility C = 20 units
 * - Medicine Y: Facility A = 80 units, Facility B = 10 units, Facility C = 15 units
 * - Medicine Z: Facility A = 20 units, Facility B = 15 units, Facility C = 120 units
 */
export const INITIAL_BATCHES: InventoryBatch[] = [
  // Medicine X
  {
    id: "batch-ax-1",
    facilityId: "fac-a",
    medicineId: "med-x",
    batchNumber: "AMX-2401",
    quantity: 5,
    expiryDaysFromStart: 45,
    receivedDaysAgo: 20,
  },
  {
    id: "batch-bx-1",
    facilityId: "fac-b",
    medicineId: "med-x",
    batchNumber: "AMX-2388",
    quantity: 60,
    expiryDaysFromStart: 12,
    receivedDaysAgo: 80,
  },
  {
    id: "batch-bx-2",
    facilityId: "fac-b",
    medicineId: "med-x",
    batchNumber: "AMX-2410",
    quantity: 40,
    expiryDaysFromStart: 90,
    receivedDaysAgo: 10,
  },
  {
    id: "batch-cx-1",
    facilityId: "fac-c",
    medicineId: "med-x",
    batchNumber: "AMX-2405",
    quantity: 20,
    expiryDaysFromStart: 60,
    receivedDaysAgo: 15,
  },

  // Medicine Y
  {
    id: "batch-ay-1",
    facilityId: "fac-a",
    medicineId: "med-y",
    batchNumber: "INS-1102",
    quantity: 50,
    expiryDaysFromStart: 18,
    receivedDaysAgo: 45,
  },
  {
    id: "batch-ay-2",
    facilityId: "fac-a",
    medicineId: "med-y",
    batchNumber: "INS-1120",
    quantity: 30,
    expiryDaysFromStart: 75,
    receivedDaysAgo: 10,
  },
  {
    id: "batch-by-1",
    facilityId: "fac-b",
    medicineId: "med-y",
    batchNumber: "INS-1114",
    quantity: 10,
    expiryDaysFromStart: 50,
    receivedDaysAgo: 12,
  },
  {
    id: "batch-cy-1",
    facilityId: "fac-c",
    medicineId: "med-y",
    batchNumber: "INS-1118",
    quantity: 15,
    expiryDaysFromStart: 40,
    receivedDaysAgo: 18,
  },

  // Medicine Z
  {
    id: "batch-az-1",
    facilityId: "fac-a",
    medicineId: "med-z",
    batchNumber: "EPI-901",
    quantity: 20,
    expiryDaysFromStart: 55,
    receivedDaysAgo: 14,
  },
  {
    id: "batch-bz-1",
    facilityId: "fac-b",
    medicineId: "med-z",
    batchNumber: "EPI-904",
    quantity: 15,
    expiryDaysFromStart: 35,
    receivedDaysAgo: 25,
  },
  {
    id: "batch-cz-1",
    facilityId: "fac-c",
    medicineId: "med-z",
    batchNumber: "EPI-889",
    quantity: 70,
    expiryDaysFromStart: 15,
    receivedDaysAgo: 60,
  },
  {
    id: "batch-cz-2",
    facilityId: "fac-c",
    medicineId: "med-z",
    batchNumber: "EPI-912",
    quantity: 50,
    expiryDaysFromStart: 110,
    receivedDaysAgo: 5,
  },
];

export const CONSUMPTION_RECORDS: ConsumptionRecord[] = [
  // Medicine X: Facility A ~1.25/day (5 units => 4 days), Facility B ~2/day, Facility C ~1.5/day
  {
    facilityId: "fac-a",
    medicineId: "med-x",
    dailyHistory: [1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 2, 2],
    avgDailyUsage: 1.25,
    trendFactor: "rising",
  },
  {
    facilityId: "fac-b",
    medicineId: "med-x",
    dailyHistory: [2, 2, 1, 2, 2, 2, 3, 2, 2, 2, 1, 2, 2, 2],
    avgDailyUsage: 2.0,
    trendFactor: "stable",
  },
  {
    facilityId: "fac-c",
    medicineId: "med-x",
    dailyHistory: [1, 2, 1, 1, 2, 1, 2, 1, 2, 1, 2, 2, 1, 2],
    avgDailyUsage: 1.5,
    trendFactor: "stable",
  },

  // Medicine Y
  {
    facilityId: "fac-a",
    medicineId: "med-y",
    dailyHistory: [2, 2, 1, 2, 2, 2, 2, 1, 2, 2, 2, 2, 1, 2],
    avgDailyUsage: 1.8,
    trendFactor: "stable",
  },
  {
    facilityId: "fac-b",
    medicineId: "med-y",
    dailyHistory: [2, 2, 3, 2, 2, 3, 2, 3, 2, 3, 3, 2, 3, 3],
    avgDailyUsage: 2.5,
    trendFactor: "rising",
  },
  {
    facilityId: "fac-c",
    medicineId: "med-y",
    dailyHistory: [1, 2, 1, 2, 2, 1, 2, 2, 2, 1, 2, 2, 2, 2],
    avgDailyUsage: 1.7,
    trendFactor: "stable",
  },

  // Medicine Z
  {
    facilityId: "fac-a",
    medicineId: "med-z",
    dailyHistory: [1, 1, 2, 1, 1, 2, 1, 2, 1, 2, 1, 2, 2, 2],
    avgDailyUsage: 1.5,
    trendFactor: "stable",
  },
  {
    facilityId: "fac-b",
    medicineId: "med-z",
    dailyHistory: [2, 3, 2, 3, 3, 2, 3, 3, 3, 4, 3, 3, 4, 3],
    avgDailyUsage: 3.0,
    trendFactor: "spike",
  },
  {
    facilityId: "fac-c",
    medicineId: "med-z",
    dailyHistory: [1, 1, 2, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1],
    avgDailyUsage: 1.3,
    trendFactor: "stable",
  },
];

export const SUPPLIERS: SupplierProfile[] = [
  {
    medicineId: "med-x",
    supplierName: "Apex Pharma Distributors",
    leadTimeDays: 8,
    minOrderQty: 50,
    reliabilityScore: 0.94,
  },
  {
    medicineId: "med-y",
    supplierName: "BioCold Logistics",
    leadTimeDays: 10,
    minOrderQty: 30,
    reliabilityScore: 0.97,
  },
  {
    medicineId: "med-z",
    supplierName: "MedLine Emergency Supply",
    leadTimeDays: 6,
    minOrderQty: 25,
    reliabilityScore: 0.92,
  },
];
