"use client";

import { Check } from "lucide-react";
import { BudgetCard } from "@/components/patterns/budget-card";
import { cn } from "@/lib/cn";
import { CreditShortfall, LockedCostNote, useCreditBalance } from "@/features/billing/credit-gate";
import { HEADER_ART } from "@/features/workspace/email-canvas";
import type { EmailKind } from "@/features/workspace/email-options";
import type { EmailProject } from "@/features/workspace/email-project";
import { useEmailStore } from "@/features/workspace/email-store";

/**
 * What one email costs, by what it carries (pricing sheet: 15 credits text
 * only; 60 with images, documents or video). Flat per email: an email has no
 * pages. It sets the cost, so it starts unpicked. See credit-gate.tsx.
 */
export const EMAIL_KINDS: Array<{ id: EmailKind; label: string; credits: number; suits: string }> = [
  { id: "text", label: "Text Only", credits: 15, suits: "Reads like a personal email. Good for follow-ups and answers to questions." },
  { id: "rich", label: "Rich Email", credits: 60, suits: "A designed email. Good for new data, launches and event invites." },
];

export const emailKindOf = (kind: EmailKind | null) => EMAIL_KINDS.find((k) => k.id === kind);

const Line = ({ className }: { className?: string }) => <span className={cn("block h-1 rounded-full bg-hair-3", className)} />;

/** A small drawing of the email each type makes. */
function KindSketch({ kind }: { kind: EmailKind }) {
  return (
    <span aria-hidden className="block h-40 w-28 shrink-0 space-y-1.5 overflow-hidden rounded-chip border border-hair-2 bg-card p-2">
      {kind === "rich" && <span className="block h-9 rounded-[4px]" style={{ background: HEADER_ART }} />}
      <Line className="w-3/5" />
      <Line />
      <Line className="w-4/5" />
      {kind === "rich" ? (
        <>
          <span className="flex h-7 items-end gap-1.5 pt-1">
            <span className="h-full w-4 rounded-t-[2px] bg-accent-violet" />
            <span className="h-2/5 w-4 rounded-t-[2px] bg-hair-3" />
          </span>
          <span className="flex items-center gap-1.5 rounded-[4px] border border-hair-2 p-1">
            <span className="h-4 w-5 rounded-[2px] bg-accent-violet/30" />
            <Line className="flex-1" />
          </span>
        </>
      ) : (
        <>
          <Line />
          <Line />
          <Line className="w-2/3" />
          <span className="block h-1 w-1/2 rounded-full bg-accent-violet/60" />
        </>
      )}
      <span className="block h-2.5 w-12 rounded-[3px] bg-accent-violet" />
      <Line className="w-3/4" />
    </span>
  );
}

/** The type that sets the cost, what each makes, and the budget it comes out of. */
export function EmailTypeCost({ project: p }: { project: EmailProject }) {
  const setEmail = useEmailStore((s) => s.set);
  const balance = useCreditBalance();
  const { kind } = p.email;
  const picked = emailKindOf(kind);
  const locked = EMAIL_KINDS.filter((k) => k.credits > balance);

  const includes: Record<EmailKind, string[]> = {
    text: ["Subject lines and message", "Claim blocks with references", p.unbranded ? "Button and links" : "Button, links and safety information", ...(p.unbranded ? [] : ["Approved materials as text links"])],
    rich: ["Everything in Text Only", "A header image", "A chart of the lead result, when it compares two numbers", ...(p.unbranded ? [] : ["Your product image, if you add one", "Approved materials as picture cards"])],
  };
  const made = kind === "text" ? "subject lines, message and claim blocks" : "subject lines, message, claim blocks, header image and chart";
  const reused = [...p.attachedPieces.map((pc) => pc.title), p.unbranded ? "disease information" : "safety information", ...(p.unbranded || kind === "text" ? [] : ["brand logo"])];
  const hasVideo = p.attachedPieces.some((pc) => pc.kind === "Video");

  return (
    <div className="space-y-2.5">
      <div role="radiogroup" aria-label="Email type" className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
        {EMAIL_KINDS.map((k) => {
          const isLocked = k.credits > balance;
          const selected = kind === k.id;
          return (
            <button
              key={k.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={isLocked}
              onClick={() => setEmail({ kind: k.id })}
              className={cn(
                "flex gap-3.5 rounded-control border p-3 text-left transition-all duration-200",
                isLocked
                  ? "cursor-not-allowed border-hair-2 bg-canvas opacity-70"
                  : selected
                    ? "cursor-pointer border-brand bg-tint ring-2 ring-brand/15"
                    : "cursor-pointer border-hair-2 bg-card hover:border-hair-3 hover:bg-canvas"
              )}
            >
              <KindSketch kind={k.id} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-body-lg font-extrabold text-ink">{k.label}</span>
                  <span className="rounded-chip border border-warn-line/80 bg-warn-bg px-2 py-0.5 text-caption font-extrabold text-warn">⚡ {k.credits} credits</span>
                </span>
                <span className="mt-1 block text-label leading-snug text-ink-3">{k.suits}</span>
                <span className="mt-2 block space-y-1">
                  {includes[k.id].map((line) => (
                    <span key={line} className="flex items-start gap-1.5 text-label leading-snug text-ink-2">
                      <Check className="mt-0.5 size-3 shrink-0 text-ok" strokeWidth={3} />
                      {line}
                    </span>
                  ))}
                </span>
                <span className="mt-auto flex justify-end pt-2 text-caption">
                  {isLocked ? (
                    <LockedCostNote cost={k.credits} balance={balance} />
                  ) : selected ? (
                    <span className="flex items-center gap-1 font-bold text-brand"><Check className="size-3.5" strokeWidth={3} /> Selected</span>
                  ) : null}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {locked.length > 0 && (
        <CreditShortfall cost={Math.min(...locked.map((k) => k.credits))} what={`a ${locked.map((k) => k.label.toLowerCase().replace(/ email$/, "")).join(" or ")} email`} />
      )}
      <BudgetCard credits={picked?.credits ?? null} prompt="Pick an email type" balance={balance} showAfter>
        {picked && (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-4">
              <span>Made by SwishX: <strong className="font-semibold text-white">{made}</strong></span>
              <strong className="shrink-0 font-semibold text-white">{picked.credits} credits</strong>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span>Reused: <strong className="font-semibold text-white">{reused.join(", ")}</strong></span>
              <strong className="shrink-0 font-semibold text-ok-on-dark">No extra credits</strong>
            </div>
            {hasVideo && (
              <p className="border-t border-white/10 pt-2 text-white/60">
                No video is made here. {kind === "text" ? "The email links to your approved video." : "The email shows a still picture that opens your approved video."}
              </p>
            )}
          </div>
        )}
      </BudgetCard>
    </div>
  );
}
