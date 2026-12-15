"use client";

import React, { useState } from "react";
import type { PricePoint } from "@/lib/types";

function formatUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

export function BondingChart({ history }: { history: PricePoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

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

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-slate-400">Bonding Curve MCap:</span>
          <span className="font-mono font-bold text-[#1CF59F] text-sm">
            {formatUsd(active.point.marketCapUsd)}
          </span>
          <span className="font-mono text-slate-400">
            ({active.point.priceSol.toExponential(3)} SOL)
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          {new Date(active.point.time).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>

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
    </div>
  );
}
