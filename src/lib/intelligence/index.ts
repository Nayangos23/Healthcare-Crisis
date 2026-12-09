export {
  computeStockoutForecasts,
  computeExpiryRisks,
  getProjectedDailyUsage,
} from "./forecast";
export {
  generateTransferProposals,
  calculateDistanceKm,
  findNearestAvailableStock,
} from "./redistribution";
export type { NearestStockMatch } from "./redistribution";
export { generateProcurementRecommendations } from "./procurement";
export { buildDecisionExplanation } from "./explainability";
export type { DecisionExplanation } from "./explainability";
