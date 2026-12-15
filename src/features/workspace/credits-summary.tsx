"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Text } from "@/components/ui/text";
import { getPlan, planCredits } from "@/features/billing/pricing";
import { pendingConversion, planIdOf, useSettingsStore } from "@/features/settings/settings-store";

/** The gold coin the product uses for credits. Artwork, so its colours are hex. */
function Coin({ size = 18 }: { size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, background: "linear-gradient(145deg, #fcd34d, #f59e0b 60%, #d97706)" }}
      className="grid shrink-0 place-items-center rounded-full shadow-hair"
    >
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="#fff7d6">
        <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" />
      </svg>
    </span>
  );
}

/** Plan and account type, short: "Pro · Agency". A paid plan waiting on its conversion says so: "Team · Converting". */
function usePlanLine(): string {
  return useSettingsStore((s) => {
    const plan = getPlan(planIdOf(s)).name;
    const type = pendingConversion(s)?.plan === planIdOf(s) ? "Converting" : s.accountType === "agency" ? "Agency" : s.useCase === "personal" ? "Personal" : "Life Sciences";
    return `${plan} · ${type}`;
  });
}

/**
 * The credits row at the foot of the sidebar, and the Credit Summary it opens.
 * Matches the product: a flat row closed, a summary card above it when open.
 * Total is the plan's allowance plus every top-up bought; Used is what's gone.
 */
export function CreditsSummary() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const planLine = usePlanLine();
  const available = useSettingsStore((s) => s.creditBalance);
  const total = useSettingsStore((s) => {
    const plan = s.plan ? planCredits(s.plan.id, s.plan.billing) : planCredits(planIdOf(s), "monthly");
    return plan + s.topUps.reduce((sum, t) => sum + t.credits, 0);
  });
  const allowance = Math.max(total, available);
  const used = allowance - available;
  const pct = allowance ? Math.round((used / allowance) * 100) : 0;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const tiles = [
    { label: "Used", value: used, tone: "default" as const },
    { label: "Available", value: available, tone: "brand" as const },
    { label: "Total", value: allowance, tone: "default" as const },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left transition-colors hover:bg-subtle ${open ? "bg-subtle" : ""}`}
      >
        <Coin />
        <span className="min-w-0 flex-1">
          <Text as="span" size="body" weight="semibold" className="block leading-tight">Credits</Text>
          <Text as="span" size="micro" tone="subtle" truncate className="block">{planLine}</Text>
        </span>
        <Text as="span" size="body" weight="bold" tone="brand" tabular>{available.toLocaleString()}</Text>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Credit Summary"
          style={{ animation: "spring-in 0.24s cubic-bezier(0.16, 1, 0.3, 1) both" }}
          className="absolute bottom-[calc(100%+8px)] left-0 right-0 z-50 rounded-panel border border-hair bg-card shadow-float"
        >
          <div className="p-3.5">
            <div className="flex items-center gap-2.5">
              <Coin size={22} />
              <Text size="body-lg" weight="bold" className="flex-1">Credit Summary</Text>
            </div>
            <Text size="caption" tone="subtle" className="mt-1 block">{planLine}</Text>

            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {tiles.map((t) => (
                <div key={t.label} className="rounded-control bg-subtle px-2 py-2">
                  <Text size="micro" tone="subtle" uppercase weight="semibold" className="block">{t.label}</Text>
                  <Text size="body" weight="bold" tone={t.tone} tabular className="mt-1 block">{t.value.toLocaleString()}</Text>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <Text size="caption" tone="muted">Consumption</Text>
              <Text size="caption" tone="muted" tabular>{pct}%</Text>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle">
              <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => { setOpen(false); router.push("/settings/billing"); }}
            className="flex w-full items-center justify-between border-t border-hair px-4 py-3 text-left transition-colors hover:bg-subtle"
          >
            <Text as="span" size="body" weight="medium">View Credit Details</Text>
            <ArrowRight className="size-4 text-brand" />
          </button>
        </div>
      )}
    </div>
  );
}
