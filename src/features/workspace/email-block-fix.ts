"use client";

import { useState } from "react";
import { useEmailStore } from "@/features/workspace/email-store";
import { approvalEnded, replacementClaims, type EmailBlock } from "@/features/workspace/email-options";
import type { EmailProject } from "@/features/workspace/email-project";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";

const RENEW = "I have a renewed approval";
const LEAVE_OUT = "Leave it out";
const DATE = /\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})\b/i;

/** The date in a message, as the app writes dates: "14 Nov 2028". */
const dateIn = (text: string) => {
  const m = text.match(DATE);
  return m ? `${Number(m[1])} ${m[2][0].toUpperCase()}${m[2].slice(1, 3).toLowerCase()} ${m[3]}` : null;
};
/** Two years after the approval that ended. The prototype can't read the file, so this stands in for the date in it. */
const sampleRenewal = (expires: string) => expires.replace(/\d{4}$/, (y) => String(Math.max(Number(y), new Date().getFullYear()) + 2));

/**
 * Fixing a block whose approval has ended, as a conversation: the card sends
 * it to chat, SwishX says what's wrong, and the marketer attaches a renewed
 * approval or takes another approved claim. The plan and the editor share it.
 */
export function useBlockFix(p: EmailProject, openChat: () => void) {
  const addChatMessage = useWorkspaceStore((s) => s.addChatMessage);
  const setEmail = useEmailStore((s) => s.set);
  const [blockId, setBlockId] = useState<string | null>(null);
  const found = p.blocks.find((b) => b.id === blockId);
  const block = found && approvalEnded(found.expires) ? found : undefined;
  const claims = replacementClaims(p.brandName).filter((c) => !p.blocks.some((b) => b.claimId === c.claimId));

  const start = (b: EmailBlock) => {
    openChat();
    setBlockId(b.id);
    addChatMessage({ role: "user", text: `Fix the ${b.title} block. Its approval ended on ${b.expires}.` });
    setTimeout(
      () =>
        addChatMessage({
          role: "swishx",
          text: `The **${b.title}** block rests on claim **${b.claimId}** (${b.source}). Its approval ended on **${b.expires}**, so I've kept it out of the email. Do you have a renewed approval? Attach it here with **+**. Or I can use another approved claim in its place.`,
        }),
      450
    );
  };

  /** SwishX's answer when the message is about the block being fixed, or null when it isn't. */
  const reply = (text: string, files: Array<{ name: string }>): string | null => {
    if (!block) return null;
    const lower = text.toLowerCase();
    const apply = (fix: Partial<EmailBlock>) => {
      const { blockFixes, offBlocks } = useEmailStore.getState();
      setEmail({ blockFixes: { ...blockFixes, [block.id]: fix }, offBlocks: offBlocks.filter((id) => id !== block.id) });
      setBlockId(null);
    };
    if (files.length > 0) {
      const until = dateIn(text) ?? sampleRenewal(block.expires!);
      if (approvalEnded(until)) return `**${until}** has already passed, so the block still can't be used. Attach an approval that is still current.`;
      apply({ expires: until, renewedBy: files[0].name });
      return `Thanks. I've added **${files[0].name}** to claim **${block.claimId}**, approved until **${until}**. **${block.title}** is back in the email. Check that the date matches your file.`;
    }
    const claim = claims.find((c) => lower.includes(c.title.toLowerCase())) ?? (/replace|another claim|other claim|swap/.test(lower) ? claims[0] : undefined);
    if (claim) {
      apply({ ...claim, stat: undefined, expires: undefined, link: undefined });
      return `Done. **${claim.title}** (claim **${claim.claimId}**, ${claim.source}) now takes the place of **${block.title}**, and it's in the email.`;
    }
    if (/leave it out|skip|without it/.test(lower)) {
      setBlockId(null);
      return `**${block.title}** stays out of the email. You can fix it later from its card.`;
    }
    if (/renew|approv/.test(lower) || dateIn(text)) return `Attach the renewed approval with **+** below and send it. I'll update **${block.title}** with its new end date.`;
    return null;
  };

  return { start, reply, chips: block ? [RENEW, ...claims.map((c) => `Replace it with ${c.title}`), LEAVE_OUT] : null };
}
