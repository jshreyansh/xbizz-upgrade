"use client";

import { useState } from "react";
import {
  ArrowRight, Check, Ellipsis, Facebook, Linkedin, Mail, PartyPopper, Podcast, Search, Sparkle, Ticket, Users, Youtube,
  type LucideIcon,
} from "lucide-react";
import { Portal } from "@/components/ui/portal";
import { Surface } from "@/components/ui/surface";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Chip } from "@/components/ui/chip";
import { SelectMenu } from "@/components/ui/select-menu";
import { LogoMark } from "@/components/ui/logo-mark";
import { useSettingsStore, type Sector, type UseCase } from "@/features/settings/settings-store";
import { SECTORS, USE_CASES } from "@/features/onboarding/use-cases";
import { companiesFor, listedCompany } from "@/features/onboarding/life-sciences-companies";
import { cn } from "@/lib/cn";
import { PricingModal } from "@/features/billing/pricing-modal";
import { AiChatLogos } from "@/features/onboarding/ai-logos";
import { Celebration } from "@/features/onboarding/celebration";
import type { PlanId } from "@/features/billing/pricing";

/**
 * A new account's first visit, over the home page: a "workspace created"
 * welcome with confetti, then two questions, then the plans. Each is a
 * pop-up over a dimmed home, so the studio they just made stays in view.
 * Sign-up asks only for a name and a workspace, so people are in first.
 *
 * 1. What it's for (Personal, Agency, Life Sciences + sector) and, unless
 *    personal, the organisation's name. Required: it picks the plan we
 *    recommend and how the account is set up.
 * 2. How they heard of us. Skippable.
 * Pricing can be closed too, which starts the Free plan.
 */

/* The AI-chat answer shows the three assistants' own marks; the rest use a line icon. */
const SOURCES: Array<{ id: string; icon: LucideIcon | "ai" }> = [
  { id: "An AI Chat", icon: "ai" },
  { id: "Google Search", icon: Search },
  { id: "LinkedIn", icon: Linkedin },
  { id: "A Colleague or Friend", icon: Users },
  { id: "Conference or Event", icon: Ticket },
  { id: "YouTube", icon: Youtube },
  { id: "Facebook or Instagram", icon: Facebook },
  { id: "Podcast", icon: Podcast },
  { id: "Email or Newsletter", icon: Mail },
  { id: "Other", icon: Ellipsis },
];

/** The plan each answer most likely needs. */
const RECOMMENDED: Record<UseCase, PlanId> = { company: "team", agency: "team", personal: "pro" };

export function Onboarding({ onToast }: { onToast: (message: string) => void }) {
  const stage = useSettingsStore((s) => s.onboarding);
  const useCase = useSettingsStore((s) => s.useCase);
  const choosePlan = useSettingsStore((s) => s.choosePlan);

  if (stage === "welcome") return <Welcome />;
  if (stage === "questions") return <Questions />;
  if (stage === "pricing") {
    return (
      <PricingModal
        open
        recommended={RECOMMENDED[useCase ?? "company"]}
        onChoose={(plan, billing) => {
          choosePlan(plan, billing);
          onToast(plan === "free" ? "You're on the Free plan, with 150 credits." : "Your plan is active and its credits are in your workspace.");
        }}
        onContact={() => {
          choosePlan("free", "monthly");
          onToast("Thanks. We'll be in touch about Enterprise; you're on Free until then.");
        }}
        onClose={() => {
          choosePlan("free", "monthly");
          onToast("You're on the Free plan, with 150 credits. Upgrade any time from Settings → Billing.");
        }}
      />
    );
  }
  return null;
}

/** The dimmed layer every onboarding step floats on; the home page shows through. */
function Backdrop({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Portal>
      <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-ink/50 px-4 py-8 backdrop-blur-sm">
        {children}
      </div>
    </Portal>
  );
}

/* A rise-in step of the welcome, in order. */
const rise = (i: number) => ({ animation: `welcome-rise 560ms var(--ease-entrance) ${700 + i * 110}ms both` });

/* Small stars that twinkle around the badge. */
const TWINKLES = [
  { top: "-6px", left: "-18px", size: 14, delay: 900 },
  { top: "8px", right: "-24px", size: 18, delay: 1200 },
  { bottom: "-4px", left: "-28px", size: 10, delay: 1500 },
  { bottom: "10px", right: "-14px", size: 12, delay: 1050 },
];

function Welcome() {
  const workspace = useSettingsStore((s) => s.workspaceName);
  const region = useSettingsStore((s) => s.region);
  const first = useSettingsStore((s) => s.members.find((m) => m.id === s.currentUserId)?.name.split(" ")[0]);
  return (
    <Backdrop label="Workspace created">
      <Celebration />
      <div className="relative mx-auto my-auto w-full max-w-[480px]">
        {/* A brand glow blooms behind the card. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-24 rounded-full bg-brand/25 blur-3xl"
          style={{ animation: "welcome-glow 900ms var(--ease-entrance) both" }}
        />
        <Surface
          elevation="modal"
          radius="card"
          padding="none"
          className="relative overflow-hidden px-8 pb-8 pt-10 text-center"
          style={{ animation: "welcome-card-in 700ms var(--ease-spring) 120ms both" }}
        >
          {/* A soft wash of brand at the top of the card. */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-tint to-transparent" />

          {/* The badge: rings ripple out while a check draws itself. */}
          <div className="relative mx-auto mb-6 grid size-20 place-items-center">
            {[0, 1].map((n) => (
              <span
                key={n}
                aria-hidden
                className="absolute inset-0 rounded-full border-2 border-brand"
                style={{ animation: `welcome-ring 1600ms var(--ease-entrance) ${450 + n * 450}ms 2 both` }}
              />
            ))}
            <span
              className="relative grid size-20 place-items-center rounded-full bg-brand text-white shadow-float"
              style={{ animation: "success-pop-in 650ms var(--ease-spring) 300ms both" }}
            >
              <svg viewBox="0 0 24 24" className="size-9" aria-hidden>
                <path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={24}
                  style={{ animation: "welcome-check 450ms var(--ease-entrance) 700ms both" }}
                />
              </svg>
            </span>
            {TWINKLES.map(({ size, delay, ...pos }, n) => (
              <Sparkle key={n} aria-hidden className="absolute fill-current text-brand" style={{ ...pos, width: size, height: size, animation: `welcome-twinkle 1800ms ease-in-out ${delay}ms infinite both` }} />
            ))}
          </div>

          <div className="relative">
            <Chip size="sm" tone="brand" className="mb-3" style={rise(0)}>
              <PartyPopper className="size-3.5" />
              Workspace Created
            </Chip>
            <Text as="h2" size="display-lg" weight="extrabold" tracking="tight" className="block" style={rise(1)}>
              Welcome{first ? `, ${first}` : ""}!
            </Text>
            <Text size="body-lg" tone="subtle" className="mt-2 block" style={rise(2)}>
              Your workspace is live and ready for your first project.
            </Text>

            {/* What was just made, as a tile, so the moment has an object. */}
            <Surface tone="subtle" radius="panel" padding="none" className="mt-6 flex items-center gap-3 p-3 text-left" style={rise(3)}>
              <span className="grid size-11 shrink-0 place-items-center rounded-control bg-ink text-white">
                <LogoMark size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <Text as="b" size="subhead" weight="bold" truncate className="block">{workspace}</Text>
                <Text size="caption" tone="subtle" className="block">You&apos;re the admin · {region}</Text>
              </span>
              <span className="grid size-6 place-items-center rounded-full bg-ok text-white">
                <Check className="size-3.5 stroke-[3]" />
              </span>
            </Surface>

            <div style={rise(4)}>
              <Button size="lg" className="mt-7 w-full" onClick={() => useSettingsStore.setState({ onboarding: "questions" })} autoFocus>
                Let&apos;s Set It Up
                <ArrowRight className="size-4" />
              </Button>
              <Text size="caption" tone="faint" className="mt-2.5 block">Two quick questions, then pick your plan.</Text>
            </div>
          </div>
        </Surface>
      </div>
    </Backdrop>
  );
}

function Questions() {
  const [step, setStep] = useState<"use" | "heard">("use");
  return step === "use" ? <UseQuestion onNext={() => setStep("heard")} /> : <HeardQuestion onBack={() => setStep("use")} />;
}

/** The shared card both questions sit in, with where you are in the two. */
function QuestionCard({ step, label, title, subtitle, children, footer }: {
  step: 1 | 2; label: string; title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode;
}) {
  return (
    <Backdrop label={label}>
      <Surface elevation="modal" radius="card" padding="none" className="mx-auto my-auto w-full max-w-[560px] p-7 sm:p-9">
        <div className="mb-6 flex items-center gap-3">
          <LogoMark size={22} />
          <div className="ml-auto flex items-center gap-2">
            <Text size="caption" tone="faint" weight="semibold">Step {step} of 2</Text>
            <span className="flex gap-1" aria-hidden>
              {[1, 2].map((n) => (
                <span key={n} className={cn("h-1.5 w-5 rounded-full", n <= step ? "bg-brand" : "bg-hair-2")} />
              ))}
            </span>
          </div>
        </div>
        <Text as="h2" size="display" weight="extrabold" className="block">{title}</Text>
        <Text size="body-lg" tone="subtle" className="mb-5 mt-1.5 block">{subtitle}</Text>
        {children}
        <div className="mt-7 flex items-center gap-2">{footer}</div>
      </Surface>
    </Backdrop>
  );
}

/** What the account is for, and (unless it's just you) what the organisation is called. */
function UseQuestion({ onNext }: { onNext: () => void }) {
  const answerUse = useSettingsStore((s) => s.answerUse);
  const saved = useSettingsStore((s) => s.useCase);
  const savedSector = useSettingsStore((s) => s.sector);
  /* Named from the email's domain at sign-up; a first guess they can keep. */
  const guess = useSettingsStore((s) => s.orgName);
  const [use, setUse] = useState<UseCase | undefined>(saved);
  const [sector, setSector] = useState<Sector>(savedSector ?? "Pharma");
  const [org, setOrg] = useState(guess);
  /* A life sciences company is picked from the official list only, never typed. */
  const [company, setCompany] = useState(() => listedCompany(savedSector ?? "Pharma", guess));
  const needsName = !!use && use !== "personal";
  const name = use === "company" ? company : org.trim();
  const ready = !!use && (!needsName || name.length >= 2);
  const pickSector = (x: Sector) => {
    setSector(x);
    setCompany((c) => listedCompany(x, c));
  };

  const next = () => {
    if (!ready || !use) return;
    answerUse({ useCase: use, sector: use === "company" ? sector : undefined, orgName: needsName ? name : undefined });
    onNext();
  };

  return (
    <QuestionCard
      step={1}
      label="What will you use SwishX Studio for?"
      title="What Will You Use It For?"
      subtitle="It sets up your account and the plan we suggest. Personal Use can convert later, when you upgrade to Team or Enterprise."
      footer={
        <Button className="ml-auto" onClick={next} disabled={!ready}>
          Continue
          <ArrowRight className="size-4" />
        </Button>
      }
    >
      <div className="grid gap-2" role="radiogroup" aria-label="What will you use SwishX Studio for?">
        {USE_CASES.map((u) => {
          const on = use === u.id;
          return (
            <div
              key={u.id}
              className={cn(
                "rounded-control border bg-card transition-colors",
                on ? "border-brand bg-tint ring-2 ring-brand/15" : "border-hair-2 hover:border-hair-3",
              )}
            >
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setUse(u.id)}
                className="focus-ring flex w-full items-center gap-3 rounded-control p-3.5 text-left"
              >
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-control", on ? "bg-brand text-white" : "bg-tint text-brand")}>
                  <u.icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <Text as="b" size="body-lg" weight="bold" className="block">{u.label}</Text>
                  <Text size="label" tone="subtle" className="block">{u.body}</Text>
                </span>
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", on ? "border-brand bg-brand text-white" : "border-hair-3")}>
                  {on && <Check className="size-3 stroke-[3]" />}
                </span>
              </button>
              {/* The sector opens inside the company card, so it reads as part of that answer. */}
              {on && u.id === "company" && (
                <div className="flex flex-wrap gap-2 px-3.5 pb-3.5 pl-[66px]" role="radiogroup" aria-label="Sector">
                  {SECTORS.map((x) => (
                    <Chip key={x.id} size="lg" selected={sector === x.id} iconLeft={<x.icon className="size-3.5" />} onClick={() => pickSector(x.id)}>
                      {x.id}
                    </Chip>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {use === "company" && (
        <div className="mt-5 grid gap-1.5">
          <Text as="span" size="label" tone="muted" weight="semibold">Company Name</Text>
          <SelectMenu
            size="md"
            searchable
            ariaLabel="Company Name"
            placeholder={`Choose your ${sector.toLowerCase()} company`}
            searchPlaceholder="Search companies…"
            value={company}
            options={companiesFor(sector)}
            onChange={setCompany}
          />
          <Text size="micro" tone="subtle">Your organisation. Your team joins it, and every workspace sits inside it.</Text>
        </div>
      )}
      {use === "agency" && (
        <div className="mt-5">
          <Field
            label="Agency Name"
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            hint="Your organisation. Your team joins it, and every workspace sits inside it."
          />
        </div>
      )}
    </QuestionCard>
  );
}

/** How they heard of us: useful to us, so it can be skipped. */
function HeardQuestion({ onBack }: { onBack: () => void }) {
  const finishQuestions = useSettingsStore((s) => s.finishQuestions);
  const [source, setSource] = useState<string>();
  const [other, setOther] = useState("");
  const ready = !!source && (source !== "Other" || !!other.trim());

  const next = () => {
    if (!ready) return;
    finishQuestions({ heardFrom: source === "Other" ? other.trim() : source! });
  };

  return (
    <QuestionCard
      step={2}
      label="How did you hear about us?"
      title="How Did You Hear About Us?"
      subtitle="Optional. It helps us reach more teams like yours."
      footer={
        <>
          <Button variant="ghost" onClick={onBack}>Back</Button>
          <Button variant="ghost" className="ml-auto" onClick={() => finishQuestions({})}>Skip</Button>
          <Button onClick={next} disabled={!ready}>
            See Plans
            <ArrowRight className="size-4" />
          </Button>
        </>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="How did you hear about us?">
        {SOURCES.map((x) => (
          <Chip key={x.id} size="lg" selected={source === x.id} iconLeft={x.icon === "ai" ? <AiChatLogos /> : <x.icon className="size-4.5 text-brand" />} onClick={() => setSource(x.id)} className="h-12 justify-start gap-2.5 rounded-control px-4 text-body">
            {x.id}
          </Chip>
        ))}
      </div>
      {source === "Other" && (
        <div className="mt-4">
          <Field label="Where?" value={other} onChange={(e) => setOther(e.target.value)} placeholder="A podcast, a newsletter…" autoFocus />
        </div>
      )}
    </QuestionCard>
  );
}
