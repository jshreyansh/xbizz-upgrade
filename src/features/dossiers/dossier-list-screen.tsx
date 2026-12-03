"use client";

import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/patterns/page-heading";
import { useCan } from "@/features/settings/view-as";
import { useCanAddToCatalogue } from "@/features/product-library/catalogue-adding";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import type { BrandDossier } from "@/features/dossiers/dossier-types";
import { useDossierDraftStore } from "@/features/dossiers/dossier-draft-store";

interface DossierListScreenProps {
  dossiers: BrandDossier[];
  onSelectDossier: (dossier: BrandDossier) => void;
}

export function DossierListScreen({
  dossiers,
  onSelectDossier,
}: DossierListScreenProps) {
  const canAddToCatalogue = useCanAddToCatalogue();
  const router = useRouter();
  const resetDraft = useDossierDraftStore((s) => s.reset);

  /* Dossiers are product source material, kept by whoever manages the Product & Claims Library. */
  const canManageProducts = useCan().can("products");
  const canCreateDossier = canAddToCatalogue && canManageProducts;

  function startNewDossier() {
    resetDraft();
    router.push("/dossiers/new");
  }

  return (
    <div className="page-enter space-y-6">
      {/* Header */}
      <PageHeading
        eyebrow="Master Knowledge Base"
        title="Brand Dossiers"
        description="The single source of truth for your brand, grounded in approved prescribing info, clinical trial readouts, and HEOR models."
        actions={canCreateDossier && (
        <Button onClick={startNewDossier}>Create Brand Dossier</Button>
        )}
      />

      {/* Grid of Dossiers */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 18 }}>
        {dossiers.map((dossier) => (
          <div
            key={dossier.id}
            onClick={() => onSelectDossier(dossier)}
            style={{
              background: "#fff",
              borderRadius: "var(--r-xl)",
              border: "1px solid var(--hair)",
              padding: "24px 22px",
              boxShadow: "var(--sh-1)",
              cursor: "pointer",
              transition: "transform .2s var(--e), box-shadow .2s var(--e)",
              position: "relative",
              overflow: "hidden",
            }}
            className="hover:scale-[1.01] hover:shadow-lg"
          >
            {/* Top Bar */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <b style={{ fontSize: 20, letterSpacing: "-.5px", fontWeight: 800, color: "var(--ink)" }}>{dossier.brandName}</b>
                  {dossier.isSample && (
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        padding: "2px 8px",
                        borderRadius: 99,
                        background: "#fef3c7",
                        color: "#b45309",
                        border: "1px solid #fde68a",
                      }}
                    >
                      Sample
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: 99,
                      background: "var(--ok-bg)",
                      color: "var(--ok)",
                      border: "1px solid var(--ok-line)",
                    }}
                  >
                    {dossier.regulatoryAnchor} Anchor
                  </span>
                </div>
                <span style={{ fontSize: 13, color: "var(--ink-4)", fontStyle: "italic", display: "block", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {dossier.genericName}
                </span>
              </div>
            </div>

            {/* Indication */}
            <p style={{ fontSize: 13, color: "var(--ink-3)", lineHeight: 1.5, minHeight: 40, margin: "0 0 16px" }}>
              {dossier.indication}
            </p>

            {/* Stats row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 8,
                padding: "12px 10px",
                background:
                  dossier.healthStatus === "critical"
                    ? "#fff5f5"
                    : dossier.healthStatus === "warning"
                    ? "#fefce8"
                    : "var(--tint-2)",
                borderRadius: "var(--r)",
                border:
                  dossier.healthStatus === "critical"
                    ? "1px solid #fed7d7"
                    : dossier.healthStatus === "warning"
                    ? "1px solid #fef08a"
                    : "1px solid var(--tint-line)",
                marginBottom: 16,
                textAlign: "center",
              }}
            >
              <div>
                <b style={{ display: "block", fontSize: 15, fontWeight: 800, color: "var(--brand-deep)" }}>
                  {dossier.sectionsCount}
                </b>
                <span style={{ fontSize: 10, color: "var(--ink-4)", textTransform: "uppercase", fontWeight: 700 }}>Sections</span>
              </div>
              <div>
                <b
                  style={{
                    display: "block",
                    fontSize: 14.5,
                    fontWeight: 800,
                    color:
                      dossier.healthStatus === "critical"
                        ? "#dc2626"
                        : dossier.healthStatus === "warning"
                        ? "#ca8a04"
                        : "var(--ok)",
                  }}
                >
                  {dossier.healthStatus === "critical"
                    ? `${dossier.claimsCited}/${dossier.totalClaimsCount || 66}`
                    : dossier.healthStatus === "warning"
                    ? `${dossier.claimsCited}/${dossier.totalClaimsCount || 84}`
                    : dossier.claimsCited}
                </b>
                <span
                  style={{
                    fontSize: 9.5,
                    color:
                      dossier.healthStatus === "critical"
                        ? "#b91c1c"
                        : dossier.healthStatus === "warning"
                        ? "#a16207"
                        : "var(--ink-4)",
                    textTransform: "uppercase",
                    fontWeight: 800,
                  }}
                >
                  {dossier.healthStatus === "critical"
                    ? "2/66 Verified"
                    : dossier.healthStatus === "warning"
                    ? "50% Pending"
                    : "Claims Cited"}
                </span>
              </div>
              <div>
                <b style={{ display: "block", fontSize: 15, fontWeight: 800, color: "var(--ink-3)" }}>
                  {dossier.sourcesCount}
                </b>
                <span style={{ fontSize: 10, color: "var(--ink-4)", textTransform: "uppercase", fontWeight: 700 }}>Sources</span>
              </div>
            </div>

            {/* Approval status */}
            {(() => {
              const pendingApprovals = dossier.approvals.filter((a) => a.status === "pending" || a.status === "reviewing");
              const pendingCount = pendingApprovals.length;
              return (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: pendingCount > 0 ? "var(--warn)" : "var(--ok)",
                    marginBottom: 12,
                  }}
                >
                  <Clock size={12} />
                  {pendingCount > 0
                    ? `${pendingCount} of ${dossier.approvals.length} approvals pending, ${pendingApprovals.map((a) => a.role).join(", ")}`
                    : "All approvals cleared"}
                </div>
              );
            })()}

            {/* Footer action */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12, color: "var(--ink-4)" }}>
              <span>Updated {dossier.lastUpdated}</span>
              <span style={{ color: "var(--brand)", fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                Inspect Dossier →
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
