"use client";

import { useEffect, useState } from "react";
import { Check, PanelsTopLeft } from "lucide-react";
import { cn } from "@/lib/cn";
import { Segmented, SegmentedButton } from "@/components/patterns/segmented";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import {
  AD_PLACEMENTS,
  BANNER_CREDITS,
  BANNER_SIZES,
  bannerOf,
  bannerSizesFor,
  type AdPlacement,
  type BannerMotion,
  type BannerSize,
} from "@/features/workspace/ad-options";

/**
 * The campaign's banner sizes, chosen in the production
 * plan beside what they cost, not in the project pop-up.
 *
 * Each size is a chip with its common name and pixels, as media plans write them.
 * The five every media plan asks for start ticked; the rest are shown alongside, unticked. Motion is one choice for the
 * set, since the set is designed together.
 */

const MOTIONS: Array<{ id: BannerMotion; label: string; note: string }> = [
  { id: "animated", label: "Animated", note: "HTML5, safety information scrolls inside the banner, motion stops by 30 sec" },
  { id: "static", label: "Static", note: "Image banners, safety information in a fixed band" },
];

const placementWords = (id: AdPlacement) => {
  const p = AD_PLACEMENTS.find((x) => x.id === id);
  return p ? `${p.account.replace(/ Ads$/, "")} ${p.label}` : id;
};
const listWords = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

/**
 * The campaign's banners: one set, used on every display placement, the
 * way a media plan traffics one set to several places. Open whenever a
 * placement makes banners, since the sizes are what a media plan checks
 * first. Sizes are chips — name and pixels — not a table; motion is one
 * switch for the set, since the set is designed together. "Use different
 * sizes" splits it into a set per placement for the rare plan that needs it.
 */
export function BannerSet({ placements }: { placements: AdPlacement[] }) {
  const banners = useWorkspaceStore((s) => s.adBanners);
  const setBanners = useWorkspaceStore((s) => s.setAdBanners);
  const same = (a: AdPlacement, b: AdPlacement) => {
    const x = bannerOf(a, banners);
    const y = bannerOf(b, banners);
    return x.motion === y.motion && x.sizes.length === y.sizes.length && x.sizes.every((id) => y.sizes.includes(id));
  };
  const [split, setSplit] = useState(() => placements.some((p) => !same(p, placements[0])));
  const differs = placements.some((p) => !same(p, placements[0]));
  /* One set means one set: a placement added later takes the set as it stands. */
  useEffect(() => {
    if (split || !differs) return;
    const first = bannerOf(placements[0], banners);
    setBanners({ ...banners, ...Object.fromEntries(placements.map((p) => [p, first])) });
  }, [split, differs, placements, banners, setBanners]);
  if (placements.length === 0) return null;
  const several = placements.length > 1;
  const count = bannerOf(placements[0], banners).sizes.length;

  const join = () => {
    const first = bannerOf(placements[0], banners);
    setBanners({ ...banners, ...Object.fromEntries(placements.map((p) => [p, first])) });
    setSplit(false);
  };

  return (
    <div className="space-y-3 rounded-control border border-hair-2 bg-card p-3.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="grid size-8 shrink-0 place-items-center rounded-chip bg-tint text-brand">
          <PanelsTopLeft className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-body-lg font-extrabold text-ink">Banner Sizes</span>
          <span className="block text-caption text-ink-4">
            {split
              ? "A set for each placement"
              : `Used on ${listWords(placements.map(placementWords))} · ${count} ${count === 1 ? "size" : "sizes"} · ${(count * BANNER_CREDITS).toLocaleString()} credits`}
          </span>
        </span>
        {several && (
          <button
            type="button"
            onClick={() => (split ? join() : setSplit(true))}
            className="focus-ring cursor-pointer text-caption font-bold text-brand hover:text-brand-deep"
          >
            {split ? "Use One Set for All" : "Use Different Sizes for Each Placement"}
          </button>
        )}
      </div>
      {split ? (
        placements.map((p) => (
          <div key={p} className="space-y-2 border-t border-hair pt-3">
            <span className="text-label font-extrabold text-ink">{placementWords(p)}</span>
            <BannerSizes placements={[p]} />
          </div>
        ))
      ) : (
        <BannerSizes placements={placements} />
      )}
    </div>
  );
}

/** The motion switch and size chips for one or more placements that share them. */
function BannerSizes({ placements }: { placements: AdPlacement[] }) {
  const banners = useWorkspaceStore((s) => s.adBanners);
  const setBanners = useWorkspaceStore((s) => s.setAdBanners);
  const { sizes, motion } = bannerOf(placements[0], banners);
  /* Every size at least one of these placements takes. */
  const all = BANNER_SIZES.filter((b) => placements.some((p) => bannerSizesFor(p).includes(b)));
  const save = (next: { sizes: string[]; motion: BannerMotion }) =>
    setBanners({ ...banners, ...Object.fromEntries(placements.map((p) => [p, next])) });
  const toggle = (id: string) => {
    const next = sizes.includes(id) ? sizes.filter((s) => s !== id) : [...sizes, id];
    if (next.length) save({ sizes: next, motion });
  };
  /* The placements that can't run a size, named on its chip. */
  const notOn = (size: BannerSize) => placements.filter((p) => size.notOn?.includes(p)).map(placementWords);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Segmented aria-label="Motion">
          {MOTIONS.map((m) => (
            <SegmentedButton key={m.id} active={motion === m.id} onClick={() => save({ sizes, motion: m.id })} className="px-3 py-1 text-label">
              {m.label}
            </SegmentedButton>
          ))}
        </Segmented>
        <span className="min-w-0 flex-1 text-caption text-ink-4">{MOTIONS.find((m) => m.id === motion)?.note}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {all.map((size) => {
          const on = sizes.includes(size.id);
          const last = on && sizes.length === 1;
          const staticOnly = !size.animates && motion === "animated";
          const missing = notOn(size);
          return (
            <button
              key={size.id}
              type="button"
              aria-pressed={on}
              disabled={last}
              title={`${size.name} · ${size.w} × ${size.h} · ${size.device}${staticOnly ? " · made static, too small to animate" : ""}${missing.length ? ` · not on ${listWords(missing)}` : ""}${last ? " · keep at least one size" : ""}`}
              onClick={() => toggle(size.id)}
              className={cn(
                "focus-ring inline-flex cursor-pointer items-center gap-2 rounded-control border py-1.5 pl-2 pr-3 text-left transition-colors disabled:cursor-default",
                on ? "border-brand bg-tint" : "border-hair-2 bg-card hover:border-hair-3"
              )}
            >
              <span
                className={cn(
                  "grid size-4 shrink-0 place-items-center rounded-[4px] border transition-colors",
                  on ? "border-brand bg-brand text-white" : "border-hair-3 bg-card"
                )}
              >
                {on && <Check className="size-2.5 stroke-[3]" />}
              </span>
              <span className="text-label font-bold text-ink">{size.name}</span>
              <span className="text-caption tabular-nums text-ink-3">
                {size.w} × {size.h}
              </span>
              {staticOnly && <span className="rounded-chip bg-subtle px-1.5 py-0.5 text-micro font-bold text-ink-3">Static Only</span>}
              {missing.length > 0 && <span className="rounded-chip bg-subtle px-1.5 py-0.5 text-micro font-bold text-ink-3">Not on {missing.join(", ")}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
