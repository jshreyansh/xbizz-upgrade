"use client";

import { cn } from "@/lib/cn";

/**
 * The platform's library tile, for the three list pages that match it:
 * All Content, Product Library and Disease Library.
 *
 * Ported from contentiq so the prototype reads the same as the product: a
 * 16:9 art panel inset in a rounded card, a slanted flag over its corner,
 * the name, one meta line, a segmented progress bar, and a footer with the
 * status on the left and the detail on the right, which gives way to the
 * way in ("Open →") on hover. Every slot but the name is optional.
 *
 * Other shelves (Characters, Voices, Claims) keep LibraryTile.
 */

/** "Sep 7, 2026" or "4 Nov 2026" as the platform shows it on a tile: without the year. */
export const tileDate = (d?: string) => d?.replace(/,?\s+\d{4}$/, "");

export function LibraryGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid gap-[18px] [grid-template-columns:repeat(auto-fill,minmax(264px,1fr))] min-[1800px]:[grid-template-columns:repeat(auto-fill,minmax(284px,1fr))]", className)}>
      {children}
    </div>
  );
}

/** One segment of the progress bar: done, current, still to come, or a final state. */
export type BarTone = "done" | "current" | "todo" | "ok" | "info" | "danger" | "muted";
const BAR: Record<BarTone, string> = {
  done: "bg-[color-mix(in_srgb,var(--brand)_50%,var(--surface))]",
  current: "bg-[color-mix(in_srgb,var(--brand)_24%,var(--surface))]",
  todo: "bg-[color-mix(in_srgb,var(--ink)_8%,var(--surface))]",
  ok: "bg-[color-mix(in_srgb,var(--ok)_50%,var(--surface))]",
  info: "bg-[color-mix(in_srgb,var(--color-info)_50%,var(--surface))]",
  danger: "bg-[color-mix(in_srgb,var(--danger)_60%,var(--surface))]",
  muted: "bg-[color-mix(in_srgb,var(--ink)_20%,var(--surface))]",
};

/** Steps as segments: those before `at` done, `at` current, the rest to come. A failed step shows red, and the ones before it grey. */
export function stepBars(total: number, at: number, failed = false): BarTone[] {
  return Array.from({ length: total }, (_, i) =>
    i + 1 < at ? (failed ? "muted" : "done") : i + 1 === at ? (failed ? "danger" : "current") : "todo"
  );
}

export function LibraryCard({
  href,
  onClick,
  art,
  flag,
  title,
  meta,
  bars,
  barLabel,
  barTitle,
  status,
  detail,
  cta = "Open",
  delayMs = 0,
  className,
  actions,
}: {
  href?: string;
  onClick?: () => void;
  /** Fills the 16:9 panel. */
  art: React.ReactNode;
  /** The slanted tag over the panel's corner — see LibraryFlag. */
  flag?: React.ReactNode;
  title: string;
  /** Parts of the meta line, joined with a dot. A string is truncated; the last part is kept whole. */
  meta?: Array<React.ReactNode | undefined | false>;
  bars?: BarTone[];
  /** "3 of 5", "2 of 2 dossiers". */
  barLabel?: string;
  barTitle?: string;
  /** Left of the footer: a StatusLabel, or counts. */
  status?: React.ReactNode;
  /** Right of the footer, replaced by the way in on hover. */
  detail?: React.ReactNode;
  cta?: string;
  delayMs?: number;
  className?: string;
  /** A menu over the art's top-right corner, shown on hover. Sits outside the card's own link. */
  actions?: React.ReactNode;
}) {
  const parts = (meta ?? []).filter((p): p is React.ReactNode => !!p);
  const body = (
    <>
      <div className="relative isolate aspect-video shrink-0 overflow-hidden rounded-[18px] bg-subtle [container-type:size] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgba(10,13,20,0.05)]">
        {art}
      </div>
      {flag}
      <div className="px-3 pt-3">
        <div className="relative h-5">
          <h3 title={title} className="truncate text-subhead font-[750] tracking-[-0.15px]">{title}</h3>
        </div>
        <div className="mt-0.5 flex h-5 gap-1.5 whitespace-nowrap text-[color-mix(in_srgb,var(--ink-3)_82%,var(--ink))]">
          {parts.map((p, i) => (
            <span key={i} className="contents">
              {i > 0 && <span aria-hidden>·</span>}
              <span className={i === parts.length - 1 && parts.length > 1 ? "shrink-0 tabular-nums" : "min-w-0 truncate"}>{p}</span>
            </span>
          ))}
        </div>
        {bars && bars.length > 0 && (
          <div className="pt-1.5">
            <div title={barTitle} className="flex h-4 items-center gap-2.5 whitespace-nowrap text-body leading-4">
              <div aria-hidden className="flex min-w-0 flex-1 gap-1">
                {bars.map((b, i) => (
                  <i key={i} className={cn("relative h-1 flex-1 overflow-hidden rounded-[2px]", BAR[b])} />
                ))}
              </div>
              {barLabel && <bdi className="shrink-0 font-semibold tabular-nums text-[var(--ink-soft)]">{barLabel}</bdi>}
            </div>
          </div>
        )}
      </div>
      <div className="mb-1.5 mt-0.5 flex h-7 items-center justify-between gap-2 whitespace-nowrap px-3">
        {status ?? <span />}
        <span className="relative inline-flex min-w-0 items-center justify-end gap-2 text-[var(--ink-soft)]">
          <span className="min-w-0 transition-opacity duration-150 group-hover:opacity-0 group-focus-visible:opacity-0">
            {typeof detail === "string" ? <span className="block truncate text-body" title={detail}>{detail}</span> : detail}
          </span>
          <span className="absolute end-5 translate-x-1.5 bg-[linear-gradient(90deg,transparent,var(--surface)_10px)] ps-4 font-bold text-brand-deep opacity-0 transition-[opacity,translate] duration-200 ease-swish group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none">
            {cta}
          </span>
          <svg viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0 transition-colors group-hover:text-brand-deep group-focus-visible:text-brand-deep">
            <path d="M3 8h9.5M8.6 4l4 4-4 4" />
          </svg>
        </span>
      </div>
    </>
  );
  const cls = cn(
    /* w-full/h-full: a <button> card shrinks to its content unless told to fill its grid cell or wrapper. */
    "rise-in-stagger group relative flex h-full w-full min-w-0 flex-col rounded-[24px] bg-card p-1.5 text-left text-body-lg leading-5 tracking-[-0.006em] text-ink",
    "transition-[translate,box-shadow] duration-[240ms] ease-swish",
    "shadow-[0_0_0_1px_var(--hair),0_1px_2px_rgba(10,13,20,0.04),0_12px_32px_-20px_rgba(10,13,20,0.18)]",
    "hover:-translate-y-[3px] hover:shadow-[0_0_0_1px_var(--hair),0_2px_4px_rgba(10,13,20,0.04),0_22px_44px_-22px_rgba(10,13,20,0.3)]",
    "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color-mix(in_srgb,var(--brand)_34%,transparent)]",
    className
  );
  const style = { animationDelay: `${delayMs}ms` };
  const card = href ? (
    <a href={href} onClick={onClick ? (e) => { e.preventDefault(); onClick(); } : undefined} className={cls} style={style}>
      {body}
    </a>
  ) : (
    <button type="button" onClick={onClick} disabled={!onClick} className={cn(cls, !onClick && "cursor-default hover:translate-y-0")} style={style}>
      {body}
    </button>
  );
  if (!actions) return card;
  return (
    <div className="group/card relative flex min-w-0">
      {card}
      <div className="absolute end-3.5 top-3.5 z-10 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/card:opacity-100 has-[[aria-expanded=true]]:opacity-100">
        {actions}
      </div>
    </div>
  );
}

/**
 * The slanted tag over the art's top-left corner. Coloured with the content
 * kind (`kind`), or on the card's own surface for a therapy area.
 */
export function LibraryFlag({ kind, icon, label, more }: { kind?: "video" | "docs" | "ads" | "approved-email"; icon?: React.ReactNode; label: string; more?: number }) {
  return (
    <span
      data-kind={kind}
      className={cn(
        "library-flag absolute start-0 top-6 isolate flex h-6 max-w-[72%] items-center gap-[5px] pe-3.5 ps-[18px] [clip-path:inset(0_-6px_0_0)] text-body leading-none whitespace-nowrap",
        "before:absolute before:inset-y-0 before:-start-3 before:end-0.5 before:-z-10 before:-skew-x-[14deg] [&>svg]:size-[13px] [&>svg]:shrink-0",
        kind ? "text-white before:bg-[var(--kind)]" : "text-ink before:border before:border-hair-3 before:bg-card"
      )}
    >
      {icon}
      <b className="truncate py-0.5 font-bold" title={label}>{label}</b>
      {!!more && <span className="shrink-0 text-[var(--ink-soft)]">+{more}</span>}
    </span>
  );
}

/** The footer's status: its icon and word. */
export function StatusLabel({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-[7px] whitespace-nowrap font-semibold text-ink-2">
      {icon}
      <span>{children}</span>
    </span>
  );
}

/** Counts in the footer, dot-separated, wrapping away rather than squeezing. */
export function CardCounts({ items, align = "start" }: { items: Array<string | false | undefined>; align?: "start" | "end" }) {
  const shown = items.filter((i): i is string => !!i);
  return (
    <span className={cn("flex h-5 min-w-0 flex-1 flex-wrap overflow-hidden text-[var(--ink-soft)]", align === "end" && "justify-end")}>
      {shown.map((t, i) => (
        <span key={t} className="whitespace-nowrap">
          {i > 0 && <span aria-hidden className="mx-1.5 text-ink-4">·</span>}
          {t}
        </span>
      ))}
    </span>
  );
}
