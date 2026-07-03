import React, { useMemo, useState } from "react";
import { SafeAreaView, StyleSheet, View, Text } from "react-native";
import { StatusBar } from "expo-status-bar";

import { CLUBS, getYear, toClubState, yearEuropeTier } from "./src/data/clubs";
import {
  projectPlan,
  type ForwardInputs,
  type PlannedSigning,
  type PlannedSale,
  type EuropeTier,
} from "./src/engine/forwardPlanner";
import type { RegulatoryTrack } from "./src/engine/financialEngine";

import { C } from "./src/theme";
import ClubSelectScreen from "./src/screens/ClubSelectScreen";
import TransferScreen, { type SigningRow, type SaleRow } from "./src/screens/TransferScreen";
import ComplianceScreen from "./src/screens/ComplianceScreen";

type Step = "club" | "transfers" | "compliance";
const STEPS: { key: Step; label: string }[] = [
  { key: "club", label: "Club" },
  { key: "transfers", label: "Transfers" },
  { key: "compliance", label: "Compliance" },
];

let SIGNING_ID = 1;

export default function App() {
  const [step, setStep] = useState<Step>("club");
  const [clubId, setClubId] = useState(CLUBS[0].id);
  const [signings, setSignings] = useState<SigningRow[]>([]);
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [revenueGrowth, setRevenueGrowth] = useState(0.03);

  const club = useMemo(() => CLUBS.find((c) => c.id === clubId)!, [clubId]);
  const year = getYear(club, club.defaultYearId);
  const asOf = club.squadAsOf.year;

  // Mobile v1 books all business in the first summer window (W1), season 2026/27.
  const europeBySeason = useMemo<EuropeTier[]>(() => {
    const t = yearEuropeTier(year);
    return [t, t, t];
  }, [year]);

  const planSignings: PlannedSigning[] = useMemo(
    () => signings.map((s) => ({
      window: "W1",
      fee: s.isFree ? 0 : s.fee,
      weeklyWage: s.weeklyWage,
      contractLength: s.contractLength,
      isFree: s.isFree,
      marketValue: s.isFree ? 0 : s.fee,
      position: s.position,
      label: s.label,
    })),
    [signings],
  );
  const planSales: PlannedSale[] = useMemo(
    () => sales.map((s) => ({ window: "W1", name: s.name, saleFee: s.saleFee })),
    [sales],
  );

  const forwardInputs: ForwardInputs = useMemo(
    () => ({
      base: toClubState(year),
      asOfYear: asOf,
      squad: club.players,
      signings: planSignings,
      sales: planSales,
      revenueGrowth,
      europeBySeason,
      baseEuropeTier: yearEuropeTier(year),
      track: undefined as RegulatoryTrack | undefined,
    }),
    [club, year, asOf, planSignings, planSales, revenueGrowth, europeBySeason],
  );

  const plan = useMemo(() => projectPlan(forwardInputs), [forwardInputs]);
  const baseline = useMemo(
    () => projectPlan({ ...forwardInputs, signings: [], sales: [] }),
    [forwardInputs],
  );

  // ---- Mutators ----
  function chooseClub(id: string) {
    setClubId(id);
    setSignings([]);
    setSales([]);
    setStep("transfers");
  }
  function addSigning() {
    setSignings((xs) => [
      ...xs,
      { id: SIGNING_ID++, fee: 40, weeklyWage: 120_000, contractLength: 5, isFree: false, position: "MF", label: `Signing ${xs.length + 1}` },
    ]);
  }
  function updateSigning(id: number, patch: Partial<SigningRow>) {
    setSignings((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  }
  function removeSigning(id: number) {
    setSignings((xs) => xs.filter((x) => x.id !== id));
  }
  function toggleSale(name: string, marketValue: number) {
    setSales((xs) => (xs.some((s) => s.name === name) ? xs.filter((s) => s.name !== name) : [...xs, { name, saleFee: marketValue }]));
  }
  function updateSale(name: string, saleFee: number) {
    setSales((xs) => xs.map((s) => (s.name === name ? { ...s, saleFee } : s)));
  }
  function startOver() {
    setSignings([]);
    setSales([]);
    setStep("club");
  }

  const currentIdx = STEPS.findIndex((s) => s.key === step);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      {step !== "club" && (
        <View style={styles.header}>
          <Text style={styles.brand}>Football Finance Machine</Text>
          <View style={styles.stepper}>
            {STEPS.map((s, i) => (
              <View key={s.key} style={styles.stepItem}>
                <View style={[styles.stepDot, i === currentIdx ? styles.stepDotActive : i < currentIdx ? styles.stepDotDone : null]}>
                  <Text style={styles.stepDotText}>{i < currentIdx ? "✓" : i + 1}</Text>
                </View>
                <Text style={[styles.stepLabel, i === currentIdx ? { color: C.text } : null]}>{s.label}</Text>
                {i < STEPS.length - 1 && <View style={styles.stepBar} />}
              </View>
            ))}
          </View>
        </View>
      )}

      {step === "club" && <ClubSelectScreen onSelect={chooseClub} />}

      {step === "transfers" && (
        <TransferScreen
          club={club}
          asOf={asOf}
          signings={signings}
          sales={sales}
          revenueGrowth={revenueGrowth}
          season={plan.seasons[0]}
          baseSeason={baseline.seasons[0]}
          onAddSigning={addSigning}
          onUpdateSigning={updateSigning}
          onRemoveSigning={removeSigning}
          onToggleSale={toggleSale}
          onUpdateSale={updateSale}
          onRevenueGrowth={setRevenueGrowth}
          onReview={() => setStep("compliance")}
          onBack={() => setStep("club")}
        />
      )}

      {step === "compliance" && (
        <ComplianceScreen
          club={club}
          season={plan.seasons[0]}
          baseSeason={baseline.seasons[0]}
          moves={signings.length + sales.length}
          onEdit={() => setStep("transfers")}
          onStartOver={startOver}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 16, paddingVertical: 10, borderBottomColor: C.borderSoft, borderBottomWidth: StyleSheet.hairlineWidth, backgroundColor: C.cardAlt },
  brand: { color: C.text, fontSize: 14, fontWeight: "800" },
  stepper: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  stepItem: { flexDirection: "row", alignItems: "center" },
  stepDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.border },
  stepDotActive: { backgroundColor: C.emeraldBg, borderColor: C.emeraldBg },
  stepDotDone: { backgroundColor: "rgba(5,150,105,0.25)", borderColor: "rgba(5,150,105,0.5)" },
  stepDotText: { color: C.white, fontSize: 9, fontWeight: "800" },
  stepLabel: { color: C.textFaint, fontSize: 11, marginLeft: 5, fontWeight: "600" },
  stepBar: { width: 18, height: 1, backgroundColor: C.border, marginHorizontal: 8 },
});
