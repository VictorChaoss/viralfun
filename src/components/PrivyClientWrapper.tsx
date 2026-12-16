"use client";

import React, { useEffect, useRef } from "react";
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

export interface PrivyActionsRef {
  login: () => void;
  logout: () => void;
}

function PrivyBridgeInner({
  actionsRef,
  onUserChange,
}: {
  actionsRef: React.MutableRefObject<PrivyActionsRef>;
  onUserChange: (user: AuthSessionUser | null) => void;
}) {
  const { authenticated, user: privyUser, login, logout } = usePrivy();
  const lastUserKeyRef = useRef<string>("null");

  // Keep latest Privy login/logout callbacks in a ref (NEVER triggers parent re-renders)
  actionsRef.current.login = () => login();
  actionsRef.current.logout = () => {
    void logout();
  };

  useEffect(() => {
    if (!authenticated || !privyUser) {
      if (lastUserKeyRef.current !== "null") {
        lastUserKeyRef.current = "null";
        onUserChange(null);
      }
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

    const nextKey = `${privyUser.id}|${platform}|${handle}|${walletAddress}`;
    if (lastUserKeyRef.current !== nextKey) {
      lastUserKeyRef.current = nextKey;
      onUserChange({
        id: privyUser.id,
        platform,
        handle,
        displayName,
        walletAddress,
        isPrivy: true,
      });
    }
  }, [authenticated, privyUser, onUserChange]);

  return null;
}

export default function PrivyClientWrapper({
  appId,
  actionsRef,
  onUserChange,
}: {
  appId: string;
  actionsRef: React.MutableRefObject<PrivyActionsRef>;
  onUserChange: (user: AuthSessionUser | null) => void;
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
      <PrivyBridgeInner actionsRef={actionsRef} onUserChange={onUserChange} />
    </PrivyProvider>
  );
}
