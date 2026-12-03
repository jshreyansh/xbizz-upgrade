"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Stack } from "@/components/ui/stack";
import { Text } from "@/components/ui/text";
import { RowCard } from "@/components/patterns/row-card";
import { PricingModal } from "@/features/billing/pricing-modal";
import { TOP_UP_NOTE, TOP_UP_PACKS, type TopUpPack } from "@/features/billing/pricing";
import { usePlanId, useSettingsStore } from "@/features/settings/settings-store";
import { useCan } from "@/features/settings/view-as";
import { cn } from "@/lib/cn";

/**
 * What a plan does when the balance can't pay for an option. Every studio's
 * Need Your Input shows its cost (Video: Delivery and Cost; Docs: pages;
 * Ads: the ads kept; Email: the build). The rule is the same in all four,
 * decided with the user 2026-12-03:
 *
 * - The choice that sets the cost starts unselected, so the cost is something
 *   the person picks, not a default they discover later.
 * - An option above the balance stays visible but locked, marked with how
 *   many more credits it needs.
 * - Below the options, one strip says what's short and how to fix it:
 *   Free gets Upgrade Plan only (no top-ups on Free); paid plans get Top Up
 *   and Upgrade Plan. Someone without Billing: Manage asks for a top-up.
 * - Confirm stays blocked until an affordable option is picked.
 */

export function useCreditBalance(): number {
  return useSettingsStore((s) => s.creditBalance);
}

/** "Needs 7,350 more credits", or null when the balance covers it. */
export function shortfallLabel(cost: number, balance: number): string | null {
  return cost > balance ? `Needs ${(cost - balance).toLocaleString()} more credits` : null;
}

/** The lock line inside a locked option card. */
export function LockedCostNote({ cost, balance, className }: { cost: number; balance: number; className?: string }) {
  const label = shortfallLabel(cost, balance);
  if (!label) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 text-caption font-bold text-warn", className)}>
      <Lock className="size-3" strokeWidth={2.5} />
      {label}
    </span>
  );
}

/**
 * The strip under a cost choice when something there is beyond the balance.
 * `cost` is what the person has picked (or the cheapest option, when they
 * can't afford any); nothing renders while the balance covers it.
 */
export function CreditShortfall({ cost, what, className }: { cost: number; what?: string; className?: string }) {
  const balance = useCreditBalance();
  const planId = usePlanId();
  const onFree = planId === "free";
  const canManage = useCan().can("billing");
  const asked = useSettingsStore((s) => s.topUpRequests.some((r) => r.by === s.currentUserId));
  const requestTopUp = useSettingsStore((s) => s.requestTopUp);
  const choosePlan = useSettingsStore((s) => s.choosePlan);
  const [pricing, setPricing] = useState(false);
  const [buying, setBuying] = useState(false);

  if (cost <= balance) return null;
  return (
    <div className={cn("rounded-control border border-warn-line bg-warn-bg p-3.5", className)}>
      <Text size="body" weight="bold" className="block text-warn">
        Not enough credits{what ? ` for ${what}` : ""}
      </Text>
      <Text size="label" tone="muted" className="mt-0.5 block">
        It needs {cost.toLocaleString()} credits and you have {balance.toLocaleString()}.{" "}
        {onFree
          ? "Upgrade your plan to get more credits."
          : "Top up, or upgrade for more credits every month."}
      </Text>
      <div className="mt-3 flex flex-wrap gap-2">
        {canManage ? (
          <>
            <Button size="sm" onClick={() => setPricing(true)}>Upgrade Plan</Button>
            {!onFree && <Button size="sm" variant="secondary" onClick={() => setBuying(true)}>Top Up</Button>}
          </>
        ) : asked ? (
          <Text size="label" tone="muted">Top-up requested. Whoever manages billing has been told.</Text>
        ) : (
          <Button size="sm" variant="secondary" onClick={requestTopUp}>Ask for a Top-Up</Button>
        )}
      </div>
      <PricingModal
        open={pricing}
        onChoose={(id, billing) => { choosePlan(id, billing); setPricing(false); }}
        onContact={() => setPricing(false)}
        onClose={() => setPricing(false)}
      />
      <BuyCreditsModal open={buying} onClose={() => setBuying(false)} />
    </div>
  );
}

/** The packs this plan can buy, and buying one. Also used by Settings → Billing. */
export function BuyCreditsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const plan = useSettingsStore((s) => s.plan);
  const topUp = useSettingsStore((s) => s.topUp);
  /* Seeded workspaces predate plans and are on a contract, so they get every pack. */
  const teamPacks = !plan || plan.id === "team" || plan.id === "enterprise";
  const packs = TOP_UP_PACKS.filter((p) => teamPacks || p.bestFor === "All paid plans");
  const buy = (p: TopUpPack) => {
    topUp(p.credits, `$${p.priceUsd.toLocaleString("en-US")}.00`);
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Buy Credits" description={TOP_UP_NOTE} size="md">
      <Stack gap={2}>
        {packs.map((p) => (
          <RowCard
            key={p.name}
            title={`${p.name} · ${p.credits.toLocaleString()} credits`}
            meta={`Valid for ${p.validFor}${p.bestFor !== "All paid plans" ? ` · ${p.bestFor}` : ""}`}
            trailing={<Button size="sm" onClick={() => buy(p)}>${p.priceUsd.toLocaleString("en-US")}</Button>}
            className="p-3"
          />
        ))}
      </Stack>
    </Modal>
  );
}
