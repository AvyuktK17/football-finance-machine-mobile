import React, { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, Modal, StyleSheet, type LayoutChangeEvent } from "react-native";
import {
  FORMATIONS, FORMATION_IDS, emptyLineup, placeInSlot, addBackup, removeMember,
  reshapeLineup, sanitizeLineup, slotFit, lineupCount,
  type FormationId, type Lineup, type PlayerPosition,
} from "../engine/lineups";
import type { Zone } from "../engine/financialEngine";
import type { RosterEntry } from "../plan";
import { Button } from "../ui";
import { C, ZONE, fmtPct, fmtM } from "../theme";

interface Finance { scr: number; limit: number; zone: Zone; squadValue: number; trackLabel: string }

const rating = (mv: number) => Math.min(99, Math.max(65, 72 + Math.round(mv / 3.5)));
const lastName = (n: string) => n.split(" ").pop() ?? n;

export default function LineupScreen({
  clubName, roster, initial, finance, onSave, onBack,
}: {
  clubName: string;
  roster: RosterEntry[];
  initial: Lineup | null;
  finance?: Finance;
  onSave: (l: Lineup) => void;
  onBack: () => void;
}) {
  const byKey = useMemo(() => new Map(roster.map((r) => [r.key, r])), [roster]);
  const validKeys = useMemo(() => new Set(roster.map((r) => r.key)), [roster]);
  const [lineup, setLineup] = useState<Lineup>(() => sanitizeLineup(initial, validKeys) ?? emptyLineup("433"));
  const [configSlot, setConfigSlot] = useState<number | null>(null);
  const [pitch, setPitch] = useState({ w: 0, h: 0 });

  const formation = FORMATIONS[lineup.formation];
  const xiValue = lineup.slots.reduce((a, k) => a + (k ? byKey.get(k)?.marketValue ?? 0 : 0), 0);

  const onPitchLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setPitch({ w: width, h: height });
  };

  function changeFormation(f: FormationId) {
    setLineup((l) => reshapeLineup(l, f, (k) => byKey.get(k)?.position));
  }
  function autoFill() {
    let l = lineup;
    const slots = FORMATIONS[l.formation].slots;
    for (let i = 0; i < slots.length; i++) {
      if (l.slots[i]) continue;
      const used = new Set(l.slots.filter(Boolean) as string[]);
      const cands = roster.filter((r) => !used.has(r.key)).sort((a, b) => b.marketValue - a.marketValue);
      const pick = cands.find((r) => slotFit(slots[i], r.position) === "ok") ?? cands.find((r) => slotFit(slots[i], r.position) === "soft");
      if (pick) l = placeInSlot(l, i, pick.key);
    }
    setLineup(l);
  }

  const NODE = 58;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.h1}>{clubName} — Lineup</Text>
            <Text style={styles.sub}>Post-transfer squad · {lineupCount(lineup)}/11 · XI £{Math.round(xiValue)}m</Text>
          </View>
          <Pressable onPress={onBack} style={styles.changeBtn}><Text style={styles.changeText}>Back</Text></Pressable>
        </View>

        {/* Read-only compliance mini gauge */}
        {finance && (
          <View style={[styles.gauge, { borderColor: ZONE[finance.zone].border, backgroundColor: ZONE[finance.zone].soft }]}>
            <View style={styles.gaugeTop}>
              <Text style={styles.gaugeLabel}>Squad Cost Ratio (from your plan)</Text>
              <Text style={[styles.gaugeScr, { color: ZONE[finance.zone].text }]}>{fmtPct(finance.scr)}</Text>
            </View>
            <View style={styles.gaugeTrack}>
              <View style={[styles.gaugeFill, { width: `${Math.min(100, finance.scr * 100)}%`, backgroundColor: ZONE[finance.zone].bar }]} />
            </View>
            <Text style={styles.gaugeMeta}>{ZONE[finance.zone].label} · limit {finance.trackLabel} · squad {fmtM(finance.squadValue)}</Text>
          </View>
        )}

        {/* Formation + actions */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.formRow}>
          {FORMATION_IDS.map((f) => (
            <Pressable key={f} onPress={() => changeFormation(f)} style={[styles.formBtn, lineup.formation === f && styles.formBtnActive]}>
              <Text style={[styles.formText, lineup.formation === f && { color: C.white }]}>{FORMATIONS[f].name}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.actions}>
          <Pressable onPress={autoFill} style={styles.actionPrimary}><Text style={styles.actionPrimaryText}>✨ Auto-fill Best XI</Text></Pressable>
          <Pressable onPress={() => setLineup(emptyLineup(lineup.formation))} style={styles.actionGhost}><Text style={styles.actionGhostText}>Clear</Text></Pressable>
        </View>

        {/* Pitch */}
        <View style={styles.pitch} onLayout={onPitchLayout}>
          <PitchLines />
          {pitch.w > 0 && formation.slots.map((slot, i) => {
            const key = lineup.slots[i];
            const entry = key ? byKey.get(key) : undefined;
            const warn = !!entry && slotFit(slot, entry.position) === "soft";
            const backups = lineup.subs[i] ?? [];
            const primary = backups[0] ? byKey.get(backups[0]) : undefined;
            const left = (slot.x / 100) * pitch.w - NODE / 2;
            const top = (slot.y / 100) * pitch.h - NODE / 2 - 6;
            return (
              <Pressable key={slot.id} onPress={() => setConfigSlot(i)} style={[styles.node, { left, top, width: NODE }]}>
                <View style={[styles.avatar, { borderColor: entry ? (warn ? C.red : C.emerald) : C.border, backgroundColor: entry ? "#0d121c" : "rgba(0,0,0,0.35)" }]}>
                  {entry ? (
                    <>
                      <Text style={styles.avatarName}>{lastName(entry.name).slice(0, 8)}</Text>
                      <Text style={styles.avatarRating}>★{rating(entry.marketValue)}</Text>
                    </>
                  ) : (
                    <Text style={styles.avatarPlus}>＋</Text>
                  )}
                </View>
                <Text style={[styles.nodeLabel, { color: warn ? C.red : C.indigo }]}>{slot.label}{warn ? " ⚠" : ""}</Text>
                {entry && (
                  primary ? (
                    <Text style={styles.subPill} numberOfLines={1}>⇄ {lastName(primary.name)}{backups.length > 1 ? ` +${backups.length - 1}` : ""}</Text>
                  ) : (
                    <Text style={styles.subPillEmpty}>+ sub</Text>
                  )
                )}
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.tip}>Tap any position to set its starter and backup hierarchy.</Text>

        <Button label="Save lineup" onPress={() => onSave(lineup)} style={{ marginTop: 8 }} />
        <Button label="← Back to compliance" tone="ghost" onPress={onBack} style={{ marginTop: 10, marginBottom: 30 }} />
      </ScrollView>

      {/* Slot config modal */}
      <Modal visible={configSlot !== null} transparent animationType="slide" onRequestClose={() => setConfigSlot(null)}>
        {configSlot !== null && (
          <SlotConfig
            slotIndex={configSlot}
            lineup={lineup}
            roster={roster}
            byKey={byKey}
            onChange={setLineup}
            onClose={() => setConfigSlot(null)}
          />
        )}
      </Modal>
    </View>
  );
}

function SlotConfig({
  slotIndex, lineup, roster, byKey, onChange, onClose,
}: {
  slotIndex: number;
  lineup: Lineup;
  roster: RosterEntry[];
  byKey: Map<string, RosterEntry>;
  onChange: (l: Lineup) => void;
  onClose: () => void;
}) {
  const slot = FORMATIONS[lineup.formation].slots[slotIndex];
  const starterKey = lineup.slots[slotIndex];
  const starter = starterKey ? byKey.get(starterKey) : undefined;
  const backups = lineup.subs[slotIndex] ?? [];
  const assignedHere = new Set([starterKey, ...backups].filter(Boolean) as string[]);
  const pool = roster.filter((r) => !assignedHere.has(r.key)).sort((a, b) => b.marketValue - a.marketValue);

  return (
    <View style={styles.modalWrap}>
      <View style={styles.sheet}>
        <View style={styles.sheetHead}>
          <Text style={styles.sheetTitle}>Position: <Text style={{ color: C.indigo }}>{slot.label}</Text></Text>
          <Pressable onPress={onClose} style={styles.sheetClose}><Text style={styles.sheetCloseText}>✕</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={styles.grp}>STARTER</Text>
          {starter ? (
            <View style={styles.assignRow}>
              <Text style={styles.assignName}>{starter.name}  <Text style={styles.assignMeta}>{starter.position} · ★{rating(starter.marketValue)} · {fmtM(starter.marketValue)}</Text></Text>
              <Pressable onPress={() => onChange(removeMember(lineup, slotIndex, starter.key))} style={styles.miniDanger}><Text style={styles.miniDangerText}>Remove</Text></Pressable>
            </View>
          ) : (
            <Text style={styles.emptyBox}>No starter assigned.</Text>
          )}

          <Text style={styles.grp}>BACKUPS (top = first sub)</Text>
          {backups.length === 0 && <Text style={styles.emptyBox}>No backups yet.</Text>}
          {backups.map((subId, i) => {
            const sub = byKey.get(subId);
            if (!sub) return null;
            return (
              <View key={subId} style={styles.assignRow}>
                <Text style={styles.assignName}><Text style={styles.subIdx}>Sub {i + 1}</Text>  {sub.name}  <Text style={styles.assignMeta}>{sub.position} · ★{rating(sub.marketValue)}</Text></Text>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Pressable onPress={() => onChange(placeInSlot(lineup, slotIndex, sub.key))} style={styles.miniOk}><Text style={styles.miniOkText}>Promote</Text></Pressable>
                  <Pressable onPress={() => onChange(removeMember(lineup, slotIndex, sub.key))} style={styles.miniDanger}><Text style={styles.miniDangerText}>Remove</Text></Pressable>
                </View>
              </View>
            );
          })}

          <Text style={styles.grp}>ASSIGN FROM SQUAD</Text>
          {pool.map((pl) => {
            const fit = slotFit(slot, pl.position);
            return (
              <View key={pl.key} style={styles.poolRow}>
                <Text style={styles.poolName} numberOfLines={1}>
                  {pl.name} <Text style={styles.assignMeta}>{pl.position}</Text>
                  {fit === "hard" ? <Text style={styles.fitBad}>  ✗ can’t play here</Text> : fit === "soft" ? <Text style={styles.fitSoft}>  ⚠ off-position</Text> : null}
                </Text>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Pressable disabled={fit === "hard"} onPress={() => onChange(placeInSlot(lineup, slotIndex, pl.key))} style={[styles.miniOk, fit === "hard" && { opacity: 0.3 }]}><Text style={styles.miniOkText}>Starter</Text></Pressable>
                  <Pressable onPress={() => onChange(addBackup(lineup, slotIndex, pl.key))} style={styles.miniSub}><Text style={styles.miniSubText}>Sub</Text></Pressable>
                </View>
              </View>
            );
          })}
        </ScrollView>
        <View style={styles.sheetFoot}>
          <Pressable onPress={onClose} style={styles.doneBtn}><Text style={styles.doneText}>Done</Text></Pressable>
        </View>
      </View>
    </View>
  );
}

function PitchLines() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={styles.pLineMid} />
      <View style={styles.pCircle} />
      <View style={styles.pBoxTop} />
      <View style={styles.pBoxBottom} />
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
  gauge: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  gaugeTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  gaugeLabel: { color: C.textDim, fontSize: 11, fontWeight: "600" },
  gaugeScr: { fontSize: 16, fontWeight: "900" },
  gaugeTrack: { height: 8, backgroundColor: "#1b2234", borderRadius: 4, overflow: "hidden", marginTop: 6 },
  gaugeFill: { height: "100%" },
  gaugeMeta: { color: C.textFaint, fontSize: 11, marginTop: 6 },
  formRow: { gap: 6, paddingVertical: 2 },
  formBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: C.cardAlt },
  formBtnActive: { backgroundColor: "#4f46e5", borderColor: "#4f46e5" },
  formText: { color: C.textDim, fontSize: 12, fontWeight: "700" },
  actions: { flexDirection: "row", gap: 8, marginTop: 10 },
  actionPrimary: { flex: 1, backgroundColor: C.emeraldBg, borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  actionPrimaryText: { color: C.white, fontSize: 13, fontWeight: "700" },
  actionGhost: { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18, alignItems: "center" },
  actionGhostText: { color: C.textDim, fontSize: 13, fontWeight: "700" },
  pitch: { width: "100%", aspectRatio: 68 / 96, borderRadius: 20, marginTop: 14, borderWidth: 1, borderColor: "rgba(52,211,153,0.2)", backgroundColor: "#0b1614", overflow: "hidden" },
  pLineMid: { position: "absolute", left: 12, right: 12, top: "50%", height: 1, backgroundColor: "rgba(52,211,153,0.15)" },
  pCircle: { position: "absolute", left: "35%", right: "35%", top: "42%", bottom: "42%", borderRadius: 999, borderWidth: 1, borderColor: "rgba(52,211,153,0.15)" },
  pBoxTop: { position: "absolute", left: "22%", right: "22%", top: 0, height: "16%", borderWidth: 1, borderTopWidth: 0, borderColor: "rgba(52,211,153,0.15)" },
  pBoxBottom: { position: "absolute", left: "22%", right: "22%", bottom: 0, height: "16%", borderWidth: 1, borderBottomWidth: 0, borderColor: "rgba(52,211,153,0.15)" },
  node: { position: "absolute", alignItems: "center" },
  avatar: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  avatarName: { color: C.text, fontSize: 9, fontWeight: "800" },
  avatarRating: { color: C.emerald, fontSize: 8, fontWeight: "700", marginTop: 1 },
  avatarPlus: { color: C.textFaint, fontSize: 20 },
  nodeLabel: { fontSize: 8, fontWeight: "800", marginTop: 2 },
  subPill: { color: C.sky, fontSize: 8, fontWeight: "700", marginTop: 1, maxWidth: 64 },
  subPillEmpty: { color: C.textFaint, fontSize: 8, marginTop: 1 },
  tip: { color: C.textFaint, fontSize: 11, textAlign: "center", marginTop: 12 },
  // modal
  modalWrap: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: { backgroundColor: C.bgElevated, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "85%", borderWidth: 1, borderColor: C.border },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomColor: C.border, borderBottomWidth: StyleSheet.hairlineWidth },
  sheetTitle: { color: C.text, fontSize: 16, fontWeight: "800" },
  sheetClose: { padding: 6 },
  sheetCloseText: { color: C.textDim, fontSize: 16 },
  grp: { color: C.textFaint, fontSize: 10, fontWeight: "700", letterSpacing: 1, marginTop: 14, marginBottom: 6 },
  assignRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.card, borderRadius: 10, padding: 10, marginBottom: 6 },
  assignName: { color: C.text, fontSize: 13, fontWeight: "600", flex: 1, marginRight: 8 },
  assignMeta: { color: C.textFaint, fontSize: 11, fontWeight: "400" },
  subIdx: { color: C.sky, fontSize: 10, fontWeight: "800" },
  emptyBox: { color: C.textFaint, fontSize: 12, padding: 12, borderWidth: 1, borderColor: C.border, borderStyle: "dashed", borderRadius: 10, textAlign: "center" },
  poolRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8, borderBottomColor: C.borderSoft, borderBottomWidth: StyleSheet.hairlineWidth },
  poolName: { color: C.text, fontSize: 13, flex: 1, marginRight: 8 },
  fitBad: { color: C.red, fontSize: 10 },
  fitSoft: { color: C.amber, fontSize: 10 },
  miniOk: { backgroundColor: "rgba(5,150,105,0.2)", borderColor: "rgba(52,211,153,0.4)", borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5 },
  miniOkText: { color: C.emerald, fontSize: 11, fontWeight: "700" },
  miniSub: { backgroundColor: "rgba(56,189,248,0.15)", borderColor: "rgba(56,189,248,0.4)", borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5 },
  miniSubText: { color: C.sky, fontSize: 11, fontWeight: "700" },
  miniDanger: { backgroundColor: "rgba(220,38,38,0.15)", borderColor: "rgba(248,113,113,0.35)", borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5 },
  miniDangerText: { color: C.red, fontSize: 11, fontWeight: "700" },
  sheetFoot: { padding: 12, borderTopColor: C.border, borderTopWidth: StyleSheet.hairlineWidth },
  doneBtn: { backgroundColor: "#4f46e5", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  doneText: { color: C.white, fontSize: 14, fontWeight: "700" },
});
