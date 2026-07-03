import React from "react";
import { Text, View, Pressable, TextInput, StyleSheet, type StyleProp, type ViewStyle, type TextStyle } from "react-native";
import { C } from "./theme";

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({ label, color = C.textDim, bg = "transparent", border }: { label: string; color?: string; bg?: string; border?: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: border ?? color + "55" }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function Button({
  label, onPress, tone = "primary", disabled, style,
}: { label: string; onPress: () => void; tone?: "primary" | "ghost" | "danger"; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const bg = tone === "primary" ? C.emeraldBg : "transparent";
  const bd = tone === "ghost" ? C.border : tone === "danger" ? "rgba(248,113,113,0.4)" : C.emeraldBg;
  const col = tone === "primary" ? C.white : tone === "danger" ? C.red : C.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: bd, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: col }]}>{label}</Text>
    </Pressable>
  );
}

/** +/- numeric stepper (no native slider dependency). */
export function Stepper({
  label, value, min, max, step, display, onChange,
}: { label: string; value: number; min: number; max: number; step: number; display: string; onChange: (v: number) => void }) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  return (
    <View style={styles.stepperRow}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperControls}>
        <Pressable onPress={() => onChange(clamp(value - step))} style={styles.stepBtn}>
          <Text style={styles.stepBtnText}>−</Text>
        </Pressable>
        <Text style={styles.stepperValue}>{display}</Text>
        <Pressable onPress={() => onChange(clamp(value + step))} style={styles.stepBtn}>
          <Text style={styles.stepBtnText}>＋</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function NumberField({ label, value, onChange, suffix }: { label: string; value: number; onChange: (v: number) => void; suffix?: string }) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.fieldInputWrap}>
        <TextInput
          value={String(value)}
          keyboardType="numeric"
          onChangeText={(t) => onChange(Number(t.replace(/[^0-9.]/g, "")) || 0)}
          style={styles.fieldInput}
          placeholderTextColor={C.textFaint}
        />
        {suffix ? <Text style={styles.fieldSuffix}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

export function Row({ left, right, tone }: { left: string; right: string; tone?: string }) {
  return (
    <View style={styles.kvRow}>
      <Text style={styles.kvLeft}>{left}</Text>
      <Text style={[styles.kvRight, tone ? { color: tone } : null]}>{right}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: 16, padding: 16 },
  badge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, alignSelf: "flex-start" },
  badgeText: { fontSize: 10, fontWeight: "700" } as TextStyle,
  button: { borderWidth: 1, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  buttonText: { fontSize: 14, fontWeight: "700" } as TextStyle,
  stepperRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: 5 },
  stepperLabel: { color: C.textDim, fontSize: 13, flexShrink: 1 },
  stepperControls: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepBtn: { width: 30, height: 30, borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: C.cardAlt, alignItems: "center", justifyContent: "center" },
  stepBtnText: { color: C.text, fontSize: 18, fontWeight: "700", lineHeight: 20 },
  stepperValue: { color: C.text, fontSize: 13, fontWeight: "700", minWidth: 78, textAlign: "center" },
  fieldRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: 5 },
  fieldInputWrap: { flexDirection: "row", alignItems: "center", gap: 4 },
  fieldInput: { color: C.text, backgroundColor: C.cardAlt, borderColor: C.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, minWidth: 70, textAlign: "right", fontSize: 13 },
  fieldSuffix: { color: C.textDim, fontSize: 13 },
  kvRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6, borderBottomColor: C.borderSoft, borderBottomWidth: StyleSheet.hairlineWidth },
  kvLeft: { color: C.textDim, fontSize: 13 },
  kvRight: { color: C.text, fontSize: 13, fontWeight: "700" },
});
