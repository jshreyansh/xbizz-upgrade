"use client";

import { create } from "zustand";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Text } from "@/components/ui/text";
import { EmailPlatformPicker } from "@/features/settings/email-platform-picker";
import { useCan } from "@/features/settings/view-as";

/* Open or not lives here, not in the notice: choosing the first platform takes
   the notice away, and the dialog has to outlast it so several can be picked. */
const useDialog = create<{ open: boolean }>(() => ({ open: false }));
export const openEmailPlatforms = () => useDialog.setState({ open: true });
const closeEmailPlatforms = () => useDialog.setState({ open: false });

/**
 * Shown where an email needs a sending platform and Settings has none yet.
 * The setting opens over the email, so nothing in the project is lost.
 * Someone who can't change integrations is told who can.
 */
export function EmailPlatformNotice({ why }: { why: string }) {
  const canManage = useCan().can("integrationsManage");
  return (
    <div className="rounded-control border border-warn-line bg-warn-bg p-3.5">
      <Text size="body" weight="bold" className="block text-warn">Choose where your emails are sent from</Text>
      <Text size="label" tone="muted" className="mt-0.5 block">
        {why} {canManage ? "It's set once in Settings, for every email." : "Ask a workspace admin to set it in Settings → Integrations."}
      </Text>
      {canManage && (
        <Button size="sm" onClick={openEmailPlatforms} className="mt-3 gap-1.5 font-bold">
          <Settings2 className="size-3.5" />
          Choose Sending Platform
        </Button>
      )}
    </div>
  );
}

/** The Settings → Integrations choice, opened over an email. Each email screen renders it once. */
export function EmailPlatformDialog() {
  const open = useDialog((s) => s.open);
  return (
    <Modal
      open={open}
      onClose={closeEmailPlatforms}
      size="md"
      title="Email Sending Platforms"
      description="Saved in Settings → Integrations and used for every email. Pick one or more."
      footer={
        <div className="flex justify-end">
          <Button onClick={closeEmailPlatforms} className="px-5 font-bold">Done</Button>
        </div>
      }
    >
      <EmailPlatformPicker canManage />
    </Modal>
  );
}
