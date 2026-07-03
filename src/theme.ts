import type { Zone } from "./engine/financialEngine";

/** Shared visual tokens — a controlled dark theme (no neon), mirroring the web app. */
export const C = {
  bg: "#0a0b10",
  bgElevated: "#0e121d",
  card: "#12151d",
  cardAlt: "#0c0f17",
  border: "#23262e",
  borderSoft: "#1a1f2e",
  text: "#ededed",
  textDim: "#9aa0aa",
  textFaint: "#6b7078",
  emerald: "#34d399",
  emeraldBg: "#059669",
  amber: "#fbbf24",
  red: "#f87171",
  redBg: "#dc2626",
  sky: "#38bdf8",
  indigo: "#818cf8",
  white: "#ffffff",
} as const;

export const ZONE = {
  GREEN: { text: C.emerald, bar: C.emerald, label: "Compliant", soft: "rgba(52,211,153,0.10)", border: "rgba(52,211,153,0.30)" },
  YELLOW: { text: C.amber, bar: C.amber, label: "Luxury levy zone", soft: "rgba(251,191,36,0.10)", border: "rgba(251,191,36,0.30)" },
  RED: { text: C.red, bar: C.red, label: "Regulatory breach risk", soft: "rgba(248,113,113,0.10)", border: "rgba(248,113,113,0.30)" },
} as const satisfies Record<Zone, unknown>;

export const fmtPct = (x: number) => (x * 100).toFixed(1) + "%";
export const fmtM = (x: number) => `£${Math.round(x)}m`;
