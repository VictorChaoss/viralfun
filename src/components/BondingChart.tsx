"use client";

import React, { useState } from "react";
import { BarChart3, ExternalLink, TrendingUp } from "lucide-react";
import type { PricePoint } from "@/lib/types";

function formatUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
}

interface BondingChartProps {
  history: PricePoint[];
  mintAddress?: string;
  poolAddress?: string;
  onChain?: boolean;
  cluster?: "devnet" | "mainnet-beta" | "simulated";
  liveMarketCapUsd?: number;
  livePriceSol?: number;
}

export function BondingChart({
  history,
  mintAddress,
  poolAddress,
  onChain,
  cluster,
  liveMarketCapUsd,
  livePriceSol,
}: BondingChartProps) {
  const hasLiveDexChart = Boolean(
    onChain && cluster === "mainnet-beta" && (poolAddress || mintAddress)
  );
  const [chartMode, setChartMode] = useState<"candles" | "curve">(
    hasLiveDexChart ? "candles" : "curve"
  );
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartTarget = poolAddress || mintAddress;
  const dexEmbedUrl = chartTarget
    ? `https://dexscreener.com/solana/${chartTarget}?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=dark&theme=dark&chartStyle=1&chartType=marketCap&interval=1`
    : null;
  const dexExternalUrl = chartTarget
    ? `https://dexscreener.com/solana/${chartTarget}`
    : null;

  const points = history.length >= 2 ? history : [...history, ...history];
  const width = 680;
  const height = 240;
  const padX = 12;
  const padY = 20;

  const prices = points.map((p) => p.marketCapUsd);
  const minVal = Math.min(...prices) * 0.94;
  const maxVal = Math.max(...prices) * 1.04;
  const range = Math.max(1, maxVal - minVal);

  const coords = points.map((p, i) => {
    const x =
      padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((p.marketCapUsd - minVal) / range) * (height - padY * 2);
    return { x, y, point: p };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${
    height - padY
  } L ${coords[0].x.toFixed(1)} ${height - padY} Z`;

  const active =
    hoverIdx !== null && coords[hoverIdx]
      ? coords[hoverIdx]
      : coords[coords.length - 1];

  const displayedMcap =
    hoverIdx !== null && chartMode === "curve"
      ? active.point.marketCapUsd
      : liveMarketCapUsd ?? active.point.marketCapUsd;

  const displayedPriceSol =
    hoverIdx !== null && chartMode === "curve"
      ? active.point.priceSol
      : livePriceSol ?? active.point.priceSol;

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-slate-400">Live Market Cap:</span>
          <span className="font-mono font-bold text-[#1CF59F] text-sm">
            {formatUsd(displayedMcap)}
          </span>
          <span className="font-mono text-slate-400">
            ({displayedPriceSol.toExponential(3)} SOL)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {hasLiveDexChart && (
            <div className="inline-flex rounded-lg bg-[#070D11] border border-white/10 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setChartMode("candles")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                  chartMode === "candles"
                    ? "bg-[#1CF59F]/15 text-[#1CF59F]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <BarChart3 className="w-3 h-3" />
                Live Candles
              </button>
              <button
                type="button"
                onClick={() => setChartMode("curve")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                  chartMode === "curve"
                    ? "bg-[#1CF59F]/15 text-[#1CF59F]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <TrendingUp className="w-3 h-3" />
                Curve
              </button>
            </div>
          )}

          {dexExternalUrl && (
            <a
              href={dexExternalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#070D11] border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-[#1CF59F] hover:border-[#1CF59F]/40 transition"
            >
              DexScreener
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {hasLiveDexChart && chartMode === "candles" && dexEmbedUrl ? (
        <div className="w-full overflow-hidden rounded-xl bg-[#070D11] border border-white/[0.08]">
          <iframe
            src={dexEmbedUrl}
            title="Live Solana Candlestick Chart"
            className="w-full h-[460px] border-0"
            allow="clipboard-write"
          />
        </div>
      ) : (
        <div className="w-full overflow-hidden rounded-xl bg-[#070D11]/90 border border-white/[0.06] p-2">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 select-none"
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="chartMintArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1CF59F" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#1CF59F" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Horizontal reference gridlines */}
            {[0.25, 0.5, 0.75].map((pct) => {
              const y = padY + pct * (height - padY * 2);
              return (
                <line
                  key={pct}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="4 4"
                />
              );
            })}

            <path d={areaPath} fill="url(#chartMintArea)" />
            <path
              d={linePath}
              fill="none"
              stroke="#1CF59F"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Active point marker */}
            <line
              x1={active.x}
              x2={active.x}
              y1={padY}
              y2={height - padY}
              stroke="rgba(28,245,159,0.28)"
              strokeDasharray="3 3"
            />
            <circle
              cx={active.x}
              cy={active.y}
              r="5.5"
              fill="#1CF59F"
              stroke="#05120C"
              strokeWidth="2"
            />

            {/* Invisible hover columns */}
            {coords.map((c, idx) => (
              <rect
                key={idx}
                x={c.x - width / coords.length / 2}
                y={0}
                width={width / coords.length}
                height={height}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}
