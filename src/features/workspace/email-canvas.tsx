"use client";

import { FileText, Link2, Paperclip, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { AssetPreview } from "@/features/content-library/asset-preview";
import {
  DEFAULT_EMAIL_STYLES,
  isBacklinkAttachedToBlock,
  isBacklinkUnassigned,
  isCtaAttachedToBlock,
  isCtaUnassigned,
  SENDER_PLURAL,
  sentAsAttachment,
  type EmailBlock,
  type EmailMedia,
  type EmailTemplate,
  type EmailTypographyStyles,
} from "@/features/workspace/email-options";
import { SAFETY_LINK_LABEL, emailContent } from "@/features/workspace/email-content";
import { ZONE_TYPE_LABEL, type EmailProject, type ZoneType } from "@/features/workspace/email-project";

/** Who the sample email is to, by audience. */
export const RECIPIENT = {
  HCP: { name: "Dr. Daniel Okafor", role: "Haematology-oncology · Lakeview Cancer Institute", greeting: "Dear Dr. Okafor,", initials: "DO" },
  PT_Committee: { name: "Maria Alvarez, PharmD", role: "P&T Committee Chair · Lakeview Health System", greeting: "Dear Dr. Alvarez,", initials: "MA" },
  Pharmacy: { name: "Maria Alvarez, PharmD", role: "Director of Pharmacy · Lakeview Health", greeting: "Dear Dr. Alvarez,", initials: "MA" },
  Patient: { name: "Jordan Lee", role: "Patient · enrolled in the support programme", greeting: "Hi Jordan,", initials: "JL" },
  Consumer: { name: "Sam Patel", role: "Signed up on the website", greeting: "Hi Sam,", initials: "SP" },
} as const;

/** Formulary and value emails go to a pharmacy or P&T lead rather than a prescriber. */
export const recipientFor = (p: Pick<EmailProject, "audience" | "email">) =>
  p.audience === "PT_Committee" || p.email.purpose === "formulary" || p.email.purpose === "value"
    ? RECIPIENT.PT_Committee
    : RECIPIENT[p.audience as keyof typeof RECIPIENT] ?? RECIPIENT.HCP;

/** How the email is being looked at. */
export type EmailView = "zones" | "desktop" | "phone" | "rep";

/* Illustration: the brand's own email header. */
export const HEADER_ART = "linear-gradient(120deg, #3b2370, #5b3a9e 60%, #7d5cc4)";

const ZONE_STYLE: Record<ZoneType, { idle: string; selected: string; tag: string }> = {
  lock: { idle: "outline-transparent hover:outline-hair-3", selected: "outline-2 outline-dashed outline-ink-3", tag: "bg-ink-3" },
  auto: { idle: "outline-ok/45", selected: "outline-2 outline-dashed outline-ok", tag: "bg-ok" },
  choose: { idle: "outline-accent-blue/50 bg-accent-blue/5", selected: "outline-2 outline-dashed outline-accent-blue", tag: "bg-accent-blue" },
  type: { idle: "outline-brand/60 bg-tint/60", selected: "outline-2 outline-dashed outline-brand", tag: "bg-brand" },
};

const Token = ({ children, typed }: { children: React.ReactNode; typed?: boolean }) => (
  <span className={cn("inline-flex rounded-chip border border-dashed px-1.5 font-bold", typed ? "border-brand/50 bg-tint text-brand-deep" : "border-ok-line bg-ok-bg text-ok")}>{children}</span>
);

/**
 * One inserted image, video, document or link, as the doctor sees it.
 *
 * A video never plays inside the email — Outlook strips it — so it is a
 * thumbnail with the play button drawn into it, opening the hosted video.
 */
function MediaPart({ m }: { m: EmailMedia }) {
  if (m.kind === "link")
    return (
      <p className="py-1.5">
        <span className="font-bold text-accent-violet underline">{m.title}</span>
      </p>
    );
  if (m.kind === "doc")
    return (
      <div className="my-2 flex items-center gap-3 rounded-control border border-hair-2 bg-subtle p-2.5">
        <span className="h-10 w-8 shrink-0 rounded-chip" style={{ background: m.gradient }} />
        <span className="min-w-0">
          <b className="block text-body-lg text-ink">{m.title}</b>
          <span className="text-label text-ink-3">{m.src} · opens in the browser</span>
        </span>
      </div>
    );
  return (
    <figure className="my-2 overflow-hidden rounded-control border border-hair">
      {m.previewUrl || (m.kind === "image" && m.fileUrl) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={m.previewUrl ?? m.fileUrl} alt={m.alt} className="block h-auto w-full" />
      ) : (
        <div className={cn("relative grid place-items-center p-3 text-center text-subhead font-extrabold text-white", m.kind === "video" ? "aspect-video" : "aspect-[16/7]")} style={{ background: m.gradient }}>
          {m.kind === "video" ? (
            <>
              <span className="grid size-12 place-items-center rounded-full bg-card/90 shadow-float">
                <Play className="ml-0.5 size-5 fill-accent-violet text-accent-violet" />
              </span>
              {m.gif && <span className="absolute left-2 top-2 rounded-chip bg-ink/60 px-1.5 text-micro font-extrabold text-white">GIF</span>}
              {m.duration && <span className="absolute bottom-2 right-2 rounded-chip bg-ink/60 px-1.5 text-micro font-extrabold text-white">{m.duration}</span>}
            </>
          ) : (
            m.label
          )}
        </div>
      )}
      {m.kind === "video" && (
        <figcaption className="bg-subtle px-2.5 py-1.5 text-label font-bold text-ink-2">
          Watch: {m.title}
          {m.duration ? ` (${m.duration})` : ""}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * The email, drawn the way it will be sent.
 *
 * In the "zones" view every part carries what reps can do with it — locked,
 * filled in from the CRM, chosen by the rep, typed by the rep — so the marketer
 * sees the locks on the email itself rather than in a settings page.
 */
export function EmailCanvas({
  project: p,
  view,
  selected,
  onSelect,
  note,
  picked,
  pieceIds,
  expired = [],
  template,
  subject,
  styles,
}: {
  project: EmailProject;
  view: EmailView;
  selected?: string | null;
  onSelect?: (zone: string) => void;
  /** The rep's note, in the rep preview. */
  note?: string;
  /** The blocks the rep picked, when reps choose. */
  picked?: string[];
  /** The documents the rep ticked, when reps choose. */
  pieceIds?: string[];
  /** Blocks whose approval has ended. */
  expired?: string[];
  /** A template to draw instead of the chosen one: the template step's previews. */
  template?: EmailTemplate | null;
  /** The subject line the rep picked, in the rep preview. */
  subject?: string;
  styles?: EmailTypographyStyles;
}) {
  const activeStyles = styles ?? p.email.styles ?? DEFAULT_EMAIL_STYLES;
  const zones = view === "zones";
  const live = !zones;
  const { email, purpose, sender, isHQ } = p;
  const zone = (id: string, children: React.ReactNode) => {
    const t = p.zoneType(id);
    const style = ZONE_STYLE[t];
    const isSelected = selected === id || (selected === "header" && id === "header:heading");
    return (
      <div
        key={id}
        data-zone={id}
        onClick={onSelect ? (e) => { e.stopPropagation(); onSelect(id); } : undefined}
        className={cn(
          "relative",
          onSelect && "cursor-pointer",
          zones && "outline-1 outline-dashed -outline-offset-1 transition-[outline-color]",
          zones
            ? (isSelected ? style.selected : style.idle)
            : (isSelected ? "outline-2 outline-dashed outline-brand outline-offset-1 rounded-sm" : onSelect ? "hover:outline-1 hover:outline-dashed hover:outline-brand/40" : "")
        )}
      >
        {zones && (t !== "lock" || isSelected) && (
          <span className={cn("absolute right-1.5 top-1 z-10 rounded-chip px-1.5 text-micro font-extrabold uppercase tracking-wide text-white", style.tag)}>{ZONE_TYPE_LABEL[t]}</span>
        )}
        {children}
      </div>
    );
  };

  const chooses = p.zoneType("blocks") === "choose";
  const senders = SENDER_PLURAL[email.sender][0].toUpperCase() + SENDER_PLURAL[email.sender].slice(1);
  const shownBlocks =
    chooses && picked
      ? picked.map((id) => p.included.find((b) => b.id === id)).filter((b): b is EmailBlock => Boolean(b))
      : p.included;
  /* Mandatory blocks come first and are numbered. An Optional one carries its own reference, so the numbers hold whatever is left out. */
  const numbered = (b: EmailBlock) => p.ruleFor(b.id).mandatory;
  const refs = shownBlocks.filter(numbered).map((b) => b.source);
  /* Documents go as link cards at the end. When the rep chooses, the ones they ticked. */
  const pieces = live && p.zoneType("piece") === "choose" && pieceIds ? p.attachedPieces.filter((x) => pieceIds.includes(x.id)) : p.attachedPieces;
  /* Salesforce attaches documents to the message. Veeva and an HTML file can only link to them. */
  const { salesforce, veeva, html } = p.platforms;
  const attachments = salesforce ? pieces.filter(sentAsAttachment) : [];
  const alsoLinked = veeva || html;
  const linkCards = salesforce && !alsoLinked ? pieces.filter((x) => !sentAsAttachment(x)) : pieces;
  const { textOnly } = p;
  const content = emailContent(p, template);
  const { look, hero, heading, strapline, packshot, safety } = content;
  const recipient = recipientFor(p);
  const greeting = zones ? (
    p.professional ? <>Dear <Token>Title</Token> <Token>Last name</Token>,</> : <>Hi <Token>First name</Token>,</>
  ) : (
    recipient.greeting
  );
  const noteText = zones ? (
    <span className="italic text-brand-deep">The sender&apos;s own words{p.platforms.noteLimit ? `, up to ${p.platforms.noteLimit} characters` : ""}.</span>
  ) : view === "rep" ? (note ?? "") : sender.sampleNote;
  const pad = view === "phone" ? "px-4" : "px-7";
  const subjectLine = subject ?? p.subject;
  const personal = !isHQ;

  return (
    <div className={cn("w-full overflow-hidden rounded-control bg-card text-body-lg leading-relaxed text-ink-2 shadow-float", view === "phone" ? "max-w-[360px]" : "max-w-[600px]")}>
      {live && (
        <div className="grid gap-0.5 border-b border-hair bg-subtle px-4 py-2.5 text-label text-ink-3">
          <b className="text-body-lg text-ink">{subjectLine}</b>
          <span>
            {isHQ ? `${heading} <${sender.address}>` : `${sender.signoff[0]} <${sender.address}>`} · to {recipient.name}
          </span>
          {/* The preheader: what the inbox shows after the subject. */}
          <span className="truncate text-ink-4">{content.opening}</span>
        </div>
      )}

      {/* Where a mail app lists attachments: under the sender, above the message. */}
      {attachments.length > 0 && (
        <div className="border-b border-hair bg-subtle px-4 py-2">
          {zone(
            "piece",
            /* Room for the zone's label, which sits in the top right corner. */
            <div className={cn("flex flex-wrap items-center gap-1.5 p-0.5", zones && "pr-30")}>
              <Paperclip className="size-3.5 shrink-0 text-ink-3" />
              {attachments.map((a) => (
                <span key={a.id} className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-chip border border-hair-2 bg-card px-2 py-1 text-label font-semibold text-ink">
                  <FileText className="size-3.5 shrink-0 text-accent-violet" />
                  <span className="truncate">{a.upload?.name ?? `${a.title}.pdf`}</span>
                </span>
              ))}
              {alsoLinked && <span className="text-caption font-semibold text-ink-3">Attached in Salesforce only</span>}
            </div>
          )}
        </div>
      )}

      {/* Above the header: who it is for. */}
      <div className={cn("bg-canvas py-1.5 text-caption text-ink-4", pad)}>{strapline}</div>

      <div>
        {/* The logo bar: the mark, and the safety links pharma puts at the top. */}
        <div className={cn("flex flex-wrap items-center justify-between gap-2 border-b border-hair py-3", pad)}>
          {zone(
            "header:logo",
            <span className="inline-flex items-center gap-2 rounded-sm p-1 transition hover:bg-subtle/50">
              {!p.unbranded && !textOnly && <span aria-hidden className="size-5 rounded-[5px]" style={{ background: HEADER_ART }} />}
              <span className={cn("font-black tracking-tight text-ink", p.unbranded ? "text-body-lg" : "text-title")}>
                {heading}
                {!p.unbranded && <sup className="text-caption font-bold">®</sup>}
              </span>
            </span>
          )}
          {content.topLinks.length > 0 &&
            zone(
              "header:links",
              <span className="flex flex-wrap gap-x-3 rounded-sm p-1 text-caption font-bold text-accent-violet transition hover:bg-subtle/50">
                {content.topLinks.map((l) => (
                  <span key={l} className="underline hover:opacity-80">
                    {SAFETY_LINK_LABEL[l]}
                  </span>
                ))}
              </span>
            )}
        </div>

        {look?.header === "banner" &&
          zone(
            "header:heading",
            <div className={cn("py-5 text-white", pad)} style={{ background: HEADER_ART }}>
              <span className="block text-micro font-extrabold uppercase tracking-wide opacity-80">{purpose.label}</span>
              <div className="mt-1 text-display font-black leading-tight">{subjectLine}</div>
            </div>
          )}

        {hero &&
          zone(
            "header:image",
            // eslint-disable-next-line @next/next/no-img-element -- a hosted email image
            <img src={hero.src} alt={hero.alt} className="block aspect-[2/1] w-full object-cover" />
          )}

        {look?.header !== "banner" &&
          zone(
            "header:heading",
            <div className={cn("pt-5", pad)}>
              <h1
                className={cn("leading-tight tracking-tight text-ink", activeStyles.headerBold ? "font-black" : "font-semibold")}
                style={{ fontSize: `${activeStyles.headerSize}px` }}
              >
                {subjectLine}
              </h1>
            </div>
          )}
      </div>

      <div className={cn("pt-3", pad)} style={{ fontSize: `${activeStyles.bodySize}px` }}>
        {zone("greeting", <p className="py-1.5 leading-relaxed">{greeting}</p>)}
        {p.showNote && (!live || noteText) && zone("note", <p className="py-1.5 leading-relaxed">{noteText}</p>)}
        {zone(
          "opening",
          <>
            <p className="py-1.5 leading-relaxed">{content.opening}</p>
            {/* The indication, near the top, as US promotional email states it. */}
            {content.topIndication && (
              <p className="my-2 border-l-[3px] border-accent-violet bg-subtle px-3 py-2 text-ink-2">
                <b className="text-ink">INDICATION: </b>
                {content.topIndication}
              </p>
            )}
          </>
        )}
        {zone(
          "blocks",
          <>
            {zones && chooses && shownBlocks.length > 0 && <p className="pt-1.5 text-label font-bold text-accent-blue">{senders} can leave out {p.optionalBlocks.length} of these {shownBlocks.length}, marked Optional:</p>}
            {zones && shownBlocks.length === 0 && <p className="py-1.5 italic text-ink-4">No blocks in the set. Add some in the plan.</p>}
            {shownBlocks.map((b, i) => {
              const pair = content.bars(b, i);
              const blockBacklinks = p.backlinks.filter((bl) => isBacklinkAttachedToBlock(bl, b.id));
              const blockCtas = p.ctas.filter((c) => isCtaAttachedToBlock(c, b.id));
              return (
                <section key={b.id} className={cn("border-t border-hair py-4", expired.includes(b.id) && "opacity-45 line-through")}>
                  <h2 className="text-micro font-extrabold uppercase tracking-wider text-accent-violet">
                    {b.title}
                    {zones && chooses && !p.ruleFor(b.id).mandatory && <span className="ml-1.5 rounded-chip bg-ok-bg px-1.5 py-0.5 text-ok">Optional</span>}
                  </h2>
                  <div className="mt-1.5 flex gap-4">
                    <div className="min-w-0 flex-1">
                      {b.stat ? (
                        <>
                          <b className="block text-display-lg font-black leading-none text-accent-violet">{b.stat}</b>
                          <p className="mt-1.5 leading-relaxed text-ink-2" style={{ fontSize: `${activeStyles.bodySize}px` }}>
                            {b.text}
                            {numbered(b) && <sup className="font-extrabold text-accent-violet">{i + 1}</sup>}
                          </p>
                        </>
                      ) : (
                        <p className="leading-relaxed text-ink-2" style={{ fontSize: `${activeStyles.bodySize}px` }}>
                          {b.text}
                          {numbered(b) && <sup className="font-extrabold text-accent-violet">{i + 1}</sup>}
                        </p>
                      )}
                      {/* The chart SwishX draws from the claim's own numbers. */}
                      {pair && (
                        <div className="mt-3 grid gap-1.5" role="img" aria-label={`${pair[0]}% with ${p.brandName} versus ${pair[1]}% with placebo`}>
                          {[
                            [p.brandName, pair[0]],
                            ["Placebo", pair[1]],
                          ].map(([label, value], k) => (
                            <div key={String(label)} className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-2 text-caption font-bold text-ink-3">
                              <span className="truncate">{label}</span>
                              <span className="flex items-center gap-1.5">
                                <span className={cn("h-3 rounded-r-[3px]", k === 0 ? "bg-accent-violet" : "bg-hair-3")} style={{ width: `${Math.max(6, Number(value))}%` }} />
                                <span className="tabular-nums text-ink-2">{value}%</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {b.link && <span className="mt-1.5 inline-block text-body font-bold text-accent-violet underline">{b.link} ›</span>}
                      {!numbered(b) && <p className="mt-1.5 text-caption text-ink-3">Reference: {b.source}.</p>}
                      {blockBacklinks.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {blockBacklinks.map((bl) => (
                            <div key={bl.id} className="flex items-center gap-1.5 rounded-chip border border-hair-2 bg-subtle/80 px-2 py-1 text-label text-ink-2">
                              <Link2 className="size-3 text-accent-violet shrink-0" />
                              <span className="font-bold text-ink truncate">{bl.title}</span>
                              {bl.context && <span className="truncate text-ink-3">· {bl.context}</span>}
                              <span className="ml-auto shrink-0 text-micro font-bold text-accent-violet">↗</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {blockCtas.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {blockCtas.map((c) =>
                            c.priority === "primary" ? (
                              <span key={c.id} className="inline-flex items-center gap-1 rounded-control bg-accent-violet px-4 py-2 text-label font-extrabold text-white shadow-2xs">
                                <span>{c.label}</span>
                                <span className="text-micro font-extrabold">↗</span>
                              </span>
                            ) : (
                              <span key={c.id} className="inline-flex items-center gap-1 rounded-control border border-accent-violet bg-card px-3.5 py-1.5 text-label font-bold text-accent-violet shadow-2xs">
                                <span>{c.label}</span>
                                <span className="text-micro font-extrabold">↗</span>
                              </span>
                            )
                          )}
                        </div>
                      )}
                    </div>
                    {/* The product shot, beside the lead claim. */}
                    {i === 0 && packshot && (
                      // eslint-disable-next-line @next/next/no-img-element -- a hosted email image
                      <img src={packshot.url} alt={packshot.note || `${p.brandName} pack`} className="h-28 w-28 shrink-0 rounded-chip object-cover" />
                    )}
                  </div>
                </section>
              );
            })}
          </>
        )}
        {email.media.map((m) => zone(`m:${m.uid}`, <MediaPart m={textOnly ? { ...m, kind: "link" } : m} />))}
        {linkCards.length > 0 &&
          zone(
            "piece",
            <div className="my-2 grid gap-1.5 border-t border-hair pt-4">
              {zones && p.zoneType("piece") === "choose" && <p className="text-label font-bold text-accent-blue">{senders} can leave out {p.optionalPieces.length} of these {pieces.length}, marked Optional:</p>}
              {attachments.length > 0 && alsoLinked && <p className="text-caption font-semibold text-ink-3">As links in {new Intl.ListFormat("en-GB").format([veeva && "Veeva", html && "the HTML Package"].filter((x): x is string => !!x))}</p>}
              {linkCards.map((piece) => textOnly ? (
                <p key={piece.id}>
                  <span className="font-bold text-accent-violet underline">{piece.title}</span>
                  <span className="text-label text-ink-3"> · {piece.kind === "Video" ? "video" : "PDF"}</span>
                  {zones && !p.pieceMandatory(piece.id) && <span className="ml-1.5 rounded-chip bg-ok-bg px-1.5 py-0.5 text-micro font-extrabold uppercase text-ok">Optional</span>}
                </p>
              ) : (
                <div key={piece.id} className="flex items-center gap-3 rounded-control border border-hair-2 bg-subtle p-2.5">
                  <AssetPreview asset={{ gradient: piece.asset.gradient }} className={cn("shrink-0 rounded-chip", piece.kind === "Video" ? "h-10 w-14" : "h-12 w-9")} />
                  <span className="min-w-0 flex-1">
                    <b className="block text-body-lg text-ink">
                      {piece.title}
                      {zones && !p.pieceMandatory(piece.id) && <span className="ml-1.5 rounded-chip bg-ok-bg px-1.5 py-0.5 text-micro font-extrabold uppercase text-ok">Optional</span>}
                    </b>
                    <span className="text-label text-ink-3">
                      {piece.kind === "Video" ? "Watch the video" : "Download the PDF"} · {piece.spec}
                    </span>
                  </span>
                  <span className="text-body font-bold text-accent-violet">›</span>
                </div>
              ))}
            </div>
          )}
        {zone(
          "cta",
          <div className={cn("space-y-3 py-4", activeStyles.buttonAlign === "left" ? "text-left" : activeStyles.buttonAlign === "full" ? "text-center w-full" : "text-center")}>
            <div>
              <span
                className={cn(
                  "inline-block rounded-[4px] font-extrabold text-white shadow-2xs transition",
                  activeStyles.buttonStyle === "brand" ? "bg-brand hover:bg-brand-deep" : "bg-accent-violet hover:brightness-110",
                  activeStyles.buttonSize === "lg" ? "px-9 py-4 text-title" : "px-7 py-3 text-body-lg",
                  activeStyles.buttonAlign === "full" && "w-full text-center"
                )}
              >
                {p.primaryCta?.label || p.ctaText}
              </span>
              {zones && (
                <span className={cn("mt-1.5 block text-caption font-bold", (p.primaryCta ? !p.primaryCta.url : p.cta.status === "missing") ? "text-danger" : "text-accent-blue")}>
                  {p.primaryCta?.url ? `Goes to ${p.primaryCta.url}` : p.cta.status === "missing" ? "Goes nowhere yet: add its URL in the plan" : `Goes to ${p.cta.dest}`}
                </span>
              )}
            </div>
            {/* Unassigned secondary CTAs appear here in footer */}
            {p.secondaryCtas.filter((c) => isCtaUnassigned(c)).length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {p.secondaryCtas.filter((c) => isCtaUnassigned(c)).map((c) => (
                  <div key={c.id} className="inline-block">
                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-accent-violet/70 bg-card px-4 py-2 text-label font-bold text-accent-violet shadow-2xs">
                      {c.label} ↗
                    </span>
                    {zones && (
                      <span className={cn("mt-1 block text-micro font-bold", !c.url ? "text-danger" : "text-ink-4")}>
                        {c.url ? `Goes to ${c.url}` : "Missing URL"}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            {/* Unassigned general backlinks */}
            {p.backlinks.filter((bl) => isBacklinkUnassigned(bl)).length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-label text-ink-3">
                {p.backlinks.filter((bl) => isBacklinkUnassigned(bl)).map((bl) => (
                  <span key={bl.id} className="inline-flex items-center gap-1 font-semibold hover:underline">
                    <Link2 className="size-3 text-accent-violet" />
                    <span className="text-ink-2">{bl.title}</span>
                    <span className="text-micro font-bold text-accent-violet">↗</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
        {zone(
          "signoff",
          <div className="flex items-center gap-3 border-t border-hair py-4" style={{ fontSize: `${activeStyles.bodySize}px` }}>
            {content.photo && live && (
              // eslint-disable-next-line @next/next/no-img-element -- the sender's CRM photo
              <img src="/email/rep-portrait.jpg" alt="" className="size-12 shrink-0 rounded-full object-cover" />
            )}
            <p>
              {zones && personal ? (
                <>
                  <Token>Sender&apos;s name</Token>
                  <br />
                  <Token>Title · email · phone</Token>
                </>
              ) : (
                <>
                  <b className="text-ink">{isHQ ? `The ${heading} team` : sender.signoff[0]}</b>
                  <br />
                  <span className="text-body text-ink-3">
                    {sender.signoff[1]}
                    {personal && ` · ${sender.address}`}
                  </span>
                </>
              )}
            </p>
          </div>
        )}
      </div>

      {safety &&
        zone(
          "isi",
          <div className={cn("grid gap-2 border-t-[3px] border-accent-violet bg-subtle py-5 text-label text-ink-2", pad)}>
            {content.safetyIndication && (
              <>
                <h5 className="text-label font-extrabold uppercase tracking-wide text-ink">Indication</h5>
                <p>{content.safetyIndication}</p>
              </>
            )}
            <h5 className="text-label font-extrabold uppercase tracking-wide text-ink">Important Safety Information</h5>
            {safety.warning && (
              <div className="border-[1.5px] border-ink px-3 py-2 text-caption">
                <b className="block font-extrabold text-ink">{safety.warning.title}</b>
                {safety.warning.text}
              </div>
            )}
            {safety.lead && <p className="font-bold text-ink">{safety.lead}</p>}
            {safety.paragraphs.map((para, i) => (
              <p key={i}>
                {para.label && <b className="text-ink">{para.label} </b>}
                {para.runs.map((run, k) => (typeof run === "string" ? run : <span key={k} className="font-bold text-accent-violet underline">{run.text}</span>))}
              </p>
            ))}
          </div>
        )}

      {zone(
        "footer",
        <div className={cn("grid gap-1.5 bg-ink py-5 text-caption text-card/70", pad)}>
          {refs.length > 0 && (
            <p>
              <b className="text-card/90">References:</b> {refs.map((r, i) => `${i + 1}. ${r}`).join(". ")}.
            </p>
          )}
          {content.footer.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p>
            <span className="underline">Unsubscribe</span> · <span className="underline">Privacy Policy</span>
          </p>
          <p className="tabular-nums">{content.jobCode} · 11/26</p>
        </div>
      )}
    </div>
  );
}
