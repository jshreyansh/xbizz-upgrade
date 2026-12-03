"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { PricingModal } from "@/features/billing/pricing-modal";
import type { PlanId } from "@/features/billing/pricing";
import { usePlanId, useSettingsStore } from "@/features/settings/settings-store";

/**
 * Every plan can cast SwishX's example characters and narrate with its
 * voices. Adding your own (building or uploading a character, cloning a
 * voice) starts on Starter.
 *
 * Deliberately overrides the pricing sheet (pricing.ts), which still ticks
 * these for Free. Decided with the user 2026-12-03.
 */
export function canAddOwnCharactersAndVoices(plan: PlanId): boolean {
  return plan !== "free";
}

export function useCanAddOwnCharactersAndVoices(): boolean {
  return canAddOwnCharactersAndVoices(usePlanId());
}

export const ADD_OWN_UPGRADE_NOTE = "Adding your own characters and voices starts on Starter.";

/**
 * What a Free account sees in place of "build a character" or "clone a
 * voice": a short reason and the same pricing pop-up Settings → Billing
 * opens. Choosing a paid plan carries straight on into what they asked for.
 * Mount it per opening.
 */
export function AddOwnUpgradePrompt({
  title,
  onClose,
  onUpgraded,
}: {
  /** "Upgrade to Build a Character", "Upgrade to Clone a Voice". */
  title: string;
  onClose: () => void;
  /** After a paid plan is chosen: open the thing they were trying to add. */
  onUpgraded?: () => void;
}) {
  const choosePlan = useSettingsStore((s) => s.choosePlan);
  const [upgrading, setUpgrading] = useState(false);

  return (
    <>
      <Modal
        open={!upgrading}
        onClose={onClose}
        size="sm"
        title={title}
        description={ADD_OWN_UPGRADE_NOTE}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>Not Now</Button>
            <Button size="sm" onClick={() => setUpgrading(true)}>Upgrade Plan</Button>
          </div>
        }
      >
        <Text size="body" tone="subtle">
          On Free you can use every character and voice already in the library in your projects.
        </Text>
      </Modal>
      <PricingModal
        open={upgrading}
        recommended="starter"
        onChoose={(id, billing) => {
          choosePlan(id, billing);
          onClose();
          if (canAddOwnCharactersAndVoices(id)) onUpgraded?.();
        }}
        onContact={onClose}
        onClose={onClose}
      />
    </>
  );
}
