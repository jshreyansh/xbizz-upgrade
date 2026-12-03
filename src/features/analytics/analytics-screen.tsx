"use client";

import { PageHeading } from "@/components/patterns/page-heading";
import { TrendingUp, TrendingDown, Minus, BarChart3 } from "lucide-react";
import { EmptyState } from "@/components/patterns/empty-state";
import { useSettingsStore } from "@/features/settings/settings-store";
import { isSeededWorkspace } from "@/features/settings/demo-seed";

interface StatCard {
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down" | "flat";
}

const STATS: StatCard[] = [
  { label: "Assets Shipped", value: "128", delta: "+18% vs last month", trend: "up" },
  { label: "Avg. Time to MLR Approval", value: "2.4 days", delta: "-0.6 days", trend: "up" },
  { label: "Claims Verified", value: "94%", delta: "+3 pts", trend: "up" },
  { label: "Active Brand Dossiers", value: "6", delta: "No change", trend: "flat" },
];

interface StudioRow {
  studio: string;
  color: string;
  assets: number;
  share: number;
}

const STUDIO_BREAKDOWN: StudioRow[] = [
  { studio: "Video", color: "#3d6bff", assets: 54, share: 42 },
  { studio: "Creatives", color: "#9b5bff", assets: 41, share: 32 },
  { studio: "Web", color: "#16b878", assets: 33, share: 26 },
];

interface TopAsset {
  title: string;
  studio: string;
  metric: string;
  status: "Approved" | "In MLR" | "Draft";
}

const TOP_ASSETS: TopAsset[] = [
  { title: "Velmora, MoA explainer", studio: "Video", metric: "1.2k views", status: "Approved" },
  { title: "Onkavia detail aid", studio: "Creatives", metric: "860 views", status: "Approved" },
  { title: "Nirvexa launch microsite", studio: "Web", metric: "540 visits", status: "In MLR" },
  { title: "Dr. Rao, dosing update", studio: "Video", metric: "410 views", status: "Draft" },
];

const STATUS_STYLE: Record<TopAsset["status"], { bg: string; color: string }> = {
  Approved: { bg: "var(--ok-bg)", color: "var(--ok)" },
  "In MLR": { bg: "var(--tint)", color: "var(--brand-deep)" },
  Draft: { bg: "var(--surface-subtle)", color: "var(--ink-3)" },
};

function TrendIcon({ trend }: { trend: StatCard["trend"] }) {
  if (trend === "up") return <TrendingUp size={13} color="var(--ok)" />;
  if (trend === "down") return <TrendingDown size={13} color="#dc2626" />;
  return <Minus size={13} color="var(--ink-4)" />;
}

export function AnalyticsScreen() {
  /* The figures below are the seeded demo's; a new workspace has none yet. */
  const seeded = isSeededWorkspace(useSettingsStore((s) => s.workspaceId));
  if (!seeded) {
    return (
      <div className="page-enter space-y-6 max-w-[1140px] pb-12">
        <PageHeading title="Analytics" description="How your content studios and dossiers are performing, at a glance." />
        <EmptyState
          size="md"
          icon={<BarChart3 className="size-5" />}
          title="Nothing to report yet"
          hint="Once your team makes and publishes content, how it performs shows here."
        />
      </div>
    );
  }
  return (
    <div className="page-enter space-y-6 max-w-[1140px] pb-12">
      {/* Header */}
      <PageHeading title="Analytics" description="How your content studios and dossiers are performing, at a glance." />

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
        {STATS.map((stat) => (
          <div
            key={stat.label}
            style={{ background: "#fff", border: "1px solid var(--hair)", borderRadius: "var(--r-l)", padding: "18px 18px 16px", boxShadow: "var(--sh-1)" }}
          >
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".03em" }}>{stat.label}</span>
            <b style={{ display: "block", fontSize: 26, fontWeight: 800, color: "var(--ink)", letterSpacing: "-.6px", margin: "8px 0 6px" }}>{stat.value}</b>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 650, color: stat.trend === "up" ? "var(--ok)" : stat.trend === "down" ? "#dc2626" : "var(--ink-4)" }}>
              <TrendIcon trend={stat.trend} />
              {stat.delta}
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 16, alignItems: "start" }}>
        {/* Studio breakdown */}
        <div style={{ background: "#fff", border: "1px solid var(--hair)", borderRadius: "var(--r-xl)", padding: "22px 22px 20px", boxShadow: "var(--sh-1)" }}>
          <h3 style={{ fontSize: 15, fontWeight: 800, letterSpacing: "-.3px", color: "var(--ink)", margin: "0 0 4px" }}>Output by Studio</h3>
          <p style={{ fontSize: 12.5, color: "var(--ink-3)", margin: "0 0 18px" }}>Share of assets shipped this month.</p>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {STUDIO_BREAKDOWN.map((row) => (
              <div key={row.studio}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-2)" }}>{row.studio}</span>
                  <span style={{ fontSize: 12, color: "var(--ink-4)" }}>{row.assets} assets · {row.share}%</span>
                </div>
                <div style={{ height: 8, borderRadius: 99, background: "var(--surface-subtle)", overflow: "hidden" }}>
                  <span style={{ display: "block", height: "100%", width: `${row.share}%`, background: row.color, borderRadius: 99 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top assets */}
        <div style={{ background: "#fff", border: "1px solid var(--hair)", borderRadius: "var(--r-xl)", padding: "22px 22px 20px", boxShadow: "var(--sh-1)" }}>
          <h3 style={{ fontSize: 15, fontWeight: 800, letterSpacing: "-.3px", color: "var(--ink)", margin: "0 0 4px" }}>Top Performing Assets</h3>
          <p style={{ fontSize: 12.5, color: "var(--ink-3)", margin: "0 0 16px" }}>Most viewed this month.</p>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {TOP_ASSETS.map((asset) => {
              const style = STATUS_STYLE[asset.status];
              return (
                <div
                  key={asset.title}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 4px", borderBottom: "1px solid var(--hair)" }}
                >
                  <div style={{ minWidth: 0 }}>
                    <b style={{ display: "block", fontSize: 13, fontWeight: 700, color: "var(--ink-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{asset.title}</b>
                    <span style={{ fontSize: 11.5, color: "var(--ink-4)" }}>{asset.studio} · {asset.metric}</span>
                  </div>
                  <span style={{ flexShrink: 0, fontSize: 9.5, fontWeight: 800, letterSpacing: ".03em", textTransform: "uppercase", color: style.color, background: style.bg, padding: "2px 8px", borderRadius: 99 }}>
                    {asset.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
