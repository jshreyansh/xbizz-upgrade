"use client";

import type { ReactNode } from "react";
import { Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/ui/surface";
import { Text } from "@/components/ui/text";
import { Segmented, SegmentedButton } from "@/components/patterns/segmented";
import { useEmailPlatforms } from "@/features/settings/settings-store";
import { useCan } from "@/features/settings/view-as";
import { EmailPlatformNotice, openEmailPlatforms } from "@/features/workspace/email-platform-notice";
import { Tag, TickRow } from "@/features/workspace/email-plan-parts";
import { RemoveUpload, UploadDocumentButton } from "@/features/workspace/email-upload-document";
import { SENDER_PLURAL, platformNames } from "@/features/workspace/email-options";
import type { EmailProject } from "@/features/workspace/email-project";
import { useEmailStore } from "@/features/workspace/email-store";

/** "a note, which blocks" for the section's summary line. */
export function senderOptionsSummary(p: EmailProject): string {
  if (p.platforms.unset) return "Choose where your emails are sent from";
  if (p.fixed) return "Nothing: sent exactly as approved";
  return (
    [p.showNote && "a note", p.subjectChoice && "the subject line", p.optionalBlocks.length > 0 && "which blocks", p.optionalPieces.length > 0 && "which documents"]
      .filter(Boolean)
      .join(", ") || "Nothing"
  );
}

/** What belongs to the row above it. */
const Under = ({ children }: { children: ReactNode }) => (
  <Surface tone="canvas" radius="control" className="ml-7 space-y-2 px-3 py-2.5">
    {children}
  </Surface>
);

/**
 * What the sender can change, limited to what the platforms chosen in
 * Settings can carry out. Settings decides which options exist; the marketer
 * turns each on or off for this email.
 */
export function EmailSenderOptions({ project: p, onAddMaterials }: { project: EmailProject; /** Opens Approved Brand Materials. Absent when the email has no such section. */ onAddMaterials?: () => void }) {
  const setEmail = useEmailStore((s) => s.set);
  const names = platformNames(useEmailPlatforms());
  const canManage = useCan().can("integrationsManage");
  const { email, platforms } = p;
  const who = SENDER_PLURAL[email.sender];
  const Who = who[0].toUpperCase() + who.slice(1);

  if (platforms.unset) return <EmailPlatformNotice why={`It decides what ${who} can change. You can keep writing and choose it later, before you download.`} />;

  const from = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Text size="label" tone="muted">
        Sent from <b className="text-ink">{names}</b>, set in Settings.
      </Text>
      {canManage && (
        <button type="button" onClick={openEmailPlatforms} className="focus-ring cursor-pointer rounded-chip text-label font-bold text-brand hover:underline">
          Change
        </button>
      )}
    </div>
  );

  if (platforms.fileOnly)
    return (
      <div className="space-y-2">
        {from}
        <Surface tone="canvas" radius="control" className="p-3.5">
          <Text size="body" weight="bold" className="block">Sent exactly as approved</Text>
          <Text size="label" tone="muted" className="mt-0.5 block">
            {`An HTML Package is a plain file, so ${who} get no choices here. SwishX can't control what's changed in another tool.`}
          </Text>
        </Surface>
      </div>
    );

  const canChooseBlocks = p.optionalBlocks.length > 0;
  const always = p.included.length - p.optionalBlocks.length;
  const total = p.optionalBlocks.length;
  const choosesDocuments = email.repEdit.piece && p.attachedPieces.length > 0;

  return (
    <div className="space-y-2">
      {from}
      <TickRow
        on={email.repEdit.note}
        title="Add a Personal Note"
        detail={
          platforms.noteLimit
            ? `In their own words, at the top. Up to ${platforms.noteLimit} characters of plain text${platforms.salesforce ? ", the limit in Veeva" : ""}.`
            : "In their own words, at the top. Salesforce documents no character limit."
        }
        onToggle={() => setEmail({ repEdit: { ...email.repEdit, note: !email.repEdit.note } })}
      />
      <TickRow
        on={email.subjectMode === "choice"}
        title="Choose the Subject Line"
        detail="They pick from subject lines you approve. They can't type their own."
        onToggle={() => setEmail(email.subjectMode === "choice" ? { subjectMode: "one", subjects: [email.subjects[0] ?? 0] } : { subjectMode: "choice", subjects: p.subjects.map((_, i) => i) })}
      />
      <TickRow
        on={canChooseBlocks}
        title="Choose Content Blocks"
        detail={
          canChooseBlocks
            ? `${always} Mandatory ${always === 1 ? "block always goes" : "blocks always go"}. They choose from ${total} Optional. Change any block in the Email Plan.${platforms.veeva ? " In Veeva, they can also reorder the Optional ones." : ""}`
            : "Every block is sent. Turn this on to let them leave some out."
        }
        onToggle={() => setEmail({ blockRules: p.rulesForAll(!canChooseBlocks)})}
      />
      <TickRow
        on={choosesDocuments}
        disabled={p.attachedPieces.length === 0}
        title="Choose Documents"
        detail={p.attachedPieces.length === 0 ? "No documents in this email yet. Add one below." : email.repEdit.piece ? "Mandatory documents always go. They can leave out the Optional ones." : "Every document goes with the email."}
        onToggle={() => setEmail({ repEdit: { ...email.repEdit, piece: !email.repEdit.piece } })}
      />
      <Under>
        {p.attachedPieces.map((pc) => {
          const mandatory = p.pieceMandatory(pc.id);
          const set = (next: boolean) => setEmail({ pieceRules: { ...email.pieceRules, [pc.id]: next } });
          return (
            <div key={pc.id} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <Text size="body" weight="semibold" className="truncate">{pc.title}</Text>
                {pc.upload && <Tag tone="warn">New · goes to MLR</Tag>}
              </span>
              <span className="flex shrink-0 items-center gap-1">
                {choosesDocuments && (
                  <Segmented role="group" aria-label={pc.title}>
                    <SegmentedButton active={mandatory} onClick={() => set(true)}>Mandatory</SegmentedButton>
                    <SegmentedButton active={!mandatory} onClick={() => set(false)}>Optional</SegmentedButton>
                  </Segmented>
                )}
                {pc.upload && <RemoveUpload id={pc.id} title={pc.title} />}
              </span>
            </div>
          );
        })}
        <div className="flex flex-wrap items-center gap-2">
          {onAddMaterials && (
            <Button size="sm" variant="secondary" onClick={onAddMaterials} className="gap-1.5 font-bold">
              <Library className="size-3.5" />
              Add from Approved Materials
            </Button>
          )}
          <UploadDocumentButton />
        </div>
        {p.attachedPieces.length > 0 && (
          <Text size="label" tone="muted" className="block">
            {[platforms.veeva && "In Veeva, documents go as links.", platforms.salesforce && "In Salesforce, documents go as attachments, and videos and ads as links."].filter(Boolean).join(" ")}
          </Text>
        )}
      </Under>
      {platforms.html && (
        <Text size="label" tone="muted" className="block">The HTML Package has none of these choices: it goes out exactly as approved.</Text>
      )}
      <Text size="label" tone="muted" className="block">{Who} never upload files, add their own links or type their own subject line.</Text>
    </div>
  );
}
