"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Code2,
  ExternalLink,
  GitFork,
  Maximize2,
  Minimize2,
  Play,
  Star,
} from "lucide-react";
import { PlatformIcon } from "./Brand";
import type { ViralToken } from "@/lib/types";

interface LiveRepoMeta {
  full_name: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  open_issues_count: number;
  topics?: string[];
  html_url: string;
}

function extractTikTokVideoId(url: string): string | null {
  const m = url.match(/\/(?:video|photo)\/(\d+)/i);
  return m ? m[1] : null;
}

function extractInstagramShortcode(url: string): string | null {
  const m = url.match(/instagram\.com\/(?:p|reel|reels|tv)\/([a-zA-Z0-9_-]+)/i);
  return m ? m[1] : null;
}

function extractTweetId(url: string): string | null {
  const m = url.match(/\/status(?:es)?\/(\d+)/i);
  return m ? m[1] : null;
}

function extractGitHubSlug(url: string): string | null {
  const m = url.match(/github\.com\/([^/]+\/[^/?#]+)/i);
  return m ? m[1].replace(/\.git$/i, "") : null;
}

export function ViralContentEmbed({ token }: { token: ViralToken }) {
  const [expanded, setExpanded] = useState(false);
  const [repoMeta, setRepoMeta] = useState<LiveRepoMeta | null>(null);

  useEffect(() => {
    if (token.platform !== "github") return;
    const slug = extractGitHubSlug(token.canonicalUrl);
    if (!slug) return;
    fetch(`https://api.github.com/repos/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.full_name) setRepoMeta(data as LiveRepoMeta);
      })
      .catch(() => {});
  }, [token.platform, token.canonicalUrl]);

  const tiktokId =
    token.platform === "tiktok" ? extractTikTokVideoId(token.canonicalUrl) : null;
  const igCode =
    token.platform === "instagram"
      ? extractInstagramShortcode(token.canonicalUrl)
      : null;
  const tweetId =
    token.platform === "x" ? extractTweetId(token.canonicalUrl) : null;

  return (
    <div className="viral-card-mint rounded-2xl overflow-hidden">
      {/* Embed Header */}
      <div className="px-4 py-3 border-b border-white/[0.08] bg-[#071013]/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#1CF59F]/15 border border-[#1CF59F]/40 flex items-center justify-center text-[#1CF59F] shrink-0">
            <PlatformIcon platform={token.platform} className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
              <span>Live Original Source</span>
              <span className="px-1.5 py-0.5 rounded bg-[#1CF59F]/15 text-[#1CF59F] font-mono text-[9px] uppercase">
                1-of-1 Locked
              </span>
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {token.creatorDisplay} • {token.metricsLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(token.platform === "tiktok" ||
            token.platform === "instagram" ||
            token.platform === "x") && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
              title={expanded ? "Compact view" : "Expand player"}
            >
              {expanded ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          )}
          <a
            href={token.canonicalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1CF59F]/12 hover:bg-[#1CF59F]/22 border border-[#1CF59F]/35 text-[11px] font-semibold text-[#1CF59F] transition"
          >
            Open
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Live Embedded Player / Post / Repo Body */}
      <div className="p-4 bg-[#060B0E]">
        {/* TIKTOK LIVE EMBED */}
        {token.platform === "tiktok" && tiktokId && (
          <div className="flex flex-col items-center">
            <div
              className={`w-full max-w-[340px] rounded-xl overflow-hidden border border-white/10 bg-black transition-all ${
                expanded ? "h-[620px]" : "h-[520px]"
              }`}
            >
              <iframe
                src={`https://www.tiktok.com/embed/v2/${tiktokId}`}
                title={`TikTok video ${tiktokId}`}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-400">
              <Play className="w-3 h-3 text-[#1CF59F]" />
              <span>Playing official TikTok embed for {token.creatorDisplay}</span>
            </div>
          </div>
        )}

        {/* INSTAGRAM LIVE EMBED */}
        {token.platform === "instagram" && igCode && (
          <div className="flex flex-col items-center">
            <div
              className={`w-full max-w-[400px] rounded-xl overflow-hidden border border-white/10 bg-[#0B1115] transition-all ${
                expanded ? "h-[620px]" : "h-[500px]"
              }`}
            >
              <iframe
                src={`https://www.instagram.com/p/${igCode}/embed/captioned/`}
                title={`Instagram post ${igCode}`}
                className="w-full h-full border-0 bg-white"
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-400">
              <Play className="w-3 h-3 text-[#1CF59F]" />
              <span>Official Instagram Reel/Post embed ({igCode})</span>
            </div>
          </div>
        )}

        {/* X / TWITTER LIVE EMBED */}
        {token.platform === "x" && tweetId && (
          <div className="flex flex-col items-center">
            <div
              className={`w-full max-w-[550px] rounded-xl overflow-hidden border border-white/10 bg-[#070B0E] transition-all ${
                expanded ? "h-[520px]" : "h-[360px]"
              }`}
            >
              <iframe
                src={`https://platform.twitter.com/embed/Tweet.html?id=${tweetId}&theme=dark&dnt=true`}
                title={`X post ${tweetId}`}
                className="w-full h-full border-0"
                allowFullScreen
              />
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-400">
              <CheckCircle2 className="w-3 h-3 text-[#1CF59F]" />
              <span>Official X / Twitter post embed • {token.creatorDisplay}</span>
            </div>
          </div>
        )}

        {/* GITHUB LIVE REPO VIEWER */}
        {token.platform === "github" && (
          <div className="rounded-xl bg-[#0A1116] border border-white/10 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#1CF59F]">
                  <Code2 className="w-4 h-4" />
                  <span>{repoMeta?.full_name || token.title}</span>
                </div>
                <p className="mt-2 text-sm text-slate-200 leading-relaxed">
                  {repoMeta?.description || token.description}
                </p>
              </div>
              {repoMeta?.language && (
                <span className="px-2.5 py-1 rounded-lg bg-[#1CF59F]/12 border border-[#1CF59F]/35 font-mono text-[11px] text-[#1CF59F] shrink-0">
                  {repoMeta.language}
                </span>
              )}
            </div>

            {repoMeta?.topics && repoMeta.topics.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {repoMeta.topics.slice(0, 6).map((topic) => (
                  <span
                    key={topic}
                    className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 font-mono text-[10px] text-slate-300"
                  >
                    #{topic}
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/[0.08]">
              <div className="rounded-lg bg-[#070B0E] p-3">
                <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
                  <Star className="w-3 h-3 text-[#1CF59F]" /> Stars
                </div>
                <div className="mt-1 font-mono font-bold text-white text-sm">
                  {repoMeta
                    ? repoMeta.stargazers_count.toLocaleString()
                    : token.stats.stars || "18.4k"}
                </div>
              </div>
              <div className="rounded-lg bg-[#070B0E] p-3">
                <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
                  <GitFork className="w-3 h-3 text-[#1CF59F]" /> Forks
                </div>
                <div className="mt-1 font-mono font-bold text-white text-sm">
                  {repoMeta
                    ? repoMeta.forks_count.toLocaleString()
                    : token.stats.forks || "2.1k"}
                </div>
              </div>
              <div className="rounded-lg bg-[#070B0E] p-3">
                <div className="text-[10px] uppercase text-slate-400">
                  Builder Fees
                </div>
                <div className="mt-1 font-mono font-bold text-[#1CF59F] text-sm">
                  +{token.totalCreatorFeesSol.toFixed(1)} SOL
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
