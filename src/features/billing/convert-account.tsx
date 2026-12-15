"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, CreditCard, Lock } from "lucide-react";
import { cn } from "@/lib/cn";
import { Modal } from "@/components/ui/modal";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { SelectMenu } from "@/components/ui/select-menu";
import { getPlan, type PlanId } from "@/features/billing/pricing";
import { SECTORS, USE_CASES } from "@/features/onboarding/use-cases";
import { companiesFor } from "@/features/onboarding/life-sciences-companies";
import { useSettingsStore, type Sector } from "@/features/settings/settings-store";

type Step = "type" | "details" | "pay" | "done";
type Target = "agency" | "company";

/**
 * Team and Enterprise are for agencies and life sciences companies. A
 * Personal account choosing one converts first: what it becomes, its name,
 * then payment (Team) or a request to talk (Enterprise). The conversion stays
 * pending until SwishX confirms it. Decided with the user 2026-12-07.
 */
export function ConvertAccountModal({
  plan, onClose, onFinished,
}: {
  /** Team or Enterprise; null when closed. */
  plan: PlanId | null;
  onClose: () => void;
  /** After the confirmation: start the plan (Team) or hand over to contact (Enterprise). */
  onFinished: (plan: PlanId) => void;
}) {
  if (!plan) return null;
  return <ConvertFlow plan={plan} onClose={onClose} onFinished={onFinished} />;
}

function ConvertFlow({ plan, onClose, onFinished }: { plan: PlanId; onClose: () => void; onFinished: (plan: PlanId) => void }) {
  const requestConversion = useSettingsStore((s) => s.requestConversion);
  const enterprise = plan === "enterprise";
  const p = getPlan(plan);
  const price = p.pricing.annual;

  const [step, setStep] = useState<Step>("type");
  const [target, setTarget] = useState<Target | null>(null);
  const [sector, setSector] = useState<Sector>("Pharma");
  const [company, setCompany] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [card, setCard] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");

  const name = target === "company" ? company : agencyName.trim();
  const typeLabel = target === "company" ? `Life Sciences Company · ${sector}` : "Agency";
  const cardOk = card.replace(/\D/g, "").length >= 12 && expiry.trim().length >= 4 && cvc.trim().length >= 3;

  const submit = () => {
    requestConversion({ to: target === "agency" ? "agency" : "lifesciences", name, sector: target === "company" ? sector : undefined, plan });
    setStep("done");
  };
  /* Once requested, closing in any way finishes it. */
  const close = () => (step === "done" ? onFinished(plan) : onClose());

  const options = USE_CASES.filter((u) => u.id !== "personal");
  const stepNo = { type: 1, details: 2, pay: 3, done: 3 }[step];

  const titles: Record<Step, string> = {
    type: `Convert Your Account for ${p.name}`,
    details: target === "company" ? "Your Company" : "Your Agency",
    pay: enterprise ? "Talk to Us" : "Payment",
    done: "Conversion Requested",
  };
  const descriptions: Record<Step, string> = {
    type: `${p.name} is for agencies and life sciences companies. Personal Use stays on Free, Starter, Pro or Max. Choose what your account becomes.`,
    details: target === "company" ? "Life sciences accounts use their official company name." : "Your organisation. Your team joins it, and every workspace sits inside it.",
    pay: enterprise ? "Enterprise is priced for your team. Send the request and we'll be in touch with a quote." : `Pay for ${p.name} to request the conversion.`,
    done: "",
  };

  const footer =
    step === "done" ? (
      <Button onClick={close}>Done</Button>
    ) : (
      <div className="flex w-full items-center justify-between gap-3">
        <Text size="caption" tone="subtle">Step {stepNo} of 3</Text>
        <div className="flex gap-2">
          {step !== "type" && (
            <Button variant="ghost" onClick={() => setStep(step === "pay" ? "details" : "type")}>
              <ArrowLeft className="size-4" /> Back
            </Button>
          )}
          {step === "type" && (
            <Button disabled={!target} onClick={() => setStep("details")}>Continue <ArrowRight className="size-4" /></Button>
          )}
          {step === "details" && (
            <Button disabled={!name} onClick={() => setStep("pay")}>Continue <ArrowRight className="size-4" /></Button>
          )}
          {step === "pay" && (
            enterprise
              ? <Button onClick={submit}>Send Request</Button>
              : <Button disabled={!cardOk} onClick={submit}><Lock className="size-4" /> Pay ${price.now.toLocaleString("en-US")}</Button>
          )}
        </div>
      </div>
    );

  return (
    <Modal open onClose={close} title={titles[step]} description={descriptions[step] || undefined} size="sm" footer={footer}>
      {step === "type" && (
        <div className="grid gap-2" role="radiogroup" aria-label="What your account becomes">
          {options.map((u) => {
            const id = u.id as Target;
            const on = target === id;
            return (
              <div key={u.id} className={cn("rounded-control border bg-card transition-colors", on ? "border-brand bg-tint ring-2 ring-brand/15" : "border-hair-2 hover:border-hair-3")}>
                <button type="button" role="radio" aria-checked={on} onClick={() => setTarget(id)} className="focus-ring flex w-full items-center gap-3 rounded-control p-3.5 text-left">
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
              </div>
            );
          })}
        </div>
      )}

      {step === "details" && target === "company" && (
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Text as="span" size="label" tone="muted" weight="semibold">Sector</Text>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Sector">
              {SECTORS.map((x) => (
                <Chip
                  key={x.id}
                  size="lg"
                  selected={sector === x.id}
                  iconLeft={<x.icon className="size-3.5" />}
                  onClick={() => { setSector(x.id); if (!companiesFor(x.id).includes(company)) setCompany(""); }}
                >
                  {x.id}
                </Chip>
              ))}
            </div>
          </div>
          <div className="grid gap-1.5">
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
          </div>
        </div>
      )}

      {step === "details" && target === "agency" && (
        <Field label="Agency Name" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} autoFocus />
      )}

      {step === "pay" && (
        <div className="grid gap-4">
          <div className="rounded-control bg-subtle p-3.5">
            <div className="flex items-baseline justify-between gap-3">
              <Text size="body" weight="bold">{p.name}{enterprise ? "" : " · Annual"}</Text>
              <Text size="body" weight="bold" tabular>
                {enterprise ? "Custom quote" : `$${price.now.toLocaleString("en-US")} / year`}
              </Text>
            </div>
            <Text size="caption" tone="subtle" className="mt-1 block">{name} · {typeLabel}</Text>
          </div>
          {!enterprise && (
            <div className="grid gap-3">
              <Field label="Card Number" inputMode="numeric" placeholder="1234 1234 1234 1234" value={card} onChange={(e) => setCard(e.target.value)} iconLeft={<CreditCard className="size-4" />} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Expiry" placeholder="MM / YY" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
                <Field label="CVC" inputMode="numeric" placeholder="123" value={cvc} onChange={(e) => setCvc(e.target.value)} />
              </div>
            </div>
          )}
        </div>
      )}

      {step === "done" && (
        <div className="grid justify-items-center gap-3 py-2 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-ok/10 text-ok">
            <Check className="size-6 stroke-[2.5]" />
          </span>
          <Text size="body-lg" weight="bold">
            {name} will become {target === "company" ? "a life sciences company" : "an agency"} account
          </Text>
          <Text size="body" tone="muted">
            {enterprise
              ? "We've got your Enterprise request. Our team will contact you to confirm your company, agree a quote and convert your account."
              : `Your ${p.name} payment is through. Our team will contact you to confirm your ${target === "company" ? "company" : "agency"} and finish converting your account.`}
          </Text>
          <Text size="caption" tone="subtle">Until then your account stays Personal Use. You&apos;ll see the status in your notifications.</Text>
        </div>
      )}
    </Modal>
  );
}
