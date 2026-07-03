import React, { useMemo } from "react";
import { ScrollView, View, Text, Pressable, TextInput, StyleSheet } from "react-native";
import { bookValueAt, type Club, type Player } from "../data/clubs";
import type { ForwardPlan, WindowId, EuropeTier } from "../engine/forwardPlanner";
import type { RegulatoryTrack } from "../engine/financialEngine";
import type { SigningRow, SaleRow, LoanOutRow, LoanInRow, Pos, BuyType } from "../plan";
import { Card, Button, Stepper } from "../ui";
import { WindowChip, WindowPicker, SeasonTabs, Segmented, TierChips, windowShort } from "../controls";
import { C, ZONE, fmtPct, fmtM } from "../theme";

const POSITIONS: Pos[] = ["GK", "DF", "MF", "FW"];
const nextBuyType = (b: BuyType): BuyType => (b === "none" ? "option" : b === "option" ? "obligation" : "none");

export default function TransferScreen(p: {
  club: Club;
  asOf: number;
  signings: SigningRow[];
  sales: SaleRow[];
  loansOut: LoanOutRow[];
  loansIn: LoanInRow[];
  activeWindow: WindowId;
  onActiveWindow: (w: WindowId) => void;
  selectedSeason: number;
  onSelectedSeason: (i: number) => void;
  revenueGrowth: number;
  onRevenueGrowth: (v: number) => void;
  track: RegulatoryTrack | "AUTO";
  onTrack: (t: RegulatoryTrack | "AUTO") => void;
  europeBySeason: EuropeTier[];
  onCycleEurope: (i: number) => void;
  plan: ForwardPlan;
  baseline: ForwardPlan;
  mvNow: number;
  mvEndOfPlan: number;
  onAddSigning: () => void;
  onUpdateSigning: (id: number, patch: Partial<SigningRow>) => void;
  onRemoveSigning: (id: number) => void;
  onToggleSale: (name: string, mv: number) => void;
  onUpdateSale: (name: string, patch: Partial<SaleRow>) => void;
  onToggleLoanOut: (name: string, mv: number) => void;
  onUpdateLoanOut: (name: string, patch: Partial<LoanOutRow>) => void;
  onAddLoanIn: () => void;
  onUpdateLoanIn: (id: number, patch: Partial<LoanInRow>) => void;
  onRemoveLoanIn: (id: number) => void;
  onReview: () => void;
  onBack: () => void;
}) {
  const season = p.plan.seasons[p.selectedSeason];
  const r = season.result;
  const z = ZONE[r.zone];
  const headroom = r.limit * r.denominator - r.squadCosts;
  const soldNames = useMemo(() => new Set(p.sales.map((s) => s.name)), [p.sales]);
  const loanOutNames = useMemo(() => new Set(p.loansOut.map((l) => l.name)), [p.loansOut]);
  const sortedPlayers = useMemo(
    () => [...p.club.players].sort((a, b) => "GK DF MF FW".indexOf(a.position) - "GK DF MF FW".indexOf(b.position)),
    [p.club],
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.h1}>Build your transfer window</Text>
            <Text style={styles.sub}>{p.club.name} · plan across 6 windows / 3 seasons</Text>
          </View>
          <Pressable onPress={p.onBack} style={styles.changeBtn}><Text style={styles.changeText}>Change</Text></Pressable>
        </View>

        {/* Planning controls */}
        <Card style={styles.section}>
          <Text style={styles.cardTitle}>Planning controls</Text>
          <Text style={styles.miniLabel}>Active window — new moves book here (tap a row’s chip to move it)</Text>
          <WindowPicker value={p.activeWindow} onChange={p.onActiveWindow} />

          <Text style={[styles.miniLabel, { marginTop: 12 }]}>Regulatory track</Text>
          <Segmented
            value={p.track}
            onChange={p.onTrack}
            options={[{ key: "AUTO", label: "Auto" }, { key: "UEFA", label: "UEFA 70%" }, { key: "PL_DOMESTIC", label: "PL 85%" }]}
          />

          <View style={{ marginTop: 10 }}>
            <Stepper label="Revenue growth" value={Math.round(p.revenueGrowth * 100)} min={-10} max={15} step={1} display={`${p.revenueGrowth >= 0 ? "+" : ""}${Math.round(p.revenueGrowth * 100)}%/yr`} onChange={(v) => p.onRevenueGrowth(v / 100)} />
          </View>

          <Text style={[styles.miniLabel, { marginTop: 8 }]}>European competition per season (sets the 70% limit &amp; revenue)</Text>
          <TierChips tiers={p.europeBySeason} onCycle={p.onCycleEurope} />
        </Card>

        {/* Signings */}
        <Card style={styles.section}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Signings {p.signings.length > 0 ? `(${p.signings.length})` : ""}</Text>
            <Pressable onPress={p.onAddSigning} style={styles.addBtn}><Text style={styles.addText}>+ Add</Text></Pressable>
          </View>
          {p.signings.length === 0 && <Text style={styles.empty}>No signings yet. Add one, or sell/loan players below.</Text>}
          {p.signings.map((s) => (
            <View key={s.id} style={styles.rowBlock}>
              <View style={styles.rowTop}>
                <TextInput value={s.label} onChangeText={(t) => p.onUpdateSigning(s.id, { label: t })} placeholder="Name (optional)" placeholderTextColor={C.textFaint} style={styles.nameInput} />
                <WindowChip window={s.window} onChange={(w) => p.onUpdateSigning(s.id, { window: w })} />
              </View>
              <View style={styles.posGroup}>
                {POSITIONS.map((pos) => (
                  <Pressable key={pos} onPress={() => p.onUpdateSigning(s.id, { position: pos })} style={[styles.posBtn, s.position === pos && styles.posBtnActive]}>
                    <Text style={[styles.posText, s.position === pos && { color: C.white }]}>{pos}</Text>
                  </Pressable>
                ))}
              </View>
              <Stepper label="Fee" value={s.fee} min={0} max={250} step={5} display={s.isFree ? "free" : `£${s.fee}m`} onChange={(v) => p.onUpdateSigning(s.id, { fee: v })} />
              <Stepper label="Wage" value={s.weeklyWage} min={0} max={600_000} step={5_000} display={`£${(s.weeklyWage / 1000).toFixed(0)}k/wk`} onChange={(v) => p.onUpdateSigning(s.id, { weeklyWage: v })} />
              <Stepper label="Contract" value={s.contractLength} min={1} max={7} step={1} display={`${s.contractLength}y${s.contractLength > 5 ? " (cap 5)" : ""}`} onChange={(v) => p.onUpdateSigning(s.id, { contractLength: v })} />
              <View style={styles.rowFooter}>
                <Pressable onPress={() => p.onUpdateSigning(s.id, { isFree: !s.isFree })} style={styles.checkRow}>
                  <View style={[styles.checkbox, s.isFree && styles.checkboxOn]}>{s.isFree && <Text style={styles.checkMark}>✓</Text>}</View>
                  <Text style={styles.checkLabel}>Free / academy</Text>
                </Pressable>
                <Pressable onPress={() => p.onRemoveSigning(s.id)}><Text style={styles.removeText}>Remove</Text></Pressable>
              </View>
            </View>
          ))}
        </Card>

        {/* Outgoings: squad list with Sell / Loan */}
        <Card style={styles.section}>
          <Text style={styles.cardTitle}>Outgoings — sell or loan out {p.sales.length + p.loansOut.length > 0 ? `(${p.sales.length + p.loansOut.length})` : ""}</Text>
          <Text style={styles.hint}>{p.club.squadAsOf.label} · books into {windowShort(p.activeWindow)}</Text>
          {sortedPlayers.map((pl: Player) => {
            const sold = soldNames.has(pl.name);
            const loaned = loanOutNames.has(pl.name);
            const sale = p.sales.find((s) => s.name === pl.name);
            const loan = p.loansOut.find((l) => l.name === pl.name);
            const bv = bookValueAt(pl, p.asOf);
            return (
              <View key={pl.name} style={[styles.playerRow, sold && styles.rowSold, loaned && styles.rowLoan]}>
                <View style={styles.playerHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.playerName}><Text style={styles.playerPos}>{pl.position}  </Text>{pl.name}{pl.isAcademy ? <Text style={styles.academy}>  academy</Text> : null}</Text>
                    <Text style={styles.playerMeta}>£{(pl.weeklyWage / 1000).toFixed(0)}k/wk · book £{bv}m · mv £{pl.marketValue}m</Text>
                  </View>
                  <View style={styles.toggleGroup}>
                    <Pressable onPress={() => p.onToggleSale(pl.name, pl.marketValue)} style={[styles.tBtn, sold && styles.tBtnSold]}><Text style={[styles.tBtnText, sold && { color: C.red }]}>{sold ? "Selling" : "Sell"}</Text></Pressable>
                    <Pressable onPress={() => p.onToggleLoanOut(pl.name, pl.marketValue)} style={[styles.tBtn, loaned && styles.tBtnLoan]}><Text style={[styles.tBtnText, loaned && { color: C.sky }]}>{loaned ? "On loan" : "Loan"}</Text></Pressable>
                  </View>
                </View>

                {sold && sale && (
                  <View style={styles.subControls}>
                    <WindowChip window={sale.window} onChange={(w) => p.onUpdateSale(pl.name, { window: w })} />
                    <MoneyField value={sale.saleFee} onChange={(v) => p.onUpdateSale(pl.name, { saleFee: v })} />
                    <Text style={[styles.profit, { color: sale.saleFee - bv >= 0 ? C.emerald : C.red }]}>{sale.saleFee - bv >= 0 ? "+" : ""}£{Math.round(sale.saleFee - bv)}m</Text>
                  </View>
                )}

                {loaned && loan && (
                  <View style={styles.loanBox}>
                    <View style={styles.subControls}>
                      <WindowChip window={loan.window} onChange={(w) => p.onUpdateLoanOut(pl.name, { window: w })} />
                      <Text style={styles.subLabel}>Loan fee</Text>
                      <MoneyField value={loan.loanFee} onChange={(v) => p.onUpdateLoanOut(pl.name, { loanFee: v })} />
                      <LengthToggle value={loan.lengthSeasons} onChange={(v) => p.onUpdateLoanOut(pl.name, { lengthSeasons: v })} />
                    </View>
                    <Stepper label="Wage covered by borrower" value={Math.round(loan.wageCoveredPct * 100)} min={0} max={100} step={5} display={`${Math.round(loan.wageCoveredPct * 100)}%`} onChange={(v) => p.onUpdateLoanOut(pl.name, { wageCoveredPct: v / 100 })} />
                    <BuyClauseControl
                      buyType={loan.buyType} buyPrice={loan.buyPrice} assumeExercised={loan.assumeExercised}
                      onType={(b) => p.onUpdateLoanOut(pl.name, { buyType: b })}
                      onPrice={(v) => p.onUpdateLoanOut(pl.name, { buyPrice: v })}
                      onAssume={(v) => p.onUpdateLoanOut(pl.name, { assumeExercised: v })}
                    />
                  </View>
                )}
              </View>
            );
          })}
        </Card>

        {/* Loans in */}
        <Card style={styles.section}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Loans in {p.loansIn.length > 0 ? `(${p.loansIn.length})` : ""}</Text>
            <Pressable onPress={p.onAddLoanIn} style={[styles.addBtn, { backgroundColor: "#0369a1" }]}><Text style={styles.addText}>+ Loan in</Text></Pressable>
          </View>
          {p.loansIn.length === 0 && <Text style={styles.empty}>Borrow a player: pay a loan fee (a squad cost) and your share of the wage.</Text>}
          {p.loansIn.map((l) => (
            <View key={l.id} style={styles.rowBlock}>
              <View style={styles.rowTop}>
                <TextInput value={l.label} onChangeText={(t) => p.onUpdateLoanIn(l.id, { label: t })} placeholder="Name (optional)" placeholderTextColor={C.textFaint} style={styles.nameInput} />
                <WindowChip window={l.window} onChange={(w) => p.onUpdateLoanIn(l.id, { window: w })} />
              </View>
              <View style={styles.posGroup}>
                {POSITIONS.map((pos) => (
                  <Pressable key={pos} onPress={() => p.onUpdateLoanIn(l.id, { position: pos })} style={[styles.posBtn, l.position === pos && styles.posBtnActive]}>
                    <Text style={[styles.posText, l.position === pos && { color: C.white }]}>{pos}</Text>
                  </Pressable>
                ))}
              </View>
              <Stepper label="Player wage" value={l.weeklyWage} min={0} max={600_000} step={5_000} display={`£${(l.weeklyWage / 1000).toFixed(0)}k/wk`} onChange={(v) => p.onUpdateLoanIn(l.id, { weeklyWage: v })} />
              <Stepper label="Wage share we pay" value={Math.round(l.wageSharePct * 100)} min={0} max={100} step={5} display={`${Math.round(l.wageSharePct * 100)}%`} onChange={(v) => p.onUpdateLoanIn(l.id, { wageSharePct: v / 100 })} />
              <View style={styles.subControls}>
                <Text style={styles.subLabel}>Loan fee</Text>
                <MoneyField value={l.loanFee} onChange={(v) => p.onUpdateLoanIn(l.id, { loanFee: v })} />
                <LengthToggle value={l.lengthSeasons} onChange={(v) => p.onUpdateLoanIn(l.id, { lengthSeasons: v })} />
                <Pressable onPress={() => p.onRemoveLoanIn(l.id)} style={{ marginLeft: "auto" }}><Text style={styles.removeText}>Remove</Text></Pressable>
              </View>
              <BuyClauseControl
                buyType={l.buyType} buyPrice={l.buyPrice} assumeExercised={l.assumeExercised} contractLength={l.buyContract}
                onType={(b) => p.onUpdateLoanIn(l.id, { buyType: b })}
                onPrice={(v) => p.onUpdateLoanIn(l.id, { buyPrice: v })}
                onAssume={(v) => p.onUpdateLoanIn(l.id, { assumeExercised: v })}
                onContract={(v) => p.onUpdateLoanIn(l.id, { buyContract: v })}
              />
            </View>
          ))}
        </Card>

        {/* Squad value */}
        <Card style={styles.section}>
          <Text style={styles.cardTitle}>Squad market value</Text>
          <View style={styles.mvRow}>
            <Text style={styles.mvNow}>{fmtM(p.mvNow)}</Text>
            <Text style={styles.mvArrow}>→</Text>
            <Text style={[styles.mvEnd, { color: p.mvEndOfPlan >= p.mvNow ? C.emerald : C.red }]}>{fmtM(p.mvEndOfPlan)}</Text>
            <Text style={styles.mvCaption}>end of plan</Text>
          </View>
        </Card>

        <View style={{ height: 156 }} />
      </ScrollView>

      {/* Sticky impact bar with season tabs */}
      <View style={[styles.impact, { borderColor: z.border }]}>
        <SeasonTabs seasons={p.plan.seasons.map((s) => ({ scr: s.result.scr, zone: s.result.zone }))} selected={p.selectedSeason} onSelect={p.onSelectedSeason} />
        <View style={styles.impactTop}>
          <View>
            <Text style={styles.impactKicker}>PROJECTED SCR</Text>
            <Text style={[styles.impactScr, { color: z.text }]}>{fmtPct(r.scr)}<Text style={styles.impactZone}>  {ZONE[r.zone].label}</Text></Text>
          </View>
          <View style={styles.impactStats}>
            <Text style={styles.impactStat}>Limit {fmtPct(r.limit)}</Text>
            <Text style={[styles.impactStat, { color: headroom >= 0 ? C.emerald : C.red }]}>{headroom >= 0 ? `${fmtM(headroom)} room` : `${fmtM(Math.abs(headroom))} over`}</Text>
          </View>
        </View>
        <Button label="Review Compliance →" onPress={p.onReview} style={{ marginTop: 8 }} />
      </View>
    </View>
  );
}

// --- small inline controls ---
function MoneyField({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <View style={styles.moneyWrap}>
      <Text style={styles.moneyPre}>£</Text>
      <TextInput value={String(value)} keyboardType="numeric" onChangeText={(t) => onChange(Number(t.replace(/[^0-9.]/g, "")) || 0)} style={styles.moneyInput} />
      <Text style={styles.moneyPre}>m</Text>
    </View>
  );
}
function LengthToggle({ value, onChange }: { value: 1 | 2; onChange: (v: 1 | 2) => void }) {
  return (
    <Pressable onPress={() => onChange(value === 1 ? 2 : 1)} style={styles.lenBtn}>
      <Text style={styles.lenText}>{value} season{value > 1 ? "s" : ""}</Text>
    </Pressable>
  );
}
function BuyClauseControl({
  buyType, buyPrice, assumeExercised, contractLength, onType, onPrice, onAssume, onContract,
}: {
  buyType: BuyType; buyPrice: number; assumeExercised: boolean; contractLength?: number;
  onType: (b: BuyType) => void; onPrice: (v: number) => void; onAssume: (v: boolean) => void; onContract?: (v: number) => void;
}) {
  const label = buyType === "none" ? "No buy clause" : buyType === "option" ? "Option to buy" : "Obligation to buy";
  return (
    <View style={styles.buyRow}>
      <Pressable onPress={() => onType(nextBuyType(buyType))} style={styles.buyTypeBtn}><Text style={styles.buyTypeText}>{label}</Text></Pressable>
      {buyType !== "none" && (
        <>
          <MoneyField value={buyPrice} onChange={onPrice} />
          {onContract && (
            <Pressable onPress={() => onContract(((contractLength ?? 4) % 7) + 1)} style={styles.lenBtn}><Text style={styles.lenText}>{contractLength ?? 4}y deal</Text></Pressable>
          )}
          {buyType === "option" && (
            <Pressable onPress={() => onAssume(!assumeExercised)} style={styles.checkRow}>
              <View style={[styles.checkbox, assumeExercised && styles.checkboxOn]}>{assumeExercised && <Text style={styles.checkMark}>✓</Text>}</View>
              <Text style={styles.checkLabel}>assume exercised</Text>
            </Pressable>
          )}
        </>
      )}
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
  miniLabel: { color: C.textFaint, fontSize: 11, marginTop: 4, marginBottom: 6 },
  addBtn: { backgroundColor: C.emeraldBg, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  addText: { color: C.white, fontSize: 12, fontWeight: "700" },
  empty: { color: C.textFaint, fontSize: 12, marginTop: 4 },
  hint: { color: C.textFaint, fontSize: 11, marginTop: 2, marginBottom: 6 },
  rowBlock: { borderTopColor: C.borderSoft, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, marginTop: 10 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  nameInput: { flex: 1, color: C.text, backgroundColor: C.cardAlt, borderColor: C.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 13 },
  posGroup: { flexDirection: "row", gap: 6, marginTop: 8 },
  posBtn: { flex: 1, borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingVertical: 6, alignItems: "center", backgroundColor: C.cardAlt },
  posBtnActive: { backgroundColor: C.emeraldBg, borderColor: C.emeraldBg },
  posText: { color: C.textDim, fontSize: 12, fontWeight: "700" },
  rowFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center" },
  checkboxOn: { backgroundColor: C.emeraldBg, borderColor: C.emeraldBg },
  checkMark: { color: C.white, fontSize: 12, fontWeight: "800" },
  checkLabel: { color: C.textDim, fontSize: 12 },
  removeText: { color: C.red, fontSize: 12, fontWeight: "600" },
  playerRow: { paddingVertical: 8, borderTopColor: C.borderSoft, borderTopWidth: StyleSheet.hairlineWidth },
  rowSold: { backgroundColor: "rgba(248,113,113,0.06)" },
  rowLoan: { backgroundColor: "rgba(56,189,248,0.06)" },
  playerHead: { flexDirection: "row", alignItems: "center" },
  playerName: { color: C.text, fontSize: 13, fontWeight: "600" },
  playerPos: { color: C.textFaint, fontSize: 11 },
  academy: { color: C.emerald, fontSize: 11 },
  playerMeta: { color: C.textFaint, fontSize: 11, marginTop: 2 },
  toggleGroup: { flexDirection: "row", gap: 6 },
  tBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  tBtnSold: { borderColor: C.redBg, backgroundColor: "rgba(220,38,38,0.2)" },
  tBtnLoan: { borderColor: "#0369a1", backgroundColor: "rgba(56,189,248,0.15)" },
  tBtnText: { color: C.textDim, fontSize: 12, fontWeight: "700" },
  subControls: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" },
  subLabel: { color: C.textDim, fontSize: 12 },
  loanBox: { marginTop: 6 },
  profit: { fontSize: 12, fontWeight: "700" },
  moneyWrap: { flexDirection: "row", alignItems: "center" },
  moneyPre: { color: C.textDim, fontSize: 12 },
  moneyInput: { color: C.text, backgroundColor: C.cardAlt, borderColor: C.border, borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 4, minWidth: 46, textAlign: "right", fontSize: 12, marginHorizontal: 2 },
  lenBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: C.cardAlt },
  lenText: { color: C.textDim, fontSize: 11, fontWeight: "700" },
  buyRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" },
  buyTypeBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: C.cardAlt },
  buyTypeText: { color: C.textDim, fontSize: 11, fontWeight: "700" },
  mvRow: { flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 4 },
  mvNow: { color: C.text, fontSize: 16, fontWeight: "700" },
  mvArrow: { color: C.textFaint, fontSize: 14 },
  mvEnd: { fontSize: 18, fontWeight: "800" },
  mvCaption: { color: C.textFaint, fontSize: 11 },
  impact: { position: "absolute", left: 0, right: 0, bottom: 0, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 22, backgroundColor: C.bgElevated },
  impactTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  impactKicker: { color: C.textFaint, fontSize: 10, letterSpacing: 1, fontWeight: "700" },
  impactScr: { fontSize: 28, fontWeight: "900" },
  impactZone: { fontSize: 12, fontWeight: "700", color: C.textDim },
  impactStats: { alignItems: "flex-end" },
  impactStat: { color: C.textDim, fontSize: 12, fontWeight: "600" },
});
