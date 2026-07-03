import React from "react";
import { ScrollView, View, Text, StyleSheet } from "react-native";
import type { Club } from "../data/clubs";
import type { SeasonProjection } from "../engine/forwardPlanner";
import { RULES } from "../engine/financialEngine";
import { Card, Button } from "../ui";
import { C, ZONE, fmtPct, fmtM } from "../theme";

const BAR_MAX = 1.3;
const pctPos = (v: number) => Math.min(100, (v / BAR_MAX) * 100);

export default function ComplianceScreen({
  club, season, baseSeason, moves, onEdit, onStartOver,
}: {
  club: Club;
  season: SeasonProjection;
  baseSeason: SeasonProjection;
  moves: number;
  onEdit: () => void;
  onStartOver: () => void;
}) {
  const after = season.result;
  const before = baseSeason.result;
  const z = ZONE[after.zone];
  const afterHeadroom = after.limit * after.denominator - after.squadCosts;
  const beforeHeadroom = before.limit * before.denominator - before.squadCosts;

  const metrics: { label: string; before: string; after: string; delta?: string; good?: boolean }[] = [
    { label: "SCR", before: fmtPct(before.scr), after: fmtPct(after.scr), delta: `${((after.scr - before.scr) * 100).toFixed(1)}pp`, good: after.scr <= before.scr },
    { label: "Squad costs", before: fmtM(before.squadCosts), after: fmtM(after.squadCosts), delta: deltaM(after.squadCosts - before.squadCosts), good: after.squadCosts <= before.squadCosts },
    { label: "Revenue + trading", before: fmtM(before.denominator), after: fmtM(after.denominator), delta: deltaM(after.denominator - before.denominator), good: after.denominator >= before.denominator },
    { label: "Wage bill", before: fmtM(baseSeason.state.annualWages), after: fmtM(season.state.annualWages), delta: deltaM(season.state.annualWages - baseSeason.state.annualWages), good: season.state.annualWages <= baseSeason.state.annualWages },
    { label: "Amortisation", before: fmtM(baseSeason.state.annualAmortisation), after: fmtM(season.state.annualAmortisation), delta: deltaM(season.state.annualAmortisation - baseSeason.state.annualAmortisation), good: season.state.annualAmortisation <= baseSeason.state.annualAmortisation },
    { label: "Headroom vs limit", before: money(beforeHeadroom), after: money(afterHeadroom), delta: deltaM(afterHeadroom - beforeHeadroom), good: afterHeadroom >= beforeHeadroom },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.h1}>Compliance result</Text>
      <Text style={styles.sub}>{club.name} · evaluated against the {after.track === "UEFA" ? "UEFA 70%" : "Premier League 85%/115%"} track.</Text>

      {/* Headline */}
      <Card style={[styles.headline, { borderColor: z.border, backgroundColor: z.soft }]}>
        <Text style={styles.kicker}>PROJECTED SCR · 2026/27</Text>
        <Text style={[styles.bigScr, { color: z.text }]}>{fmtPct(after.scr)}</Text>
        <Text style={[styles.status, { color: z.text }]}>{after.zone === "GREEN" ? "✓ " : "⚠ "}{z.label}</Text>

        <View style={styles.barWrap}>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${pctPos(after.scr)}%`, backgroundColor: z.bar }]} />
            <Marker left={pctPos(RULES.UEFA_THRESHOLD)} />
            <Marker left={pctPos(RULES.PL_GREEN_THRESHOLD)} />
            <Marker left={pctPos(RULES.PL_RED_THRESHOLD)} />
          </View>
          <View style={styles.barLabels}>
            <Text style={styles.barLabel}>70% UEFA</Text>
            <Text style={styles.barLabel}>85% PL</Text>
            <Text style={styles.barLabel}>115% Red</Text>
          </View>
        </View>

        <View style={styles.headMeta}>
          <Text style={styles.metaLine}>Baseline (no plan): <Text style={styles.metaVal}>{fmtPct(before.scr)}</Text></Text>
          <Text style={styles.metaLine}>Headroom: <Text style={[styles.metaVal, { color: afterHeadroom >= 0 ? C.emerald : C.red }]}>{afterHeadroom >= 0 ? `${fmtM(afterHeadroom)}` : `${fmtM(Math.abs(afterHeadroom))} over`}</Text></Text>
        </View>
        {after.zone === "RED" && (
          <Text style={styles.breach}>SCR is above the selected limit. This plan likely requires sales, cost reduction, allowance use, levy/settlement, or other mitigation.</Text>
        )}
      </Card>

      {/* Before vs After */}
      <Text style={styles.sectionLabel}>BEFORE PLAN  vs  AFTER PLAN · {moves} move{moves === 1 ? "" : "s"}</Text>
      <Card style={{ marginBottom: 12 }}>
        <View style={[styles.trow, styles.thead]}>
          <Text style={[styles.tcell, styles.tcellLabel, styles.thText]}>Metric</Text>
          <Text style={[styles.tcell, styles.thText, styles.tright]}>Before</Text>
          <Text style={[styles.tcell, styles.thText, styles.tright]}>After</Text>
        </View>
        {metrics.map((m) => (
          <View key={m.label} style={styles.trow}>
            <Text style={[styles.tcell, styles.tcellLabel]}>{m.label}</Text>
            <Text style={[styles.tcell, styles.tright, styles.tdim]}>{m.before}</Text>
            <View style={[styles.tcell, styles.tright, styles.afterCell]}>
              <Text style={styles.tval}>{m.after}</Text>
              {m.delta ? <Text style={[styles.tdelta, { color: m.good ? C.emerald : C.red }]}>{m.delta}</Text> : null}
            </View>
          </View>
        ))}
      </Card>

      {/* Calc breakdown */}
      <Card style={{ marginBottom: 12 }}>
        <Text style={styles.cardTitle}>SCR calculation</Text>
        <Text style={styles.formula}>SCR = squad costs ÷ (revenue + net player-trading profit)</Text>
        <Text style={styles.calcLine}>
          £{(season.state.annualWages + season.state.annualAmortisation + season.state.agentFees).toFixed(1)}m ÷ £{after.denominator.toFixed(1)}m = <Text style={{ color: z.text, fontWeight: "800" }}>{fmtPct(after.scr)}</Text>
        </Text>
        <View style={styles.calcGrid}>
          <View style={{ flex: 1 }}>
            <Text style={styles.calcHead}>Squad costs £{after.squadCosts.toFixed(1)}m</Text>
            <Text style={styles.calcItem}>Wages £{season.state.annualWages.toFixed(1)}m</Text>
            <Text style={styles.calcItem}>Amort £{season.state.annualAmortisation.toFixed(1)}m</Text>
            <Text style={styles.calcItem}>Agents £{season.state.agentFees.toFixed(1)}m</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.calcHead}>Denominator £{after.denominator.toFixed(1)}m</Text>
            <Text style={styles.calcItem}>Revenue £{season.state.estimatedRevenue.toFixed(1)}m</Text>
            <Text style={styles.calcItem}>Disposal profit £{after.disposalProfitUsed.toFixed(1)}m</Text>
          </View>
        </View>
      </Card>

      <Text style={styles.foot}>Player-level wages, market values, book values, and amortisation are estimates unless marked otherwise. The lineup builder lives in the web app for now.</Text>

      <Button label="← Edit transfers" tone="ghost" onPress={onEdit} style={{ marginTop: 4 }} />
      <Button label="Start over" tone="ghost" onPress={onStartOver} style={{ marginTop: 10, marginBottom: 30 }} />
    </ScrollView>
  );
}

function Marker({ left }: { left: number }) {
  return <View style={[styles.marker, { left: `${left}%` }]} />;
}
const deltaM = (x: number) => `${x >= 0 ? "+" : "−"}£${Math.abs(Math.round(x))}m`;
const money = (x: number) => (x >= 0 ? fmtM(x) : `−${fmtM(Math.abs(x))}`);

const styles = StyleSheet.create({
  container: { padding: 16 },
  h1: { color: C.text, fontSize: 18, fontWeight: "800" },
  sub: { color: C.textDim, fontSize: 12, marginTop: 2, marginBottom: 14 },
  headline: { marginBottom: 16 },
  kicker: { color: C.textFaint, fontSize: 10, letterSpacing: 1, fontWeight: "700" },
  bigScr: { fontSize: 52, fontWeight: "900", marginTop: 2 },
  status: { fontSize: 16, fontWeight: "800", marginTop: 2 },
  barWrap: { marginTop: 16 },
  barTrack: { height: 40, backgroundColor: "#1b2234", borderRadius: 8, overflow: "hidden", justifyContent: "center" },
  barFill: { position: "absolute", left: 0, top: 0, bottom: 0 },
  marker: { position: "absolute", top: 0, bottom: 0, width: 1, backgroundColor: "rgba(255,255,255,0.55)" },
  barLabels: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  barLabel: { color: C.textFaint, fontSize: 10 },
  headMeta: { marginTop: 14 },
  metaLine: { color: C.textDim, fontSize: 13, marginTop: 2 },
  metaVal: { color: C.text, fontWeight: "700" },
  breach: { color: C.textDim, fontSize: 12, marginTop: 12, lineHeight: 17 },
  sectionLabel: { color: C.textFaint, fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 8 },
  trow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomColor: C.borderSoft, borderBottomWidth: StyleSheet.hairlineWidth },
  thead: { borderBottomColor: C.border },
  thText: { color: C.textFaint, fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  tcell: { flex: 1 },
  tcellLabel: { flex: 1.3 },
  tright: { textAlign: "right", alignItems: "flex-end" },
  tdim: { color: C.textDim, fontSize: 13 },
  tval: { color: C.text, fontSize: 13, fontWeight: "700" },
  tdelta: { fontSize: 10, marginTop: 1 },
  afterCell: {},
  cardTitle: { color: C.text, fontSize: 14, fontWeight: "700", marginBottom: 6 },
  formula: { color: C.emerald, fontSize: 12, marginBottom: 6 },
  calcLine: { color: C.text, fontSize: 13, marginBottom: 10 },
  calcGrid: { flexDirection: "row", gap: 12 },
  calcHead: { color: C.textFaint, fontSize: 10, fontWeight: "700", marginBottom: 4 },
  calcItem: { color: C.textDim, fontSize: 12, marginTop: 2 },
  foot: { color: C.textFaint, fontSize: 11, lineHeight: 16, marginBottom: 14 },
});
