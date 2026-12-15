"use client";

import { Chip } from "@/components/ui/chip";
import { ChannelLogo } from "@/components/ui/channel-logo";
import { Stack } from "@/components/ui/stack";
import { Text } from "@/components/ui/text";
import { EMAIL_PLATFORMS } from "@/features/workspace/email-options";
import { useAvailableEmailPlatforms, useEmailPlatforms, useSettingsStore } from "@/features/settings/settings-store";
import { Toggle } from "@/features/settings/settings-parts";

/**
 * Where approved emails are sent from, one or several. The one setting, shown
 * in Settings → Integrations and over an email that needs it: changing it in
 * either place changes it for every email.
 */
export function EmailPlatformPicker({ canManage }: { canManage: boolean }) {
  const available = useAvailableEmailPlatforms();
  const active = useEmailPlatforms();
  const toggle = useSettingsStore((s) => s.toggleEmailPlatform);
  return (
    <Stack gap={2}>
      {EMAIL_PLATFORMS.filter((p) => available.includes(p.id)).map((p) => {
        const on = active.includes(p.id);
        return (
          <div key={p.id} className="flex items-center justify-between gap-4 rounded-control border border-hair bg-canvas px-3.5 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <ChannelLogo id={p.id} />
              <div className="min-w-0">
                <Text size="body-lg" weight="bold" className="block">{p.name}</Text>
                <Text size="label" tone="muted" className="block">{p.how}</Text>
              </div>
            </div>
            {canManage ? (
              <Toggle checked={on} label={`Send emails from ${p.name}`} onChange={() => toggle(p.id)} />
            ) : (
              <Chip tone={on ? "ok" : "default"} size="sm">{on ? "In use" : "Not used"}</Chip>
            )}
          </div>
        );
      })}
    </Stack>
  );
}
