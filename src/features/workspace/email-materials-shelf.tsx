"use client";

import { Check, FileText, Film, Megaphone, Plus } from "lucide-react";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/cn";
import { AssetPreview } from "@/features/content-library/asset-preview";
import type { EmailPiece } from "@/features/workspace/email-options";

const ICON = { Docs: FileText, Video: Film, Ad: Megaphone } as const;
const SHOWN = 4;

/**
 * Approved pieces on the prompt itself: one click attaches one, and the full
 * library is a link away. Anything attached from the library beyond the first
 * few joins the row, so what is attached is always in sight.
 */
export function EmailMaterialsShelf({ pieces, attached, brandName, onChange, onBrowse }: { pieces: EmailPiece[]; attached: string[]; brandName: string; onChange: (ids: string[]) => void; onBrowse: () => void }) {
  const ready = pieces.filter((p) => p.linkable);
  const shown = ready.filter((p, i) => i < SHOWN || attached.includes(p.id));
  const count = ready.filter((p) => attached.includes(p.id)).length;
  return (
    <div className="mx-6 border-t border-hair pb-3 pt-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div>
          <Text size="body" weight="bold">Build from Approved Materials</Text>
          <Text size="label" tone="muted" className="ml-2">
            {ready.length === 0 ? `Optional. ${brandName}'s published docs, videos and ads will show here.` : count > 0 ? `${count} attached. The email links to ${count === 1 ? "it" : "them"} and uses ${count === 1 ? "its" : "their"} claims.` : "Optional. The email links to what you pick and uses its claims."}
          </Text>
        </div>
        {pieces.length > 0 && (
          <button type="button" onClick={onBrowse} className="focus-ring cursor-pointer rounded-chip text-label font-bold text-brand hover:underline">
            Browse All ({pieces.length})
          </button>
        )}
      </div>
      {shown.length > 0 && (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {shown.map((p) => {
            const on = attached.includes(p.id);
            const Icon = ICON[p.kind];
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                title={p.title}
                onClick={() => onChange(on ? attached.filter((id) => id !== p.id) : [...attached, p.id])}
                className={cn("focus-ring flex min-w-0 cursor-pointer items-center gap-2.5 rounded-control border bg-card p-1.5 pr-2.5 text-left transition", on ? "border-brand ring-2 ring-brand/15" : "border-hair-2 hover:border-brand")}
              >
                {/* The picture without its figure: too small to read at this size. */}
                <AssetPreview asset={{ gradient: p.asset.gradient, videoSrc: p.asset.videoSrc }} className="size-9 shrink-0 rounded-chip" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-label font-bold text-ink">{p.title}</span>
                  <span className="flex items-center gap-1 text-caption text-ink-3">
                    <Icon className="size-3 shrink-0" />
                    <span className="truncate">{p.kind} · {p.spec}</span>
                  </span>
                </span>
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", on ? "bg-brand text-white" : "bg-subtle text-ink-3")}>
                  {on ? <Check className="size-3" strokeWidth={3} /> : <Plus className="size-3" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
