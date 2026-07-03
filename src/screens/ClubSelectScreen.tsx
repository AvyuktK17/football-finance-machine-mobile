import React, { useMemo } from "react";
import { ScrollView, View, Text, Pressable, StyleSheet } from "react-native";
import { CLUBS, getYear, toClubState } from "../data/clubs";
import { computeScr } from "../engine/financialEngine";
import { C, ZONE, fmtPct } from "../theme";

const DATA_STATUS: Record<string, { label: string; color: string }> = {
  verified: { label: "Audited", color: C.emerald },
  estimate: { label: "Estimated", color: C.amber },
  provisional: { label: "Model-derived", color: C.red },
};

export default function ClubSelectScreen({ onSelect }: { onSelect: (clubId: string) => void }) {
  const rows = useMemo(
    () =>
      CLUBS.map((c) => {
        const y = getYear(c, c.defaultYearId);
        return { club: c, year: y, result: computeScr(toClubState(y)) };
      }).sort((a, b) => a.result.scr - b.result.scr),
    [],
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.kicker}>SQUAD COST RATIO SIMULATOR · 2026/27</Text>
        <Text style={styles.title}>Football Finance Machine</Text>
        <Text style={styles.subtitle}>Build a transfer plan. Test it against UEFA and Premier League cost rules.</Text>
        <Text style={styles.cta}>Choose your club to begin</Text>
      </View>

      {rows.map((row) => {
        const z = ZONE[row.result.zone];
        const ds = DATA_STATUS[row.year.status] ?? DATA_STATUS.estimate;
        return (
          <Pressable
            key={row.club.id}
            onPress={() => onSelect(row.club.id)}
            style={({ pressed }) => [styles.card, { borderColor: pressed ? C.textFaint : C.border }]}
          >
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.clubName}>{row.club.shortName}</Text>
                <Text style={styles.clubFull}>{row.club.name}</Text>
              </View>
              <View style={[styles.dot, { backgroundColor: z.bar }]} />
            </View>

            <View style={styles.scrRow}>
              <Text style={[styles.scr, { color: z.text }]}>{fmtPct(row.result.scr)}</Text>
              <Text style={styles.scrMeta}>SCR · limit {fmtPct(row.result.limit)}</Text>
            </View>
            <Text style={[styles.status, { color: z.text }]}>{z.label}</Text>

            <View style={styles.badges}>
              <View style={[styles.badge, { borderColor: ds.color + "55" }]}><Text style={[styles.badgeText, { color: ds.color }]}>{ds.label}</Text></View>
              <View style={[styles.badge, { borderColor: C.sky + "55" }]}><Text style={[styles.badgeText, { color: C.sky }]}>{reliabilityLabel(row.club.squadAsOf.reliability)}</Text></View>
            </View>

            <Text style={styles.plan}>Plan transfers →</Text>
          </Pressable>
        );
      })}

      <Text style={styles.foot}>
        Player-level wages, market values, book values, and amortisation are estimates unless marked otherwise.
      </Text>
    </ScrollView>
  );
}

function reliabilityLabel(r: string): string {
  switch (r) {
    case "primary": return "Audited / Primary";
    case "derived": return "Model-derived";
    case "estimate": return "Estimated";
    default: return "Estimated placeholder";
  }
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  hero: { alignItems: "center", marginVertical: 20 },
  kicker: { color: C.textFaint, fontSize: 10, letterSpacing: 2, fontWeight: "700" },
  title: { color: C.text, fontSize: 28, fontWeight: "900", marginTop: 8, textAlign: "center" },
  subtitle: { color: C.textDim, fontSize: 13, marginTop: 10, textAlign: "center", lineHeight: 19, maxWidth: 320 },
  cta: { color: C.text, fontSize: 13, fontWeight: "700", marginTop: 16 },
  card: { backgroundColor: C.card, borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 12 },
  cardTop: { flexDirection: "row", alignItems: "flex-start" },
  clubName: { color: C.text, fontSize: 17, fontWeight: "800" },
  clubFull: { color: C.textFaint, fontSize: 11, marginTop: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  scrRow: { flexDirection: "row", alignItems: "flex-end", marginTop: 14, gap: 8 },
  scr: { fontSize: 30, fontWeight: "900" },
  scrMeta: { color: C.textFaint, fontSize: 11, marginBottom: 4 },
  status: { fontSize: 12, fontWeight: "700", marginTop: 2 },
  badges: { flexDirection: "row", gap: 6, marginTop: 12, flexWrap: "wrap" },
  badge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontSize: 10, fontWeight: "700" },
  plan: { color: C.emerald, fontSize: 12, fontWeight: "600", marginTop: 14 },
  foot: { color: C.textFaint, fontSize: 11, textAlign: "center", marginTop: 12, lineHeight: 16 },
});
