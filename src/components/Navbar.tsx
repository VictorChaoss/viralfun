"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Rocket, Sparkles, Wallet } from "lucide-react";
import { NowLiveBadge, PlatformIcon, ViralLogo } from "./Brand";
import { useViralAuth } from "./AuthProvider";

export function Navbar() {
  const pathname = usePathname();
  const { user, openAuthModal, logout } = useViralAuth();

  const navItems = [
    { href: "/#discover", label: "Discover", match: "/" },
    { href: "/#launch", label: "Launch 1-of-1", match: "#launch" },
    { href: "/#viral-token", label: "$VIRALPAY", match: "#viral-token" },
    { href: "/claim", label: "Claim Fees", match: "/claim" },
    { href: "/#how-it-works", label: "How It Works", match: "#how-it-works" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070B0E]/82 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <ViralLogo size="sm" />
          </Link>
          <span className="hidden sm:inline-flex">
            <NowLiveBadge solid={false} />
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-1 bg-white/[0.03] border border-white/[0.06] rounded-full p-1">
          {navItems.map((item) => {
            const active =
              item.match === "/"
                ? pathname === "/"
                : item.match === "/claim"
                ? pathname.startsWith("/claim")
                : false;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                  active
                    ? "bg-[#1CF59F]/15 text-[#1CF59F] border border-[#1CF59F]/30"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.05]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <a
            href="https://x.com/ViralPaySol"
            target="_blank"
            rel="noreferrer"
            aria-label="viralpay on X (@ViralPaySol)"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-white/[0.04] hover:border-[#1CF59F]/40 hover:bg-[#1CF59F]/10 text-slate-200 hover:text-[#1CF59F] text-xs font-semibold transition"
          >
            <PlatformIcon platform="x" className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">@ViralPaySol</span>
          </a>

          <Link
            href="/claim"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#1CF59F]/30 bg-[#1CF59F]/10 hover:bg-[#1CF59F]/20 text-[#1CF59F] text-xs font-semibold transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Creator Payouts
          </Link>

          {user ? (
            <div className="flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-xl bg-white/[0.05] border border-white/10">
              <PlatformIcon
                platform={user.platform}
                className="w-3.5 h-3.5 text-[#1CF59F]"
              />
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-semibold text-white">
                  {user.displayName}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {user.walletAddress.slice(0, 4)}...{user.walletAddress.slice(-4)}
                </span>
              </div>
              <button
                onClick={logout}
                className="ml-1 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => openAuthModal("x")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] text-[#05120C] text-xs font-bold transition shadow-[0_0_24px_rgba(28,245,159,0.35)] cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Mobile bottom-style quick nav strip */}
      <div className="md:hidden flex items-center justify-around border-t border-white/[0.06] px-2 py-1.5 text-[11px] font-semibold">
        <Link href="/" className="text-slate-300 hover:text-[#1CF59F] py-1">
          Discover
        </Link>
        <Link href="/#launch" className="text-[#1CF59F] flex items-center gap-1 py-1">
          <Rocket className="w-3 h-3" /> Launch
        </Link>
        <Link href="/claim" className="text-slate-300 hover:text-[#1CF59F] py-1">
          Claim Fees
        </Link>
        <a
          href="https://x.com/ViralPaySol"
          target="_blank"
          rel="noreferrer"
          className="text-slate-300 hover:text-[#1CF59F] inline-flex items-center gap-1 py-1"
        >
          <PlatformIcon platform="x" className="w-3 h-3" /> @ViralPaySol
        </a>
      </div>
    </header>
  );
}
