"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Home,
  Clapperboard,
  Video,
  FileImage,
  Globe,
  Megaphone,
  FileText,
  Library,
  Package,
  Stethoscope,
  ClipboardCheck,
  ShieldCheck,
  BarChart3,
  Settings,
  Mail,
  Check,
  ChevronRight,
  Plus,
} from "lucide-react";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { PERSONA } from "@/features/workspace/mock-personas";
import { listAccounts, listWorkspaces, otherAccountsFor } from "@/features/settings/settings-store";
import { CreateWorkspaceModal } from "@/features/settings/workspace-modals";
import { LogoMark } from "@/components/ui/logo-mark";
import { usePageSettled } from "@/lib/use-load-gates";
import { canDecide, useWorkspaceReviewItems } from "@/features/review/review-store";
import { useIsTeamPlan, useSettingsStore } from "@/features/settings/settings-store";
import { LIBRARY_ACCESS, useCan } from "@/features/settings/view-as";
import type { PermissionId } from "@/features/settings/settings-types";

/** Premium collapse/expand control — a small dark chip so it reads as a
 *  deliberate, discoverable control in both states, rather than an
 *  implicit "click the logo" affordance. */
function SidebarToggle({ collapsed, onClick }: { collapsed: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      className="group grid size-8 shrink-0 place-items-center rounded-control border border-hair-2 text-ink-3 transition-all duration-200 hover:scale-105 hover:border-tint-line hover:text-brand-deep active:scale-95"
      style={{
        background: "linear-gradient(155deg,#ffffff,#f6f4f2)",
        boxShadow: "0 2px 6px -2px rgba(10,13,20,.1), inset 0 1px 0 rgba(255,255,255,.9)",
      }}
    >
      {collapsed ? (
        <PanelLeftOpen size={15} strokeWidth={2} className="transition-transform duration-300 group-hover:translate-x-0.5" />
      ) : (
        <PanelLeftClose size={15} strokeWidth={2} className="transition-transform duration-300 group-hover:-translate-x-0.5" />
      )}
    </button>
  );
}

interface CreateTile {
  label: string;
  icon: string;
  targetAsset: string;
  /** Named but not built. No link, and a badge that says why. */
  soon?: boolean;
}

const CREATE_TILES: CreateTile[] = [
  { label: "Video", icon: "video", targetAsset: "video" },
  { label: "Docs", icon: "image", targetAsset: "infographic" },
  { label: "Ads", icon: "megaphone", targetAsset: "ad" },
  { label: "Email", icon: "mail", targetAsset: "email" },
  { label: "Web", icon: "globe", targetAsset: "web", soon: true },
];

interface NavItem {
  label: string;
  shortLabel: string;
  icon: string;
  href: string;
  badge?: number;
  /** Shown only to people holding at least one of these; everyone sees it when absent. */
  requires?: PermissionId[];
  /** Team and Enterprise plans only (see isTeamPlan). */
  teamOnly?: boolean;
  /**
   * Shelves that live under this one.
   *
   * Indented rows rather than tabs inside the page: each shelf is a place you
   * can link to, land on and come back to, and a tab strip inside one route
   * is none of those. They only appear while the section is open, so the rail
   * stays a list of destinations rather than a tree.
   */
  children?: NavChild[];
}

interface NavChild {
  label: string;
  href: string;
  /** Named but not built — no link, and a badge that says why. */
  soon?: boolean;
  /** Shown only to someone holding at least one of these. */
  requires?: PermissionId[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const ASSET_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Content Library",
        shortLabel: "Contents",
        icon: "library",
        href: "/content-library",
        children: [
          { label: "All Content", href: "/content-library" },
          { label: "Characters", href: "/content-library/characters", requires: ["create"] },
          { label: "Voices", href: "/content-library/voices", requires: ["create"] },
        ],
      },
      { label: "Product Library", shortLabel: "Products", icon: "package", href: "/product-library", requires: [...LIBRARY_ACCESS] },
      { label: "Disease Library", shortLabel: "Diseases", icon: "therapy", href: "/therapy-library", requires: [...LIBRARY_ACCESS] },
      { label: "Claims Library", shortLabel: "Claims", icon: "claims", href: "/claims-library", requires: [...LIBRARY_ACCESS] },
    ],
  },
  {
    label: "Review",
    items: [
      { label: "MLR Review", shortLabel: "MLR", icon: "shield", href: "/mlr-review", requires: ["approve", "create"], teamOnly: true },
    ],
  },
  {
    label: "Insights",
    items: [
      { label: "Analytics", shortLabel: "Analytics", icon: "chart", href: "/analytics", requires: ["analytics"] },
    ],
  },
];

/** A refined, single-family icon set (Lucide, 1.75 stroke) replacing the
 *  earlier hand-rolled SVGs — consistent geometry and weight across every
 *  row instead of each glyph being its own one-off shape. */
function NavIcon({ name }: { name: string }): ReactNode {
  const icons: Record<string, ReactNode> = {
    home: <Home size={16} strokeWidth={1.75} />,
    studio: <Clapperboard size={16} strokeWidth={1.75} />,
    studioFilled: <Clapperboard size={16} strokeWidth={1.75} fill="currentColor" fillOpacity={0.18} />,
    video: <Video size={16} strokeWidth={1.75} />,
    image: <FileImage size={16} strokeWidth={1.75} />,
    globe: <Globe size={16} strokeWidth={1.75} />,
    megaphone: <Megaphone size={16} strokeWidth={1.75} />,
    mail: <Mail size={16} strokeWidth={1.75} />,
    dossier: <FileText size={16} strokeWidth={1.75} />,
    library: <Library size={16} strokeWidth={1.75} />,
    package: <Package size={16} strokeWidth={1.75} />,
    claims: <ClipboardCheck size={16} strokeWidth={1.75} />,
    therapy: <Stethoscope size={16} strokeWidth={1.75} />,
    shield: <ShieldCheck size={16} strokeWidth={1.75} />,
    chart: <BarChart3 size={16} strokeWidth={1.75} />,
    settings: <Settings size={16} strokeWidth={1.75} />,
  };
  return <span className="flex shrink-0 items-center justify-center">{icons[name] ?? icons.home}</span>;
}

export function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const collapsed = useWorkspaceStore((s) => s.navCollapsed);
  const setCollapsed = useWorkspaceStore((s) => s.setNavCollapsed);
  const setAuthView = useWorkspaceStore((s) => s.setAuthView);
  const setView = useWorkspaceStore((s) => s.setView);
  const setVideoSubStage = useWorkspaceStore((s) => s.setVideoSubStage);
  const assetType = useWorkspaceStore((s) => s.assetType);
  /* MLR Review counts what is waiting on the person you are viewing as. */
  const reviewItems = useWorkspaceReviewItems();
  const members = useSettingsStore((s) => s.members);
  const currentUserId = useSettingsStore((s) => s.currentUserId);
  const waitingOnMe = reviewItems.filter((i) => canDecide(i, currentUserId, members)).length;
  /* The rail shows only what the person you're viewing as can use. */
  const { can } = useCan();
  const teamPlan = useIsTeamPlan();
  const visibleGroups = ASSET_GROUPS.map((g) => ({
    ...g,
    items: g.items
      .filter((item) => (!item.teamOnly || teamPlan) && (!item.requires || item.requires.some((p) => can(p))))
      .map((item) => ({ ...item, children: item.children?.filter((c) => !c.requires || c.requires.some((p) => can(p))) })),
  })).filter((g) => g.items.length > 0);
  const badgeFor = (item: NavItem) => (item.href === "/mlr-review" ? waitingOnMe || undefined : item.badge);

  /* Every page the rail links to, fetched in the background once this page
     has settled, so a click opens it at once. The items are buttons, not
     links, so nothing was fetched ahead and each first visit waited on the
     network for its route file and script. */
  const pageSettled = usePageSettled();
  useEffect(() => {
    if (!pageSettled) return;
    const hrefs = new Set(["/", "/create"]);
    for (const group of ASSET_GROUPS)
      for (const item of group.items) {
        if (item.href !== "#") hrefs.add(item.href);
        for (const child of item.children ?? []) if (child.href !== "#") hrefs.add(child.href);
      }
    hrefs.forEach((href) => router.prefetch(href));
  }, [pageSettled, router]);

  const [menuOpen, setMenuOpen] = useState(false);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  /* The account pill and switcher follow the person you're viewing as, in the workspace you're in. */
  const settings = useSettingsStore();
  const { me } = useCan();
  const workspaces = listWorkspaces(settings);
  const accounts = listAccounts(settings);
  const switchAccount = settings.switchAccount;
  const { workspaceName, creditBalance, switchWorkspace, joinWorkspaceAsAdmin } = settings;
  const isOrgAdmin = settings.orgAdminIds.includes(currentUserId);
  const initials = (me?.name ?? PERSONA.name).replace(/^Dr\.\s*/, "").split(" ").map((p) => p[0]).slice(0, 2).join("");
  const [createFlyoutOpen, setCreateFlyoutOpen] = useState(false);
  const flyoutTimerRef = useRef<NodeJS.Timeout | null>(null);
  /**
   * The nav row whose children are showing beside the collapsed rail.
   *
   * Studio already did this; Content Library's three shelves simply
   * disappeared when the rail closed, so the only way to reach Characters
   * was to open the rail first. Anchored to the row's own top, because
   * unlike Studio's it is not always in the same place.
   */
  const [childFlyout, setChildFlyout] = useState<{ item: NavItem; top: number } | null>(null);
  const childFlyoutTimerRef = useRef<NodeJS.Timeout | null>(null);

  const sbw = collapsed ? 80 : 252;

  function handleSignOut() {
    setMenuOpen(false);
    setAuthView("signedout");
    router.push("/signin");
  }

  function handleCreateNav(targetAsset: string) {
    setCreateFlyoutOpen(false);
    if (targetAsset === "video") {
      useWorkspaceStore.getState().setAssetType("video");
      useWorkspaceStore.getState().setVideoSubStage("mode-select");
      useWorkspaceStore.getState().setView("create");
      router.push("/create");
    } else if (targetAsset === "infographic") {
      useWorkspaceStore.getState().setAssetType("infographic");
      useWorkspaceStore.getState().setCreationMode("magic-chart");
      useWorkspaceStore.getState().setVideoSubStage("mode-select");
      useWorkspaceStore.getState().setView("create");
      router.push("/create");
    } else if (targetAsset === "ad" || targetAsset === "email") {
      useWorkspaceStore.getState().setAssetType(targetAsset);
      useWorkspaceStore.getState().setVideoSubStage("mode-select");
      useWorkspaceStore.getState().setView("create");
      router.push("/create");
    }
  }

  const isHomeActive = pathname === "/";
  const isCreateActive = pathname.startsWith("/create");

  const handleMouseEnterCreate = () => {
    if (collapsed) {
      if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
      /* One panel beside the rail at a time. */
      if (childFlyoutTimerRef.current) clearTimeout(childFlyoutTimerRef.current);
      setChildFlyout(null);
      setCreateFlyoutOpen(true);
    }
  };

  const handleMouseLeaveCreate = () => {
    if (collapsed) {
      flyoutTimerRef.current = setTimeout(() => {
        setCreateFlyoutOpen(false);
      }, 220);
    }
  };

  const openChildFlyout = (item: NavItem, anchor: HTMLElement | null) => {
    if (!collapsed || !item.children?.length || !anchor) return;
    if (childFlyoutTimerRef.current) clearTimeout(childFlyoutTimerRef.current);
    if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
    setCreateFlyoutOpen(false);
    const rect = anchor.getBoundingClientRect();
    setChildFlyout({ item, top: rect.top });
  };

  const closeChildFlyout = () => {
    if (childFlyoutTimerRef.current) clearTimeout(childFlyoutTimerRef.current);
    childFlyoutTimerRef.current = setTimeout(() => setChildFlyout(null), 220);
  };

  return (
    <div className="relative z-40 flex h-full shrink-0 p-3 select-none">
      {/* ─── Floating Island Glassy Sidebar ─── */}
      <aside
        style={{
          width: sbw,
          transition: "width 0.32s cubic-bezier(0.22, 1, 0.36, 1), border-radius 0.32s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={`relative flex h-full flex-col border border-hair bg-white/95 shadow-float backdrop-blur-xl transition-all overflow-hidden ${
          collapsed ? "rounded-panel" : "rounded-card"
        }`}
      >
        {/* Subtle inner top highlight — the premium "glass edge" cue */}
        <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />
        {/* Top Header: brand mark + a premium toggle chip, present and
            equally discoverable in both collapsed and expanded states. */}
        <div className={`flex items-center pt-4 pb-2.5 px-4 ${collapsed ? "flex-col gap-2.5" : "justify-between"}`}>
          <div className="flex items-center gap-2.5 font-[800] text-title tracking-tight text-ink">
            <LogoMark size={24} className="text-brand" />
            {!collapsed && (
              <span>
                swish<span className="text-brand">X</span><span className="ml-1.5 font-semibold text-current opacity-60">Studio</span>
              </span>
            )}
          </div>

          <SidebarToggle collapsed={collapsed} onClick={() => setCollapsed(!collapsed)} />
        </div>

        {/* ── Scrollable Body with comfortable lateral padding ── */}
        <div className={`flex-1 overflow-y-auto ${collapsed ? "px-2" : "px-3"} py-2 scrollbar-none space-y-3.5`}>
          {/* ── HOME BUTTON ── */}
          <div className="flex justify-center">
            <button
              onClick={() => {
                setView("home");
                router.push("/");
              }}
              title={collapsed ? "Home" : undefined}
              className={`group relative flex items-center rounded-control transition-all duration-200 ${
                collapsed
                  ? "w-[58px] flex-col justify-center py-2 px-1 gap-1"
                  : "w-full h-[42px] gap-3 px-3"
              } ${
                isHomeActive
                  ? "bg-brand text-white shadow-brand-lift"
                  : "text-ink-2 hover:bg-tint hover:text-brand-deep"
              }`}
            >
              <div
                className={`grid size-7 place-items-center rounded-chip transition-all shrink-0 ${
                  isHomeActive
                    ? "text-white"
                    : "text-ink-3 group-hover:text-brand"
                }`}
              >
                <NavIcon name="home" />
              </div>
              <span
                className={`tracking-tight ${
                  collapsed ? "text-caption leading-none" : "text-body-lg"
                } ${isHomeActive ? "font-[750] text-white" : "font-normal group-hover:font-bold text-ink"}`}
              >
                Home
              </span>
            </button>
          </div>

          {/* Making content needs Create; without it the studio isn't offered. */}
          {can("create") && (<>
          {/* ── MAGIC STUDIO SECTION (single-column rows: Video, Creatives, Web) ── */}
          <div
            className="relative"
            onMouseEnter={handleMouseEnterCreate}
            onMouseLeave={handleMouseLeaveCreate}
          >
            {!collapsed ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 px-2 pt-1 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-3">
                  <span>Magic Studio</span>
                </div>

                {/* Single-column rows, soft-tint active state (not solid fill) */}
                {CREATE_TILES.map((tile) => {
                  const isTileActive =
                    isCreateActive &&
                    tile.targetAsset === assetType;
                  return (
                    <button
                      key={tile.label}
                      type="button"
                      disabled={tile.soon}
                      onClick={() => { if (!tile.soon) handleCreateNav(tile.targetAsset); }}
                      className={`group flex w-full h-[40px] items-center gap-3 rounded-control px-3 text-left transition-all duration-150 ${
                        tile.soon
                          ? "cursor-not-allowed text-ink-4"
                          : isTileActive
                            ? "cursor-pointer bg-brand text-white shadow-brand-lift font-bold"
                            : "cursor-pointer text-ink-2 font-normal hover:font-bold hover:bg-tint hover:text-brand-deep"
                      }`}
                    >
                      <span className={`shrink-0 transition-colors ${tile.soon ? "text-ink-4" : isTileActive ? "text-white" : "text-ink-3 group-hover:text-brand"}`}>
                        <NavIcon name={tile.icon} />
                      </span>
                      <span className="truncate text-body-lg tracking-tight">{tile.label}</span>
                      {tile.soon && (
                        <span className="ml-auto shrink-0 rounded-chip bg-tint px-1.5 py-0.5 text-micro font-extrabold uppercase tracking-wide text-brand-deep">
                          Soon
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Collapsed Mode: Studio Icon with Solid Orange Filled Shape in Unselected, Solid Chip in Selected */
              <div className="flex flex-col items-center gap-1">
                <div className="my-1 h-px w-7 bg-gradient-to-r from-transparent via-hair-2 to-transparent" />
                <button
                  onClick={() => handleCreateNav("video")}
                  className={`group relative flex w-[58px] flex-col items-center justify-center rounded-control py-2 px-1 gap-1 transition-all duration-200 cursor-pointer ${
                    isCreateActive
                      ? "bg-brand text-white shadow-brand-lift"
                      : "text-ink-2 hover:bg-tint hover:text-brand-deep"
                  }`}
                  title="Studio"
                >
                  <div
                    className={`grid size-7 place-items-center rounded-chip transition-transform group-hover:scale-105 shrink-0 ${
                      isCreateActive ? "text-white" : "text-brand filter drop-shadow-brand-lift"
                    }`}
                  >
                    <NavIcon name="studioFilled" />
                  </div>
                  <span className={`text-caption tracking-tight leading-none text-center ${isCreateActive ? "font-[750] text-white" : "font-normal group-hover:font-bold text-ink"}`}>
                    Studio
                  </span>
                </button>
              </div>
            )}
          </div>
          </>)}

          {/* ── ASSETS & REVIEW SECTIONS ── */}
          {visibleGroups.map((group) => (
            <div key={group.label} className="space-y-1.5">
              {!collapsed ? (
                <div className="px-2 pt-2 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-3">
                  {group.label}
                </div>
              ) : (
                <div className="my-1.5 flex justify-center">
                  <div className="h-px w-7 bg-gradient-to-r from-transparent via-hair-2 to-transparent" />
                </div>
              )}

              {group.items.map((item) => {
                /* The parent lights for the whole section and the child for
                   the exact page, so a shelf inside Content Library reads as
                   being inside it rather than as a row that happens to sit
                   under one. Two different weights: solid on the parent,
                   tint on the child. */
                const isActive = item.href !== "#" && pathname.startsWith(item.href);
                /* A parent row highlights for the section, but the child rows
                   carry the exact page — otherwise landing on Characters lit
                   two rows and told you nothing about which one you were on. */
                const childActive = (href: string) =>
                  href !== "#" && pathname === href;
                return (
                  <div
                    key={item.label}
                    className="flex flex-col items-center"
                    onMouseEnter={(e) => openChildFlyout(item, e.currentTarget)}
                    onMouseLeave={() => { if (item.children?.length) closeChildFlyout(); }}
                  >
                  <div className="flex w-full justify-center">
                    <button
                      onClick={() => {
                        if (item.href === "#") return;
                        router.push(item.href);
                      }}
                      title={collapsed ? item.label : undefined}
                      className={`group flex items-center rounded-control transition-all duration-150 ${
                        collapsed
                          ? "w-[58px] flex-col justify-center py-2 px-1 gap-1"
                          : "w-full h-[42px] gap-3 px-3"
                      } ${
                        isActive
                          ? "bg-brand text-white shadow-brand-lift"
                          : "text-ink-2 hover:bg-tint hover:text-brand-deep"
                      }`}
                    >
                      <span className={`shrink-0 ${isActive ? "text-white" : "text-ink-3 group-hover:text-brand"}`}>
                        <NavIcon name={item.icon} />
                      </span>
                      <span
                        className={`tracking-tight truncate ${
                          collapsed ? "text-caption leading-none" : "flex-1 text-left text-body-lg"
                        } ${isActive ? "font-[750] text-white" : "font-normal group-hover:font-bold text-ink"}`}
                      >
                        {collapsed ? item.shortLabel : item.label}
                      </span>
                      {!collapsed && badgeFor(item) !== undefined && (
                        <span className={`rounded-chip px-2 py-0.5 text-caption font-bold ${isActive ? "bg-white/25 text-white" : "bg-brand text-white"}`}>
                          {badgeFor(item)}
                        </span>
                      )}
                    </button>
                  </div>

                  {!collapsed && item.children && (
                    /* Always, not only while you are inside. A rail whose
                       shape changes as you move through it cannot be learned,
                       and Characters was reachable only from a screen you had
                       to already be on. Hung off the parent with a hairline,
                       so the indent reads as "inside this" rather than as
                       three more top-level rows that happen to sit lower. */
                    <div className="relative mt-1 w-full space-y-0.5 pl-[26px]">
                      <span
                        aria-hidden
                        className="absolute bottom-1.5 left-[15px] top-1 w-px bg-hair-2"
                      />
                      {item.children.map((child) => {
                        const active = childActive(child.href);
                        return (
                          <button
                            key={child.label}
                            type="button"
                            disabled={child.soon}
                            onClick={() => {
                              if (!child.soon) router.push(child.href);
                            }}
                            className={`flex h-[32px] w-full items-center gap-2 rounded-glyph px-2.5 text-left text-body transition-colors ${
                              child.soon
                                ? "cursor-not-allowed text-ink-4"
                                : active
                                  ? "cursor-pointer bg-tint font-bold text-brand-deep"
                                  : "cursor-pointer text-ink-2 hover:bg-tint/60 hover:text-brand-deep"
                            }`}
                          >
                            <span className="truncate">{child.label}</span>
                            {child.soon && (
                              <span className="ml-auto shrink-0 rounded-chip bg-tint px-1.5 py-0.5 text-micro font-extrabold uppercase tracking-wide text-brand-deep">
                                Soon
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* ── Floating Bottom: Tokens & Profile ── */}
        <div className="relative border-t border-hair p-2 space-y-1.5">
          {/* Credits: for whoever spends them (creators) or buys them (Billing). */}
          {!collapsed && (can("create") || can("billingView")) && (
            <div className="flex items-center gap-2 rounded-control border border-tint-line bg-gradient-to-r from-tint to-white px-2.5 py-2">
              <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth={2.2}>
                <circle cx={12} cy={12} r={9} />
                <path d="M12 7v10M9 10h6" />
              </svg>
              <div className="min-w-0 flex-1">
                <span className="block text-label font-extrabold text-ink leading-none tabular-nums">{creditBalance.toLocaleString()} credits</span>
                <span className="block text-micro uppercase font-bold text-ink-3 mt-0.5 truncate">{workspaceName}</span>
              </div>
            </div>
          )}

          {/* User Account / Workspace Pill */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className={`flex w-full items-center rounded-control border border-hair bg-black/[0.02] p-1.5 text-left transition-all hover:bg-black/[0.05] ${
                collapsed ? "justify-center" : "gap-2.5"
              }`}
            >
              <span
                style={{ background: PERSONA.avatarGradient }}
                className="grid size-7 shrink-0 place-items-center rounded-full text-label font-[800] text-white shadow-xs"
              >
                {initials}
              </span>

              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="truncate text-body font-bold text-ink leading-tight">{me?.name ?? PERSONA.name}</div>
                  <div className="flex items-center gap-1 text-caption font-bold text-brand truncate mt-0.5">
                    <svg width={9} height={9} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                      <rect x={2} y={7} width={20} height={15} rx={2} />
                      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
                    </svg>
                    <span className="truncate">{workspaceName}</span>
                  </div>
                </div>
              )}
            </button>

            {/* Profile Pop-up Menu */}
            {menuOpen && (
              <div
                style={{ animation: "spring-in 0.24s cubic-bezier(0.16, 1, 0.3, 1) both" }}
                className="absolute bottom-[calc(100%+8px)] left-0 right-0 z-50 rounded-panel border border-hair bg-white/95 p-2 shadow-float backdrop-blur-2xl"
              >
                <div className="flex items-center gap-2.5 p-2 border-b border-hair">
                  <span
                    style={{ background: PERSONA.avatarGradient }}
                    className="grid size-8 shrink-0 place-items-center rounded-full text-body font-bold text-white"
                  >
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <b className="block text-body-lg font-bold leading-tight">{me?.name ?? PERSONA.name}</b>
                    <span className="block text-label text-ink-3 truncate">{me?.email ?? PERSONA.email}</span>
                  </div>
                </div>

                {/* The organisation you're in, with its workspaces nested under it, then
                    the other organisations you belong to. Prototype: the seeded accounts,
                    a life sciences company and an agency. */}
                {(() => {
                  const current = accounts.find((a) => a.current)!;
                  const others = otherAccountsFor(settings);
                  const kind = (a: typeof current) => (a.type === "agency" ? "Agency Partner" : `Life Sciences · ${a.sector ?? "Pharma"}`);
                  const shownWorkspaces = workspaces.filter((w) => !w.archived && (w.me || isOrgAdmin));
                  return (
                    <>
                      <div className="border-b border-hair py-2">
                        <div className="px-2.5 pb-1.5 text-micro font-extrabold uppercase tracking-wider text-ink-4">Organisation</div>
                        <div className="flex items-center gap-2.5 px-2.5 py-1">
                          <span className="grid size-7 shrink-0 place-items-center rounded-glyph bg-ink text-label font-extrabold text-card">{current.name.slice(0, 1)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-body font-bold text-ink">{current.name}</span>
                            <span className="block truncate text-caption text-ink-4">{kind(current)}</span>
                          </span>
                        </div>

                        {/* Its workspaces, hung off the organisation by a guide line. */}
                        <div className="ml-[23px] mt-1 border-l border-hair-2 pl-2">
                          <div className="px-2 pb-1 pt-0.5 text-micro font-bold uppercase tracking-wider text-ink-4">
                            Workspaces · {shownWorkspaces.length}
                          </div>
                          {shownWorkspaces.map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              aria-current={w.current ? "true" : undefined}
                              onClick={() => {
                                setMenuOpen(false);
                                if (w.current) return;
                                if (w.me) switchWorkspace(w.id); else joinWorkspaceAsAdmin(w.id);
                                router.push("/");
                              }}
                              className={`flex w-full items-center gap-2 rounded-chip px-2 py-1.5 text-left ${w.current ? "bg-tint" : "hover:bg-black/[0.04]"}`}
                            >
                              <span className={`grid size-5 shrink-0 place-items-center rounded-full text-micro font-extrabold ${w.current ? "bg-brand text-card" : "bg-subtle text-ink-3"}`}>
                                {w.name.slice(0, 1)}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className={`block truncate text-label ${w.current ? "font-bold text-ink" : "font-semibold text-ink-2"}`}>{w.name}</span>
                                <span className="block truncate text-caption text-ink-4">{w.me ? w.me.role : "Not a member · open as admin"}</span>
                              </span>
                              {w.current && <Check className="size-4 shrink-0 text-brand" aria-label="Current workspace" />}
                            </button>
                          ))}
                          {isOrgAdmin && (
                            <button
                              type="button"
                              onClick={() => { setMenuOpen(false); setCreatingWorkspace(true); }}
                              className="flex w-full items-center gap-2 rounded-chip px-2 py-1.5 text-left text-label font-semibold text-brand hover:bg-tint"
                            >
                              <span className="grid size-5 shrink-0 place-items-center rounded-full border border-dashed border-tint-line"><Plus className="size-3" /></span>
                              Create Workspace
                            </button>
                          )}
                        </div>
                      </div>

                      {others.length > 0 && (
                        <div className="border-b border-hair py-2">
                          <div className="px-2.5 pb-1 text-micro font-extrabold uppercase tracking-wider text-ink-4">Switch Organisation</div>
                          {others.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => { setMenuOpen(false); switchAccount(a.id); router.push("/"); }}
                              className="group flex w-full items-center gap-2.5 rounded-chip px-2.5 py-1.5 text-left hover:bg-black/[0.04]"
                            >
                              <span className="grid size-7 shrink-0 place-items-center rounded-glyph bg-subtle text-label font-extrabold text-ink-3">{a.name.slice(0, 1)}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-body font-semibold text-ink-2">{a.name}</span>
                                <span className="block truncate text-caption text-ink-4">{kind(a)}</span>
                              </span>
                              <ChevronRight className="size-4 shrink-0 text-ink-4 group-hover:text-ink-2" />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}

                <div className="py-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => router.push("/settings")}
                    className="flex w-full items-center gap-2 rounded-chip px-2.5 py-1.5 text-body font-medium text-ink-2 hover:bg-black/[0.04] text-left"
                  >
                    Profile and Settings
                  </button>
                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 rounded-chip px-2.5 py-1.5 text-body font-semibold text-danger hover:bg-danger-bg text-left"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
      {creatingWorkspace && <CreateWorkspaceModal open onClose={() => setCreatingWorkspace(false)} />}

      {/* ── Hover Flyout Grid for Collapsed Mode ── */}
      {collapsed && createFlyoutOpen && (
        <div
          onMouseEnter={handleMouseEnterCreate}
          onMouseLeave={handleMouseLeaveCreate}
          style={{
            position: "fixed",
            left: 92,
            top: 76,
            zIndex: 9999,
            animation: "spring-in 0.22s cubic-bezier(0.16, 1, 0.3, 1) both",
          }}
          className="w-[250px] rounded-card border border-hair bg-card p-3.5 shadow-float backdrop-blur-2xl"
        >
          <div className="flex items-center gap-2 pb-2.5 mb-2.5 border-b border-hair">
            <span className="grid size-6 place-items-center rounded-chip bg-tint text-brand">
              <NavIcon name="studioFilled" />
            </span>
            <span className="text-body-lg font-[800] tracking-tight text-ink">Studio</span>
          </div>

          <div className="space-y-1">
            {CREATE_TILES.map((tile) => {
              const isTileActive =
                isCreateActive &&
                tile.targetAsset === assetType;
              return (
                <button
                  key={tile.label}
                  onClick={() => handleCreateNav(tile.targetAsset)}
                  disabled={tile.soon}
                  className={`group flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left transition-all duration-150 ${
                    tile.soon
                      ? "cursor-not-allowed text-ink-4"
                      : isTileActive
                        ? "cursor-pointer bg-brand text-white shadow-brand-lift font-bold"
                        : "cursor-pointer text-ink-2 font-normal hover:font-bold hover:bg-tint hover:text-brand-deep"
                  }`}
                >
                  <span className={`transition-colors ${tile.soon ? "text-ink-4" : isTileActive ? "text-white" : "text-ink-3 group-hover:text-brand"}`}>
                    <NavIcon name={tile.icon} />
                  </span>
                  <span className="truncate text-body-lg tracking-tight">{tile.label}</span>
                  {tile.soon && <span className="ml-auto rounded-chip bg-tint px-1.5 py-0.5 text-micro font-bold text-brand-deep">Soon</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── The same flyout for a shelf with children ── */}
      {collapsed && childFlyout && (
        <div
          onMouseEnter={() => {
            if (childFlyoutTimerRef.current) clearTimeout(childFlyoutTimerRef.current);
          }}
          onMouseLeave={closeChildFlyout}
          style={{
            position: "fixed",
            left: 92,
            /* Clamped so a row near the bottom of the rail does not open a
               panel that runs off the screen. */
            top: Math.min(childFlyout.top, Math.max(12, window.innerHeight - 64 - childFlyout.item.children!.length * 40)),
            zIndex: 9999,
            animation: "spring-in 0.22s cubic-bezier(0.16, 1, 0.3, 1) both",
          }}
          className="w-[230px] rounded-card border border-hair bg-card p-3.5 shadow-float backdrop-blur-2xl"
        >
          <div className="mb-2.5 flex items-center gap-2 border-b border-hair pb-2.5">
            <span className="grid size-6 place-items-center rounded-chip bg-tint text-brand">
              <NavIcon name={childFlyout.item.icon} />
            </span>
            <span className="text-body-lg font-[800] tracking-tight text-ink">{childFlyout.item.label}</span>
          </div>

          <div className="space-y-1">
            {childFlyout.item.children!.map((child) => {
              const active = child.href !== "#" && pathname === child.href;
              return (
                <button
                  key={child.label}
                  type="button"
                  disabled={child.soon}
                  onClick={() => {
                    if (child.soon) return;
                    setChildFlyout(null);
                    router.push(child.href);
                  }}
                  className={`flex w-full items-center gap-2 rounded-control px-2.5 py-2 text-left text-body-lg tracking-tight transition-all duration-150 ${
                    child.soon
                      ? "cursor-not-allowed text-ink-4"
                      : active
                        ? "cursor-pointer bg-brand font-bold text-white shadow-brand-lift"
                        : "cursor-pointer font-normal text-ink-2 hover:bg-tint hover:font-bold hover:text-brand-deep"
                  }`}
                >
                  <span className="truncate">{child.label}</span>
                  {child.soon && (
                    <span className="ml-auto shrink-0 rounded-chip bg-tint px-1.5 py-0.5 text-micro font-extrabold uppercase tracking-wide text-brand-deep">
                      Soon
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
