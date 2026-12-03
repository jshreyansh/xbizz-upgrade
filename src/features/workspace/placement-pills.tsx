"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Info, Lock, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { Portal } from "@/components/ui/portal";
import type { Audience } from "@/types/content";
import {
  AD_ACCOUNTS,
  AD_FORMATS,
  AD_PLACEMENTS,
  formatsOf,
  type AdFormat,
  type AdFormatChoice,
  type AdPlacement,
} from "@/features/workspace/ad-options";
import { ACCOUNT_MARK, placementCaption } from "@/features/workspace/placement-picker";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";

/**
 * Where the ads run, on one line per ad account: every placement this
 * audience can run on is a pill, ticked or not, so the whole choice is
 * visible at a glance and one click away. The platform's rules sit behind ⓘ,
 * a placement's specs in its tooltip, and its formats behind ▾ — what most
 * people never change doesn't take up the page.
 */
export function PlacementPills({
  audience,
  selected,
  onToggle,
  formats = {},
  onToggleFormat,
  lockedNote,
}: {
  audience: Audience;
  selected: AdPlacement[];
  onToggle: (id: AdPlacement) => void;
  formats?: AdFormatChoice;
  onToggleFormat: (id: AdPlacement, format: AdFormat) => void;
  /** Why an unchosen placement can't be added (the balance can't pay for it), or null. */
  lockedNote?: (id: AdPlacement) => string | null;
}) {
  const banners = useWorkspaceStore((s) => s.adBanners);
  const [menu, setMenu] = useState<{ id: AdPlacement; left: number; top: number } | null>(null);

  return (
    <div className="divide-y divide-hair rounded-control border border-hair-2 bg-card">
      {AD_ACCOUNTS.map((account) => {
        const rows = AD_PLACEMENTS.filter((p) => p.account === account.id && p.audiences.includes(audience));
        if (rows.length === 0) return null;
        const rules = [account.detail, account.note].filter(Boolean).join(" · ");
        return (
          <div key={account.id} className="flex flex-col gap-1.5 px-3 py-2 sm:flex-row sm:items-start sm:gap-3">
            <span className="flex shrink-0 items-center gap-2 sm:w-40 sm:pt-1">
              <span className="grid size-6 shrink-0 place-items-center rounded-chip border border-hair bg-card">{ACCOUNT_MARK[account.id]}</span>
              <span className="truncate text-label font-extrabold text-ink">{account.id}</span>
              {rules && (
                <span title={rules} aria-label={rules} className="shrink-0 cursor-help text-ink-4 hover:text-ink-2">
                  <Info className="size-3.5" />
                </span>
              )}
            </span>
            <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
              {rows.map((placement) => {
                const on = selected.includes(placement.id);
                const only = on && selected.length === 1;
                const locked = !on ? lockedNote?.(placement.id) ?? null : null;
                const chosen = formatsOf(placement.id, formats);
                const several = on && placement.makes.length > 1;
                const caption = placementCaption(placement.id, audience, on, formats, banners);
                return (
                  <span
                    key={placement.id}
                    className={cn(
                      "inline-flex h-8 items-center overflow-hidden rounded-full border text-label font-bold transition-colors",
                      on ? "border-brand bg-tint text-ink" : locked ? "border-hair-2 bg-canvas text-ink-4" : "border-hair-2 bg-card text-ink-2 hover:border-hair-3"
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={on}
                      disabled={only || !!locked}
                      title={only ? "The campaign needs at least one placement" : locked ?? caption}
                      onClick={() => onToggle(placement.id)}
                      className={cn("focus-ring flex h-full cursor-pointer items-center gap-1.5 pl-2.5 disabled:cursor-default", several ? "pr-1.5" : "pr-3")}
                    >
                      {on ? <Check className="size-3.5 stroke-[3] text-brand" /> : locked ? <Lock className="size-3 text-ink-4" /> : <Plus className="size-3.5 text-ink-4" />}
                      {placement.label}
                      {/* What a chosen placement makes, at a glance: one icon per format. */}
                      {on && (
                        <span className="ml-0.5 flex items-center gap-0.5 text-brand-deep">
                          {chosen.map((f) => {
                            const Icon = AD_FORMATS.find((o) => o.id === f)?.icon;
                            return Icon ? <Icon key={f} className="size-3" aria-hidden /> : null;
                          })}
                        </span>
                      )}
                    </button>
                    {several && (
                      <button
                        type="button"
                        aria-label={`Formats on ${placement.account} ${placement.label}`}
                        aria-expanded={menu?.id === placement.id}
                        onClick={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          setMenu(menu?.id === placement.id ? null : { id: placement.id, left: r.right, top: r.bottom + 6 });
                        }}
                        className="focus-ring grid h-full w-7 cursor-pointer place-items-center border-l border-brand/25 text-ink-3 hover:bg-brand/10 hover:text-brand"
                      >
                        <ChevronDown className={cn("size-3.5 transition-transform", menu?.id === placement.id && "rotate-180")} />
                      </button>
                    )}
                  </span>
                );
              })}
            </span>
          </div>
        );
      })}
      {menu && (
        <FormatMenu
          id={menu.id}
          left={menu.left}
          top={menu.top}
          caption={placementCaption(menu.id, audience, true, formats, banners)}
          formats={formats}
          onToggleFormat={onToggleFormat}
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  );
}

/** The formats one placement makes, each switchable; it keeps at least one. */
function FormatMenu({
  id,
  left,
  top,
  caption,
  formats,
  onToggleFormat,
  onClose,
}: {
  id: AdPlacement;
  left: number;
  top: number;
  caption: string;
  formats: AdFormatChoice;
  onToggleFormat: (id: AdPlacement, format: AdFormat) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const placement = AD_PLACEMENTS.find((p) => p.id === id);
  const chosen = formatsOf(id, formats);

  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest("[aria-expanded]")) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", onClose, true);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", onClose, true);
    };
  }, [onClose]);

  if (!placement) return null;
  const width = 248;
  return (
    <Portal>
      <div
        ref={ref}
        role="menu"
        className="fixed z-50 rounded-control border border-hair-2 bg-card p-1.5 shadow-float"
        style={{ width, left: Math.max(8, left - width), top }}
      >
        <div className="px-2 pb-1.5 pt-1">
          <div className="text-label font-extrabold text-ink">
            {placement.account.replace(/ Ads$/, "")} · {placement.label}
          </div>
          <div className="text-caption leading-snug text-ink-4">{caption}</div>
        </div>
        {placement.makes.map((f) => {
          const format = AD_FORMATS.find((o) => o.id === f);
          if (!format) return null;
          const Icon = format.icon;
          const on = chosen.includes(f);
          const last = on && chosen.length === 1;
          return (
            <button
              key={f}
              type="button"
              role="menuitemcheckbox"
              aria-checked={on}
              disabled={last}
              title={last ? "Each placement makes at least one format" : undefined}
              onClick={() => onToggleFormat(id, f)}
              className="focus-ring flex w-full cursor-pointer items-center gap-2 rounded-chip px-2 py-1.5 text-left text-body text-ink-2 hover:bg-subtle disabled:cursor-default"
            >
              <span
                className={cn(
                  "grid size-4 shrink-0 place-items-center rounded-[4px] border",
                  on ? "border-brand bg-brand text-white" : "border-hair-3 bg-card"
                )}
              >
                {on && <Check className="size-2.5 stroke-[3]" />}
              </span>
              <Icon className="size-3.5 text-ink-4" />
              {format.label}
            </button>
          );
        })}
      </div>
    </Portal>
  );
}
