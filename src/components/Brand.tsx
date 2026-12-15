"use client";

import React from "react";
import type { Platform } from "@/lib/types";

export function ViralLogo({
  size = "md",
  showWordmark = true,
}: {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
}) {
  const iconDims =
    size === "sm" ? "w-7 h-7" : size === "lg" ? "w-11 h-11" : "w-8 h-8";
  const textSize =
    size === "sm"
      ? "text-xl"
      : size === "lg"
      ? "text-4xl"
      : "text-2xl";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {/* Exact mint speech bubble icon from viral.fun brand assets */}
      <svg
        viewBox="0 0 44 42"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDims} drop-shadow-[0_0_14px_rgba(28,245,159,0.5)]`}
      >
        <path
          d="M7.5 3C3.91015 3 1 5.91015 1 9.5V26.5C1 30.0899 3.91015 33 7.5 33H8.5V39.2C8.5 40.25 9.72 40.82 10.52 40.14L19.2 33H36.5C40.0899 33 43 30.0899 43 26.5V9.5C43 5.91015 40.0899 3 36.5 3H7.5Z"
          fill="#1CF59F"
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display font-bold tracking-tight leading-none ${textSize}`}
        >
          <span className="text-white">viral</span>
          <span className="text-[#1CF59F]">.fun</span>
        </span>
      )}
    </span>
  );
}

export function NowLiveBadge({ solid = true }: { solid?: boolean }) {
  return (
    <span
      className={
        solid
          ? "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1CF59F] text-[#05120C] text-[11px] font-bold tracking-wider uppercase shadow-[0_0_20px_rgba(28,245,159,0.45)]"
          : "inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#1CF59F]/50 bg-[#1CF59F]/10 text-[#1CF59F] text-[11px] font-bold tracking-wider uppercase"
      }
    >
      <span
        className={
          solid
            ? "w-1.5 h-1.5 rounded-full bg-[#05120C] animate-pulse"
            : "w-1.5 h-1.5 rounded-full bg-[#1CF59F] animate-pulse"
        }
      />
      NOW LIVE
    </span>
  );
}

export function SolanaLiveBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0C171B]/90 border border-[#1CF59F]/30 text-xs font-semibold tracking-wider text-white/90 shadow-[0_0_24px_rgba(28,245,159,0.16)] ${className}`}
    >
      <svg viewBox="0 0 24 20" className="w-4 h-3.5" fill="none">
        <defs>
          <linearGradient id="solGrad" x1="0" y1="0" x2="24" y2="20">
            <stop offset="0%" stopColor="#00FFA3" />
            <stop offset="50%" stopColor="#03E1FF" />
            <stop offset="100%" stopColor="#DC1FFF" />
          </linearGradient>
        </defs>
        <path d="M4 14.5L7 11.5H21L18 14.5H4Z" fill="url(#solGrad)" />
        <path d="M4 4.5L7 1.5H21L18 4.5H4Z" fill="url(#solGrad)" />
        <path d="M21 9.5L18 6.5H4L7 9.5H21Z" fill="url(#solGrad)" />
      </svg>
      LIVE ON SOLANA
    </span>
  );
}

export function PlatformIcon({
  platform,
  className = "w-4 h-4",
}: {
  platform: Platform;
  className?: string;
}) {
  switch (platform) {
    case "x":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "github":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
          />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z" />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}

export function ViralCoinOrb({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims =
    size === "sm"
      ? "w-11 h-11"
      : size === "lg"
      ? "w-32 h-32"
      : "w-20 h-20";
  const iconDims =
    size === "sm" ? "w-5 h-5" : size === "lg" ? "w-14 h-14" : "w-9 h-9";

  return (
    <div
      className={`relative ${dims} rounded-full flex items-center justify-center`}
      style={{
        background:
          "radial-gradient(circle at 30% 25%, #A7FFDD 0%, #26F5A2 36%, #0D8C5B 76%, #063928 100%)",
        boxShadow:
          "0 0 36px rgba(28, 245, 159, 0.45), inset 0 2px 6px rgba(255,255,255,0.65), inset 0 -6px 14px rgba(3, 38, 25, 0.8)",
      }}
    >
      <div className="absolute inset-1.5 rounded-full border border-white/35" />
      <svg viewBox="0 0 44 42" fill="none" className={`${iconDims} drop-shadow-md`}>
        <path
          d="M7.5 3C3.91015 3 1 5.91015 1 9.5V26.5C1 30.0899 3.91015 33 7.5 33H8.5V39.2C8.5 40.25 9.72 40.82 10.52 40.14L19.2 33H36.5C40.0899 33 43 30.0899 43 26.5V9.5C43 5.91015 40.0899 3 36.5 3H7.5Z"
          fill="rgba(225, 255, 243, 0.92)"
        />
      </svg>
    </div>
  );
}
