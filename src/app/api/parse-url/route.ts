import { NextResponse } from "next/server";
import { canonicalizeViralUrl } from "@/lib/canonicalize";
import { findTokenByUrlHash } from "@/lib/store";

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { url?: string };
    const info = canonicalizeViralUrl(body.url ?? "");

    // 1. Live GitHub Repository Metadata
    if (info.platform === "github") {
      try {
        const ghRes = await fetch(
          `https://api.github.com/repos/${info.contentId}`,
          {
            headers: {
              Accept: "application/vnd.github+json",
              "User-Agent": "viral-fun-launchpad",
            },
            signal: AbortSignal.timeout(2500),
          }
        );
        if (ghRes.ok) {
          const repo = (await ghRes.json()) as {
            full_name?: string;
            description?: string;
            stargazers_count?: number;
            forks_count?: number;
            owner?: { avatar_url?: string };
          };
          if (repo.full_name) info.title = repo.full_name;
          if (repo.description) info.description = repo.description;
          if (repo.owner?.avatar_url) info.imageUrl = repo.owner.avatar_url;
          if (typeof repo.stargazers_count === "number") {
            info.stats.stars = `${formatCompact(repo.stargazers_count)} stars`;
            info.stats.viralVelocity = Math.min(
              99,
              Math.max(
                78,
                Math.round(75 + Math.log10(repo.stargazers_count + 10) * 6)
              )
            );
          }
          if (typeof repo.forks_count === "number") {
            info.stats.forks = `${formatCompact(repo.forks_count)} forks`;
          }
        }
      } catch {
        // Fallback to parsed defaults
      }
    }

    // 2. Live TikTok oEmbed Metadata
    if (info.platform === "tiktok") {
      try {
        const ttRes = await fetch(
          `https://www.tiktok.com/oembed?url=${encodeURIComponent(
            info.canonicalUrl
          )}`,
          { signal: AbortSignal.timeout(2500) }
        );
        if (ttRes.ok) {
          const oembed = (await ttRes.json()) as {
            title?: string;
            author_name?: string;
            author_unique_id?: string;
            thumbnail_url?: string;
          };
          if (oembed.thumbnail_url) {
            info.imageUrl = oembed.thumbnail_url;
          }
          if (oembed.title) {
            info.title = oembed.title.slice(0, 120);
            info.description = oembed.title.slice(0, 220);
          }
          if (oembed.author_unique_id) {
            info.creatorHandle = oembed.author_unique_id.toLowerCase();
            info.creatorDisplay = `@${oembed.author_unique_id}`;
          } else if (oembed.author_name) {
            info.creatorDisplay = oembed.author_name;
          }
        }
      } catch {
        // Fallback to parsed defaults
      }
    }

    // 3. Live X / Twitter oEmbed Metadata
    if (info.platform === "x") {
      try {
        const xRes = await fetch(
          `https://publish.twitter.com/oembed?url=${encodeURIComponent(
            info.canonicalUrl
          )}&omit_script=true`,
          { signal: AbortSignal.timeout(2500) }
        );
        if (xRes.ok) {
          const oembed = (await xRes.json()) as {
            author_name?: string;
            html?: string;
          };
          if (oembed.author_name) {
            info.title = `${oembed.author_name} on X (${info.creatorDisplay})`;
          }
          if (oembed.html) {
            const plain = oembed.html
              .replace(/<[^>]+>/g, " ")
              .replace(/\s+/g, " ")
              .trim();
            if (plain) info.description = plain.slice(0, 220);
          }
        }
      } catch {
        // Fallback to parsed defaults
      }
    }

    const existingToken = await findTokenByUrlHash(info.urlHash);

    return NextResponse.json({
      info,
      alreadyMinted: Boolean(existingToken),
      existingToken: existingToken ?? null,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to parse URL";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
