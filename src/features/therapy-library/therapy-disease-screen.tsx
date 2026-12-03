"use client";

import { useMemo, useRef, useState } from "react";
import { Download, Eye, FileSearch, FileText, Image as ImageIcon, ListChecks, Lock, Palette, Paperclip, Sparkles, Upload } from "lucide-react";
import { useCan } from "@/features/settings/view-as";
import { useCanAddToCatalogue } from "@/features/product-library/catalogue-adding";
import { Button } from "@/components/ui/button";
import { DetailHeader, type DetailTab } from "@/components/patterns/detail-header";
import { BackLink } from "@/components/patterns/back-link";
import { EmptyState } from "@/components/patterns/empty-state";
import { SectionHeading } from "@/components/patterns/section-heading";
import { Stat } from "@/components/patterns/stat";
import { PickSearch } from "@/components/patterns/pick-list";
import { AttachmentPreviewModal } from "@/features/workspace/chat-attachments";
import { PERSONA } from "@/features/workspace/mock-personas";
import { diseaseArea } from "@/features/workspace/ad-options";
import { useTherapyLibraryStore, type TherapyImage } from "@/features/therapy-library/therapy-library-store";
import { TherapyAreaMark } from "@/features/therapy-library/therapy-area-mark";
import { TherapyDossierBody, originWords, useNewVersion } from "@/features/therapy-library/therapy-dossier-reader";
import { TherapyImages } from "@/features/therapy-library/therapy-images";
import { DiseaseBrandKit } from "@/features/therapy-library/therapy-brand-kit";
import { diseaseAttachments, diseaseClaims, type DiseaseAttachment } from "@/features/therapy-library/disease-extras";

type Tab = "dossier" | "claims" | "documents" | "images" | "brand-kit";
const TAB_IDS: Tab[] = ["dossier", "claims", "documents", "images", "brand-kit"];
const EMPTY: TherapyImage[] = [];

const FILE_TONE: Record<string, string> = {
  PDF: "bg-danger-bg text-danger",
  PPTX: "bg-warn-bg text-warn",
  XLSX: "bg-ok-bg text-ok",
};

/**
 * One disease in the Disease Library, laid out like a product: its dossier,
 * the claims it cites, the files it was grounded in, its images and its
 * brand kit. The therapy area is a label on it, not a level above it.
 */
export function TherapyDiseaseScreen({ areaId, dossierId, initialTab }: { areaId: string; dossierId: string; initialTab?: string }) {
  const canAddToCatalogue = useCanAddToCatalogue();
  const { can } = useCan();
  const canManage = can("products");
  const area = diseaseArea(areaId);
  const dossier = useTherapyLibraryStore((s) => s.dossiers.find((d) => d.id === dossierId));
  const areaImages = useTherapyLibraryStore((s) => s.images[areaId]) ?? EMPTY;
  const [tab, setTab] = useState<Tab>(TAB_IDS.includes(initialTab as Tab) ? (initialTab as Tab) : "dossier");
  const { remake, upload, input } = useNewVersion(dossierId);

  const claims = useMemo(() => (dossier ? diseaseClaims(dossier) : []), [dossier]);
  const [claimQuery, setClaimQuery] = useState("");
  const [docs, setDocs] = useState<DiseaseAttachment[]>(() => (dossier ? diseaseAttachments(dossier) : []));
  const [previewDoc, setPreviewDoc] = useState<DiseaseAttachment | null>(null);
  const docInput = useRef<HTMLInputElement>(null);

  if (!dossier) {
    return (
      <div className="page-enter flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-title font-bold text-ink">Disease not found</p>
        <BackLink href="/therapy-library">Back to Disease Library</BackLink>
      </div>
    );
  }

  const making = dossier.status === "making";
  const imageCount = areaImages.filter((i) => !i.dossierId || i.dossierId === dossier.id).length;
  const q = claimQuery.trim().toLowerCase();
  const shownClaims = claims.filter((c) => !q || `${c.code} ${c.text} ${c.source} ${c.section}`.toLowerCase().includes(q));
  const TABS: DetailTab<Tab>[] = [
    { key: "dossier", label: "Dossier", icon: FileText },
    { key: "claims", label: "Claims", icon: ListChecks, count: claims.length },
    { key: "documents", label: "Attachments", icon: Paperclip, count: docs.length },
    { key: "images", label: "Images", icon: ImageIcon, count: imageCount },
    ...(can("brand") ? [{ key: "brand-kit" as const, label: "Brand Kit", icon: Palette }] : []),
  ];

  return (
    <div className="page-enter max-w-[980px] space-y-6">
      <BackLink href="/therapy-library">Disease Library</BackLink>

      <DetailHeader tabs={TABS} active={tab} onSelect={setTab}>
        <div className="flex flex-wrap items-center gap-4">
          <TherapyAreaMark areaId={areaId} className="size-12 rounded-control" iconClassName="size-6" />
          <div className="min-w-0 flex-1">
            <h1 className="text-title font-extrabold tracking-tight text-ink">{dossier.disease}</h1>
            <span className="text-body text-ink-3">
              {[area?.name, making ? "Being prepared…" : `v${dossier.version} · ${originWords(dossier)} · Updated ${dossier.updated}`].filter(Boolean).join(" · ")}
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Stat value={`v${dossier.version}`} label="Version" />
            <Stat value={claims.length} label="Claims" />
            <Stat value={dossier.sources} label="Sources" />
          </div>
        </div>
      </DetailHeader>

      {tab === "dossier" && (
        <div className="space-y-4">
          <SectionHeading
            title="Dossier"
            description={
              <span className="flex items-center gap-1.5">
                <Lock className="size-3.5 shrink-0" />
                {canAddToCatalogue ? "Read-only. A new version keeps this one in the history." : "Read-only, ready to ground unbranded content."}
              </span>
            }
            actions={canAddToCatalogue && canManage && (
              <>
                {input}
                <Button variant="secondary" size="sm" disabled={making} onClick={upload}><Upload className="size-4" />Upload New Version</Button>
                <Button variant="soft" size="sm" disabled={making} onClick={remake}><Sparkles className="size-4" />Make Again with SwishX</Button>
              </>
            )}
          />
          <TherapyDossierBody dossier={dossier} />
        </div>
      )}

      {tab === "claims" && (
        <div className="space-y-4">
          <SectionHeading title="Claims" description={`Statements the ${dossier.disease} dossier cites, each with where it can be checked. No product is named.`} />
          {claims.length === 0 ? (
            <EmptyState tone="card" icon={<ListChecks className="size-5" />} title="No claims yet" hint="Claims appear here once the dossier is ready." />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="min-w-[240px] max-w-[420px] flex-1">
                  <PickSearch value={claimQuery} onChange={setClaimQuery} placeholder="Search claims, IDs or sources…" />
                </div>
                <span className="ml-auto text-label tabular-nums text-ink-4">
                  {shownClaims.length === claims.length ? `${claims.length} claims` : `${shownClaims.length} of ${claims.length} claims`}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {shownClaims.map((c) => (
                  <div key={c.id} className="flex flex-col gap-1.5 rounded-panel border border-hair bg-card p-3.5 shadow-hair">
                    <div className="flex items-center gap-2">
                      <span className="text-body-lg font-bold tabular-nums tracking-wide text-ink-3">{c.code}</span>
                      <span className="ml-auto rounded-chip bg-ok-bg px-2 py-0.5 text-micro font-extrabold uppercase tracking-wide text-ok">Approved</span>
                    </div>
                    <p className="text-body-lg leading-relaxed text-ink">{c.text}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-ink-3">
                      <span className="inline-flex items-center gap-1 rounded-chip bg-tint-2 px-2 py-0.5 font-bold text-brand-deep">
                        <FileSearch size={11} />
                        {c.source}
                      </span>
                      <span>{c.section}</span>
                    </div>
                  </div>
                ))}
                {shownClaims.length === 0 && <p className="py-10 text-center text-body text-ink-4">Nothing matches &ldquo;{claimQuery}&rdquo;.</p>}
              </div>
            </>
          )}
        </div>
      )}

      {tab === "documents" && (
        <div className="space-y-4">
          <SectionHeading
            title="Attachments"
            description="Guidelines, data and research the dossier was grounded in"
            actions={canManage && <Button size="sm" variant="secondary" onClick={() => docInput.current?.click()}><Upload className="size-4" />Add Attachment</Button>}
          />
          <input
            ref={docInput}
            type="file"
            accept=".pdf,.ppt,.pptx,.xls,.xlsx"
            multiple
            hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
              const added: DiseaseAttachment[] = files.map((f, i) => {
                const ext = f.name.split(".").pop()?.toUpperCase() ?? "PDF";
                return {
                  id: `${dossier.id}-up-${Date.now()}-${i}`,
                  name: f.name,
                  comment: "",
                  fileType: ext.startsWith("PPT") ? "PPTX" : ext.startsWith("XLS") ? "XLSX" : "PDF",
                  size: f.size >= 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`,
                  addedOn: today,
                  addedBy: PERSONA.name,
                };
              });
              if (added.length) setDocs((d) => [...added, ...d]);
              e.target.value = "";
            }}
          />
          {docs.length === 0 ? (
            <EmptyState tone="card" icon={<Paperclip className="size-5" />} title="No attachments yet" />
          ) : (
            <div className="flex flex-col gap-2">
              {docs.map((doc) => (
                <div key={doc.id} className="flex flex-wrap items-center gap-3.5 rounded-panel border border-hair bg-card p-3.5 shadow-hair">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-control text-caption font-extrabold ${FILE_TONE[doc.fileType] ?? "bg-subtle text-ink-3"}`}>
                    {doc.fileType}
                  </span>
                  <div className="min-w-0 flex-1">
                    <b className="block truncate text-body-lg font-bold text-ink">{doc.name}</b>
                    {doc.comment && <p className="line-clamp-2 text-caption leading-snug text-ink-3">{doc.comment}</p>}
                    <span className="mt-0.5 block text-caption text-ink-4">{doc.size} · Added {doc.addedOn} · {doc.addedBy}</span>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setPreviewDoc(doc)}><Eye className="size-3.5" />View</Button>
                  <Button size="sm" variant="ghost"><Download className="size-3.5" />Download</Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "images" && <TherapyImages areaId={areaId} dossier={dossier} canManage={canManage} />}

      {tab === "brand-kit" && can("brand") && (
        <DiseaseBrandKit areaId={areaId} dossier={dossier} readOnly={!can("brandManage")} />
      )}

      {previewDoc && (
        <AttachmentPreviewModal file={{ id: previewDoc.id, name: previewDoc.name, kind: "doc" }} onClose={() => setPreviewDoc(null)} />
      )}
    </div>
  );
}
