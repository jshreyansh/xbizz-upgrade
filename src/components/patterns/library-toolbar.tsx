"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * The platform's toolbar for a library list page: search, a line of totals,
 * any filters, and the Grid/List switch on the right. It sticks under the
 * top bar while the grid scrolls. Ported from contentiq along with
 * LibraryCard; see globals.css "Library list pages" for the .seg styles.
 */
export function LibraryToolbar({
  query,
  onQuery,
  placeholder,
  totals,
  children,
  view,
  onView,
  actions,
}: {
  query: string;
  onQuery: (q: string) => void;
  placeholder: string;
  /** The totals line, e.g. <Total n={86}>products</Total>. */
  totals?: React.ReactNode;
  /** Filter rows between the totals and the view switch. */
  children?: React.ReactNode;
  view: "grid" | "list";
  onView: (v: "grid" | "list") => void;
  /** After the view switch: the page's one way to add, where it has one. */
  actions?: React.ReactNode;
}) {
  /* A hairline above the toolbar tells it when it has stuck. */
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    /* The shell scrolls <main>, not the window. */
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { root: el.closest("main") });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div ref={sentinel} aria-hidden className="-mt-[9px] h-px" />
      <div data-stuck={stuck} className="library-row seg-row relative -mx-4 -mt-px mb-[5px] bg-canvas px-4 pb-[15px] pt-[5px] sm:sticky sm:top-0 sm:z-10 sm:-mx-8 sm:px-8">
        <div className="flex flex-wrap items-center gap-y-2">
          <div className="mb-[11px] flex w-full min-w-0 gap-2.5 @min-[1040px]/seg-row:mb-0 @min-[1040px]/seg-row:me-6 @min-[1040px]/seg-row:w-[240px]">
            <label className="relative block min-w-0 flex-1 sm:max-w-[420px]">
              <span className="sr-only">{placeholder}</span>
              <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-3.5 top-1/2 size-[15px] -translate-y-1/2 text-ink-4">
                <path d="m21 21-4.34-4.34" />
                <circle cx="11" cy="11" r="8" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => onQuery(e.target.value)}
                placeholder={placeholder}
                className="squircle h-10 w-full appearance-none rounded-md border border-hair-2 bg-card pl-9 pr-9 text-body-lg text-ink placeholder:text-ink-4 focus:border-brand focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
              />
            </label>
          </div>
          {totals && (
            <p className="min-w-0 text-body-lg leading-5 tabular-nums text-[var(--ink-soft)] [&_b]:font-bold [&_b]:text-ink">{totals}</p>
          )}
          {children}
          <div className="ms-auto flex items-center gap-3">
            <Seg look="well" label="View" className="ms-auto">
              <SegKey on={view === "grid"} onClick={() => onView("grid")} iconOnly label="Grid" icon={<GridIcon />} />
              <SegKey on={view === "list"} onClick={() => onView("list")} iconOnly label="List" icon={<ListIcon />} />
            </Seg>
            {actions}
          </div>
        </div>
      </div>
    </>
  );
}

/** Totals are dot-separated: wrap each in <TotalsDot /> after the first. */
export function TotalsDot({ hideSmall }: { hideSmall?: boolean }) {
  return <span aria-hidden className={cn("mx-[9px] text-ink-4", hideSmall && "max-sm:hidden")}>·</span>;
}

/** A filter that lives in the totals line: dotted underline, solid when on. */
export function TotalsToggle({ on, onClick, title, children }: { on: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      title={title}
      onClick={onClick}
      className="rounded-sm underline decoration-dotted underline-offset-4 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-pressed:text-ink aria-pressed:decoration-solid"
    >
      {children}
    </button>
  );
}

/** A row of options: "pills" for the main choice, "well" for the quieter ones. */
export function Seg({ look, label, toggles, className, children }: { look: "pills" | "well"; label: string; toggles?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div role={toggles ? "group" : "radiogroup"} aria-label={label} data-look={look} className={cn("seg", className)}>
      {children}
    </div>
  );
}

export function SegKey({
  on,
  onClick,
  label,
  icon,
  count,
  iconOnly,
  bare,
  compact,
  clearable,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
  count?: number;
  iconOnly?: boolean;
  /** No icon: more padding. */
  bare?: boolean;
  /** Collapses to its icon when the row is narrow. */
  compact?: boolean;
  /** A toggle that shows a × while on. */
  clearable?: boolean;
}) {
  return (
    <button
      type="button"
      role={clearable ? undefined : "radio"}
      aria-checked={clearable ? undefined : on}
      aria-pressed={clearable ? on : undefined}
      aria-label={count != null ? `${label}, ${count}` : label}
      title={iconOnly || compact ? label : undefined}
      onClick={onClick}
      className="seg-key"
      data-on={on ? "" : undefined}
      data-icon-only={iconOnly ? "" : undefined}
      data-bare={bare ? "" : undefined}
      data-compact={compact ? "" : undefined}
    >
      {icon && <span className="seg-icon">{icon}</span>}
      {!iconOnly && <span className="seg-label">{label}</span>}
      {count != null && count > 0 && <span className="seg-count">{count.toLocaleString()}</span>}
      {clearable && (
        <span className="seg-clear">
          <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden>
            <path d="M1.6 1.6l6.8 6.8M8.4 1.6 1.6 8.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
        </span>
      )}
    </button>
  );
}

/* ─── The platform's marks. Illustration paths, copied as-is. ─── */

function GridIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="3" y="3" width="8" height="8" rx="2.6" />
      <rect x="3" y="13" width="8" height="8" rx="2.6" />
      <rect x="13" y="3" width="8" height="8" rx="2.6" />
      <rect x="13" y="13" width="8" height="8" rx="2.6" />
    </svg>
  );
}
function ListIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="3" y="4" width="18" height="4" rx="2" />
      <rect x="3" y="10" width="18" height="4" rx="2" />
      <rect x="3" y="16" width="18" height="4" rx="2" />
    </svg>
  );
}

export type KindMarkKind = "video" | "docs" | "ads" | "approved-email";
const KIND_PATHS: Record<KindMarkKind, React.ReactNode> = {
  video: (
    <>
      <rect x="1.5" y="5" width="15" height="14" rx="4.2" />
      <path d="m18.2 10.1 2.7-2a1 1 0 0 1 1.6.8v6.2a1 1 0 0 1-1.6.8l-2.7-2z" />
    </>
  ),
  docs: (
    <>
      <path fillRule="evenodd" d="M7.4 1.8h9.2a4 4 0 0 1 4 4v8h-4.3a3.2 3.2 0 0 0-3.2 3.2v5.2H7.4a4 4 0 0 1-4-4V5.8a4 4 0 0 1 4-4zM8.4 6.4a1.2 1.2 0 0 0 0 2.4h7.2a1.2 1.2 0 0 0 0-2.4zm0 4.5a1.2 1.2 0 0 0 0 2.4h3.4a1.2 1.2 0 0 0 0-2.4z" />
      <path d="M15.1 21.7V17a1.2 1.2 0 0 1 1.2-1.2h4.1a3.6 3.6 0 0 1-.9 1.5l-2.9 3.1a3.6 3.6 0 0 1-1.5 1.3z" />
    </>
  ),
  ads: (
    <>
      <path d="M20 4.2 3.5 9.6a1.4 1.4 0 0 0-1 1.3v2.4c0 .6.4 1.1 1 1.3L20 19.8a1.4 1.4 0 0 0 1.8-1.3v-13A1.4 1.4 0 0 0 20 4.2z" />
      <path d="M6.4 16.8a3.2 3.2 0 0 0 6.1 1.9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  "approved-email": (
    <>
      <path d="M5.4 4h13.2a3.9 3.9 0 0 1 3.9 3.9v.3l-9.3 5.6a2.4 2.4 0 0 1-2.4 0L1.5 8.2v-.3A3.9 3.9 0 0 1 5.4 4z" />
      <path d="M1.5 10.6v5.5A3.9 3.9 0 0 0 5.4 20h13.2a3.9 3.9 0 0 0 3.9-3.9v-5.5l-8.1 4.9a4.8 4.8 0 0 1-4.8 0z" />
    </>
  ),
};
const KIND_COLOR: Record<KindMarkKind, string> = {
  video: "text-[var(--seg-mark-video)]",
  docs: "text-[var(--seg-mark-docs)]",
  ads: "text-[var(--seg-mark-ads)]",
  "approved-email": "text-[var(--seg-mark-email)]",
};
/** A content kind's filled mark, in its colour unless `plain`. */
export function KindMark({ kind, plain, className }: { kind: KindMarkKind; plain?: boolean; className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden className={cn(!plain && KIND_COLOR[kind], className)}>
      {KIND_PATHS[kind]}
    </svg>
  );
}

export type StatusMarkKind = "draft" | "review" | "approved" | "archived" | "failed";
/** A status's 15px mark: the pencil, clock, rosette, box, or alert. */
export function StatusMark({ status }: { status: StatusMarkKind }) {
  const common = { viewBox: "0 0 16 16", "aria-hidden": true, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (status === "review")
    return (
      <svg {...common} className="size-[15px] shrink-0 text-info">
        <circle cx="8" cy="8" r="7.5" fill="currentColor" />
        <path d="M8 4.5V8l2.3 1.6" stroke="var(--surface)" strokeWidth="1.8" />
      </svg>
    );
  if (status === "approved")
    return (
      <svg {...common} className="size-[15px] shrink-0 text-ok">
        <g fill="currentColor">
          <circle cx="8" cy="8" r="6.5" />
          {[[13.95, 8], [12.81, 11.5], [9.84, 13.66], [6.16, 13.66], [3.19, 11.5], [2.05, 8], [3.19, 4.5], [6.16, 2.34], [9.84, 2.34], [12.81, 4.5]].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.75" />
          ))}
        </g>
        <path d="M5 8.2l2 2 4-4.2" stroke="var(--surface)" strokeWidth="1.8" />
      </svg>
    );
  if (status === "archived")
    return (
      <svg {...common} className="size-[15px] shrink-0 text-ink-3">
        <g stroke="currentColor" strokeWidth="1.6">
          <rect x="1.8" y="2.8" width="12.4" height="3.4" rx="1" />
          <path d="M2.8 6.2v6a1 1 0 001 1h8.4a1 1 0 001-1v-6M6.5 9h3" />
        </g>
      </svg>
    );
  if (status === "failed")
    return (
      <svg {...common} className="size-[15px] shrink-0 text-danger">
        <circle cx="8" cy="8" r="7.5" fill="currentColor" />
        <path d="M8 4.5v4.2" stroke="var(--surface)" strokeWidth="1.8" />
        <circle cx="8" cy="11.3" r="1" fill="var(--surface)" />
      </svg>
    );
  return (
    <svg {...common} className="size-[15px] shrink-0 text-[var(--ink-soft)]">
      <path d="M2.2 13.8l.9-3.5 7.5-7.5a1.6 1.6 0 012.3 0l.3.3a1.6 1.6 0 010 2.3l-7.5 7.5zM9.2 4.2l2.6 2.6" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

/** "All assets 600 · My assets 53" as underlined tabs above the toolbar. */
export function ShelfTabs<T extends string>({ label, items, active, onSelect }: { label: string; items: Array<{ id: T; label: string; count: number }>; active: T; onSelect: (id: T) => void }) {
  return (
    <div className="-mt-2 mb-[17px]">
      <div role="tablist" aria-label={label} className="flex items-end gap-5 overflow-x-auto border-b border-hair [scrollbar-width:none]">
        {items.map((it) => {
          const on = it.id === active;
          return (
            <button
              key={it.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onSelect(it.id)}
              className={cn(
                "-mb-px flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 pb-2.5 pt-1 text-body-lg font-bold transition-colors",
                on ? "border-brand text-ink" : "border-transparent text-[var(--ink-soft)] hover:text-ink"
              )}
            >
              {it.label}
              <span className="text-body font-semibold tabular-nums text-[var(--ink-soft)]">{it.count.toLocaleString()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
