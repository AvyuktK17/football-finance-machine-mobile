import React, { useMemo } from "react";
import { ScrollView, View, Text, Pressable, TextInput, StyleSheet } from "react-native";
import { bookValueAt, type Club, type Player } from "../data/clubs";
import type { SeasonProjection } from "../engine/forwardPlanner";
import { Card, Button, Stepper } from "../ui";
import { C, ZONE, fmtPct, fmtM } from "../theme";

export type Pos = "GK" | "DF" | "MF" | "FW";
export interface SigningRow {
  id: number;
  fee: number;
  weeklyWage: number;
  contractLength: number;
  isFree: boolean;
  position: Pos;
  label: string;
}
export interface SaleRow {
  name: string;
  saleFee: number;
}

const POSITIONS: Pos[] = ["GK", "DF", "MF", "FW"];

export default function TransferScreen({
  club, asOf, signings, sales, revenueGrowth, season, baseSeason,
  onAddSigning, onUpdateSigning, onRemoveSigning, onToggleSale, onUpdateSale, onRevenueGrowth, onReview, onBack,
}: {
  club: Club;
  asOf: number;
  signings: SigningRow[];
  sales: SaleRow[];
  revenueGrowth: number;
  season: SeasonProjection;
  baseSeason: SeasonProjection;
  onAddSigning: () => void;
  onUpdateSigning: (id: number, patch: Partial<SigningRow>) => void;
  onRemoveSigning: (id: number) => void;
  onToggleSale: (name: string, marketValue: number) => void;
  onUpdateSale: (name: string, saleFee: number) => void;
  onRevenueGrowth: (v: number) => void;
  onReview: () => void;
  onBack: () => void;
}) {
  const r = season.result;
  const z = ZONE[r.zone];
  const headroom = r.limit * r.denominator - r.squadCosts;
  const soldNames = useMemo(() => new Set(sales.map((s) => s.name)), [sales]);
  const sortedPlayers = useMemo(
    () => [...club.players].sort((a, b) => "GK DF MF FW".indexOf(a.position) - "GK DF MF FW".indexOf(b.position)),
    [club],
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.h1}>Build your transfer window</Text>
            <Text style={styles.sub}>{club.name} · summer 2026 · 2026/27 season</Text>
          </View>
          <Pressable onPress={onBack} style={styles.changeBtn}><Text style={styles.changeText}>Change</Text></Pressable>
        </View>

        {/* Assumptions */}
        <Card style={styles.section}>
          <Text style={styles.cardTitle}>Assumptions</Text>
          <Stepper
            label="Revenue growth"
            value={Math.round(revenueGrowth * 100)}
            min={-10} max={15} step={1}
            display={`${revenueGrowth >= 0 ? "+" : ""}${Math.round(revenueGrowth * 100)}%/yr`}
            onChange={(v) => onRevenueGrowth(v / 100)}
          />
        </Card>

        {/* Signings */}
        <Card style={styles.section}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Signings {signings.length > 0 ? `(${signings.length})` : ""}</Text>
            <Pressable onPress={onAddSigning} style={styles.addBtn}><Text style={styles.addText}>+ Add</Text></Pressable>
          </View>
          {signings.length === 0 && <Text style={styles.empty}>No signings yet. Add one, or sell players below.</Text>}
          {signings.map((s) => (
            <View key={s.id} style={styles.signing}>
              <View style={styles.signingTop}>
                <TextInput
                  value={s.label}
                  onChangeText={(t) => onUpdateSigning(s.id, { label: t })}
                  placeholder="Name (optional)"
                  placeholderTextColor={C.textFaint}
                  style={styles.nameInput}
                />
                <View style={styles.posGroup}>
                  {POSITIONS.map((p) => (
                    <Pressable key={p} onPress={() => onUpdateSigning(s.id, { position: p })} style={[styles.posBtn, s.position === p && styles.posBtnActive]}>
                      <Text style={[styles.posText, s.position === p && { color: C.white }]}>{p}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <Stepper label="Fee" value={s.fee} min={0} max={250} step={5} display={s.isFree ? "free" : `£${s.fee}m`} onChange={(v) => onUpdateSigning(s.id, { fee: v })} />
              <Stepper label="Wage" value={s.weeklyWage} min={0} max={600_000} step={5_000} display={`£${(s.weeklyWage / 1000).toFixed(0)}k/wk`} onChange={(v) => onUpdateSigning(s.id, { weeklyWage: v })} />
              <Stepper label="Contract" value={s.contractLength} min={1} max={7} step={1} display={`${s.contractLength}y${s.contractLength > 5 ? " (cap 5)" : ""}`} onChange={(v) => onUpdateSigning(s.id, { contractLength: v })} />
              <View style={styles.signingFooter}>
                <Pressable onPress={() => onUpdateSigning(s.id, { isFree: !s.isFree })} style={styles.checkRow}>
                  <View style={[styles.checkbox, s.isFree && styles.checkboxOn]}>{s.isFree && <Text style={styles.checkMark}>✓</Text>}</View>
                  <Text style={styles.checkLabel}>Free / academy (no fee)</Text>
                </Pressable>
                <Pressable onPress={() => onRemoveSigning(s.id)}><Text style={styles.removeText}>Remove</Text></Pressable>
              </View>
            </View>
          ))}
        </Card>

        {/* Sales */}
        <Card style={styles.section}>
          <Text style={styles.cardTitle}>Squad — tap “Sell” to sell a player {sales.length > 0 ? `(${sales.length})` : ""}</Text>
          <Text style={styles.hint}>{club.squadAsOf.label}</Text>
          <View style={styles.squad}>
            {sortedPlayers.map((p: Player) => {
              const sold = soldNames.has(p.name);
              const sale = sales.find((s) => s.name === p.name);
              return (
                <View key={p.name} style={[styles.playerRow, sold && styles.playerRowSold]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.playerName}>
                      <Text style={styles.playerPos}>{p.position}  </Text>{p.name}
                      {p.isAcademy ? <Text style={styles.academy}>  academy</Text> : null}
                    </Text>
                    <Text style={styles.playerMeta}>£{(p.weeklyWage / 1000).toFixed(0)}k/wk · book £{bookValueAt(p, asOf)}m · mv £{p.marketValue}m</Text>
                  </View>
                  {sold ? (
                    <View style={styles.saleControls}>
                      <View style={styles.feeWrap}>
                        <Text style={styles.feePrefix}>£</Text>
                        <TextInput
                          value={String(sale?.saleFee ?? 0)}
                          keyboardType="numeric"
                          onChangeText={(t) => onUpdateSale(p.name, Number(t.replace(/[^0-9.]/g, "")) || 0)}
                          style={styles.feeInput}
                        />
                        <Text style={styles.feePrefix}>m</Text>
                      </View>
                      <Pressable onPress={() => onToggleSale(p.name, p.marketValue)} style={[styles.sellBtn, styles.sellBtnOn]}>
                        <Text style={styles.sellTextOn}>Selling</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable onPress={() => onToggleSale(p.name, p.marketValue)} style={styles.sellBtn}>
                      <Text style={styles.sellText}>Sell</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        </Card>
        <View style={{ height: 150 }} />
      </ScrollView>

      {/* Sticky live-impact bar */}
      <View style={[styles.impact, { borderColor: z.border, backgroundColor: z.soft }]}>
        <View style={styles.impactTop}>
          <View>
            <Text style={styles.impactKicker}>PROJECTED SCR · 2026/27</Text>
            <Text style={[styles.impactScr, { color: z.text }]}>{fmtPct(r.scr)}<Text style={styles.impactZone}>  {z.label}</Text></Text>
          </View>
          <View style={styles.impactStats}>
            <Text style={styles.impactStat}>Limit {fmtPct(r.limit)}</Text>
            <Text style={[styles.impactStat, { color: headroom >= 0 ? C.emerald : C.red }]}>
              {headroom >= 0 ? `${fmtM(headroom)} room` : `${fmtM(Math.abs(headroom))} over`}
            </Text>
          </View>
        </View>
        <Button label="Review Compliance →" onPress={onReview} style={{ marginTop: 10 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 12 },
  h1: { color: C.text, fontSize: 18, fontWeight: "800" },
  sub: { color: C.textDim, fontSize: 12, marginTop: 2 },
  changeBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  changeText: { color: C.textDim, fontSize: 12 },
  section: { marginBottom: 12 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  cardTitle: { color: C.text, fontSize: 14, fontWeight: "700" },
  addBtn: { backgroundColor: C.emeraldBg, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  addText: { color: C.white, fontSize: 12, fontWeight: "700" },
  empty: { color: C.textFaint, fontSize: 12, marginTop: 4 },
  hint: { color: C.textFaint, fontSize: 11, marginTop: 2, marginBottom: 6 },
  signing: { borderTopColor: C.borderSoft, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, marginTop: 10 },
  signingTop: { marginBottom: 4 },
  nameInput: { color: C.text, backgroundColor: C.cardAlt, borderColor: C.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 13 },
  posGroup: { flexDirection: "row", gap: 6, marginTop: 8 },
  posBtn: { flex: 1, borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingVertical: 6, alignItems: "center", backgroundColor: C.cardAlt },
  posBtnActive: { backgroundColor: C.emeraldBg, borderColor: C.emeraldBg },
  posText: { color: C.textDim, fontSize: 12, fontWeight: "700" },
  signingFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center" },
  checkboxOn: { backgroundColor: C.emeraldBg, borderColor: C.emeraldBg },
  checkMark: { color: C.white, fontSize: 12, fontWeight: "800" },
  checkLabel: { color: C.textDim, fontSize: 12 },
  removeText: { color: C.red, fontSize: 12, fontWeight: "600" },
  squad: { marginTop: 4 },
  playerRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderTopColor: C.borderSoft, borderTopWidth: StyleSheet.hairlineWidth },
  playerRowSold: { backgroundColor: "rgba(248,113,113,0.06)" },
  playerName: { color: C.text, fontSize: 13, fontWeight: "600" },
  playerPos: { color: C.textFaint, fontSize: 11 },
  academy: { color: C.emerald, fontSize: 11 },
  playerMeta: { color: C.textFaint, fontSize: 11, marginTop: 2 },
  saleControls: { flexDirection: "row", alignItems: "center", gap: 8 },
  feeWrap: { flexDirection: "row", alignItems: "center" },
  feePrefix: { color: C.textDim, fontSize: 12 },
  feeInput: { color: C.text, backgroundColor: C.cardAlt, borderColor: C.border, borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 4, minWidth: 44, textAlign: "right", fontSize: 12, marginHorizontal: 2 },
  sellBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  sellBtnOn: { borderColor: C.redBg, backgroundColor: "rgba(220,38,38,0.2)" },
  sellText: { color: C.textDim, fontSize: 12, fontWeight: "700" },
  sellTextOn: { color: C.red, fontSize: 12, fontWeight: "700" },
  impact: { position: "absolute", left: 0, right: 0, bottom: 0, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 22 },
  impactTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  impactKicker: { color: C.textFaint, fontSize: 10, letterSpacing: 1, fontWeight: "700" },
  impactScr: { fontSize: 30, fontWeight: "900" },
  impactZone: { fontSize: 12, fontWeight: "700", color: C.textDim },
  impactStats: { alignItems: "flex-end" },
  impactStat: { color: C.textDim, fontSize: 12, fontWeight: "600" },
});
