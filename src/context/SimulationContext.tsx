"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  CONSUMPTION_RECORDS,
  FACILITIES,
  INITIAL_BATCHES,
  MEDICINES,
  SUPPLIERS,
} from "@/data/seed";
import {
  computeExpiryRisks,
  computeStockoutForecasts,
  generateProcurementRecommendations,
  generateTransferProposals,
} from "@/lib/intelligence";
import {
  ConsumptionRecord,
  ExpiryRiskItem,
  Facility,
  InventoryBatch,
  Medicine,
  ProcurementRecommendation,
  StockoutForecast,
  SupplierProfile,
  TransferProposal,
} from "@/types/supply-chain";

export interface AuditLogEntry {
  id: string;
  day: number;
  action: "TRANSFER_APPROVED" | "TRANSFER_REJECTED" | "EMERGENCY_DISPATCH" | "PROCUREMENT_ORDERED";
  summary: string;
}

interface SimulationContextValue {
  currentDay: number;
  spikeActive: boolean;
  facilities: Facility[];
  medicines: Medicine[];
  suppliers: SupplierProfile[];
  batches: InventoryBatch[];
  consumption: ConsumptionRecord[];
  forecasts: StockoutForecast[];
  expiryRisks: ExpiryRiskItem[];
  proposals: TransferProposal[];
  procurements: ProcurementRecommendation[];
  auditLog: AuditLogEntry[];
  approveTransfer: (proposalId: string) => void;
  rejectTransfer: (proposalId: string) => void;
  emergencyDispatch: (
    fromFacilityId: string,
    toFacilityId: string,
    medicineId: string,
    quantity: number
  ) => void;
  orderProcurement: (recId: string) => void;
  advanceDays: (days: number) => void;
  toggleDemandSpike: () => void;
  resetSimulation: () => void;
}

const SimulationContext = createContext<SimulationContextValue | null>(null);

export function SimulationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currentDay, setCurrentDay] = useState(0);
  const [spikeActive, setSpikeActive] = useState(false);
  const [batches, setBatches] = useState<InventoryBatch[]>(() =>
    structuredClone(INITIAL_BATCHES)
  );
  const [consumption, setConsumption] = useState<ConsumptionRecord[]>(() =>
    structuredClone(CONSUMPTION_RECORDS)
  );
  const [proposalOverrides, setProposalOverrides] = useState<
    Record<string, TransferProposal["status"]>
  >({});
  const [procurementOverrides, setProcurementOverrides] = useState<
    Record<string, ProcurementRecommendation["status"]>
  >({});
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);

  const forecasts = useMemo(
    () =>
      computeStockoutForecasts(
        FACILITIES,
        MEDICINES,
        batches,
        consumption,
        currentDay
      ),
    [batches, consumption, currentDay]
  );

  const expiryRisks = useMemo(
    () =>
      computeExpiryRisks(
        FACILITIES,
        MEDICINES,
        batches,
        consumption,
        currentDay
      ),
    [batches, consumption, currentDay]
  );

  const proposals = useMemo(() => {
    const generated = generateTransferProposals(
      FACILITIES,
      MEDICINES,
      batches,
      forecasts,
      expiryRisks,
      consumption,
      currentDay
    );
    return generated.map((p) => ({
      ...p,
      status: proposalOverrides[p.id] ?? p.status,
    }));
  }, [batches, forecasts, expiryRisks, consumption, currentDay, proposalOverrides]);

  const procurements = useMemo(() => {
    const generated = generateProcurementRecommendations(
      FACILITIES,
      MEDICINES,
      forecasts,
      SUPPLIERS
    );
    return generated.map((r) => ({
      ...r,
      status: procurementOverrides[r.id] ?? r.status,
    }));
  }, [forecasts, procurementOverrides]);

  const approveTransfer = useCallback(
    (proposalId: string) => {
      const proposal = proposals.find((p) => p.id === proposalId);
      if (!proposal || proposal.status !== "Pending") return;

      setBatches((prev) => {
        const next = structuredClone(prev);
        const sourceBatch = next.find((b) => b.id === proposal.batchId);
        if (!sourceBatch || sourceBatch.quantity < proposal.quantity) return prev;

        sourceBatch.quantity -= proposal.quantity;
        next.push({
          id: `tr-batch-${Date.now()}`,
          facilityId: proposal.toFacilityId,
          medicineId: proposal.medicineId,
          batchNumber: `${sourceBatch.batchNumber}-TR`,
          quantity: proposal.quantity,
          expiryDaysFromStart: sourceBatch.expiryDaysFromStart,
          receivedDaysAgo: 0,
        });
        return next;
      });

      setProposalOverrides((prev) => ({ ...prev, [proposalId]: "Approved" }));
      const from = FACILITIES.find((f) => f.id === proposal.fromFacilityId);
      const to = FACILITIES.find((f) => f.id === proposal.toFacilityId);
      const med = MEDICINES.find((m) => m.id === proposal.medicineId);
      setAuditLog((prev) => [
        {
          id: `log-${Date.now()}`,
          day: currentDay,
          action: "TRANSFER_APPROVED",
          summary: `Approved transfer of ${proposal.quantity} ${med?.unit ?? "units"} of ${med?.name ?? proposal.medicineId} from ${from?.shortCode} to ${to?.shortCode}.`,
        },
        ...prev,
      ]);
    },
    [proposals, currentDay]
  );

  const rejectTransfer = useCallback(
    (proposalId: string) => {
      const proposal = proposals.find((p) => p.id === proposalId);
      setProposalOverrides((prev) => ({ ...prev, [proposalId]: "Rejected" }));
      if (proposal) {
        const from = FACILITIES.find((f) => f.id === proposal.fromFacilityId);
        const to = FACILITIES.find((f) => f.id === proposal.toFacilityId);
        setAuditLog((prev) => [
          {
            id: `log-${Date.now()}`,
            day: currentDay,
            action: "TRANSFER_REJECTED",
            summary: `Rejected transfer proposal ${from?.shortCode} → ${to?.shortCode} (${proposal.quantity} units).`,
          },
          ...prev,
        ]);
      }
    },
    [proposals, currentDay]
  );

  const emergencyDispatch = useCallback(
    (
      fromFacilityId: string,
      toFacilityId: string,
      medicineId: string,
      quantity: number
    ) => {
      const safeQty = Math.max(1, Math.floor(quantity));
      if (fromFacilityId === toFacilityId) return;

      setBatches((prev) => {
        const next = structuredClone(prev);
        let remainingToMove = safeQty;
        const sourceBatches = next
          .filter(
            (b) =>
              b.facilityId === fromFacilityId &&
              b.medicineId === medicineId &&
              b.quantity > 0 &&
              b.expiryDaysFromStart - currentDay > 1
          )
          .sort((a, b) => a.expiryDaysFromStart - b.expiryDaysFromStart);

        for (const sb of sourceBatches) {
          if (remainingToMove <= 0) break;
          const moved = Math.min(sb.quantity, remainingToMove);
          sb.quantity -= moved;
          remainingToMove -= moved;
          next.push({
            id: `emg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            facilityId: toFacilityId,
            medicineId,
            batchNumber: `${sb.batchNumber}-EMG`,
            quantity: moved,
            expiryDaysFromStart: sb.expiryDaysFromStart,
            receivedDaysAgo: 0,
          });
        }
        return next;
      });

      const from = FACILITIES.find((f) => f.id === fromFacilityId);
      const to = FACILITIES.find((f) => f.id === toFacilityId);
      const med = MEDICINES.find((m) => m.id === medicineId);
      setAuditLog((prev) => [
        {
          id: `log-${Date.now()}`,
          day: currentDay,
          action: "EMERGENCY_DISPATCH",
          summary: `Emergency dispatch: ${safeQty} ${med?.unit ?? "units"} of ${med?.name ?? medicineId} from ${from?.shortCode} to ${to?.shortCode}.`,
        },
        ...prev,
      ]);
    },
    [currentDay]
  );

  const orderProcurement = useCallback(
    (recId: string) => {
      const rec = procurements.find((r) => r.id === recId);
      setProcurementOverrides((prev) => ({ ...prev, [recId]: "Ordered" }));
      if (rec) {
        const fac = FACILITIES.find((f) => f.id === rec.facilityId);
        const med = MEDICINES.find((m) => m.id === rec.medicineId);
        setAuditLog((prev) => [
          {
            id: `log-${Date.now()}`,
            day: currentDay,
            action: "PROCUREMENT_ORDERED",
            summary: `Placed replenishment order for ${rec.recommendedQty} ${med?.unit ?? "units"} of ${med?.name} at ${fac?.shortCode}.`,
          },
          ...prev,
        ]);
      }
    },
    [procurements, currentDay]
  );

  const advanceDays = useCallback(
    (days: number) => {
      const safeDays = Math.max(1, Math.min(30, Math.floor(days)));
      setBatches((prev) => {
        const next = structuredClone(prev);
        for (const facility of FACILITIES) {
          for (const medicine of MEDICINES) {
            const rec = consumption.find(
              (c) =>
                c.facilityId === facility.id && c.medicineId === medicine.id
            );
            let toConsume = Math.round((rec?.avgDailyUsage ?? 1) * safeDays);

            const facBatches = next
              .filter(
                (b) =>
                  b.facilityId === facility.id &&
                  b.medicineId === medicine.id &&
                  b.quantity > 0 &&
                  b.expiryDaysFromStart - currentDay > 0
              )
              .sort((a, b) => a.expiryDaysFromStart - b.expiryDaysFromStart);

            for (const b of facBatches) {
              if (toConsume <= 0) break;
              const used = Math.min(b.quantity, toConsume);
              b.quantity -= used;
              toConsume -= used;
            }
          }
        }
        return next;
      });
      setCurrentDay((d) => d + safeDays);
    },
    [consumption, currentDay]
  );

  const toggleDemandSpike = useCallback(() => {
    setSpikeActive((prev) => {
      const nextSpike = !prev;
      setConsumption(
        CONSUMPTION_RECORDS.map((rec) => {
          if (!nextSpike) return structuredClone(rec);
          if (rec.facilityId === "fac-a" || rec.medicineId === "med-z") {
            return {
              ...rec,
              avgDailyUsage: Number((rec.avgDailyUsage * 1.6).toFixed(2)),
              dailyHistory: rec.dailyHistory.map((v, i) =>
                i >= 10 ? Math.ceil(v * 1.8) : v
              ),
              trendFactor: "spike",
            };
          }
          return structuredClone(rec);
        })
      );
      return nextSpike;
    });
  }, []);

  const resetSimulation = useCallback(() => {
    setCurrentDay(0);
    setSpikeActive(false);
    setBatches(structuredClone(INITIAL_BATCHES));
    setConsumption(structuredClone(CONSUMPTION_RECORDS));
    setProposalOverrides({});
    setProcurementOverrides({});
    setAuditLog([]);
  }, []);

  return (
    <SimulationContext.Provider
      value={{
        currentDay,
        spikeActive,
        facilities: FACILITIES,
        medicines: MEDICINES,
        suppliers: SUPPLIERS,
        batches,
        consumption,
        forecasts,
        expiryRisks,
        proposals,
        procurements,
        auditLog,
        approveTransfer,
        rejectTransfer,
        emergencyDispatch,
        orderProcurement,
        advanceDays,
        toggleDemandSpike,
        resetSimulation,
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulation() {
  const ctx = useContext(SimulationContext);
  if (!ctx) {
    throw new Error("useSimulation must be used inside SimulationProvider");
  }
  return ctx;
}
