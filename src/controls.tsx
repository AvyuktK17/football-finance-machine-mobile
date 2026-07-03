import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { WINDOWS, SEASON_LABELS, type WindowId, type EuropeTier } from "./engine/forwardPlanner";
import type { Zone } from "./engine/financialEngine";
import { C, ZONE, fmtPct } from "./theme";

export const windowShort = (w: WindowId) => WINDOWS.find((x) => x.id === w)!.short;
export const nextWindow = (w: WindowId): WindowId => WINDOWS[(WINDOWS.findIndex((x) => x.id === w) + 1) % WINDOWS.length].id;

/** A window chip that cycles Sum26 → Jan27 → … → Jan29 on tap. */
export function WindowChip({ window, onChange }: { window: WindowId; onChange: (w: WindowId) => void }) {
  return (
    <Pressable onPress={() => onChange(nextWindow(window))} style={styles.winChip}>
      <Text style={styles.winChipText}>{windowShort(window)}</Text>
    </Pressable>
  );
}

/** Row of 6 window buttons to pick the "active" window for new adds. */
export function WindowPicker({ value, onChange }: { value: WindowId; onChange: (w: WindowId) => void }) {
  return (
    <View style={styles.winGrid}>
      {WINDOWS.map((w) => (
        <Pressable key={w.id} onPress={() => onChange(w.id)} style={[styles.winCell, value === w.id && styles.winCellActive]}>
          <Text style={[styles.winCellText, value === w.id && { color: C.white }]}>{w.short}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** 3 season tabs showing each projected season's SCR + zone. */
export function SeasonTabs({
  seasons, selected, onSelect,
}: { seasons: { scr: number; zone: Zone }[]; selected: number; onSelect: (i: number) => void }) {
  return (
    <View style={styles.seasonRow}>
      {seasons.map((s, i) => {
        const z = ZONE[s.zone];
        const active = i === selected;
        return (
          <Pressable key={i} onPress={() => onSelect(i)} style={[styles.seasonTab, active && { borderColor: C.textFaint, backgroundColor: C.card }]}>
            <Text style={styles.seasonLabel}>{SEASON_LABELS[i]}</Text>
            <Text style={[styles.seasonScr, { color: z.text }]}>{fmtPct(s.scr)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Generic segmented control. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { key: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.seg}>
      {options.map((o) => (
        <Pressable key={o.key} onPress={() => onChange(o.key)} style={[styles.segBtn, value === o.key && styles.segBtnActive]}>
          <Text style={[styles.segText, value === o.key && { color: C.white }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const TIER_META: Record<EuropeTier, { label: string; color: string }> = {
  NONE: { label: "No Europe", color: C.textFaint },
  UCL: { label: "⭐ UCL", color: C.indigo },
  UEL_UECL: { label: "🟠 UEL/UECL", color: "#fb923c" },
};

/** 3 per-season Europe tier chips that cycle on tap. */
export function TierChips({ tiers, onCycle }: { tiers: EuropeTier[]; onCycle: (i: number) => void }) {
  return (
    <View style={styles.tierRow}>
      {tiers.map((t, i) => {
        const m = TIER_META[t];
        return (
          <Pressable key={i} onPress={() => onCycle(i)} style={[styles.tierChip, { borderColor: m.color + "66" }]}>
            <Text style={styles.tierSeason}>{SEASON_LABELS[i].slice(2)}</Text>
            <Text style={[styles.tierLabel, { color: m.color }]}>{m.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  winChip: { borderWidth: 1, borderColor: C.border, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: C.cardAlt },
  winChipText: { color: C.sky, fontSize: 11, fontWeight: "700" },
  winGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  winCell: { borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: C.cardAlt },
  winCellActive: { backgroundColor: C.emeraldBg, borderColor: C.emeraldBg },
  winCellText: { color: C.textDim, fontSize: 12, fontWeight: "700" },
  seasonRow: { flexDirection: "row", gap: 8 },
  seasonTab: { flex: 1, borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingVertical: 8, alignItems: "center", backgroundColor: C.cardAlt },
  seasonLabel: { color: C.textFaint, fontSize: 10, fontWeight: "600" },
  seasonScr: { fontSize: 16, fontWeight: "900", marginTop: 2 },
  seg: { flexDirection: "row", gap: 6 },
  segBtn: { flex: 1, borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingVertical: 7, alignItems: "center", backgroundColor: C.cardAlt },
  segBtnActive: { backgroundColor: C.emeraldBg, borderColor: C.emeraldBg },
  segText: { color: C.textDim, fontSize: 12, fontWeight: "700" },
  tierRow: { flexDirection: "row", gap: 6 },
  tierChip: { flex: 1, borderWidth: 1, borderRadius: 8, paddingVertical: 6, alignItems: "center", backgroundColor: C.cardAlt },
  tierSeason: { color: C.textFaint, fontSize: 9 },
  tierLabel: { fontSize: 11, fontWeight: "700", marginTop: 1 },
});
