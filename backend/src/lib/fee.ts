import { mulFloor } from "./money.js";

export const FEE_RATES = {
  MAKER: 0.001, // 0.1% — lower fee for liquidity providers
  TAKER: 0.002, // 0.2% — higher fee for liquidity takers
};

/**
 * The fee is a share of what the user receives, in that same asset:
 * a buyer pays it in the base asset (SOL), a seller in the quote asset (USD).
 */
export function calculateFee(received: number, fillType: "MAKER" | "TAKER"): number {
  return mulFloor(received, FEE_RATES[fillType]);
}
