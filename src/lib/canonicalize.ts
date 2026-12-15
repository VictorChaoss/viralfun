import { createHash } from "crypto";
import type { CanonicalUrlInfo, Platform } from "./types";

const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function hashToUrlLock(canonicalUrl: string): string {
  const digest = createHash("sha256").update(canonicalUrl.toLowerCase()).digest();
  // Encode first 16 bytes into compact base58 lock ID (PDA seed preview)
  let num = BigInt("0x" + digest.subarray(0, 16).toString("hex"));
  let out = "";
  while (num > 0n) {
    const rem = Number(num % 58n);
    out = BASE58_ALPHABET[rem] + out;
    num = num / 58n;
  }
  return out.padStart(22, "1");
}

function cleanTicker(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (!cleaned) return "VIRAL";
  return cleaned.slice(0, 8);
}

function initialsFrom(text: string): string {
  const parts = text.replace(/^@/, "").split(/[-_.\s/]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return text.replace(/^@/, "").slice(0, 2).toUpperCase() || "VF";
}

export function canonicalizeViralUrl(input: string): CanonicalUrlInfo {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error("Please paste a valid X, GitHub, TikTok, or Instagram URL.");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
  } catch {
    throw new Error("Invalid URL format. Paste a link from X, GitHub, TikTok, or Instagram.");
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^mobile\./, "");
  const segments = parsed.pathname.split("/").filter(Boolean);

  // 1. X / Twitter
  if (host === "x.com" || host === "twitter.com") {
    // Expected: /<handle>/status/<id>
    const statusIdx = segments.findIndex((s) => s.toLowerCase() === "status" || s.toLowerCase() === "statuses");
    if (statusIdx >= 1 && segments[statusIdx + 1]) {
      const handle = segments[statusIdx - 1].replace(/^@/, "").toLowerCase();
      const postId = segments[statusIdx + 1].replace(/[^0-9]/g, "");
      if (!postId) {
        throw new Error("Could not find a valid X post ID in that URL.");
      }
      const canonicalUrl = `https://x.com/${handle}/status/${postId}`;
      const urlHash = hashToUrlLock(canonicalUrl);
      const shortId = postId.slice(-4);
      return {
        platform: "x",
        originalUrl: trimmed,
        canonicalUrl,
        urlHash,
        creatorHandle: handle,
        creatorDisplay: `@${handle}`,
        contentId: postId,
        suggestedName: `${handle.toUpperCase()} Post #${shortId}`,
        suggestedTicker: cleanTicker(handle.slice(0, 5) + shortId.slice(-2)),
        title: `Viral X post by @${handle}`,
        description: `Canonical 1-of-1 token locked to x.com/${handle}/status/${postId}. Creator fees stream directly to @${handle}.`,
        metricsLabel: "X / TWITTER POST",
        stats: {
          views: "1.2M views",
          likes: "48.2K likes",
          viralVelocity: 94,
        },
        avatarInitials: initialsFrom(handle),
      };
    }
    throw new Error("Paste a direct X/Twitter post URL (e.g. https://x.com/handle/status/123456).");
  }

  // 2. GitHub Repository
  if (host === "github.com") {
    if (segments.length >= 2) {
      const owner = segments[0].toLowerCase();
      const repo = segments[1].replace(/\.git$/i, "").toLowerCase();
      const canonicalUrl = `https://github.com/${owner}/${repo}`;
      const urlHash = hashToUrlLock(canonicalUrl);
      const displayTitle = `${owner}/${repo}`;
      return {
        platform: "github",
        originalUrl: trimmed,
        canonicalUrl,
        urlHash,
        creatorHandle: owner,
        creatorDisplay: owner,
        contentId: `${owner}/${repo}`,
        suggestedName: repo
          .split(/[-_]+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" "),
        suggestedTicker: cleanTicker(repo),
        title: displayTitle,
        description: `Open-source repository github.com/${owner}/${repo}. Trading fees stream automatically to verified GitHub builder ${owner}.`,
        metricsLabel: "GITHUB REPO",
        stats: {
          stars: "12.4k stars",
          forks: "1.8k forks",
          viralVelocity: 92,
        },
        avatarInitials: initialsFrom(owner),
      };
    }
    throw new Error("Paste a GitHub repository URL (e.g. https://github.com/owner/repo).");
  }

  // 3. TikTok Video
  if (host === "tiktok.com" || host === "m.tiktok.com" || host === "vm.tiktok.com") {
    const videoIdx = segments.findIndex((s) => s.toLowerCase() === "video" || s.toLowerCase() === "photo");
    if (videoIdx >= 1 && segments[videoIdx + 1]) {
      const handle = segments[videoIdx - 1].replace(/^@/, "").toLowerCase();
      const videoId = segments[videoIdx + 1].replace(/[^0-9]/g, "");
      const canonicalUrl = `https://tiktok.com/@${handle}/video/${videoId}`;
      const urlHash = hashToUrlLock(canonicalUrl);
      return {
        platform: "tiktok",
        originalUrl: trimmed,
        canonicalUrl,
        urlHash,
        creatorHandle: handle,
        creatorDisplay: `@${handle}`,
        contentId: videoId,
        suggestedName: `${handle} Viral Clip`,
        suggestedTicker: cleanTicker(handle),
        title: `Viral TikTok by @${handle}`,
        description: `Canonical 1-of-1 token locked to tiktok.com/@${handle}/video/${videoId}. Creator fees stream directly to @${handle}.`,
        metricsLabel: "TIKTOK / VIDEO",
        stats: {
          views: "8.4M views",
          likes: "920K likes",
          viralVelocity: 96,
        },
        avatarInitials: initialsFrom(handle),
      };
    }
    throw new Error("Paste a direct TikTok video URL (e.g. https://tiktok.com/@creator/video/123456).");
  }

  // 4. Instagram Post / Reel
  if (host === "instagram.com" || host === "instagr.am") {
    const mediaIdx = segments.findIndex((s) => ["p", "reel", "reels", "tv"].includes(s.toLowerCase()));
    if (mediaIdx >= 0 && segments[mediaIdx + 1]) {
      const shortcode = segments[mediaIdx + 1];
      const handle = mediaIdx >= 1 ? segments[mediaIdx - 1].replace(/^@/, "").toLowerCase() : `ig_${shortcode.slice(0, 6).toLowerCase()}`;
      const canonicalUrl = `https://instagram.com/p/${shortcode}`;
      const urlHash = hashToUrlLock(canonicalUrl);
      return {
        platform: "instagram",
        originalUrl: trimmed,
        canonicalUrl,
        urlHash,
        creatorHandle: handle,
        creatorDisplay: `@${handle}`,
        contentId: shortcode,
        suggestedName: `IG Viral ${shortcode.slice(0, 6).toUpperCase()}`,
        suggestedTicker: cleanTicker(shortcode.slice(0, 6)),
        title: `Viral Instagram Reel (${shortcode})`,
        description: `Canonical 1-of-1 token locked to instagram.com/p/${shortcode}. Creator fees stream directly to verified IG handle.`,
        metricsLabel: "INSTAGRAM REEL",
        stats: {
          views: "3.1M views",
          likes: "410K likes",
          viralVelocity: 91,
        },
        avatarInitials: initialsFrom(handle),
      };
    }
    throw new Error("Paste a direct Instagram post or reel URL (e.g. https://instagram.com/reel/ABC123).");
  }

  throw new Error(
    "Unsupported domain. viral.fun currently supports X (Twitter), GitHub repos, TikTok, and Instagram links."
  );
}

export function getPlatformLabel(platform: Platform): string {
  switch (platform) {
    case "x":
      return "X / Twitter";
    case "github":
      return "GitHub Repo";
    case "tiktok":
      return "TikTok";
    case "instagram":
      return "Instagram";
  }
}
