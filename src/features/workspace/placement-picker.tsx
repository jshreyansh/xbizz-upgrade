"use client";

import type { ReactNode } from "react";
import { Check, Network, Stethoscope, Tv } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Audience } from "@/types/content";
import {
  AD_ACCOUNTS,
  AD_FORMATS,
  AD_PLACEMENTS,
  bannerOf,
  bannerSizesOn,
  formatsOf,
  type AdAccount,
  type AdFormat,
  type AdFormatChoice,
  type AdPlacement,
  type BannerChoice,
} from "@/features/workspace/ad-options";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { GoogleAdsLogo, LinkedInLogo, MetaLogo, TikTokLogo } from "@/features/workspace/platform-logos";

/**
 * Where the ads run, as tiles you recognise before you read them.
 *
 * Grouped by the account each placement is bought through, under that
 * platform's own mark. Each tile shows the shapes it will make, as small
 * frames, and what goes in them, as format chips — the specs are there for
 * whoever wants them, not the thing you have to read to choose.
 *
 * Where and what are separate choices, as they are in the ad platforms: the
 * tile is where the ads run, and on a chosen tile each format chip can be
 * turned off, so "Meta Feed, video only" is a tile and two taps. A tile starts
 * with all its formats on, and keeps at least one.
 */

export const ACCOUNT_MARK: Record<AdAccount, ReactNode> = {
  "Google Ads": <GoogleAdsLogo size={18} />,
  "Meta Ads": <MetaLogo size={18} />,
  "TikTok Ads": <TikTokLogo size={17} />,
  "LinkedIn Ads": <LinkedInLogo size={17} />,
  Programmatic: <Network className="size-4 text-accent-violet" />,
  "HCP networks": <Stethoscope className="size-4 text-accent-blue" />,
};

/* The frames each placement produces: w×h ratios, and whether they move. */
type Frame = { w: number; h: number; video?: boolean; text?: boolean; doc?: boolean };
const FRAMES: Record<AdPlacement, Frame[]> = {
  youtube: [{ w: 16, h: 9, video: true }, { w: 9, h: 16, video: true }],
  "google-search": [{ w: 16, h: 8, text: true }],
  "google-display": [{ w: 6, h: 5 }, { w: 16, h: 2 }, { w: 3, h: 7 }],
  "google-responsive": [{ w: 19, h: 10 }, { w: 1, h: 1 }],
  "programmatic-native": [{ w: 19, h: 10, doc: true }],
  "meta-feed": [{ w: 1, h: 1, video: true }, { w: 4, h: 5 }],
  "meta-reels-stories": [{ w: 9, h: 16, video: true }],
  "programmatic-display": [{ w: 6, h: 5 }, { w: 16, h: 2 }],
  "programmatic-video": [{ w: 16, h: 9, video: true }],
  ctv: [{ w: 16, h: 9, video: true }],
  "hcp-networks": [{ w: 1, h: 1, video: true }, { w: 6, h: 5 }],
  tiktok: [{ w: 9, h: 16, video: true }],
  "linkedin-feed": [{ w: 1, h: 1, video: true }, { w: 3, h: 4, doc: true }],
};

/* Consumer platforms reach doctors only through a matched list, never by targeting "doctors". */
const HCP_VIA: Partial<Record<AdPlacement, string>> = {
  youtube: "HCPs via an NPI-matched audience",
  "google-display": "HCPs via an NPI-matched audience",
  "google-responsive": "HCPs via an NPI-matched audience",
  "meta-feed": "HCPs via an NPI-matched audience",
  "meta-reels-stories": "HCPs via an NPI-matched audience",
  tiktok: "HCPs via an NPI-matched audience",
  "linkedin-feed": "HCPs by job title and specialty, or an NPI-matched list",
};

/**
 * The line under a placement: for banners, the sizes by name ("Leaderboard,
 * Medium Rectangle, …"), even before it's ticked; otherwise how it reaches
 * the audience or what it runs at.
 */
export function placementCaption(id: AdPlacement, audience: Audience, on: boolean, formats: AdFormatChoice, banners: BannerChoice): string {
  const placement = AD_PLACEMENTS.find((p) => p.id === id);
  if (!placement) return "";
  const makesBanners = (on ? formatsOf(id, formats) : placement.makes).includes("banner");
  if (makesBanners) {
    const { motion } = bannerOf(id, banners);
    return `${bannerSizesOn(id, banners).map((s) => s.name).join(", ")} · ${motion === "animated" ? "Animated" : "Static"}`;
  }
  return (audience === "HCP" ? HCP_VIA[id] : undefined) ?? placement.sizes;
}

function Frames({ frames, on }: { frames: Frame[]; on: boolean }) {
  const box = 34;
  return (
    <span className={cn("flex h-12 w-[76px] shrink-0 items-center justify-center gap-1.5 rounded-chip px-2", on ? "bg-card" : "bg-subtle")}>
      {frames.map((f, i) => {
        const scale = box / Math.max(f.w, f.h);
        return (
          <span
            key={i}
            className={cn("relative grid shrink-0 place-items-center rounded-[3px] border-[1.5px]", on ? "border-brand bg-tint" : "border-ink-4/50 bg-card")}
            style={{ width: Math.max(6, f.w * scale * 0.9), height: Math.max(6, f.h * scale * 0.9) }}
          >
            {f.doc && (
              <span aria-hidden className="flex w-full flex-col gap-0.5 px-1">
                <span className={cn("h-0.5 w-3/5 rounded-full", on ? "bg-brand" : "bg-ink-3")} />
                <span className="h-px w-full rounded-full bg-ink-4" />
                <span className="h-px w-full rounded-full bg-ink-4" />
                <span className="h-px w-4/5 rounded-full bg-ink-4" />
              </span>
            )}
            {f.text && (
              <span aria-hidden className="flex w-full flex-col gap-0.5 px-1">
                <span className={cn("h-0.5 w-4/5 rounded-full", on ? "bg-brand" : "bg-ink-3")} />
                <span className="h-px w-full rounded-full bg-ink-4" />
                <span className="h-px w-3/5 rounded-full bg-ink-4" />
              </span>
            )}
            {f.video && (
              <span
                aria-hidden
                className={cn("block size-0 border-y-[4px] border-l-[6px] border-y-transparent", on ? "border-l-brand" : "border-l-ink-3")}
              />
            )}
          </span>
        );
      })}
    </span>
  );
}

/**
 * What a placement makes, as chips. On a chosen placement that makes more
 * than one format, each chip turns that format on or off; it keeps at least one.
 */
export function FormatChips({
  placement,
  on = true,
  formats = {},
  onToggleFormat,
  className,
}: {
  placement: AdPlacement;
  on?: boolean;
  formats?: AdFormatChoice;
  onToggleFormat?: (id: AdPlacement, format: AdFormat) => void;
  className?: string;
}) {
  const makes = AD_PLACEMENTS.find((p) => p.id === placement)?.makes ?? [];
  const chosen = formatsOf(placement, formats);
  return (
    <span className={cn("flex flex-wrap items-center gap-1", className)}>
      {makes.map((f) => {
        const format = AD_FORMATS.find((o) => o.id === f);
        if (!format) return null;
        const Icon = format.icon;
        const active = on && chosen.includes(f);
        const last = active && chosen.length === 1;
        const chip = cn(
          "inline-flex items-center gap-1 rounded-chip border px-1.5 py-0.5 text-micro font-bold transition-colors",
          active ? "border-brand/40 bg-card text-brand-deep" : on ? "border-dashed border-hair-3 bg-transparent text-ink-4" : "border-transparent bg-subtle text-ink-3"
        );
        return on && onToggleFormat && makes.length > 1 ? (
          <button
            key={f}
            type="button"
            aria-pressed={active}
            disabled={last}
            title={last ? "Each placement makes at least one format" : active ? `Don't make ${format.label.toLowerCase()} here` : `Make ${format.label.toLowerCase()} here too`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFormat(placement, f);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            className={cn(chip, "cursor-pointer hover:border-brand disabled:cursor-default")}
          >
            {active ? <Check className="size-3 stroke-[3]" /> : <Icon className="size-3" />}
            {format.label}
          </button>
        ) : (
          <span key={f} className={chip}>
            <Icon className="size-3" />
            {format.label}
          </span>
        );
      })}
    </span>
  );
}

export function PlacementPicker({
  audience,
  selected,
  onToggle,
  formats = {},
  onToggleFormat,
}: {
  audience: Audience;
  selected: AdPlacement[];
  onToggle: (id: AdPlacement) => void;
  /** Formats chosen per placement; a placement not listed makes all it can. */
  formats?: AdFormatChoice;
  onToggleFormat?: (id: AdPlacement, format: AdFormat) => void;
}) {
  const banners = useWorkspaceStore((s) => s.adBanners);
  return (
    <div className="space-y-4">
      {AD_ACCOUNTS.map((account) => {
        const rows = AD_PLACEMENTS.filter((p) => p.account === account.id && p.audiences.includes(audience));
        if (rows.length === 0) return null;
        return (
          <div key={account.id} className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-chip border border-hair bg-card shadow-2xs">{ACCOUNT_MARK[account.id]}</span>
              <span className="text-body font-extrabold text-ink">{account.id}</span>
              {account.detail && <span className="text-caption text-ink-4">{account.detail}</span>}
            </div>
            <p className="-mt-1 pl-9 text-caption text-ink-4">{account.note}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {rows.map((placement) => {
                const on = selected.includes(placement.id);
                const caption = placementCaption(placement.id, audience, on, formats, banners);
                return (
                  <div
                    key={placement.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={on}
                    onClick={() => onToggle(placement.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onToggle(placement.id);
                      }
                    }}
                    className={cn(
                      "focus-ring group relative flex cursor-pointer items-center gap-3 rounded-control border p-2.5 pr-3 text-left transition-all duration-150",
                      on ? "border-brand bg-tint shadow-2xs ring-2 ring-brand/15" : "border-hair-2 bg-card hover:border-hair-3 hover:shadow-2xs"
                    )}
                  >
                    <Frames frames={FRAMES[placement.id]} on={on} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-body font-bold text-ink">{placement.label}</span>
                        {placement.id === "ctv" && <Tv className="size-3.5 shrink-0 text-ink-4" />}
                      </span>
                      <FormatChips placement={placement.id} on={on} formats={formats} onToggleFormat={onToggleFormat} className="mt-1" />
                      <span className="mt-1 block truncate text-caption text-ink-4" title={caption}>
                        {caption}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center self-start rounded-full border transition-colors",
                        on ? "border-brand bg-brand text-white" : "border-hair-3 bg-card"
                      )}
                    >
                      {on && <Check className="size-3 stroke-[3]" />}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
