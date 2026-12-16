"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { X as CloseIcon, CheckCircle2, Sparkles, Wallet } from "lucide-react";
import { PlatformIcon, ViralLogo } from "./Brand";
import type { AuthSessionUser, Platform } from "@/lib/types";

interface ViralAuthContextValue {
  user: AuthSessionUser | null;
  privyConfigured: boolean;
  openAuthModal: (preferredPlatform?: Platform) => void;
  signInAsCreator: (platform: Platform, handle: string) => void;
  logout: () => void;
}

const ViralAuthContext = createContext<ViralAuthContextValue>({
  user: null,
  privyConfigured: false,
  openAuthModal: () => {},
  signInAsCreator: () => {},
  logout: () => {},
});

export function useViralAuth() {
  return useContext(ViralAuthContext);
}

function deterministicSolWallet(handle: string): string {
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let seed = 0;
  for (let i = 0; i < handle.length; i++) {
    seed = (seed * 31 + handle.charCodeAt(i)) >>> 0;
  }
  let addr = "";
  for (let i = 0; i < 40; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    addr += alphabet[seed % alphabet.length];
  }
  return addr + "vfun";
}

const DEMO_CREATOR_PRESETS: {
  platform: Platform;
  handle: string;
  label: string;
  unclaimedHint: string;
}[] = [
  {
    platform: "instagram",
    handle: "trendingcreator",
    label: "@trendingcreator",
    unclaimedHint: "+28.4 SOL ready",
  },
  {
    platform: "x",
    handle: "creator",
    label: "@creator",
    unclaimedHint: "+64.2 SOL ready",
  },
  {
    platform: "github",
    handle: "dev-builder",
    label: "dev-builder",
    unclaimedHint: "+28.4 SOL ready",
  },
  {
    platform: "tiktok",
    handle: "culturewave",
    label: "@culturewave",
    unclaimedHint: "+142.1 SOL ready",
  },
];

function DemoAuthModal({
  open,
  initialPlatform,
  onClose,
  onSelect,
}: {
  open: boolean;
  initialPlatform: Platform;
  onClose: () => void;
  onSelect: (platform: Platform, handle: string) => void;
}) {
  const [platform, setPlatform] = useState<Platform>(initialPlatform);
  const [handle, setHandle] = useState("");

  useEffect(() => {
    setPlatform(initialPlatform);
  }, [initialPlatform]);

  if (!open) return null;

  const submitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = handle.trim().replace(/^@/, "");
    if (!cleaned) return;
    onSelect(platform, cleaned);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="viral-card-mint relative w-full max-w-md rounded-2xl p-6">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition"
          aria-label="Close sign in modal"
        >
          <CloseIcon className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center mb-5">
          <ViralLogo size="sm" />
          <h3 className="mt-3 font-display text-xl font-bold text-white">
            Sign in with your social handle
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Powered by Privy OAuth + auto-created embedded Solana wallet.
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-4">
          {(["x", "github", "tiktok", "instagram"] as Platform[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlatform(p)}
              className={`flex flex-col items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-medium transition ${
                platform === p
                  ? "border-[#1CF59F] bg-[#1CF59F]/15 text-[#1CF59F]"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
              }`}
            >
              <PlatformIcon platform={p} className="w-4 h-4" />
              <span className="capitalize">{p === "x" ? "X" : p}</span>
            </button>
          ))}
        </div>

        <form onSubmit={submitCustom} className="space-y-3">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
              Verify handle ({platform.toUpperCase()})
            </label>
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder={
                platform === "github" ? "dev-builder" : "@trendingcreator"
              }
              className="w-full rounded-xl bg-[#070D11] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#1CF59F]"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] text-[#05120C] font-bold text-sm transition flex items-center justify-center gap-2 mint-glow cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Verify &amp; Create Embedded Solana Wallet
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-white/10">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#1CF59F]" />
            Quick Demo Accounts (With Unclaimed SOL Fees)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_CREATOR_PRESETS.map((preset) => (
              <button
                key={preset.handle}
                type="button"
                onClick={() => {
                  onSelect(preset.platform, preset.handle);
                  onClose();
                }}
                className="flex flex-col items-start p-2.5 rounded-xl bg-white/[0.03] hover:bg-[#1CF59F]/10 border border-white/10 hover:border-[#1CF59F]/40 transition text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <PlatformIcon
                    platform={preset.platform}
                    className="w-3.5 h-3.5 text-[#1CF59F]"
                  />
                  {preset.label}
                </span>
                <span className="mt-0.5 text-[11px] font-mono text-[#1CF59F]">
                  {preset.unclaimedHint}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-500 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            Add <code className="text-slate-300">NEXT_PUBLIC_PRIVY_APP_ID</code>{" "}
            in <code className="text-slate-300">.env.local</code> for live Privy
            OAuth.
          </p>
        </div>
      </div>
    </div>
  );
}

function LocalAuthBridge({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [preferredPlatform, setPreferredPlatform] = useState<Platform>("x");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("viralfun_demo_user");
      if (saved) setUser(JSON.parse(saved) as AuthSessionUser);
    } catch {
      // ignore
    }
  }, []);

  const signInAsCreator = (platform: Platform, rawHandle: string) => {
    const clean = rawHandle.toLowerCase().replace(/^@/, "");
    const nextUser: AuthSessionUser = {
      id: `demo-${platform}-${clean}`,
      platform,
      handle: clean,
      displayName: platform === "github" ? clean : `@${clean}`,
      walletAddress: deterministicSolWallet(`${platform}:${clean}`),
      isPrivy: false,
    };
    setUser(nextUser);
    try {
      localStorage.setItem("viralfun_demo_user", JSON.stringify(nextUser));
    } catch {
      // ignore
    }
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem("viralfun_demo_user");
    } catch {
      // ignore
    }
  };

  return (
    <ViralAuthContext.Provider
      value={{
        user,
        privyConfigured: false,
        openAuthModal: (p = "x") => {
          setPreferredPlatform(p);
          setModalOpen(true);
        },
        signInAsCreator,
        logout,
      }}
    >
      {children}
      <DemoAuthModal
        open={modalOpen}
        initialPlatform={preferredPlatform}
        onClose={() => setModalOpen(false)}
        onSelect={signInAsCreator}
      />
    </ViralAuthContext.Provider>
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim() || "";
  const [PrivyComp, setPrivyComp] = useState<React.ComponentType<{
    appId: string;
    onState: (state: {
      user: AuthSessionUser | null;
      login: () => void;
      logout: () => void;
    }) => void;
    children?: React.ReactNode;
  }> | null>(null);
  const [privyState, setPrivyState] = useState<{
    user: AuthSessionUser | null;
    login: () => void;
    logout: () => void;
  }>({
    user: null,
    login: () => {},
    logout: () => {},
  });

  useEffect(() => {
    if (!privyAppId) return;
    import("./PrivyClientWrapper")
      .then((mod) => setPrivyComp(() => mod.default))
      .catch(() => {});
  }, [privyAppId]);

  const handlePrivyState = useCallback(
    (next: {
      user: AuthSessionUser | null;
      login: () => void;
      logout: () => void;
    }) => {
      setPrivyState(next);
    },
    []
  );

  // When Privy is configured, keep children stably mounted inside ViralAuthContext.Provider
  // and mount PrivyComp as a sibling so loading Privy NEVER remounts the Next.js router tree!
  if (privyAppId.length > 0) {
    return (
      <ViralAuthContext.Provider
        value={{
          user: privyState.user,
          privyConfigured: true,
          openAuthModal: () => privyState.login(),
          signInAsCreator: () => privyState.login(),
          logout: () => privyState.logout(),
        }}
      >
        {children}
        {PrivyComp ? (
          <PrivyComp appId={privyAppId} onState={handlePrivyState} />
        ) : null}
      </ViralAuthContext.Provider>
    );
  }

  return <LocalAuthBridge>{children}</LocalAuthBridge>;
}
