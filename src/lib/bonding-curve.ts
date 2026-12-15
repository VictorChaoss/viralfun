/**
 * Constant-product virtual AMM bonding curve math (Pump / Meteora DBC style).
 * - Total token supply: 1,000,000,000 (1B)
 * - Virtual SOL reserves start at 30 SOL
 * - Virtual Token reserves start at 1,073,000,000 tokens
 * - Graduation target: 85 real SOL collected -> migrates to Meteora DAMM / Raydium
 * - Creator fee: 1.00% (100 bps) on every buy & sell, streamed directly to the verified original creator vault.
 */

export const SOL_PRICE_USD = 180; // Reference SOL/USD rate matching brand graphics ($5,112 / 28.4 SOL = $180)
export const TOTAL_SUPPLY = 1_000_000_000;
export const INITIAL_VIRTUAL_SOL = 30;
export const INITIAL_VIRTUAL_TOKENS = 1_073_000_000;
export const GRADUATION_SOL = 85;
export const CREATOR_FEE_RATE = 0.01; // 1% creator fee

export interface CurveState {
  virtualSolReserves: number;
  virtualTokenReserves: number;
  realSolReserves: number;
  graduationSol: number;
}

export function getSpotPriceSol(state: Pick<CurveState, "virtualSolReserves" | "virtualTokenReserves">): number {
  return state.virtualSolReserves / state.virtualTokenReserves;
}

export function getMarketCapUsd(state: Pick<CurveState, "virtualSolReserves" | "virtualTokenReserves">): number {
  return getSpotPriceSol(state) * TOTAL_SUPPLY * SOL_PRICE_USD;
}

export function getBondingProgressPct(state: Pick<CurveState, "realSolReserves" | "graduationSol">): number {
  return Math.min(100, Math.max(0, (state.realSolReserves / state.graduationSol) * 100));
}

export interface TradeQuote {
  side: "buy" | "sell";
  solAmount: number;
  tokenAmount: number;
  creatorFeeSol: number;
  newVirtualSolReserves: number;
  newVirtualTokenReserves: number;
  newRealSolReserves: number;
  newPriceSol: number;
  newMarketCapUsd: number;
  priceImpactPct: number;
  graduated: boolean;
}

export function quoteBuy(state: CurveState, solInput: number): TradeQuote {
  if (solInput <= 0 || !Number.isFinite(solInput)) {
    throw new Error("SOL amount must be greater than 0");
  }
  const creatorFeeSol = solInput * CREATOR_FEE_RATE;
  const netSolIn = solInput - creatorFeeSol;

  const k = state.virtualSolReserves * state.virtualTokenReserves;
  const newVirtualSolReserves = state.virtualSolReserves + netSolIn;
  const newVirtualTokenReserves = k / newVirtualSolReserves;
  const tokenAmount = state.virtualTokenReserves - newVirtualTokenReserves;

  const oldPrice = getSpotPriceSol(state);
  const newPriceSol = newVirtualSolReserves / newVirtualTokenReserves;
  const priceImpactPct = ((newPriceSol - oldPrice) / oldPrice) * 100;
  const newRealSolReserves = state.realSolReserves + netSolIn;

  return {
    side: "buy",
    solAmount: solInput,
    tokenAmount,
    creatorFeeSol,
    newVirtualSolReserves,
    newVirtualTokenReserves,
    newRealSolReserves,
    newPriceSol,
    newMarketCapUsd: newPriceSol * TOTAL_SUPPLY * SOL_PRICE_USD,
    priceImpactPct,
    graduated: newRealSolReserves >= state.graduationSol,
  };
}

export function quoteSell(state: CurveState, tokenInput: number): TradeQuote {
  if (tokenInput <= 0 || !Number.isFinite(tokenInput)) {
    throw new Error("Token amount must be greater than 0");
  }
  const k = state.virtualSolReserves * state.virtualTokenReserves;
  const newVirtualTokenReserves = state.virtualTokenReserves + tokenInput;
  const newVirtualSolReserves = k / newVirtualTokenReserves;
  const grossSolOut = state.virtualSolReserves - newVirtualSolReserves;

  if (grossSolOut > state.realSolReserves + 0.0001) {
    throw new Error("Sell size exceeds current bonding curve liquidity");
  }

  const creatorFeeSol = grossSolOut * CREATOR_FEE_RATE;
  const netSolOut = Math.max(0, grossSolOut - creatorFeeSol);
  const oldPrice = getSpotPriceSol(state);
  const newPriceSol = newVirtualSolReserves / newVirtualTokenReserves;
  const priceImpactPct = Math.abs(((newPriceSol - oldPrice) / oldPrice) * 100);
  const newRealSolReserves = Math.max(0, state.realSolReserves - grossSolOut);

  return {
    side: "sell",
    solAmount: netSolOut,
    tokenAmount: tokenInput,
    creatorFeeSol,
    newVirtualSolReserves,
    newVirtualTokenReserves,
    newRealSolReserves,
    newPriceSol,
    newMarketCapUsd: newPriceSol * TOTAL_SUPPLY * SOL_PRICE_USD,
    priceImpactPct,
    graduated: newRealSolReserves >= state.graduationSol,
  };
}
