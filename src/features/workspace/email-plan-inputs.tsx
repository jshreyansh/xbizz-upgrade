"use client";

import { BookOpen, Check, CircleAlert, ExternalLink, FileText, FlaskConical, Globe, HeartHandshake, Link2, MousePointer2, MousePointerClick, Plus, X } from "lucide-react";
import { Field } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { isUrl, type EmailBacklinkItem, type EmailCtaItem } from "@/features/workspace/email-options";

/* ───────────────────────────── Buttons and links ──────────────────────────── */

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/** What kind of page a link opens, read from its address, so each row says what it is at a glance. */
function linkKind(url: string): { label: string; icon: typeof Globe } {
  const u = url.toLowerCase();
  if (/clinicaltrials\.gov/.test(u)) return { label: "Clinical trial", icon: FlaskConical };
  if (/nejm|lancet|jama|nature\.com|doi\.org|pubmed|ncbi|bmj|wiley|springer|sciencedirect/.test(u)) return { label: "Journal article", icon: BookOpen };
  if (/dailymed|prescrib|\/pi\b|\/pi$|label/.test(u)) return { label: "Prescribing information", icon: FileText };
  if (/support|copay|savings|access|enrol|enroll/.test(u)) return { label: "Support page", icon: HeartHandshake };
  return { label: "Web page", icon: Globe };
}

/** Whether the row's page is set: a link to open it when it is, what's missing when it isn't. */
function LinkStatus({ url, missingText }: { url: string; missingText: string }) {
  if (!isUrl(url)) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-chip bg-danger-bg px-2 py-1 text-caption font-bold text-danger">
        <CircleAlert className="size-3" />
        {missingText}
      </span>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title="Open the page to check it"
      className="inline-flex max-w-[45%] shrink-0 items-center gap-1 rounded-chip bg-ok-bg px-2 py-1 text-caption font-bold text-ok transition hover:opacity-80"
    >
      <Check className="size-3 shrink-0 stroke-[3]" />
      <span className="truncate">{domainOf(url) || "Link added"}</span>
      <ExternalLink className="size-3 shrink-0" />
    </a>
  );
}

function IconTile({ icon: Icon, tone }: { icon: typeof Globe; tone: "brand" | "plain" }) {
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-control", tone === "brand" ? "bg-tint text-brand" : "bg-subtle text-ink-3")}>
      <Icon className="size-4.5" />
    </span>
  );
}

function RemoveButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-ink-4 transition hover:bg-black/5 hover:text-ink"
    >
      <X className="size-3.5" />
    </button>
  );
}

function AddRow({ icon: Icon, label, onClick }: { icon: typeof Plus; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-panel border border-dashed border-hair-3 py-3 text-label font-bold text-ink-3 transition hover:border-brand hover:bg-tint/40 hover:text-brand-deep"
    >
      <Icon className="size-3.5" />
      {label}
    </button>
  );
}

function SectionHead({ icon: Icon, title, count, children }: { icon: typeof Globe; title: string; count: number; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-ink-3" />
      <div>
        <h3 className="flex items-center gap-2 text-body-lg font-bold text-ink">
          {title}
          <span className="rounded-chip bg-subtle px-1.5 py-0.5 text-micro font-extrabold tabular-nums text-ink-3">{count}</span>
        </h3>
        <p className="mt-0.5 text-label text-ink-3">{children}</p>
      </div>
    </div>
  );
}

const CARD = "overflow-hidden rounded-panel border border-hair-2 bg-card shadow-2xs";
const CARD_HEAD = "flex items-center gap-3 border-b border-hair bg-canvas px-4 py-3";

export function ButtonsAndLinks({
  ctas,
  backlinks,
  mainPlaceholder,
  onAddCta,
  onUpdateCta,
  onRemoveCta,
  onAddLink,
  onUpdateLink,
  onRemoveLink,
}: {
  ctas: EmailCtaItem[];
  backlinks: EmailBacklinkItem[];
  mainPlaceholder: string;
  onAddCta: () => void;
  onUpdateCta: (id: string, patch: Partial<EmailCtaItem>) => void;
  onRemoveCta: (id: string) => void;
  onAddLink: () => void;
  onUpdateLink: (id: string, patch: Partial<EmailBacklinkItem>) => void;
  onRemoveLink: (id: string) => void;
}) {
  return (
    <div className="space-y-7">
      {/* Buttons */}
      <section className="space-y-3">
        <SectionHead icon={MousePointerClick} title="Buttons" count={ctas.length}>
          What the doctor can click, and the page each one opens. Every page goes to MLR with the email.
        </SectionHead>
        {ctas.map((cta, i) => {
          const main = cta.priority === "primary";
          const bad = Boolean(cta.url) && !isUrl(cta.url);
          return (
            <div key={cta.id} className={CARD}>
              <div className={CARD_HEAD}>
                <IconTile icon={main ? MousePointerClick : MousePointer2} tone={main ? "brand" : "plain"} />
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-body font-bold text-ink">{main ? "Main Button" : `Extra Button ${i}`}</b>
                  <span className="block truncate text-label text-ink-3">{main ? "The one thing you want the doctor to do" : "Sits under the main button"}</span>
                </div>
                <LinkStatus url={cta.url} missingText="Add the page it opens" />
                {!main && <RemoveButton onClick={() => onRemoveCta(cta.id)} label="Remove button" />}
              </div>
              <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <Field
                  size="sm"
                  label="Button Text"
                  value={cta.label}
                  placeholder={main ? mainPlaceholder : "e.g. See the full study"}
                  maxLength={35}
                  onChange={(e) => onUpdateCta(cta.id, { label: e.target.value })}
                  hint={`${(cta.label || "").length}/35 characters. Say what happens: Book, Watch, Download.`}
                />
                <Field
                  size="sm"
                  label="Page It Opens"
                  type="url"
                  value={cta.url}
                  placeholder="https://"
                  iconLeft={<Globe className="size-3.5" />}
                  onChange={(e) => onUpdateCta(cta.id, { url: e.target.value.trim() })}
                  error={bad ? "Enter a full web address starting with https://" : undefined}
                  hint="The full address, starting with https://"
                />
              </div>
            </div>
          );
        })}
        <AddRow icon={Plus} label="Add Another Button" onClick={onAddCta} />
      </section>

      {/* Links to sources */}
      <section className="space-y-3 border-t border-hair pt-6">
        <SectionHead icon={Link2} title="Links to Sources" count={backlinks.length}>
          Studies, trial entries or support pages the email points to. On the Email Plan you choose which block each one sits under.
        </SectionHead>
        {backlinks.map((bl) => {
          const bad = Boolean(bl.url) && !isUrl(bl.url);
          const kind = linkKind(bl.url);
          return (
            <div key={bl.id} className={CARD}>
              <div className={CARD_HEAD}>
                <IconTile icon={kind.icon} tone="plain" />
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-body font-bold text-ink">{bl.title || "New Link"}</b>
                  <span className="block truncate text-label text-ink-3">
                    {kind.label}
                    {bl.context ? ` · ${bl.context}` : ""}
                  </span>
                </div>
                <LinkStatus url={bl.url} missingText="Add the web address" />
                <RemoveButton onClick={() => onRemoveLink(bl.id)} label="Remove link" />
              </div>
              <div className="grid gap-3 p-4 sm:grid-cols-2">
                <Field
                  size="sm"
                  label="Link Text"
                  value={bl.title}
                  placeholder="e.g. AFFIRM-3 study publication"
                  onChange={(e) => onUpdateLink(bl.id, { title: e.target.value })}
                  hint="The words the doctor clicks"
                />
                <Field
                  size="sm"
                  label="What It Is"
                  value={bl.context}
                  placeholder="e.g. Phase III trial methods and primary endpoint, NEJM"
                  onChange={(e) => onUpdateLink(bl.id, { context: e.target.value })}
                  hint="Optional. For reviewers."
                />
                <div className="sm:col-span-2">
                  <Field
                    size="sm"
                    label="Web Address"
                    type="url"
                    value={bl.url}
                    placeholder="https://"
                    iconLeft={<Globe className="size-3.5" />}
                    onChange={(e) => onUpdateLink(bl.id, { url: e.target.value.trim() })}
                    error={bad ? "Enter a full web address starting with https://" : undefined}
                  />
                </div>
              </div>
            </div>
          );
        })}
        <AddRow icon={Link2} label="Add a Link" onClick={onAddLink} />
      </section>
    </div>
  );
}
