"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Minus, Video, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Portal } from "@/components/ui/portal";
import { Surface } from "@/components/ui/surface";
import { Text } from "@/components/ui/text";
import { Button, IconButton } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Segmented, SegmentedButton } from "@/components/patterns/segmented";
import { SectionHeading } from "@/components/patterns/section-heading";
import { DataTable, type DataColumn } from "@/components/patterns/data-table";
import {
  ANNUAL_SAVING,
  BUSINESS_SERVICES,
  CLOSING_CTA,
  COMPARE_COLUMNS,
  COMPARE_GROUPS,
  COMPARE_LEAD,
  CREATE_EDIT_NOTE,
  CREATE_LEAD,
  CREATE_TABLES,
  FAQS,
  LAUNCH_RIBBON,
  PLANS,
  PRICING_FOOTNOTES,
  PRICING_INTRO,
  PRICING_SUBLINE,
  TEAM_BILLING_NOTE,
  TOP_UP_LEAD,
  TOP_UP_NOTE,
  TOP_UP_PACKS,
  WEB_STUDIO,
  getPlan,
  type Audience,
  type Billing,
  type CompareCell,
  type CreateCell,
  type Plan,
  type PlanId,
  type TopUpPack,
} from "@/features/billing/pricing";
import { pendingConversion, planIdOf, useSettingsStore } from "@/features/settings/settings-store";
import { ConvertAccountModal } from "@/features/billing/convert-account";

/** What the account is, in the three words onboarding asked it with. */
function useAccountTypeLabel(): string {
  return useSettingsStore((s) =>
    s.accountType === "agency" ? "Agency" : s.useCase === "personal" ? "Personal Use" : `Life Sciences Company · ${s.sector ?? "Pharma"}`,
  );
}

/**
 * The full-screen plan picker. A page, not a dialog box: plans need room,
 * and the marketer is choosing how they will pay, which deserves the screen.
 *
 * Team and Enterprise are annual only, so the Team tab pins billing to
 * Annual and disables Monthly; the individual choice is remembered and
 * restored when the user switches back, as on the pricing page.
 */

export interface PricingModalProps {
  open: boolean;
  /** Plan to mark "Recommended for You" (from onboarding answers). */
  recommended?: PlanId;
  /** Free, Starter, Pro, Max, Team. */
  onChoose: (plan: PlanId, billing: Billing) => void;
  /** Enterprise "Contact Us". */
  onContact: () => void;
  /** The ×; the caller treats it as Free. */
  onClose: () => void;
}

export function PricingModal(props: PricingModalProps) {
  if (!props.open) return null;
  // Mounted per open, so tabs and billing start fresh every time.
  return <PricingSheet {...props} />;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

function PricingSheet({ recommended, onChoose, onContact, onClose }: PricingModalProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  /* The plan the account is on now (a new account without one is on Free). */
  const current = useSettingsStore(planIdOf);
  const currentBilling = useSettingsStore((s) => s.plan?.billing);
  const accountType = useAccountTypeLabel();
  const [audience, setAudience] = useState<Audience>(getPlan(recommended ?? current).audience);
  const [individualBilling, setIndividualBilling] = useState<Billing>("annual");

  const billing: Billing = audience === "team" ? "annual" : individualBilling;
  const plans = PLANS.filter((p) => p.audience === audience);

  /* Escape, body scroll lock, initial focus, focus trap, focus restore. */
  const onCloseRef = useRef(onClose);
  const convertingRef = useRef(false);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (convertingRef.current) return;
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !rootRef.current) return;
      const nodes = rootRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, []);

  /* One primary action: the recommended plan if there is one, otherwise the
     page's featured plan in this tab. */
  const emphasised = (plan: Plan) => (recommended ? plan.id === recommended : Boolean(plan.featured));

  /* Personal Use is the four individual tiers. Team and Enterprise convert
     the account to an agency or a life sciences company first. */
  const personal = useSettingsStore((s) => s.useCase === "personal");
  const pending = useSettingsStore(pendingConversion);
  const [converting, setConvertingState] = useState<PlanId | null>(null);
  /* The conversion pop-up owns Escape while it's open. */
  const setConverting = (id: PlanId | null) => { convertingRef.current = Boolean(id); setConvertingState(id); };

  const choose = (plan: Plan) => {
    if (personal && plan.audience === "team") setConverting(plan.id);
    else if (plan.id === "enterprise") onContact();
    else onChoose(plan.id, billing);
  };
  /* Every "talk to us" is about Enterprise, so a Personal account converts first there too. */
  const contact = () => (personal ? setConverting("enterprise") : onContact());

  return (
    <Portal>
      <div
        ref={rootRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-3 backdrop-blur-sm sm:p-6"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {/* Floats over the page it was opened from, which stays visible behind it. */}
        <Surface radius="card" elevation="modal" padding="none" className="relative max-h-full w-full max-w-[1240px] overflow-y-auto overscroll-contain">
        <div className="sticky top-0 z-20 flex justify-end px-5 pt-5">
          <IconButton
            ref={closeRef}
            aria-label="Close"
            size={9}
            onClick={onClose}
            className="size-10 border border-hair-2 bg-card shadow-hair"
          >
            <X className="size-4" aria-hidden />
          </IconButton>
        </div>

        <div className="mx-auto -mt-10 w-full max-w-[1180px] px-6 pb-16">
          {/* Header */}
          <header className="mx-auto flex max-w-[720px] flex-col items-center gap-3 pt-6 text-center">
            <Text as="h1" id={titleId} size="hero" weight="bold" tracking="tight" leading="tight">
              Choose Your Plan
            </Text>
            <Text as="p" size="subhead" tone="muted" leading="normal">
              {PRICING_SUBLINE}
            </Text>
            <Text as="p" size="body-lg" tone="subtle" leading="normal">
              {PRICING_INTRO}
            </Text>
            {/* Where the account stands, so the choice below reads as a change from it. */}
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <Chip tone="neutral" size="md">
                <Text as="span" size="label" tone="subtle">Current Plan</Text>
                <Text as="span" size="label" weight="bold">
                  {getPlan(current).name}
                  {currentBilling && current !== "free" && current !== "enterprise" ? ` · ${currentBilling === "annual" ? "Annual" : "Monthly"}` : ""}
                </Text>
              </Chip>
              <Chip tone="neutral" size="md">
                <Text as="span" size="label" tone="subtle">Account Type</Text>
                <Text as="span" size="label" weight="bold">{accountType}</Text>
              </Chip>
              {pending && (
                <Chip tone="warn" size="md">
                  <Text as="span" size="label" weight="bold">
                    Converting to {pending.to === "agency" ? "Agency" : "Life Sciences"} · pending
                  </Text>
                </Chip>
              )}
            </div>
            <Surface tone="tint" radius="control" className="mt-2 px-4 py-2.5">
              <Text as="p" size="body-lg" tone="brand-deep" weight="medium" leading="normal">
                {LAUNCH_RIBBON}
              </Text>
            </Surface>
          </header>

          {/* Controls */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Segmented role="group" aria-label="Plan type">
              <SegmentedButton active={audience === "individual"} onClick={() => setAudience("individual")} className={SEG}>
                Individual
              </SegmentedButton>
              <SegmentedButton active={audience === "team"} onClick={() => setAudience("team")} className={SEG}>
                Team and Enterprise
              </SegmentedButton>
            </Segmented>
            <Segmented role="group" aria-label="Billing period">
              <SegmentedButton
                active={billing === "monthly"}
                disabled={audience === "team"}
                onClick={() => setIndividualBilling("monthly")}
                className={cn(SEG, "disabled:cursor-not-allowed disabled:opacity-45")}
              >
                Monthly
              </SegmentedButton>
              <SegmentedButton active={billing === "annual"} onClick={() => setIndividualBilling("annual")} className={SEG}>
                Annual
                <Chip tone="ok" size="sm" weight="bold">{ANNUAL_SAVING}</Chip>
              </SegmentedButton>
            </Segmented>
          </div>
          {audience === "team" && (
            <Text as="p" size="body-lg" tone="subtle" className="mt-3 text-center">
              {TEAM_BILLING_NOTE}
              {personal && " Team and Enterprise are for agencies and life sciences companies: choosing one converts your Personal Use account."}
            </Text>
          )}

          {/* Plan cards: as many per row as fit, as on the pricing page, so
              the four individual plans share one row whenever there is room. */}
          <div
            className={cn(
              "mt-8 grid gap-4",
              audience === "individual"
                ? "grid-cols-[repeat(auto-fit,minmax(250px,1fr))]"
                : "grid-cols-[repeat(auto-fit,minmax(320px,1fr))]",
            )}
          >
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                billing={billing}
                recommended={plan.id === recommended}
                current={plan.id === current}
                emphasised={emphasised(plan)}
                onChoose={() => choose(plan)}
              />
            ))}
          </div>

          {/* Everything below the plans, in the pricing page's order. */}
          <div className="mt-16 flex flex-col gap-16">
            <CreateTable billing={billing} recommended={recommended} />
            <CompareTable recommended={recommended} />
            <EnterpriseExtras onContact={contact} />
            <TopUpPacks />
            <Faq />
            <ClosingCta onStart={() => onChoose("free", billing)} onContact={contact} />
          </div>
        </div>
        </Surface>
      </div>
      <ConvertAccountModal
        plan={converting}
        onClose={() => setConverting(null)}
        onFinished={(id) => { setConverting(null); if (id === "enterprise") onContact(); else onChoose(id, "annual"); }}
      />
    </Portal>
  );
}

/* DESIGN.md §3/§8: control text 14px+ and 40px targets. */
const SEG = "h-10 px-4 text-body-lg";

/* ── Plan card ─────────────────────────────────────────────────────────── */

function PlanCard({
  plan, billing, recommended, current, emphasised, onChoose,
}: {
  plan: Plan;
  billing: Billing;
  recommended: boolean;
  /** The plan the account is on: marked, and not offered again. */
  current: boolean;
  emphasised: boolean;
  onChoose: () => void;
}) {
  const price = plan.pricing[billing];
  const ringed = emphasised;

  return (
    <Surface
      as="article"
      radius="card"
      padding="xl"
      elevation={ringed ? "float" : "hair"}
      aria-label={plan.name}
      className={cn("flex flex-col gap-4", ringed && "border-transparent ring-2 ring-brand")}
    >
      {/* Name and badge */}
      <div className="flex flex-col gap-1.5">
        <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
          <Text as="h3" size="title" weight="bold">{plan.name}</Text>
          {current ? (
            <Chip tone="ok" size="md" weight="bold" iconLeft={<Check className="size-3.5" />}>Current Plan</Chip>
          ) : recommended ? (
            <Chip tone="brand" selected size="md" weight="bold">Recommended for You</Chip>
          ) : plan.badge ? (
            <Chip tone="brand" size="md" weight="bold">{plan.badge}</Chip>
          ) : null}
        </div>
        <Text as="p" size="body-lg" tone="muted" leading="normal">{plan.bestFor}</Text>
        <Text as="p" size="label" tone="brand-deep" weight="semibold" className="mt-1">{plan.tagline}</Text>
      </div>

      {/* Price */}
      <div className="flex flex-col gap-1.5">
        {price.prefix && <Text size="body-lg" tone="subtle" weight="medium">{price.prefix}</Text>}
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          {price.was !== undefined && (
            <Text as="s" size="subhead" tone="faint" tabular>{usd(price.was)}</Text>
          )}
          <Text size={price.prefix ? "display-lg" : "hero"} weight="bold" tracking="tight" leading="none" tabular>
            {usd(price.now)}
          </Text>
          {price.per && <Text size="body-lg" tone="subtle">/ {price.per}</Text>}
        </div>
        {price.savings && (
          <Text as="p" size="body-lg" tone="ok" weight="semibold" leading="normal">{price.savings}</Text>
        )}
        {price.note && (
          <Text as="p" size="body-lg" tone="subtle" leading="normal">{price.note}</Text>
        )}
      </div>

      {/* Credits */}
      <Surface tone="subtle" radius="panel" padding="sm" className="flex flex-col gap-0.5">
        <Text as="p" size="subhead" weight="semibold">{price.credits}</Text>
        <Text as="p" size="body-lg" tone="subtle">{price.expiry}</Text>
      </Surface>

      {current ? (
        <Button variant="secondary" size="lg" fullWidth disabled>
          Current Plan
        </Button>
      ) : (
        <Button variant={emphasised ? "primary" : "secondary"} size="lg" fullWidth onClick={onChoose}>
          {plan.cta}
        </Button>
      )}

      {plan.highlight && (
        <div className="flex items-center gap-2">
          <Video className="size-4 shrink-0 text-brand" aria-hidden />
          <Text size="body-lg" tone="brand-deep" weight="semibold">{plan.highlight}</Text>
        </div>
      )}

      {/* Includes */}
      <div className="flex flex-col gap-2.5 border-t border-hair pt-4">
        <Text as="p" size="body-lg" weight="semibold">{plan.includesHeading}</Text>
        <ul className="flex flex-col gap-2">
          {plan.includes.map((line) => (
            <li key={line} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />
              <Text size="body-lg" tone="muted" leading="normal">{line}</Text>
            </li>
          ))}
        </ul>
      </div>
    </Surface>
  );
}

/* ── Compare table ─────────────────────────────────────────────────────── */

function CompareCellView({ cell }: { cell: CompareCell }) {
  if (cell === true) {
    return (
      <>
        <Check className="mx-auto size-4 text-ok" aria-hidden />
        <span className="sr-only">Included</span>
      </>
    );
  }
  if (cell === false) {
    return (
      <>
        <Minus className="mx-auto size-4 text-ink-4" aria-hidden />
        <span className="sr-only">Not included</span>
      </>
    );
  }
  if (typeof cell === "string") {
    return <Text size="body-lg" tone="muted" leading="snug">{cell}</Text>;
  }
  return (
    <span className="inline-flex items-start justify-center gap-1.5">
      <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-label="Included" />
      <Text size="body-lg" tone="muted" leading="snug">{cell.note}</Text>
    </span>
  );
}

function CompareTable({ recommended }: { recommended?: PlanId }) {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading title="Compare Plans" description={COMPARE_LEAD} />

      {/* Its own scroll box, so the header row can stick while the rows scroll.
          Relative, so the cells' sr-only labels (absolute) are clipped by it
          rather than stretching the pop-up's scroll height. */}
      <Surface radius="card" elevation="hair" className="relative max-h-[75vh] overflow-auto">
        <table className="w-full min-w-[900px] border-separate border-spacing-0 text-left">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 top-0 z-20 w-[28%] border-b border-hair-2 bg-card px-4 py-3">
                <Text size="body-lg" tone="subtle" weight="semibold">Feature</Text>
              </th>
              {COMPARE_COLUMNS.map((id) => (
                <th
                  key={id}
                  scope="col"
                  className={cn(
                    "sticky top-0 z-10 border-b border-hair-2 px-3 py-3 text-center",
                    id === recommended ? "bg-tint" : "bg-card",
                  )}
                >
                  <Text size="subhead" weight="bold" tone={id === recommended ? "brand-deep" : "default"}>
                    {getPlan(id).name}
                  </Text>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_GROUPS.map((group) => (
              <CompareGroupRows key={group.title} group={group} recommended={recommended} />
            ))}
          </tbody>
        </table>
      </Surface>
    </section>
  );
}

function CompareGroupRows({
  group, recommended,
}: {
  group: (typeof COMPARE_GROUPS)[number];
  recommended?: PlanId;
}) {
  return (
    <>
      <tr>
        <th
          colSpan={7}
          scope="colgroup"
          className="sticky left-0 border-b border-hair bg-subtle px-4 pb-2 pt-5 text-left"
        >
          <Text size="subhead" weight="bold">{group.title}</Text>
        </th>
      </tr>
      {group.rows.map((row) => (
        <tr key={row.feature}>
          <th scope="row" className="sticky left-0 z-[1] border-b border-hair bg-card px-4 py-3 align-top font-normal">
            <Text as="span" size="body-lg" weight="medium" className="block">{row.feature}</Text>
            {row.tip && (
              <Text as="span" size="body" tone="subtle" leading="normal" className="mt-0.5 block">{row.tip}</Text>
            )}
          </th>
          {row.cells.map((cell, i) => (
            <td
              key={COMPARE_COLUMNS[i]}
              className={cn(
                "border-b border-hair px-3 py-3 text-center align-top",
                COMPARE_COLUMNS[i] === recommended && "bg-tint-2",
              )}
            >
              <CompareCellView cell={cell} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/* ── Top-up packs ──────────────────────────────────────────────────────── */

const TOP_UP_COLUMNS: DataColumn<TopUpPack>[] = [
  { key: "name", header: "Pack", cell: (p) => <Text size="body-lg" weight="semibold">{p.name}</Text> },
  { key: "price", header: "Price", numeric: true, cell: (p) => <Text size="body-lg">{usd(p.priceUsd)}</Text> },
  { key: "credits", header: "Credits", numeric: true, cell: (p) => <Text size="body-lg">{p.credits.toLocaleString("en-US")}</Text> },
  { key: "valid", header: "Valid For", cell: (p) => <Text size="body-lg" tone="muted">{p.validFor}</Text> },
  { key: "best", header: "Best For", cell: (p) => <Text size="body-lg" tone="muted">{p.bestFor}</Text> },
];

function TopUpPacks() {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading title="Top-Up Credit Packs" description={TOP_UP_LEAD} />
      <DataTable columns={TOP_UP_COLUMNS} rows={TOP_UP_PACKS} rowKey={(p) => p.name} />
      <Text as="p" size="body-lg" tone="subtle">{TOP_UP_NOTE}</Text>
    </section>
  );
}

/* ── What you can create ───────────────────────────────────────────────── */

function CreateCellView({ cell }: { cell: CreateCell }) {
  if (cell === null) {
    return (
      <>
        <Minus className="ml-auto size-4 text-ink-4" aria-hidden />
        <span className="sr-only">Not enough credits</span>
      </>
    );
  }
  return (
    <Text size="body-lg" tone={typeof cell === "string" ? "subtle" : "default"} tabular>
      {typeof cell === "number" ? cell.toLocaleString("en-US") : cell}
    </Text>
  );
}

/** Monthly billing shows the monthly allowances; Annual (and the Team tab) the yearly ones. */
function CreateTable({ billing, recommended }: { billing: Billing; recommended?: PlanId }) {
  const table = CREATE_TABLES[billing];
  type Row = (typeof table.rows)[number];
  const columns: DataColumn<Row>[] = [
    { key: "item", header: "What You Create", cell: (r) => <Text size="body-lg" weight="medium">{r.item}</Text> },
    ...table.columns.map((id, i): DataColumn<Row> => ({
      key: id,
      header: <span className={cn(id === recommended && "text-brand-deep")}>{getPlan(id).name}</span>,
      numeric: true,
      cell: (r) => <CreateCellView cell={r.cells[i]} />,
    })),
  ];
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading title="What You Can Create with Your Credits" description={CREATE_LEAD} />
      <DataTable columns={columns} rows={table.rows} rowKey={(r) => r.item} />
      <Text as="p" size="body-lg" tone="subtle">{CREATE_EDIT_NOTE}</Text>
    </section>
  );
}

/* ── Web Destination Studio and Business Services ──────────────────────── */

function EnterpriseExtras({ onContact }: { onContact: () => void }) {
  return (
    <section className="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-4">
      <Surface radius="card" elevation="hair" padding="xl" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Text as="h3" size="title" weight="bold">{WEB_STUDIO.title}</Text>
          <Chip tone="brand" size="md" weight="bold">{WEB_STUDIO.badge}</Chip>
        </div>
        <ul className="flex flex-col gap-3">
          {WEB_STUDIO.items.map((item) => (
            <li key={item.name} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />
              <Text size="body-lg" tone="muted" leading="normal">
                <Text as="span" size="body-lg" weight="semibold" tone="default">{item.name}. </Text>
                {item.detail}
              </Text>
            </li>
          ))}
        </ul>
        <Text as="p" size="body-lg" tone="subtle" className="mt-auto">{WEB_STUDIO.note}</Text>
      </Surface>

      <Surface radius="card" elevation="hair" padding="xl" className="flex flex-col gap-4">
        <Text as="h3" size="title" weight="bold">{BUSINESS_SERVICES.title}</Text>
        <Text as="p" size="body-lg" tone="muted" leading="normal">{BUSINESS_SERVICES.body}</Text>
        <Text as="p" size="body-lg" tone="subtle">{BUSINESS_SERVICES.note}</Text>
        <div className="mt-auto">
          <Button variant="secondary" size="lg" onClick={onContact}>{BUSINESS_SERVICES.cta}</Button>
        </div>
      </Surface>
    </section>
  );
}

/* ── FAQ ───────────────────────────────────────────────────────────────── */

function Faq() {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading title="Frequently Asked Questions" />
      <Surface radius="card" elevation="hair" className="divide-y divide-hair">
        {FAQS.map((f) => (
          <details key={f.q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
              <Text size="subhead" weight="semibold">{f.q}</Text>
              <ChevronDown className="size-4 shrink-0 text-ink-3 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <Text as="p" size="body-lg" tone="muted" leading="relaxed" className="px-5 pb-5">{f.a}</Text>
          </details>
        ))}
      </Surface>
    </section>
  );
}

/* ── Closing call to action and footnotes ──────────────────────────────── */

function ClosingCta({ onStart, onContact }: { onStart: () => void; onContact: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <Surface tone="subtle" radius="card" className="flex flex-col gap-3 p-6 sm:p-10">
        <Text as="h2" size="display" weight="bold" tracking="tight" leading="tight" className="max-w-[22ch]">
          {CLOSING_CTA.title}
        </Text>
        <Text as="p" size="subhead" tone="muted">{CLOSING_CTA.body}</Text>
        <div className="mt-2 flex flex-wrap gap-3">
          <Button variant="primary" size="lg" onClick={onStart}>{CLOSING_CTA.start}</Button>
          <Button variant="secondary" size="lg" onClick={onContact}>{CLOSING_CTA.contact}</Button>
        </div>
      </Surface>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-ink-3">
        {PRICING_FOOTNOTES.map((line) => (
          <li key={line}><Text size="body" tone="subtle">{line}</Text></li>
        ))}
      </ul>
    </div>
  );
}
