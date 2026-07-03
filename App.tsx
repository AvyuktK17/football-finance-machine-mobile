import React, { useMemo, useState } from "react";
import { SafeAreaView, StyleSheet, View, Text, Pressable } from "react-native";
import { StatusBar } from "expo-status-bar";

import { CLUBS, getYear, toClubState, yearEuropeTier } from "./src/data/clubs";
import {
  projectPlan,
  squadMarketValueAfter,
  type ForwardInputs,
  type EuropeTier,
  type WindowId,
} from "./src/engine/forwardPlanner";
import type { RegulatoryTrack } from "./src/engine/financialEngine";
import type { Lineup } from "./src/engine/lineups";
import {
  toPlannedSignings, toPlannedSales, toLoansOut, toLoansIn, buildRoster,
  type SigningRow, type SaleRow, type LoanOutRow, type LoanInRow,
} from "./src/plan";

import { C } from "./src/theme";
import ClubSelectScreen from "./src/screens/ClubSelectScreen";
import TransferScreen from "./src/screens/TransferScreen";
import ComplianceScreen from "./src/screens/ComplianceScreen";
import LineupScreen from "./src/screens/LineupScreen";

type Step = "club" | "transfers" | "compliance" | "lineup";
const STEPS: { key: Step; label: string }[] = [
  { key: "club", label: "Club" },
  { key: "transfers", label: "Transfers" },
  { key: "compliance", label: "Compliance" },
  { key: "lineup", label: "Lineup" },
];
const TIER_CYCLE: EuropeTier[] = ["NONE", "UCL", "UEL_UECL"];

let SIGNING_ID = 1;
let LOANIN_ID = 1;

export default function App() {
  const [step, setStep] = useState<Step>("club");
  const [clubId, setClubId] = useState(CLUBS[0].id);
  const [signings, setSignings] = useState<SigningRow[]>([]);
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [loansOut, setLoansOut] = useState<LoanOutRow[]>([]);
  const [loansIn, setLoansIn] = useState<LoanInRow[]>([]);
  const [activeWindow, setActiveWindow] = useState<WindowId>("W1");
  const [selectedSeason, setSelectedSeason] = useState(0);
  const [revenueGrowth, setRevenueGrowth] = useState(0.03);
  const [track, setTrack] = useState<RegulatoryTrack | "AUTO">("AUTO");
  const [lineup, setLineup] = useState<Lineup | null>(null);

  const club = useMemo(() => CLUBS.find((c) => c.id === clubId)!, [clubId]);
  const year = getYear(club, club.defaultYearId);
  const asOf = club.squadAsOf.year;

  const [europeBySeason, setEuropeBySeason] = useState<EuropeTier[]>(() => {
    const t = yearEuropeTier(getYear(CLUBS[0], CLUBS[0].defaultYearId));
    return [t, t, t];
  });

  const planSignings = useMemo(() => toPlannedSignings(signings), [signings]);
  const planSales = useMemo(() => toPlannedSales(sales), [sales]);
  const planLoansOut = useMemo(() => toLoansOut(loansOut), [loansOut]);
  const planLoansIn = useMemo(() => toLoansIn(loansIn), [loansIn]);

  const resolvedTrack: RegulatoryTrack | undefined = track === "AUTO" ? undefined : track;

  const forwardInputs: ForwardInputs = useMemo(
    () => ({
      base: toClubState(year),
      asOfYear: asOf,
      squad: club.players,
      signings: planSignings,
      sales: planSales,
      loansOut: planLoansOut,
      loansIn: planLoansIn,
      revenueGrowth,
      europeBySeason,
      baseEuropeTier: yearEuropeTier(year),
      track: resolvedTrack,
    }),
    [club, year, asOf, planSignings, planSales, planLoansOut, planLoansIn, revenueGrowth, europeBySeason, resolvedTrack],
  );

  const plan = useMemo(() => projectPlan(forwardInputs), [forwardInputs]);
  const baseline = useMemo(
    () => projectPlan({ ...forwardInputs, signings: [], sales: [], loansOut: [], loansIn: [] }),
    [forwardInputs],
  );

  const soldNames = useMemo(() => new Set(sales.map((s) => s.name)), [sales]);
  const loanedOutNames = useMemo(() => new Set(loansOut.map((l) => l.name)), [loansOut]);
  const roster = useMemo(
    () => buildRoster(club.players, signings, loansIn, soldNames, loanedOutNames),
    [club, signings, loansIn, soldNames, loanedOutNames],
  );

  const mvNow = useMemo(() => squadMarketValueAfter(club.players, [], []), [club]);
  const mvEndOfPlan = useMemo(
    () => squadMarketValueAfter(club.players, planSignings, planSales, planLoansOut, planLoansIn, "W6"),
    [club, planSignings, planSales, planLoansOut, planLoansIn],
  );

  const season = plan.seasons[selectedSeason];
  const lineupFinance = {
    scr: season.result.scr,
    limit: season.result.limit,
    zone: season.result.zone,
    squadValue: mvEndOfPlan,
    trackLabel: season.result.track === "UEFA" ? "UEFA 70%" : "PL 85%",
  };

  // ---- Mutators ----
  function chooseClub(id: string) {
    const c = CLUBS.find((x) => x.id === id)!;
    const t = yearEuropeTier(getYear(c, c.defaultYearId));
    setClubId(id);
    setSignings([]); setSales([]); setLoansOut([]); setLoansIn([]);
    setLineup(null); setActiveWindow("W1"); setSelectedSeason(0); setTrack("AUTO");
    setEuropeBySeason([t, t, t]);
    setStep("transfers");
  }
  function addSigning() {
    setSignings((xs) => [...xs, { id: SIGNING_ID++, window: activeWindow, fee: 40, weeklyWage: 120_000, contractLength: 5, isFree: false, position: "MF", label: `Signing ${xs.length + 1}` }]);
  }
  const updateSigning = (id: number, patch: Partial<SigningRow>) => setSignings((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const removeSigning = (id: number) => setSignings((xs) => xs.filter((x) => x.id !== id));

  function toggleSale(name: string, marketValue: number) {
    setLoansOut((xs) => xs.filter((l) => l.name !== name)); // a sale replaces a loan
    setSales((xs) => (xs.some((s) => s.name === name) ? xs.filter((s) => s.name !== name) : [...xs, { name, window: activeWindow, saleFee: marketValue }]));
  }
  const updateSale = (name: string, patch: Partial<SaleRow>) => setSales((xs) => xs.map((s) => (s.name === name ? { ...s, ...patch } : s)));

  function toggleLoanOut(name: string, marketValue: number) {
    setSales((xs) => xs.filter((s) => s.name !== name)); // a loan replaces a sale
    setLoansOut((xs) =>
      xs.some((l) => l.name === name)
        ? xs.filter((l) => l.name !== name)
        : [...xs, { name, window: activeWindow, loanFee: Math.max(1, Math.round(marketValue * 0.08)), wageCoveredPct: 1, lengthSeasons: 1, buyType: "none", buyPrice: marketValue, assumeExercised: false }]);
  }
  const updateLoanOut = (name: string, patch: Partial<LoanOutRow>) => setLoansOut((xs) => xs.map((l) => (l.name === name ? { ...l, ...patch } : l)));

  function addLoanIn() {
    setLoansIn((xs) => [...xs, { id: LOANIN_ID++, window: activeWindow, weeklyWage: 100_000, wageSharePct: 1, loanFee: 3, lengthSeasons: 1, buyType: "none", buyPrice: 30, buyContract: 4, assumeExercised: false, position: "MF", label: `Loan-in ${xs.length + 1}` }]);
  }
  const updateLoanIn = (id: number, patch: Partial<LoanInRow>) => setLoansIn((xs) => xs.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const removeLoanIn = (id: number) => setLoansIn((xs) => xs.filter((l) => l.id !== id));

  const cycleEurope = (i: number) =>
    setEuropeBySeason((xs) => xs.map((t, j) => (j === i ? TIER_CYCLE[(TIER_CYCLE.indexOf(t) + 1) % TIER_CYCLE.length] : t)));

  function startOver() {
    setSignings([]); setSales([]); setLoansOut([]); setLoansIn([]); setLineup(null); setStep("club");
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
              <Pressable key={s.key} style={styles.stepItem} onPress={() => { if (i <= currentIdx || i <= 2) setStep(s.key); }}>
                <View style={[styles.stepDot, i === currentIdx ? styles.stepDotActive : i < currentIdx ? styles.stepDotDone : null]}>
                  <Text style={styles.stepDotText}>{i < currentIdx ? "✓" : i + 1}</Text>
                </View>
                <Text style={[styles.stepLabel, i === currentIdx ? { color: C.text } : null]}>{s.label}</Text>
                {i < STEPS.length - 1 && <View style={styles.stepBar} />}
              </Pressable>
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
          loansOut={loansOut}
          loansIn={loansIn}
          activeWindow={activeWindow}
          onActiveWindow={setActiveWindow}
          selectedSeason={selectedSeason}
          onSelectedSeason={setSelectedSeason}
          revenueGrowth={revenueGrowth}
          onRevenueGrowth={setRevenueGrowth}
          track={track}
          onTrack={setTrack}
          europeBySeason={europeBySeason}
          onCycleEurope={cycleEurope}
          plan={plan}
          baseline={baseline}
          mvNow={mvNow}
          mvEndOfPlan={mvEndOfPlan}
          onAddSigning={addSigning}
          onUpdateSigning={updateSigning}
          onRemoveSigning={removeSigning}
          onToggleSale={toggleSale}
          onUpdateSale={updateSale}
          onToggleLoanOut={toggleLoanOut}
          onUpdateLoanOut={updateLoanOut}
          onAddLoanIn={addLoanIn}
          onUpdateLoanIn={updateLoanIn}
          onRemoveLoanIn={removeLoanIn}
          onReview={() => setStep("compliance")}
          onBack={() => setStep("club")}
        />
      )}

      {step === "compliance" && (
        <ComplianceScreen
          club={club}
          plan={plan}
          baseline={baseline}
          selectedSeason={selectedSeason}
          onSelectedSeason={setSelectedSeason}
          moves={signings.length + sales.length + loansOut.length + loansIn.length}
          mvNow={mvNow}
          mvEndOfPlan={mvEndOfPlan}
          onEdit={() => setStep("transfers")}
          onBuildLineup={() => setStep("lineup")}
          onStartOver={startOver}
        />
      )}

      {step === "lineup" && (
        <LineupScreen
          clubName={club.shortName}
          roster={roster}
          initial={lineup}
          finance={lineupFinance}
          onSave={setLineup}
          onBack={() => setStep("compliance")}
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
  stepBar: { width: 14, height: 1, backgroundColor: C.border, marginHorizontal: 6 },
});
