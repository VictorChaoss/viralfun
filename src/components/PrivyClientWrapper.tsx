"use client";

import React, { useEffect, useState } from "react";
import { PrivyProvider, usePrivy } from "@privy-io/react-auth";
import type { AuthSessionUser, Platform } from "@/lib/types";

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

function PrivyBridgeInner({
  onState,
  children,
}: {
  onState: (state: {
    user: AuthSessionUser | null;
    login: () => void;
    logout: () => void;
  }) => void;
  children: React.ReactNode;
}) {
  const { authenticated, user: privyUser, login, logout } = usePrivy();
  const [sessionUser, setSessionUser] = useState<AuthSessionUser | null>(null);

  useEffect(() => {
    if (!authenticated || !privyUser) {
      setSessionUser(null);
      return;
    }

    let platform: Platform = "x";
    let handle = "creator";
    let displayName = "@creator";

    if (privyUser.twitter?.username) {
      platform = "x";
      handle = privyUser.twitter.username.toLowerCase();
      displayName = `@${privyUser.twitter.username}`;
    } else if (privyUser.github?.username) {
      platform = "github";
      handle = privyUser.github.username.toLowerCase();
      displayName = privyUser.github.username;
    } else if (privyUser.tiktok?.username) {
      platform = "tiktok";
      handle = privyUser.tiktok.username.toLowerCase();
      displayName = `@${privyUser.tiktok.username}`;
    } else if (privyUser.instagram?.username) {
      platform = "instagram";
      handle = privyUser.instagram.username.toLowerCase();
      displayName = `@${privyUser.instagram.username}`;
    }

    const solLinked = privyUser.linkedAccounts?.find(
      (acc) =>
        acc.type === "wallet" &&
        "chainType" in acc &&
        acc.chainType === "solana" &&
        "address" in acc &&
        typeof acc.address === "string"
    ) as { address?: string } | undefined;

    const walletAddress =
      solLinked?.address ||
      privyUser.wallet?.address ||
      deterministicSolWallet(handle);

    setSessionUser({
      id: privyUser.id,
      platform,
      handle,
      displayName,
      walletAddress,
      isPrivy: true,
    });
  }, [authenticated, privyUser]);

  useEffect(() => {
    onState({
      user: sessionUser,
      login,
      logout: () => {
        void logout();
      },
    });
  }, [sessionUser, login, logout, onState]);

  return <>{children}</>;
}

export default function PrivyClientWrapper({
  appId,
  onState,
  children,
}: {
  appId: string;
  onState: (state: {
    user: AuthSessionUser | null;
    login: () => void;
    logout: () => void;
  }) => void;
  children?: React.ReactNode;
}) {
  return (
    <PrivyProvider
      appId={appId}
      config={{
        appearance: {
          theme: "dark",
          accentColor: "#1CF59F",
        },
        loginMethods: ["twitter", "github", "tiktok", "instagram", "wallet"],
        embeddedWallets: {
          solana: {
            createOnLogin: "users-without-wallets",
          },
        },
      }}
    >
      <PrivyBridgeInner onState={onState}>{children}</PrivyBridgeInner>
    </PrivyProvider>
  );
}
