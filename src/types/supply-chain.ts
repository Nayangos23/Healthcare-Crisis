export type StorageRequirement = "Ambient" | "Cold-Chain";

export type FacilityType = "Hospital" | "Clinic" | "Community Health Center";

export interface Facility {
  id: string;
  name: string;
  shortCode: string;
  type: FacilityType;
  location: {
    lat: number;
    lng: number;
    region: string;
  };
  coldChainSupported: boolean;
}

export interface Medicine {
  id: string;
  name: string;
  category: "Antibiotic" | "Analgesic" | "Cold-Chain" | "Emergency" | "Chronic";
  unit: string;
  minSafetyDays: number;
  storageRequirement: StorageRequirement;
  unitCost: number;
}

export interface InventoryBatch {
  id: string;
  facilityId: string;
  medicineId: string;
  batchNumber: string;
  quantity: number;
  /** Days remaining until expiry from simulation day 0 */
  expiryDaysFromStart: number;
  receivedDaysAgo: number;
}

export interface ConsumptionRecord {
  facilityId: string;
  medicineId: string;
  /** Daily units consumed over the last 14 days (oldest to newest) */
  dailyHistory: number[];
  avgDailyUsage: number;
  trendFactor: "stable" | "rising" | "spike";
}

export interface SupplierProfile {
  medicineId: string;
  supplierName: string;
  leadTimeDays: number;
  minOrderQty: number;
  reliabilityScore: number;
}

export type ProposalStatus = "Pending" | "Approved" | "Dispatched" | "Rejected";

export interface TransferProposal {
  id: string;
  fromFacilityId: string;
  toFacilityId: string;
  medicineId: string;
  batchId: string;
  quantity: number;
  distanceKm: number;
  transitHours: number;
  coldChainCompatible: boolean;
  reason: string;
  expirySavedUnits: number;
  coverageGainDays: number;
  status: ProposalStatus;
}

export interface ProcurementRecommendation {
  id: string;
  facilityId: string;
  medicineId: string;
  currentStock: number;
  projectedDailyUsage: number;
  daysUntilStockout: number;
  leadTimeDays: number;
  recommendedQty: number;
  urgency: "Critical" | "High" | "Moderate";
  rationale: string;
  bridgeTransferNeeded: boolean;
  status: "Pending" | "Ordered" | "Dismissed";
}

export interface StockoutForecast {
  facilityId: string;
  medicineId: string;
  totalStock: number;
  projectedDailyUsage: number;
  daysUntilStockout: number;
  severity: "Critical" | "Warning" | "Healthy";
  explanation: string;
}

export interface ExpiryRiskItem {
  batchId: string;
  facilityId: string;
  medicineId: string;
  batchNumber: string;
  quantity: number;
  daysToExpiry: number;
  projectedLocalUsageBeforeExpiry: number;
  atRiskWasteUnits: number;
  riskLevel: "Critical" | "Warning" | "Low";
  recommendedAction: string;
}
