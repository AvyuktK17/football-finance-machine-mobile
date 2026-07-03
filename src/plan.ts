/**
 * plan.ts — mobile-side plan row shapes + mappers into the pure engine.
 * All financial math stays in src/engine; this only translates UI rows.
 */
import type {
  WindowId,
  PlannedSigning,
  PlannedSale,
  LoanOut,
  LoanIn,
  BuyClause,
} from "./engine/forwardPlanner";
import type { Player } from "./data/clubs";

export type Pos = "GK" | "DF" | "MF" | "FW";
export type BuyType = "none" | "option" | "obligation";

export interface SigningRow {
  id: number;
  window: WindowId;
  fee: number;
  weeklyWage: number;
  contractLength: number;
  isFree: boolean;
  position: Pos;
  label: string;
}
export interface SaleRow {
  name: string;
  window: WindowId;
  saleFee: number;
}
export interface LoanOutRow {
  name: string;
  window: WindowId;
  loanFee: number;
  wageCoveredPct: number; // 0..1
  lengthSeasons: 1 | 2;
  buyType: BuyType;
  buyPrice: number;
  assumeExercised: boolean;
}
export interface LoanInRow {
  id: number;
  window: WindowId;
  weeklyWage: number;
  wageSharePct: number; // 0..1
  loanFee: number;
  lengthSeasons: 1 | 2;
  buyType: BuyType;
  buyPrice: number;
  buyContract: number;
  assumeExercised: boolean;
  position: Pos;
  label: string;
}

/** Roster entry for the lineup builder (post-transfer, owned & available). */
export interface RosterEntry {
  key: string;
  name: string;
  position: Pos;
  marketValue: number;
  tag: "squad" | "signing" | "loan-in";
}

function rowBuyClause(r: { buyType: BuyType; buyPrice: number; assumeExercised: boolean; buyContract?: number }): BuyClause | undefined {
  if (r.buyType === "none") return undefined;
  return { type: r.buyType, price: r.buyPrice, assumeExercised: r.assumeExercised, contractLength: r.buyContract };
}

export const toPlannedSignings = (rows: SigningRow[]): PlannedSigning[] =>
  rows.map((s) => ({
    window: s.window,
    fee: s.isFree ? 0 : s.fee,
    weeklyWage: s.weeklyWage,
    contractLength: s.contractLength,
    isFree: s.isFree,
    marketValue: s.isFree ? 0 : s.fee,
    position: s.position,
    label: s.label,
  }));

export const toPlannedSales = (rows: SaleRow[]): PlannedSale[] =>
  rows.map((s) => ({ window: s.window, name: s.name, saleFee: s.saleFee }));

export const toLoansOut = (rows: LoanOutRow[]): LoanOut[] =>
  rows.map((l) => ({
    window: l.window,
    name: l.name,
    loanFee: l.loanFee,
    wageCoveredPct: l.wageCoveredPct,
    lengthSeasons: l.lengthSeasons,
    buyClause: rowBuyClause(l),
  }));

export const toLoansIn = (rows: LoanInRow[]): LoanIn[] =>
  rows.map((l) => ({
    window: l.window,
    weeklyWage: l.weeklyWage,
    wageSharePct: l.wageSharePct,
    loanFee: l.loanFee,
    lengthSeasons: l.lengthSeasons,
    buyClause: rowBuyClause(l),
    marketValue: l.buyPrice,
    position: l.position,
    label: l.label,
  }));

/** Post-transfer roster for the lineup builder: sold + loaned-out removed, signings + loans-in added. */
export function buildRoster(
  players: Player[],
  signings: SigningRow[],
  loansIn: LoanInRow[],
  soldNames: Set<string>,
  loanedOutNames: Set<string>,
): RosterEntry[] {
  return [
    ...players
      .filter((p) => !soldNames.has(p.name) && !loanedOutNames.has(p.name))
      .map((p) => ({ key: p.name, name: p.name, position: p.position, marketValue: p.marketValue, tag: "squad" as const })),
    ...signings.map((s, i) => ({
      key: `sig:${s.id}`,
      name: s.label || `Signing ${i + 1}`,
      position: s.position,
      marketValue: s.isFree ? 0 : s.fee,
      tag: "signing" as const,
    })),
    ...loansIn.map((l, i) => ({
      key: `loanin:${l.id}`,
      name: l.label || `Loan-in ${i + 1}`,
      position: l.position,
      marketValue: l.buyPrice || 10,
      tag: "loan-in" as const,
    })),
  ];
}
