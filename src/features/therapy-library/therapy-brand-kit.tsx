"use client";

import { useState } from "react";
import { SectionHeading } from "@/components/patterns/section-heading";
import { BrandKitEditor } from "@/features/settings/brand-kit-editor";
import { SaveBar } from "@/features/settings/settings-parts";
import { useSettingsStore } from "@/features/settings/settings-store";
import type { BrandKit } from "@/features/settings/settings-types";
import {
  PRODUCT_COLOR_ROLES, PRODUCT_SLOTS, PRODUCT_SLOT_COPY, PRODUCT_TYPEFACES,
} from "@/features/product-library/product-brand-kit";
import { areaMark } from "@/features/therapy-library/therapy-area-mark";
import { useTherapyLibraryStore, type TherapyDossier } from "@/features/therapy-library/therapy-library-store";

/** A disease's kit starts from the workspace's first two typefaces and its own colours, with no logo yet. */
function seedKit(areaId: string, workspace: BrandKit): BrandKit {
  const hexes = areaMark(areaId).wash.match(/#[0-9a-f]{6}/gi) ?? [];
  return {
    logos: {},
    typefaces: workspace.typefaces.slice(0, PRODUCT_TYPEFACES).map((t) => ({ ...t })),
    colors: { ...workspace.colors, primary: hexes[1] ?? workspace.colors.primary, accent: hexes[0] ?? workspace.colors.accent },
  };
}

/** One kit, editable, saved into the library. */
function KitEditor({ kitKey, start, name, readOnly }: { kitKey: string; start: BrandKit; name: string; readOnly: boolean }) {
  const saved = useTherapyLibraryStore((s) => s.kits[kitKey]) ?? start;
  const setKit = useTherapyLibraryStore((s) => s.setKit);
  const [kit, setDraft] = useState<BrandKit>(saved);
  return (
    <>
      <BrandKitEditor
        kit={kit}
        onChange={setDraft}
        slots={PRODUCT_SLOTS}
        slotCopy={PRODUCT_SLOT_COPY}
        maxTypefaces={PRODUCT_TYPEFACES}
        colorRoles={PRODUCT_COLOR_ROLES}
        readOnly={readOnly}
        copy={{
          logos: `The ${name} campaign logo, and two optional versions of it.`,
          typography: "Two roles. First is primary, second secondary.",
          palette: `Two colours, named for where each lands in ${name} assets.`,
        }}
      />
      {!readOnly && <SaveBar dirty={kit !== saved} onSave={() => setKit(kitKey, kit)} onDiscard={() => setDraft(saved)} />}
    </>
  );
}

/**
 * A disease's brand kit, edited on its page. It starts from the colours of
 * its therapy area and the workspace's typefaces, with no logo yet; a kit
 * saved earlier for the whole area is where it starts instead.
 */
export function DiseaseBrandKit({ areaId, dossier, readOnly }: { areaId: string; dossier: TherapyDossier; readOnly: boolean }) {
  const workspaceKit = useSettingsStore((s) => s.brandKit);
  const kits = useTherapyLibraryStore((s) => s.kits);
  const start = kits[dossier.id] ?? kits[areaId] ?? seedKit(areaId, workspaceKit);
  return (
    <div className="space-y-4">
      <SectionHeading
        title="Brand Kit"
        description={
          <>
            The look of {dossier.disease} awareness content. Anything empty uses the workspace kit.
            {readOnly && " View only: changing it comes with Brand Kit: Manage."}
          </>
        }
      />
      <KitEditor key={dossier.id} kitKey={dossier.id} start={start} name={dossier.disease} readOnly={readOnly} />
    </div>
  );
}
