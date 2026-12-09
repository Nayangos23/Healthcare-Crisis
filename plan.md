# Project Plan: AI-Powered Medicine Supply Intelligence Platform

## 1. Problem Statement Summary
Based on [README.md](./README.md), healthcare facilities frequently face preventable medicine shortages not because medicines do not exist, but because available inventory across nearby facilities is invisible, poorly forecasted, and inefficiently allocated.

**Objective:** Build an interactive web platform that uses digital inventory records, historical consumption data, medicine expiry information, and simulated supply-chain data to **predict shortages before they happen**, **minimize expiry wastage**, and **recommend smart stock redistribution and procurement actions**.

---

## 2. Core Features to Implement

1. **Predictive Stockout Intelligence**
   - Analyze historical consumption rates and current batch inventory to forecast **days-until-stockout** per medicine per facility.
   - Flag critical (< 5 days), warning (5–14 days), and healthy (> 14 days) stock levels.
2. **Medicine Expiry Intelligence**
   - Track batch-level expiry dates and identify stock likely to expire before local consumption.
   - Recommend actionable interventions (prioritize FEFO dispensing, redistribute to high-demand facilities, or flag for disposal/return).
3. **Smart Resource Redistribution**
   - Automatically match facilities with **surplus / near-expiry stock** to nearby facilities facing **predicted shortages**.
   - Factor in **expiry dates** (remaining shelf life vs. transit + consumption window) and **transportation constraints** (distance, transit time, cold-chain/handling requirements, transfer cost).
   - Generate structured **Transfer Proposals** for review and approval by authorized personnel.
4. **Intelligent Procurement Planning**
   - Calculate reorder points and recommended purchase quantities using consumption trends, current stock, incoming transfers, and supplier **replenishment lead times**.
   - Alert when lead time exceeds remaining days of supply so emergency redistribution can bridge the gap.
5. **AI Decision Intelligence**
   - Provide clear, human-readable explanations for every alert and recommendation:
     - **Why** a shortage or wastage risk is occurring (e.g., rising 7-day consumption trend + 10-day supplier lead time).
     - **Which** facilities and batches are affected.
     - **Which** supply-chain action reduces the risk and its projected impact (e.g., "+12 days of coverage, 40 units saved from expiry").

---

## 3. Recommended Tech Stack

- **Framework:** Next.js (App Router) with React & TypeScript — fast development, clean routing, and easy API/server-side or client-side simulation.
- **Styling & UI:** Tailwind CSS + `lucide-react` icons + clean component primitives for a crisp clinical-operations dashboard.
- **Charts & Visualization:** Recharts (or Chart.js) for consumption trends, stockout timelines, and expiry horizon breakdowns; interactive network/facility matrix table & map-style facility distance view.
- **Intelligence & Simulation Engine:** TypeScript domain engine (deterministic forecasting + optimization scoring + structured AI explanation generator, with optional LLM API integration if an API key is configured, falling back gracefully to deterministic natural-language explanations).
- **State & Persistence:** In-memory + `localStorage` state with a "Reset Simulation" button so users can test scenarios, approve transfers, advance simulation days, and trigger demand spikes live.

---

## 4. Simulated Data Model

All entities will be modeled cleanly in TypeScript (`src/types/supply-chain.ts`) and seeded with realistic data (`src/data/seed.ts`) that explicitly includes the **Facility A / B / C & Medicine X / Y / Z** scenario from `README.md` alongside additional realistic essential medicines.

- **Facility:** `id`, `name`, `type` (Hospital / Clinic / Community Health Center), `location` (`lat`, `lng`, region), `capacityStatus`.
- **Medicine:** `id`, `name`, `category` (e.g., Antibiotic, Analgesic, Insulin/Cold-Chain, Emergency), `unit`, `minSafetyDays`, `storageRequirement` (Ambient / Cold-Chain), `unitCost`.
- **InventoryBatch:** `id`, `facilityId`, `medicineId`, `batchNumber`, `quantity`, `expiryDate` (days from simulation day 0), `receivedDate`.
- **ConsumptionRecord:** `facilityId`, `medicineId`, `dailyHistory` (e.g., last 30 days of usage), `avgDailyUsage`, `trendFactor` (stable / rising / spike).
- **SupplierProfile:** `medicineId`, `leadTimeDays`, `minOrderQty`, `reliabilityScore`.
- **TransferProposal:** `id`, `fromFacilityId`, `toFacilityId`, `medicineId`, `batchId`, `quantity`, `distanceKm`, `transitHours`, `coldChainCompatible`, `reason`, `expirySavedUnits`, `status` (`Pending` | `Approved` | `Dispatched` | `Rejected`).
- **ProcurementRecommendation:** `id`, `facilityId`, `medicineId`, `recommendedQty`, `urgency`, `leadTimeDays`, `daysUntilStockout`, `rationale`, `status`.

---

## 5. Intelligence Engine Design (`src/lib/intelligence/`)

1. **Forecasting (`forecast.ts`)**
   - Compute weighted moving average of daily consumption (weighting recent 7 days higher than 30-day baseline to detect demand spikes).
   - Calculate `daysUntilStockout = totalUsableStock / projectedDailyUsage`.
   - Project `expectedConsumptionBeforeExpiry` per batch to detect **surplus** and **at-risk expiring units**.
2. **Redistribution Optimizer (`redistribution.ts`)**
   - Identify **Deficit Facilities** (`daysUntilStockout < safetyThreshold`) and **Surplus Facilities** (`daysOfSupply > buffer` or batches with `unconsumedBeforeExpiry > 0`).
   - Score candidate transfers using:
     - Urgency of receiving facility
     - Expiry risk reduction (prioritize moving near-expiry batches that can still be consumed in time)
     - Transport feasibility (distance, transit time < remaining shelf life, cold-chain support)
   - Output ranked `TransferProposal` items.
3. **Procurement Planner (`procurement.ts`)**
   - Account for `currentStock + approvedIncomingTransfers - projectedDemandDuringLeadTime`.
   - Recommend order quantity when `effectiveDaysOfSupply <= leadTimeDays + safetyDays`.
4. **AI Decision Intelligence (`explainability.ts`)**
   - Generate structured root-cause summaries, risk impact metrics, and step-by-step action rationales for each alert and recommendation.

---

## 6. Website Pages & User Workflows

### 1. Network Overview (Command Center `/`)
- **Top KPI Cards:** Critical Stockout Alerts, Units at Expiry Risk, Pending Transfer Proposals, Network Coverage Health (%).
- **Facility × Medicine Inventory Matrix:** Interactive heatmap/table (featuring Facility A, B, C and Medicines X, Y, Z right at the top) with color-coded status badges and quick-inspect drawers.
- **Top Priority AI Action Feed:** Highest-impact redistribution and procurement actions ready for one-click review.

### 2. Predictive Stockout Intelligence (`/stockouts`)
- Ranked list of impending stockouts with countdowns ("Runs out in 4 days").
- Interactive consumption vs. remaining stock projection chart (historical 14–30 days + 14-day forecast).
- Toggleable "Simulate Demand Spike" control to watch predictions update in real time.

### 3. Medicine Expiry Intelligence (`/expiry`)
- Expiry horizon breakdown (0–7 days, 8–15 days, 16–30 days, 30+ days).
- Batch-level table showing `Quantity`, `Days to Expiry`, `Projected Local Usage Before Expiry`, and `Projected Waste`.
- Recommended actions: "Redistribute to Facility A", "Prioritize FEFO", or "Flag for Supplier Return".

### 4. Smart Resource Redistribution (`/redistribution`)
- Visual/card view of **Surplus → Deficit** transfer proposals.
- Shows constraint verification badges: Expiry Check Passed, Cold-Chain Compatible, Transit Time (e.g., 2.5 hrs).
- **Authorized Personnel Workflow:** Approve / Reject / Dispatch proposals; approving immediately updates projected inventory at both facilities.

### 5. Intelligent Procurement Planning (`/procurement`)
- Reorder recommendations table with `Current Stock`, `Daily Usage`, `Supplier Lead Time`, `Reorder Point`, and `Suggested Order Qty`.
- Highlights cases where procurement alone is too slow (`daysUntilStockout < leadTimeDays`) and pairs them with bridge transfers.

### 6. AI Decision Intelligence & Scenario Simulator (`/intelligence`)
- Dedicated explainability console showing the causal chain for any selected facility/medicine alert.
- **Simulation Controls:** "Advance +1 Day", "Advance +3 Days", "Trigger Flu/Demand Spike", and "Reset to Baseline (README Example)" so evaluators can interactively test the platform.

---

## 7. Phased Implementation Roadmap

### Phase 1: Project Setup & Simulated Dataset
- Initialize Next.js + TypeScript + Tailwind CSS project in `n:\PromptWar\Healthcare-Crisis`.
- Define TypeScript interfaces and build the seeded dataset (including the exact Facility A/B/C & Medicine X/Y/Z example from `README.md` plus extended realistic data).

### Phase 2: Supply-Chain Intelligence Engine
- Implement stockout forecasting, expiry-waste calculation, redistribution matching with transport/expiry constraints, procurement planning, and AI decision explanations.
- Add unit tests to verify the Facility A/B/C scenario produces the expected alerts and transfer proposals.

### Phase 3: Core Dashboard & Feature Views
- Build the shared navigation shell, KPI summary bar, and simulation time/event controls.
- Implement the 5 core views: Overview Matrix, Stockout Intelligence, Expiry Intelligence, Smart Redistribution (with approval state), and Procurement Planning.

### Phase 4: AI Explainability & Interactive Charts
- Add consumption/forecast charts, expiry horizon visualizations, and the AI Decision Intelligence explanation drawer/page.

### Phase 5: Verification & Polish
- Verify responsive layout, empty/edge states, and end-to-end simulation flows (approving a transfer updates stockout & expiry metrics immediately).
- Run build & type checks (`npm run build`, tests) and prepare a clean walkthrough for demoing.

---

## 8. Acceptance Criteria (from `README.md`)
- [ ] Accurately models the Facility A / B / C & Medicine X / Y / Z scenario:
  - Detects Facility A running out of Medicine X in ~4 days.
  - Identifies Facility B's surplus and expiring Medicine X stock.
  - Generates a valid Transfer Proposal from Facility B → Facility A that respects expiry and transport constraints.
- [ ] All 5 core features (Predictive Stockout, Expiry Intelligence, Smart Redistribution, Procurement Planning, AI Decision Intelligence) are interactive and backed by live simulated calculations.
- [ ] Authorized personnel can review, approve, or reject transfer and procurement recommendations and see the network state update in real time.
