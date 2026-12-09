import { describe, expect, it } from "vitest";
import {
  CONSUMPTION_RECORDS,
  FACILITIES,
  INITIAL_BATCHES,
  MEDICINES,
  SUPPLIERS,
} from "@/data/seed";
import {
  clampInt,
  createSecureId,
  isValidFacilityId,
  isValidMedicineId,
} from "@/lib/validation";
import {
  buildDecisionExplanation,
  computeExpiryRisks,
  computeStockoutForecasts,
  findNearestAvailableStock,
  generateProcurementRecommendations,
  generateTransferProposals,
  getProjectedDailyUsage,
} from "../index";

describe("Supply Chain Intelligence Engine (README Scenario & Edge Cases)", () => {
  it("detects Facility A running out of Medicine X in ~4 days", () => {
    const forecasts = computeStockoutForecasts(
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS
    );

    const facAMedX = forecasts.find(
      (f) => f.facilityId === "fac-a" && f.medicineId === "med-x"
    );

    expect(facAMedX).toBeDefined();
    expect(facAMedX!.totalStock).toBe(5);
    expect(facAMedX!.severity).toBe("Critical");
    expect(facAMedX!.daysUntilStockout).toBeLessThanOrEqual(5);
  });

  it("excludes expired batches when computing usable stock", () => {
    const forecasts = computeStockoutForecasts(
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS,
      100
    );

    const facAMedX = forecasts.find(
      (f) => f.facilityId === "fac-a" && f.medicineId === "med-x"
    );
    expect(facAMedX!.totalStock).toBe(0);
    expect(facAMedX!.daysUntilStockout).toBe(0);
  });

  it("identifies Facility B Medicine X expiry risk and proposes transfer to Facility A", () => {
    const forecasts = computeStockoutForecasts(
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS
    );
    const expiryRisks = computeExpiryRisks(
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS
    );

    const facBMedXExpiry = expiryRisks.find(
      (e) => e.facilityId === "fac-b" && e.medicineId === "med-x"
    );
    expect(facBMedXExpiry).toBeDefined();
    expect(facBMedXExpiry!.atRiskWasteUnits).toBeGreaterThan(0);

    const proposals = generateTransferProposals(
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      forecasts,
      expiryRisks,
      CONSUMPTION_RECORDS
    );

    const bToA = proposals.find(
      (p) =>
        p.fromFacilityId === "fac-b" &&
        p.toFacilityId === "fac-a" &&
        p.medicineId === "med-x"
    );
    expect(bToA).toBeDefined();
    expect(bToA!.quantity).toBeGreaterThan(0);
    expect(bToA!.expirySavedUnits).toBeGreaterThan(0);
    expect(bToA!.coldChainCompatible).toBe(true);
  });

  it("blocks cold-chain transfers when a facility lacks cold-chain support", () => {
    const modifiedFacilities = FACILITIES.map((f) =>
      f.id === "fac-b" ? { ...f, coldChainSupported: false } : f
    );
    const forecasts = computeStockoutForecasts(
      modifiedFacilities,
      MEDICINES,
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS
    );
    const expiryRisks = computeExpiryRisks(
      modifiedFacilities,
      MEDICINES,
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS
    );
    const proposals = generateTransferProposals(
      modifiedFacilities,
      MEDICINES,
      INITIAL_BATCHES,
      forecasts,
      expiryRisks,
      CONSUMPTION_RECORDS
    );

    const coldChainToB = proposals.find(
      (p) => p.toFacilityId === "fac-b" && p.medicineId === "med-y"
    );
    expect(coldChainToB).toBeUndefined();
  });

  it("locates nearest available stock for Emergency Patient Triage", () => {
    const matches = findNearestAvailableStock(
      "fac-a",
      "med-x",
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      0
    );

    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every((m) => m.facility.id !== "fac-a")).toBe(true);
    expect(matches[0].distanceKm).toBeLessThanOrEqual(
      matches[matches.length - 1].distanceKm
    );
    expect(
      matches.some((m) => m.facility.id === "fac-b" && m.availableUnits === 100)
    ).toBe(true);
  });

  it("generates procurement recommendations when stockout is faster than lead time", () => {
    const forecasts = computeStockoutForecasts(
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS
    );
    const recs = generateProcurementRecommendations(
      FACILITIES,
      MEDICINES,
      forecasts,
      SUPPLIERS
    );

    const facAMedXRec = recs.find(
      (r) => r.facilityId === "fac-a" && r.medicineId === "med-x"
    );
    expect(facAMedXRec).toBeDefined();
    expect(facAMedXRec!.bridgeTransferNeeded).toBe(true);
    expect(facAMedXRec!.urgency).toBe("Critical");
  });

  it("builds structured AI decision intelligence explanations", () => {
    const forecasts = computeStockoutForecasts(
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS
    );
    const expiryRisks = computeExpiryRisks(
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS
    );
    const proposals = generateTransferProposals(
      FACILITIES,
      MEDICINES,
      INITIAL_BATCHES,
      forecasts,
      expiryRisks,
      CONSUMPTION_RECORDS
    );
    const procurements = generateProcurementRecommendations(
      FACILITIES,
      MEDICINES,
      forecasts,
      SUPPLIERS
    );

    const explanation = buildDecisionExplanation(
      FACILITIES[0],
      MEDICINES[0],
      INITIAL_BATCHES,
      CONSUMPTION_RECORDS[0],
      forecasts.find(
        (f) => f.facilityId === "fac-a" && f.medicineId === "med-x"
      ),
      expiryRisks,
      proposals,
      procurements,
      0
    );

    expect(explanation.severity).toBe("Critical");
    expect(explanation.why.length).toBeGreaterThan(0);
    expect(explanation.affected.length).toBeGreaterThan(0);
    expect(explanation.recommendedActions.length).toBeGreaterThan(0);
  });

  it("handles empty consumption history and validates security helpers", () => {
    expect(
      getProjectedDailyUsage({
        facilityId: "fac-a",
        medicineId: "med-x",
        dailyHistory: [],
        avgDailyUsage: 3.5,
        trendFactor: "stable",
      })
    ).toBe(3.5);

    expect(isValidFacilityId("fac-a")).toBe(true);
    expect(isValidFacilityId("unknown")).toBe(false);
    expect(isValidMedicineId("med-x")).toBe(true);
    expect(isValidMedicineId("<script>")).toBe(false);
    expect(clampInt(999, 1, 30)).toBe(30);
    expect(clampInt(Number.NaN, 1, 30)).toBe(1);
    expect(createSecureId("log")).toMatch(/^log-/);
  });
});
