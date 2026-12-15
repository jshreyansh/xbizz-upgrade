"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Download, FileCode2, FileSpreadsheet, Images, Loader2, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChannelLogo } from "@/components/ui/channel-logo";
import { Field } from "@/components/ui/field";
import { Surface } from "@/components/ui/surface";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/cn";
import { downloadBlob, downloadText } from "@/lib/download";
import type { EmailPackage } from "@/features/workspace/email-package";
import { useEmailStore } from "@/features/workspace/email-store";

const ICON = { html: FileCode2, images: Images, sheet: FileSpreadsheet, files: Paperclip };

function Section({ label, open, onToggle, children }: { label: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex cursor-pointer items-center gap-1 self-start text-label font-bold text-ink-2 hover:text-ink">
        {label}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && children}
    </div>
  );
}

/**
 * One platform's download. There's no live link to the customer's systems, so
 * the marketer downloads what the platform asks for and it's uploaded there.
 */
export function EmailPackageCard({ pkg, onDownloaded }: { pkg: EmailPackage; onDownloaded: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<"links" | "steps" | null>(null);
  const links = useEmailStore((s) => s.packageLinks);
  const set = useEmailStore((s) => s.set);
  const blank = pkg.needs.filter((n) => !links[n.key]?.trim()).length;
  const toggle = (id: "links" | "steps") => setOpen((o) => (o === id ? null : id));

  const download = async () => {
    setBusy(true);
    setFailed(false);
    try {
      downloadBlob(await pkg.zip(), pkg.fileName);
      onDownloaded(`Downloaded ${pkg.fileName}`);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Surface className="flex w-full flex-col gap-3 p-3.5">
      <div className="flex items-center gap-2.5">
        <ChannelLogo id={pkg.id} />
        <div className="min-w-0">
          <Text as="h4" size="body-lg" className="font-bold">{pkg.title}</Text>
          <p className="text-label text-ink-3">{pkg.detail}</p>
        </div>
      </div>

      {pkg.problems.length > 0 && (
        <div role="alert" className="rounded-control border border-danger-line bg-danger-bg p-3 text-label text-danger">
          <b className="block">Fix this before you download</b>
          {pkg.problems.map((x) => <p key={x} className="mt-0.5">{x}</p>)}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {pkg.sheet && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              downloadText(pkg.sheet!.text, pkg.sheet!.fileName, "text/csv;charset=utf-8");
              onDownloaded(`Downloaded ${pkg.sheet!.fileName}`);
            }}
            className="gap-1.5 font-bold"
          >
            <FileSpreadsheet className="size-3.5" />
            {pkg.sheet.label}
          </Button>
        )}
        <Button size="sm" onClick={download} disabled={busy || pkg.problems.length > 0} className="gap-1.5 px-4 font-bold">
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
          Download Package (.zip)
        </Button>
      </div>
      {failed && <p role="alert" className="text-label text-danger">The package couldn&apos;t be put together. Check your connection and try again.</p>}

      <ul className="flex flex-col divide-y divide-hair rounded-control border border-hair bg-subtle">
        {pkg.contents.map((c) => {
          const Icon = ICON[c.kind];
          return (
            <li key={c.label} className="flex items-center gap-2.5 px-3 py-2">
              <Icon className="size-3.5 shrink-0 text-ink-3" />
              <span className="shrink-0 text-body font-semibold text-ink">{c.label}</span>
              <span className="truncate text-label text-ink-3">{c.detail}</span>
            </li>
          );
        })}
      </ul>

      {pkg.needs.length > 0 && (
        <Section label={blank ? `Add Your Links (${blank} Blank)` : "Your Links"} open={open === "links"} onToggle={() => toggle("links")}>
          <p className="text-label text-ink-3">Only your team has these. Leave any blank to fill in later: each is marked in the file and listed in the README.</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {pkg.needs.map((n) => (
              <Field
                key={n.key}
                size="sm"
                label={n.label}
                placeholder={n.hint}
                value={links[n.key] ?? ""}
                onChange={(e) => set({ packageLinks: { ...links, [n.key]: e.target.value } })}
              />
            ))}
          </div>
        </Section>
      )}
      <Section label="How to Upload It" open={open === "steps"} onToggle={() => toggle("steps")}>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-label leading-snug text-ink-2">
          {pkg.steps.map((x) => <li key={x}>{x}</li>)}
        </ol>
      </Section>
    </Surface>
  );
}
