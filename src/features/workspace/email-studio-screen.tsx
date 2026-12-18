"use client";

import { CloneButton } from "@/features/workspace/clone-project";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Bold,
  BookOpen,
  Share2,
  Image as ImageIcon,
  Link2,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  MessageSquareQuote,
  PanelRight,
  Pencil,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { SwishXMark } from "@/components/ui/swishx-mark";
import { LogoMark } from "@/components/ui/logo-mark";
import { ScreenHeader } from "@/components/patterns/screen-header";
import { WorkbenchLayout } from "@/components/patterns/workbench-layout";
import { ChatComposer, ComposerAttachButton } from "@/components/patterns/chat-composer";
import { ComposerTray } from "@/components/patterns/composer-tray";
import { SaveOrDiscardDialog } from "@/components/patterns/save-or-discard-dialog";
import { Segmented, SegmentedButton } from "@/components/patterns/segmented";
import { Toast, useToast } from "@/components/patterns/toast";
import { cn } from "@/lib/cn";
import { DossierReaderModal } from "@/features/dossiers/dossier-reader-modal";
import { dossierFor } from "@/features/dossiers/dossier-for";
import type { BrandDossier } from "@/features/dossiers/dossier-types";
import { moleculeFor } from "@/features/workspace/grounding-dossiers";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import { useProjectExit } from "@/features/workspace/project-exit";
import { ProjectMenu, ProjectTitle } from "@/features/workspace/project-title";
import { VersionChip, type AssetVersion } from "@/features/workspace/version-trail";
import { PreviewPublishModal } from "@/features/workspace/preview-publish-modal";
import type { PreflightCheck } from "@/features/workspace/preflight-panel";
import { useMlrReview } from "@/features/workspace/mlr-review";
import { useCan } from "@/features/settings/view-as";
import { useEmailPlatforms } from "@/features/settings/settings-store";
import { InspectorTabButton, InspectorTabStrip, ReadOnlyChatNote } from "@/components/patterns/inspector-tabs";
import { ReviewComments } from "@/features/workspace/review-comments";
import type { AssetComment } from "@/features/workspace/asset-comments";
import { FormattedMessageText } from "@/features/workspace/chat-message";
import { ChatAttachmentRow, useChatAttachments } from "@/features/workspace/chat-attachments";
import { EditorToolbar, ToolButton, toolbarDivider, type ToolbarItem, type ToolbarSelection } from "@/features/workspace/editor-toolbar";
import { IconToggle, SizeStepper } from "@/features/workspace/canvas-text-toolbar";
import { useEmailStore } from "@/features/workspace/email-store";
import { useBlockFix } from "@/features/workspace/email-block-fix";
import { EmailPlatformDialog } from "@/features/workspace/email-platform-notice";
import { ZONE_NAME, ZONE_TYPE_LABEL, useEmailProject, type EmailZone, type ZoneType } from "@/features/workspace/email-project";
import { EmailCanvas, type EmailView } from "@/features/workspace/email-canvas";
import { EmailInsertDialogs, insertRequestFor, type EmailInsertRequest } from "@/features/workspace/email-insert";
import { EmailRepPreview } from "@/features/workspace/email-rep-preview";
import { EmailPublishPreview } from "@/features/workspace/email-export";
import { htmlPackage } from "@/features/workspace/email-html-package";
import { salesforcePackage } from "@/features/workspace/email-sfdc-package";
import { veevaPackage } from "@/features/workspace/email-veeva-package";
import { ShareReviewModal } from "@/features/workspace/share-review-modal";
import { approvalEnded, approvalEndsSoon, DEFAULT_EMAIL_STYLES, isUrl, LINK_STATUS, platformNames, SENDER_AS_TITLE, SENDER_PLURAL, type EmailTypographyStyles } from "@/features/workspace/email-options";
import { Chip } from "@/components/ui/chip";

type PanelTab = "assistant" | "evidence" | "comments";

const DOT: Record<ZoneType, string> = { lock: "bg-ink-4", auto: "bg-ok", choose: "bg-accent-blue", type: "bg-brand" };
const PILL: Record<ZoneType, string> = { lock: "bg-subtle text-ink-3", auto: "bg-ok-bg text-ok", choose: "bg-accent-blue/10 text-accent-blue", type: "bg-tint text-brand-deep" };
const TONE: Record<"ok" | "lock" | "warn" | "danger", string> = { ok: "bg-ok-bg text-ok", lock: "bg-subtle text-ink-3", warn: "bg-warn-bg text-warn", danger: "bg-danger-bg text-danger" };

/**
 * The approved-email editor.
 *
 * The same studio as Ads and Docs: the email's parts down the rail, the email
 * on the canvas with one toolbar that follows the selection, and Chat and
 * Claims and Comments on the right. Every link in an approved email is
 * something MLR reviews, so the links table is a dialog off the safety links.
 *
 * Its own idea is the lock: every part says what the sender can do with it, and
 * the parts a sender could change carry a switch on the toolbar, so the marketer
 * decides the locks on the email itself.
 */
export function EmailStudioScreen() {
  const { chatMessages, addChatMessage, copilotPanelOpen, copilotPanelWidth, setCopilotPanelWidth, setCopilotPanelOpen, toggleCopilotPanel, studioEntry } = useWorkspaceStore();
  const exit = useProjectExit();
  const p = useEmailProject();
  const { email, brandName, purpose } = p;
  const setEmail = useEmailStore((s) => s.set);
  /* "reps", "account managers", "support nurses": whoever personalises this email. */
  const who = SENDER_PLURAL[email.sender];
  const Who = who[0].toUpperCase() + who.slice(1);
  const one = p.sender.label.toLowerCase();

  const [view, setView] = useState<EmailView>("desktop");
  const [selected, setSelected] = useState<string | null>(p.zones.includes("blocks") ? "blocks" : "opening");
  const [emailStyles, setEmailStyles] = useState<EmailTypographyStyles>(email.styles || DEFAULT_EMAIL_STYLES);
  const patchEmailStyles = (patch: Partial<EmailTypographyStyles>) => {
    const next = { ...emailStyles, ...patch };
    setEmailStyles(next);
    setEmail({ styles: next });
    edited();
  };
  const [panelTab, setPanelTab] = useState<PanelTab>(studioEntry === "review" ? "comments" : "assistant");
  const [linksOpen, setLinksOpen] = useState(false);
  const [insert, setInsert] = useState<{ request: EmailInsertRequest; replace?: string } | null>(null);
  const [repOpen, setRepOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [dossier, setDossier] = useState<BrandDossier | null>(null);
  const [studioMode, setStudioMode] = useState<"editor" | "review">(studioEntry === "review" ? "review" : "editor");
  const [publishedCount, setPublishedCount] = useState(0);
  const [editCount, setEditCount] = useState(0);
  const { message: toastMessage, open: toastOpen, tone: toastTone, showToast } = useToast();

  const reviewKey = `email:${p.title}`;
  /* Emails skip SwishX's approval chain on every plan: MLR happens in PromoMats (decided 2026-12-15). */
  const canEdit = useCan().can("create");
  const platforms = useEmailPlatforms();
  /* What the published version holds, so a block that expires later stops the download rather than quietly dropping out. */
  const [publishedBlocks, setPublishedBlocks] = useState<string[]>([]);
  const endedSince = p.blocks.find((b) => publishedBlocks.includes(b.id) && approvalEnded(b.expires));
  const mlrReview = useMlrReview(reviewKey, editCount);
  const submitted = studioMode === "review";

  /* A part that was removed can't stay selected. */
  const sel = selected && (p.zones.includes(selected) || selected.startsWith("header:")) ? selected : null;
  const selMedia = sel?.startsWith("m:") ? email.media.find((m) => `m:${m.uid}` === sel) : undefined;
  const edited = () => setEditCount((n) => n + 1);

  /* ── Chat ── */
  const chatFiles = useChatAttachments();
  const [chatInput, setChatInput] = useState("");
  const [chatContexts, setChatContexts] = useState<Array<{ id: string; label: string; detail: string }>>([]);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);
  const blockFix = useBlockFix(p, () => {
    setCopilotPanelOpen(true);
    setPanelTab("assistant");
  });
  const handToChat = (context: { id: string; label: string; detail: string }, prompt: string) => {
    setCopilotPanelOpen(true);
    setPanelTab("assistant");
    setChatContexts((prev) => (prev.some((c) => c.id === context.id) ? prev : [...prev, context]));
    setChatInput((prev) => (prev.trim() ? prev : prompt));
  };
  const handleSendChat = (directText?: string) => {
    const attached = directText ? [] : chatFiles.take();
    const text = directText || chatInput.trim();
    if (!text && attached.length === 0) return;
    const context = directText ? [] : chatContexts;
    addChatMessage({ role: "user", text: [text, ...context.map((c) => `\u{1F4CE} ${c.label}`), ...attached.map((f) => `\u{1F4CE} ${f.name}`)].filter(Boolean).join("\n") });
    if (!directText) {
      setChatInput("");
      setChatContexts([]);
    }
    edited();
    setTimeout(() => {
      const lower = text.toLowerCase();
      let reply = `Done. Every number is still in the approved wording of its claim.`;
      const fixed = blockFix.reply(text, attached);
      if (fixed) reply = fixed;
      else if (/shorter|shorten/.test(lower)) reply = "Shortened the opening to one sentence. The indication statement stays word for word.";
      else if (/no note|remove the note/.test(lower)) {
        setEmail({ repEdit: { ...email.repEdit, note: false } });
        reply = `${Who} can no longer add a note.`;
      } else if (/lock|fix the blocks/.test(lower)) {
        setEmail({ blockRules: p.rulesForAll(false) });
        reply = `The blocks are locked now: all ${who} send the same ones.`;
      }
      addChatMessage({ role: "swishx", text: reply });
    }, 450);
  };

  /* ── What the toolbar offers for the selection ── */
  const whoFor = (id: string): string => {
    const t = p.zoneType(id);
    const tokens: Record<string, string> = {
      "header:logo": "From the approved brand kit",
      "header:links": "Mandatory safety links required by FDA",
      "header:image": "Hero visual from SwishX library",
      "header:heading": "Main subject heading",
      header: "Approved header visual and title",
      greeting: "Filled from the CRM record",
      note: p.platforms.noteLimit ? `The ${one} types it, up to ${p.platforms.noteLimit} characters` : `The ${one} types it`,
      blocks: t === "choose" ? `The ${one} can leave out ${p.optionalBlocks.length} of the ${p.included.length} blocks` : "Every block is sent",
      piece: t === "choose" ? `The ${one} can leave out ${p.optionalPieces.length} of the ${p.attachedPieces.length} documents` : p.platforms.salesforce && !p.platforms.veeva && !p.platforms.html ? "Every document goes as an attachment" : "Every document goes with the email",
      cta: p.cta.status === "missing" ? "Goes nowhere yet" : `Goes to ${p.cta.dest}`,
      signoff: p.isHQ ? "The brand team" : "Filled from the sender's profile",
      isi: "Current ISI, inserted by SwishX",
      footer: "Unsubscribe, address and job code",
    };
    return tokens[id] ?? "Approved text";
  };
  const switchable = !p.fixed && (sel === "note" || sel === "blocks" || sel === "piece");

  let toolbarSelection: ToolbarSelection | null = null;
  if (sel && !submitted) {
    const items: ToolbarItem[] = [];
    if (selMedia) {
      items.push({
        key: "from",
        node: (
          <span className={cn("rounded-chip px-2 py-0.5 text-micro font-extrabold", selMedia.from === "platform" ? TONE.ok : TONE.warn)}>
            {selMedia.from === "platform" ? `Approved · ${selMedia.code}` : "New upload · goes to MLR"}
          </span>
        ),
      });
      if (selMedia.kind === "image" || selMedia.kind === "video") {
        items.push({
          key: "alt",
          node: (
            <Field
              size="sm"
              aria-label="Alt Text"
              placeholder="Alt text: what it shows"
              value={selMedia.alt}
              onChange={(e) =>
                setEmail({
                  media: email.media.map((m) => (m.uid === selMedia.uid ? { ...m, alt: e.target.value } : m)),
                })
              }
              className="w-56"
            />
          ),
        });
      }
      if (selMedia.kind === "video") {
        items.push({
          key: "thumb",
          node: (
            <Segmented>
              <SegmentedButton
                active={!selMedia.gif}
                onClick={() =>
                  setEmail({
                    media: email.media.map((m) => (m.uid === selMedia.uid ? { ...m, gif: false } : m)),
                  })
                }
              >
                Still
              </SegmentedButton>
              <SegmentedButton
                active={!!selMedia.gif}
                onClick={() =>
                  setEmail({
                    media: email.media.map((m) => (m.uid === selMedia.uid ? { ...m, gif: true } : m)),
                  })
                }
              >
                Animated GIF
              </SegmentedButton>
            </Segmented>
          ),
        });
      }
      items.push(toolbarDivider("d1"));
      if (selMedia.kind === "image") {
        items.push({
          key: "regen",
          node: (
            <ToolButton
              icon={RefreshCw}
              label="Regenerate"
              onClick={() => {
                showToast(`Regenerating ${selMedia.title} with SwishX…`);
                edited();
              }}
            />
          ),
        });
      }
      items.push({
        key: "replace",
        node: (
          <ToolButton
            icon={Upload}
            label="Replace"
            onClick={() =>
              setInsert({
                request:
                  selMedia.kind === "image"
                    ? "brand-images"
                    : selMedia.kind === "video"
                      ? "videos"
                      : selMedia.kind === "doc"
                        ? "documents"
                        : "url",
                replace: selMedia.uid,
              })
            }
          />
        ),
      });
      items.push({
        key: "remove",
        node: (
          <ToolButton
            icon={Trash2}
            label="Remove"
            tone="danger"
            onClick={() => {
              setEmail({ media: email.media.filter((m) => m.uid !== selMedia.uid) });
              setSelected(null);
              edited();
            }}
          />
        ),
      });
    } else {
      const t = p.zoneType(sel);
      items.push({
        key: "type",
        node: (
          <span className={cn("inline-flex items-center gap-1 rounded-chip px-2 py-0.5 text-micro font-extrabold", PILL[t])}>
            {t === "lock" && <Lock className="size-3" />}
            {ZONE_TYPE_LABEL[t]}
          </span>
        ),
      });

      if (sel === "header:logo") {
        items.push(toolbarDivider("d-logo"));
        items.push({
          key: "logo-info",
          node: (
            <span className="text-caption font-semibold text-ink-3">
              Brand asset: {brandName}
            </span>
          ),
        });
        items.push({
          key: "logo-dossier",
          node: (
            <ToolButton
              icon={ShieldCheck}
              label="Brand Guidelines"
              onClick={() => setDossier(dossierFor(brandName))}
            />
          ),
        });
      } else if (sel === "header:links") {
        items.push(toolbarDivider("d-links"));
        items.push({
          key: "links-pills",
          node: (
            <div className="flex items-center gap-1.5">
              <span className="rounded-chip bg-subtle px-2 py-0.5 font-mono text-caption text-ink-2">PI: {"{{PILink}}"}</span>
              <span className="rounded-chip bg-subtle px-2 py-0.5 font-mono text-caption text-ink-2">ISI: {"{{ISILink}}"}</span>
            </div>
          ),
        });
        items.push({
          key: "links-tab",
          node: (
            <ToolButton
              icon={Link2}
              label="View Links Table"
              onClick={() => setLinksOpen(true)}
            />
          ),
        });
      } else if (sel === "header:image") {
        items.push(toolbarDivider("d-hero"));
        items.push({
          key: "hero-regen",
          node: (
            <ToolButton
              icon={RefreshCw}
              label="Regenerate Hero"
              onClick={() => {
                showToast("Regenerating hero image with SwishX…");
                edited();
              }}
            />
          ),
        });
        items.push({
          key: "hero-replace",
          node: (
            <ToolButton
              icon={Upload}
              label="Replace Hero"
              onClick={() => setInsert({ request: "brand-images" })}
            />
          ),
        });
        items.push({
          key: "hero-toggle",
          node: (
            <ToolButton
              icon={ImageIcon}
              label={email.offImages.includes("header") ? "Show Hero Image" : "Hide Hero Image"}
              onClick={() => {
                setEmail({
                  offImages: email.offImages.includes("header")
                    ? email.offImages.filter((x) => x !== "header")
                    : [...email.offImages, "header"],
                });
                edited();
              }}
            />
          ),
        });
      } else if (sel === "header:heading" || sel === "header") {
        items.push(toolbarDivider("d-head"));
        items.push({
          key: "head-size",
          node: (
            <div className="flex items-center gap-1.5">
              <span className="text-caption font-semibold text-ink-3">Title</span>
              <SizeStepper value={emailStyles.headerSize} onChange={(next) => patchEmailStyles({ headerSize: next })} />
            </div>
          ),
        });
        items.push({
          key: "head-bold",
          node: (
            <IconToggle
              active={emailStyles.headerBold}
              onClick={() => patchEmailStyles({ headerBold: !emailStyles.headerBold })}
              title="Bold title"
            >
              <Bold className="size-3.5" />
            </IconToggle>
          ),
        });
        items.push({
          key: "head-rewrite",
          node: (
            <ToolButton
              icon={Sparkles}
              label="Rewrite Headline"
              onClick={() =>
                handToChat(
                  { id: "header:heading", label: "Subject Heading", detail: p.subject },
                  "Suggest alternative compliant subject lines and headlines for: "
                )
              }
            />
          ),
        });
        items.push({
          key: "head-short",
          node: (
            <ToolButton
              icon={RefreshCw}
              label="Shorten Headline"
              onClick={() =>
                handToChat(
                  { id: "header:heading", label: "Subject Heading", detail: p.subject },
                  "Make the headline shorter and more punchy: "
                )
              }
            />
          ),
        });
      } else if (sel === "greeting") {
        items.push(toolbarDivider("d-greet"));
        items.push({
          key: "greet-size",
          node: (
            <div className="flex items-center gap-1.5">
              <span className="text-caption font-semibold text-ink-3">Size</span>
              <SizeStepper value={emailStyles.bodySize} onChange={(next) => patchEmailStyles({ bodySize: next })} />
            </div>
          ),
        });
        items.push({
          key: "greet-token",
          node: (
            <span className="rounded-chip bg-subtle px-2 py-1 font-mono text-caption text-ink-2">
              {p.professional ? "{{Title}} {{LastName}}" : "{{FirstName}}"}
            </span>
          ),
        });
      } else if (sel === "note") {
        items.push(toolbarDivider("d-note"));
        items.push({
          key: "note-size",
          node: (
            <div className="flex items-center gap-1.5">
              <span className="text-caption font-semibold text-ink-3">Size</span>
              <SizeStepper value={emailStyles.bodySize} onChange={(next) => patchEmailStyles({ bodySize: next })} />
            </div>
          ),
        });
        if (switchable) {
          items.push({
            key: "note-freedom",
            node: (
              <span className="flex items-center gap-2">
                <span className="text-label text-ink-3">{Who} can</span>
                <Segmented>
                  <SegmentedButton
                    active={!email.repEdit.note}
                    onClick={() => {
                      setEmail({ repEdit: { ...email.repEdit, note: false } });
                      edited();
                    }}
                  >
                    Not Add a Note
                  </SegmentedButton>
                  <SegmentedButton
                    active={email.repEdit.note}
                    onClick={() => {
                      setEmail({ repEdit: { ...email.repEdit, note: true } });
                      edited();
                    }}
                  >
                    Type a Note
                  </SegmentedButton>
                </Segmented>
              </span>
            ),
          });
        }
        if (p.platforms.noteLimit)
          items.push({
            key: "note-limit",
            node: (
              <span className="rounded-chip bg-tint px-2 py-0.5 text-micro font-bold text-brand-deep">
                Up to {p.platforms.noteLimit} characters
              </span>
            ),
          });
      } else if (sel === "opening") {
        items.push(toolbarDivider("d-open"));
        items.push({
          key: "open-size",
          node: (
            <div className="flex items-center gap-1.5">
              <span className="text-caption font-semibold text-ink-3">Size</span>
              <SizeStepper value={emailStyles.bodySize} onChange={(next) => patchEmailStyles({ bodySize: next })} />
            </div>
          ),
        });
        items.push({
          key: "open-rewrite",
          node: (
            <ToolButton
              icon={Sparkles}
              label="Rewrite with SwishX"
              onClick={() =>
                handToChat(
                  { id: "opening", label: "Opening and Indication", detail: purpose.opening(p.brandName, p.condition) },
                  "Rewrite this opening paragraph to be "
                )
              }
            />
          ),
        });
        items.push({
          key: "open-short",
          node: (
            <ToolButton
              icon={RefreshCw}
              label="Shorten Opening"
              onClick={() =>
                handToChat(
                  { id: "opening", label: "Opening and Indication", detail: purpose.opening(p.brandName, p.condition) },
                  "Make the opening paragraph more concise and punchy: "
                )
              }
            />
          ),
        });
      } else if (sel === "blocks") {
        items.push(toolbarDivider("d-blk"));
        items.push({
          key: "blk-size",
          node: (
            <div className="flex items-center gap-1.5">
              <span className="text-caption font-semibold text-ink-3">Size</span>
              <SizeStepper value={emailStyles.bodySize} onChange={(next) => patchEmailStyles({ bodySize: next })} />
            </div>
          ),
        });
        if (switchable) {
          items.push({
            key: "blk-freedom",
            node: (
              <span className="flex items-center gap-2">
                <span className="text-label text-ink-3">{Who}</span>
                <Segmented>
                  <SegmentedButton
                    active={p.optionalBlocks.length === 0}
                    onClick={() => {
                      setEmail({ blockRules: p.rulesForAll(false) });
                      edited();
                    }}
                  >
                    Fixed Blocks
                  </SegmentedButton>
                  <SegmentedButton
                    active={p.optionalBlocks.length > 0}
                    onClick={() => {
                      /* Already choosing: keep what was set block by block. */
                      if (p.optionalBlocks.length === 0) setEmail({ blockRules: p.rulesForAll(true) });
                      edited();
                    }}
                  >
                    Let Them Choose
                  </SegmentedButton>
                </Segmented>
              </span>
            ),
          });
        }
        if (!p.textOnly) items.push({
          key: "blk-chart",
          node: (
            <ToolButton
              icon={BarChart3}
              label={email.offImages.includes("chart") ? "Show Chart" : "Hide Chart"}
              onClick={() => {
                setEmail({
                  offImages: email.offImages.includes("chart")
                    ? email.offImages.filter((x) => x !== "chart")
                    : [...email.offImages, "chart"],
                });
                edited();
              }}
            />
          ),
        });
        items.push({
          key: "blk-rewrite",
          node: (
            <ToolButton
              icon={Sparkles}
              label="Rewrite Claims"
              onClick={() =>
                handToChat(
                  { id: "blocks", label: "Content Blocks", detail: `${p.included.length} approved blocks` },
                  "Suggest edits or alternative claims for these blocks: "
                )
              }
            />
          ),
        });
      } else if (sel === "cta") {
        items.push(toolbarDivider("d-cta"));
        items.push({
          key: "cta-size",
          node: (
            <div className="flex items-center gap-1.5">
              <span className="text-caption font-semibold text-ink-3">Button</span>
              <Segmented>
                <SegmentedButton
                  active={emailStyles.buttonSize === "md"}
                  onClick={() => patchEmailStyles({ buttonSize: "md" })}
                >
                  Medium
                </SegmentedButton>
                <SegmentedButton
                  active={emailStyles.buttonSize === "lg"}
                  onClick={() => patchEmailStyles({ buttonSize: "lg" })}
                >
                  Large
                </SegmentedButton>
              </Segmented>
            </div>
          ),
        });
        items.push({
          key: "cta-align",
          node: (
            <Segmented>
              <SegmentedButton
                active={emailStyles.buttonAlign === "left"}
                onClick={() => patchEmailStyles({ buttonAlign: "left" })}
              >
                Left
              </SegmentedButton>
              <SegmentedButton
                active={emailStyles.buttonAlign === "center"}
                onClick={() => patchEmailStyles({ buttonAlign: "center" })}
              >
                Centre
              </SegmentedButton>
              <SegmentedButton
                active={emailStyles.buttonAlign === "full"}
                onClick={() => patchEmailStyles({ buttonAlign: "full" })}
              >
                Full
              </SegmentedButton>
            </Segmented>
          ),
        });
        items.push({
          key: "cta-style",
          node: (
            <Segmented>
              <SegmentedButton
                active={emailStyles.buttonStyle === "solid"}
                onClick={() => patchEmailStyles({ buttonStyle: "solid" })}
              >
                Violet
              </SegmentedButton>
              <SegmentedButton
                active={emailStyles.buttonStyle === "brand"}
                onClick={() => patchEmailStyles({ buttonStyle: "brand" })}
              >
                Brand
              </SegmentedButton>
            </Segmented>
          ),
        });
        items.push({
          key: "cta-rewrite",
          node: (
            <ToolButton
              icon={Sparkles}
              label="Rewrite CTA"
              onClick={() =>
                handToChat(
                  { id: "cta", label: "CTA Button", detail: p.ctaText },
                  "Suggest alternative action-oriented labels for this CTA: "
                )
              }
            />
          ),
        });
      } else if (sel === "signoff") {
        items.push(toolbarDivider("d-sign"));
        items.push({
          key: "sign-size",
          node: (
            <div className="flex items-center gap-1.5">
              <span className="text-caption font-semibold text-ink-3">Size</span>
              <SizeStepper value={emailStyles.bodySize} onChange={(next) => patchEmailStyles({ bodySize: next })} />
            </div>
          ),
        });
        if (!p.textOnly) items.push({
          key: "sign-photo",
          node: (
            <ToolButton
              icon={ImageIcon}
              label={email.offImages.includes("rep") ? "Show Sender Photo" : "Hide Sender Photo"}
              onClick={() => {
                setEmail({
                  offImages: email.offImages.includes("rep")
                    ? email.offImages.filter((x) => x !== "rep")
                    : [...email.offImages, "rep"],
                });
                edited();
              }}
            />
          ),
        });
      } else if (sel === "piece") {
        items.push(toolbarDivider("d-pc"));
        if (switchable) {
          items.push({
            key: "piece-freedom",
            node: (
              <span className="flex items-center gap-2">
                <span className="text-label text-ink-3">{Who}</span>
                <Segmented>
                  <SegmentedButton
                    active={!email.repEdit.piece}
                    onClick={() => {
                      setEmail({ repEdit: { ...email.repEdit, piece: false } });
                      edited();
                    }}
                  >
                    Send All
                  </SegmentedButton>
                  <SegmentedButton
                    active={email.repEdit.piece}
                    onClick={() => {
                      setEmail({ repEdit: { ...email.repEdit, piece: true } });
                      edited();
                    }}
                  >
                    Let Them Choose
                  </SegmentedButton>
                </Segmented>
              </span>
            ),
          });
        }
        items.push({
          key: "piece-attach",
          node: (
            <ToolButton
              icon={Upload}
              label="Attach Document"
              onClick={() => setInsert({ request: "documents" })}
            />
          ),
        });
      } else if (sel === "isi") {
        items.push(toolbarDivider("d-isi"));
        items.push({
          key: "isi-note",
          node: (
            <span className="text-caption font-semibold text-ink-3">
              Mandatory safety information · from the brand dossier
            </span>
          ),
        });
        items.push({
          key: "isi-dossier",
          node: (
            <ToolButton
              icon={ShieldCheck}
              label="View in Dossier"
              onClick={() => setDossier(dossierFor(brandName))}
            />
          ),
        });
      } else if (sel === "footer") {
        items.push(toolbarDivider("d-foot"));
        items.push({
          key: "foot-note",
          node: (
            <span className="text-caption font-semibold text-ink-3">
              Unsubscribe and job code tokens managed automatically for {platformNames(platforms)}
            </span>
          ),
        });
      }
    }
    const name = selMedia
      ? selMedia.title
      : ZONE_NAME[sel as EmailZone] ?? (sel.startsWith("header:") ? sel.slice(7) : sel);
    const selIcon: LucideIcon = selMedia
      ? (selMedia.kind === "link" || selMedia.kind === "doc" ? Link2 : ImageIcon)
      : sel === "header:logo"
        ? ShieldCheck
        : sel === "header:links"
          ? Link2
          : sel === "header:image"
            ? ImageIcon
            : Mail;
    const path = sel.startsWith("header:")
      ? `Email › Header › ${name}`
      : `Email › ${name}`;

    toolbarSelection = {
      id: sel,
      icon: selIcon,
      name,
      path,
      items,
      onAddToChat: () =>
        handToChat(
          { id: `sel-${sel}`, label: name, detail: selMedia ? selMedia.src : whoFor(sel) },
          `Change the ${name.toLowerCase()}: `
        ),
    };
  }

  /* ── Checks before MLR ── */
  const noAlt = email.media.filter((m) => (m.kind === "image" || m.kind === "video") && !m.alt.trim());
  const unmatched = email.media.filter((m) => m.newClaims.length > 0);
  const expiring = p.included.filter((b) => approvalEndsSoon(b.expires));
  const htmlSize = 21400 + p.included.length * 2300 + email.media.length * 1100;
  const checks: PreflightCheck[] = [
    { id: "claims", source: "MLR", title: `Every number traces to an approved claim · ${p.claimIds.length} claims`, detail: p.included.map((b) => `${b.claimId} · ${b.source}`).join(" · ") || "No claims in this email" },
    p.unbranded
      ? { id: "isi", source: "MLR", title: "No product named or implied", detail: "Disease awareness only, so no safety information is needed" }
      : { id: "isi", source: "MLR", title: "Safety information current and as prominent as the claims", detail: `${brandName} ISI${p.professional ? "" : " in plain language"}${p.boxedWarning ? " with the boxed warning" : ""} at the foot of the email` },
    ...(!p.professional ? [{ id: "plain", source: "Quality", title: "Plain language for patients and the public", detail: "No clinical jargon; reads at about a 6th to 8th grade level" }] : []),
    { id: "footer", source: "MLR", title: "Unsubscribe, company address and job code in the footer", detail: p.professional ? "Required in every commercial email" : "With why they're receiving it and the privacy policy" },
    p.cta.status === "missing"
      ? { id: "cta", source: "MLR", severity: "blocker", title: `"${p.ctaText}" goes nowhere`, detail: "Add the page it opens in the links table." }
      : { id: "cta", source: "Quality", title: `Every link has a destination · ${p.links.length} links`, detail: "Each tracked with a label for click reports" },
    /* The primary button has its own check above. */
    ...p.secondaryCtas.filter((c) => !c.url || !isUrl(c.url)).map((c) => ({
      id: `bad-cta-${c.id}`,
      source: "MLR" as const,
      severity: "blocker" as const,
      title: `CTA "${c.label}" is missing a destination URL`,
      detail: "Add its full HTTPS URL so Veeva Approved Email click tracking can be verified.",
    })),
    ...p.backlinks.filter((bl) => !bl.url || !isUrl(bl.url)).map((bl) => ({
      id: `bad-bl-${bl.id}`,
      source: "MLR" as const,
      severity: "blocker" as const,
      title: `Backlink "${bl.title}" is missing a destination URL`,
      detail: "Provide a valid HTTPS link to the clinical citation.",
    })),
    { id: "assets", source: "Quality", title: "Images hosted, none embedded", detail: `${email.media.filter((m) => m.kind === "image" || m.kind === "video").length + 1} files in the Assets folder · ${htmlSize.toLocaleString("en-US")} of 131,072 characters` },
    ...noAlt.map((m) => ({ id: `alt-${m.uid}`, source: "Quality", severity: "warning" as const, title: `${m.title} has no alt text`, detail: "Outlook often blocks images, so the doctor would see an empty box." })),
    ...unmatched.map((m) => ({ id: `new-${m.uid}`, source: "MLR", severity: "warning" as const, title: `${m.title} shows ${m.newClaims.join(", ")}`, detail: "It matches no approved claim, so it goes to MLR as a new claim." })),
    ...expiring.map((b) => ({ id: `exp-${b.id}`, source: "MLR", severity: "warning" as const, title: `${b.title}: approval ends ${b.expires}`, detail: "Senders can't use it after that. Leave it out, or plan its renewal." })),
  ];

  /* ── Comments: pinned to a part of the email, once it is published and shared ── */
  const commentPart = sel ? (selMedia ? selMedia.title : ZONE_NAME[sel as EmailZone] ?? sel) : null;
  const commentAt = commentPart ? `Email · ${commentPart}` : "The whole email";
  /* What reviewers raise first on an approved email: one point each, at most three. */
  const teamComments = (): AssetComment[] => {
    const at = { surface: "creative" as const, author: "Sarah Lin (Medical Director)", role: "Medical Reviewer", avatar: "SL", at: "2 hours ago", source: "team" as const, status: "open" as const, sentToChat: false };
    const part = (id: EmailZone, n: number) => ({ containerId: id, containerNumber: n, containerLabel: "Email", elementId: id, elementLabel: ZONE_NAME[id] });
    const seeds: AssetComment[] = [
      ...(p.zones.includes("opening") ? [{ ...at, ...part("opening", 1), id: "team-opening", text: "Could the opening state the indication before the first result?" }] : []),
      ...(p.zones.includes("cta") ? [{ ...at, ...part("cta", 2), id: "team-cta", author: "Priya Nair (Legal)", role: "Legal", avatar: "PN", text: "Please confirm the button links to the page MLR approved for this email." }] : []),
      ...(p.zones.includes("isi") ? [{ ...at, ...part("isi", 3), id: "team-isi", author: "Dev Rao (Regulatory)", role: "Regulatory", avatar: "DR", text: "The safety information reads well. Can you check it's still legible on a phone?" }] : []),
    ];
    return seeds.slice(0, 3);
  };
  const [comments, setComments] = useState<AssetComment[]>(() => (studioEntry === "review" ? teamComments() : []));
  const postComment = (text: string) => {
    setComments((prev) => [
      {
        id: `c-${Date.now()}`,
        surface: "creative",
        containerId: sel ?? "email",
        containerNumber: 1,
        containerLabel: "Email",
        elementId: sel ?? "email",
        elementLabel: commentPart ?? "Whole email",
        author: "Sarah Lin (Medical Director)",
        role: "Medical Reviewer",
        avatar: "SL",
        text,
        at: "Just now",
        source: "team",
        status: "open",
        sentToChat: false,
      },
      ...prev,
    ]);
    showToast("Review comment posted");
  };
  const closeComment = (id: string, status: "resolved" | "rejected", note: string) =>
    setComments((prev) => prev.map((c) => (c.id === id ? { ...c, status, closedBy: "user", closedReason: note, closedInVersion: publishedCount + 1 } : c)));
  /* Comments come from the shared link, so there are none to read until it has been published. */
  const published = submitted || publishedCount > 0;

  const startEditing = () => {
    setStudioMode("editor");
    setPanelTab("assistant");
  };
  const publish = () => {
    setPublishOpen(false);
    setStudioMode("review");
    setPanelTab("comments");
    setCopilotPanelOpen(true);
    setComments((prev) => (prev.length ? prev : teamComments()));
    setPublishedCount((n) => n + 1);
    setSelected(null);
    setView("desktop");
    setPublishedBlocks(p.included.map((b) => b.id));
    showToast("Published · Download it from Share");
  };

  const versions: AssetVersion[] = submitted
    ? [{ label: `Version ${Math.max(1, publishedCount)}`, state: "current", at: "Published just now" }]
    : [{ label: "Draft v1", state: "current", at: "Saved just now" }];

  /* ── Rail: the email's parts, top to bottom ── */
  const rail = (
    <aside className="flex w-60 min-h-0 shrink-0 flex-col overflow-y-auto border-r border-hair bg-subtle">
      <div className="flex h-11 shrink-0 items-center border-b border-hair bg-card px-3">
        <span className="text-micro font-bold uppercase tracking-[0.12em] text-ink-3">Email · {p.zones.length} Parts</span>
      </div>
      <div className="space-y-1 p-2.5">
        {p.zones.map((id) => {
          const media = id.startsWith("m:") ? email.media.find((m) => `m:${m.uid}` === id) : undefined;
          const t = p.zoneType(id);
          return (
            <div key={id}>
              {id === "header" ? (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelected("header:heading");
                    }}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2 rounded-control border px-2.5 py-2 text-left transition",
                      sel?.startsWith("header") ? "border-brand bg-card ring-2 ring-brand/15" : "border-transparent hover:border-hair hover:bg-card"
                    )}
                  >
                    <span className={cn("size-2 shrink-0 rounded-sm", DOT[t])} />
                    <span className="min-w-0 flex-1 truncate text-label font-bold text-ink">Header</span>
                  </button>
                  <div className="space-y-0.5 pl-6">
                    {[
                      { id: "header:logo", label: "Logo and Brand Mark" },
                      /* A disease email has no product, so no safety links. */
                      ...(p.unbranded ? [] : [{ id: "header:links", label: "Safety Links (PI / ISI)" }]),
                      ...(p.textOnly ? [] : [{ id: "header:image", label: "Hero Image" }]),
                      { id: "header:heading", label: "Subject Heading" },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelected(sub.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-2 rounded-control border px-2 py-1 text-left text-label transition",
                          sel === sub.id ? "border-brand bg-tint font-bold text-brand-deep" : "border-transparent text-ink-3 hover:bg-card hover:text-ink"
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full shrink-0", sel === sub.id ? "bg-brand" : "bg-ink-4")} />
                        <span className="truncate">{sub.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelected(id);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2 rounded-control border px-2.5 py-2 text-left transition",
                    sel === id ? "border-brand bg-card ring-2 ring-brand/15" : "border-transparent hover:border-hair hover:bg-card",
                    media && "pl-6"
                  )}
                >
                  <span className={cn("size-2 shrink-0 rounded-sm", DOT[t])} />
                  <span className="min-w-0 flex-1 truncate text-label font-bold text-ink">{media ? media.title : id === "opening" && p.unbranded ? "Opening" : ZONE_NAME[id as EmailZone]}</span>
                  {media?.from === "upload" && <span className="rounded-chip bg-warn-bg px-1 text-micro font-extrabold text-warn">New</span>}
                </button>
              )}
              {id === "blocks" && !submitted && (
                <div className="space-y-0.5 py-1 pl-7">
                  {p.blocks.map((b) => {
                    const ended = approvalEnded(b.expires);
                    const on = p.included.includes(b);
                    if (ended)
                      return (
                        <div key={b.id} title={`Approval ended ${b.expires}`} className="flex items-center gap-1.5 py-0.5 text-label text-ink-3">
                          <AlertTriangle className="size-3 shrink-0 text-danger" />
                          <span className="truncate">{b.title}</span>
                          <button type="button" onClick={() => blockFix.start(b)} className="focus-ring ml-auto shrink-0 cursor-pointer rounded-chip text-micro font-bold text-brand hover:underline">
                            Fix in Chat
                          </button>
                        </div>
                      );
                    return (
                      <label
                        key={b.id}
                        className="flex cursor-pointer items-center gap-1.5 py-0.5 text-label text-ink-3"
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => {
                            setEmail({ offBlocks: on ? [...email.offBlocks, b.id] : email.offBlocks.filter((x) => x !== b.id) });
                            edited();
                          }}
                          className="accent-brand"
                        />
                        <span className="truncate">{b.title}</span>
                        {on && !p.ruleFor(b.id).mandatory && <span className="ml-auto shrink-0 text-micro font-bold text-ok">Optional</span>}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );

  const toolbar = submitted ? (
    <div className="flex h-12 shrink-0 items-center gap-2 border-b border-hair bg-card px-4">
      <span className="shrink-0 text-label font-bold text-ink">Shared Review</span>
      <span className="truncate text-label text-ink-3">{downloaded ? (p.platforms.veeva ? "Downloaded. MLR review happens in Veeva PromoMats." : "Downloaded.") : p.platforms.unset ? "Choose where your emails are sent from in Share, then download it." : `Share it to download the package for ${platformNames(platforms)}.`}</span>
    </div>
  ) : (
    <EditorToolbar
      selection={toolbarSelection}
      menus={p.textOnly ? ["link"] : ["image", "video", "link"]}
      onInsert={(menu, option) => {
        const request = insertRequestFor(option);
        if (request) setInsert({ request });
        else {
          handToChat({ id: `insert-${option}`, label: `Insert ${option.toLowerCase()}`, detail: "In the email" }, `Add ${option.toLowerCase()} to the email `);
          showToast(`${option} added to chat`);
        }
      }}
    />
  );

  /* The published copy is for reading, so it has no "what can be changed" view. */
  const availableViews: EmailView[] = ["desktop", "phone", ...(submitted || p.fixed ? [] : (["zones"] as EmailView[]))];

  const main = (
    <section className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-[#eef1ed]">
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 px-4 pt-4">
        <Segmented>
          {availableViews.map((v) => (
            <SegmentedButton key={v} active={view === v} onClick={() => setView(v)}>
              {v === "desktop" ? "Desktop" : v === "phone" ? "Phone" : p.email.sender === "rep" ? "What Reps Can Change" : p.email.sender === "msl" ? "What MSLs Can Change" : "What Senders Can Change"}
            </SegmentedButton>
          ))}
        </Segmented>
      </div>
      {view === "zones" && !p.fixed && (
        <div className="flex shrink-0 flex-wrap justify-center gap-3 px-4 pt-2.5 text-label text-ink-3">
          {(["lock", "auto", "choose", "type"] as ZoneType[]).map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-sm", DOT[t])} />
              {t === "auto" ? (p.professional ? "Filled in from the CRM" : "Filled in automatically") : ZONE_TYPE_LABEL[t]}
            </span>
          ))}
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto p-5" onClick={() => setSelected(null)}>
        <div className="mx-auto flex justify-center items-start w-full min-h-full pb-16">
          <EmailCanvas project={p} view={view} selected={sel} onSelect={(id) => setSelected(id)} styles={emailStyles} />
        </div>
      </div>
    </section>
  );

  /* ── Panel: Chat · Claims · Comments ── */
  const tab: PanelTab = !published && panelTab === "comments" ? "assistant" : panelTab;
  const openComments = comments.filter((c) => c.status === "open").length;
  /* The Claims count is the email's real claims, so the list leads with exactly those. */
  const claimBlocks = p.included.filter((b) => !b.newClaim);
  const mediaClaims = p.claimIds.filter((id) => !claimBlocks.some((b) => b.claimId === id));
  const otherBlocks = p.blocks.filter((b) => !claimBlocks.includes(b));
  const claimCard = (b: (typeof p.blocks)[number], status: string, tone: string) => (
    <div key={b.id} className={cn("rounded-control border p-3", approvalEnded(b.expires) || approvalEndsSoon(b.expires) ? "border-warn-line bg-warn-bg" : "border-hair bg-canvas")}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="rounded-glyph bg-tint px-2 py-0.5 text-micro font-bold text-brand-deep">{b.claimId}</span>
        <span className={cn("text-caption font-bold", tone)}>{status}</span>
      </div>
      <h4 className="text-body font-bold text-ink">{b.text}</h4>
      <p className="mt-1 text-caption text-ink-3">
        {b.source}
        {b.expires ? ` · approval ${approvalEnded(b.expires) ? "ended" : "ends"} ${b.expires}` : ""}
      </p>
      <button
        type="button"
        onClick={() => setDossier(dossierFor(brandName, moleculeFor(brandName)))}
        className="focus-ring mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-glyph px-1.5 py-1 text-caption font-bold text-ink-4 transition hover:bg-tint hover:text-brand-deep"
      >
        <BookOpen className="size-3" />
        See in Dossier
      </button>
    </div>
  );
  const panel = (
    <>
      <InspectorTabStrip>
        <InspectorTabButton tab="assistant" current={tab} onClick={setPanelTab} icon={MessageCircle} badge={<span className="size-1.5 shrink-0 rounded-full bg-ok" />}>
          Chat
        </InspectorTabButton>
        <InspectorTabButton tab="evidence" current={tab} onClick={setPanelTab} icon={ShieldCheck} count={p.claimIds.length}>
          Claims
        </InspectorTabButton>
        <InspectorTabButton
          tab="comments"
          current={tab}
          onClick={setPanelTab}
          icon={MessageSquareQuote}
          count={openComments}
          alwaysCount
          disabledHint={published ? undefined : "Comments turn on once it's published and shared"}
        >
          Comments
        </InspectorTabButton>
      </InspectorTabStrip>
      {tab === "comments" ? (
        <ReviewComments
          comments={comments}
          stampLabel={commentAt}
          canClose={!submitted}
          onAddAsSuggestion={
            submitted
              ? undefined
              : (id) => {
                  const c = comments.find((x) => x.id === id);
                  if (!c) return;
                  handToChat({ id: `comment-${id}`, label: `${c.containerLabel} · ${c.elementLabel}`, detail: c.text }, "Address this review comment: ");
                  setComments((prev) => prev.map((x) => (x.id === id ? { ...x, sentToChat: true } : x)));
                }
          }
          onResolve={(id, note) => closeComment(id, "resolved", note)}
          onReject={(id, note) => closeComment(id, "rejected", note)}
          onPost={postComment}
        />
      ) : tab === "assistant" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {submitted && <ReadOnlyChatNote />}
          {!submitted && (
            <div className="flex items-center gap-2 border-b border-hair bg-tint px-3.5 py-2 text-label font-bold text-brand-deep">
              <MessageSquare className="size-3.5 shrink-0" />
              <span className="truncate">{sel ? (selMedia ? selMedia.title : ZONE_NAME[sel as EmailZone]) : "The whole email"}</span>
            </div>
          )}
          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={cn("flex max-w-full gap-2.5", msg.role === "user" ? "ml-auto justify-end" : "mr-auto")}>
                {msg.role === "swishx" && <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-brand text-caption font-bold text-white shadow-2xs">SX</div>}
                <div className="max-w-[85%] space-y-2">
                  <div className={cn("rounded-panel p-3 text-body leading-relaxed", msg.role === "user" ? "rounded-tr-xs bg-brand text-white" : "rounded-tl-xs border border-hair bg-subtle text-ink")}>
                    <FormattedMessageText text={msg.text} />
                  </div>
                  {!submitted && msg.role === "swishx" && idx === chatMessages.length - 1 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(blockFix.chips ?? ["Make the opening shorter", ...(p.fixed ? [] : ["Lock the blocks", "Remove the note"])]).map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => handleSendChat(chip)}
                          className="cursor-pointer rounded-chip border border-hair-2 bg-card px-2.5 py-1 text-label font-semibold text-ink-2 shadow-2xs transition hover:bg-tint hover:text-brand"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {!submitted && expiring.length > 0 && !email.offBlocks.includes(expiring[0].id) && (
              <div className="flex gap-2.5">
                <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-brand text-caption font-bold text-white shadow-2xs">SX</div>
                <div className="max-w-[85%] space-y-2 rounded-panel rounded-tl-xs border border-warn-line bg-warn-bg p-3 text-body leading-relaxed text-ink">
                  <p>
                    The <b>{expiring[0].title}</b> block cites a source whose approval ends on {expiring[0].expires}. Emails using it will be blocked from that day. Leave it out?
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" onClick={() => { setEmail({ offBlocks: [...email.offBlocks, expiring[0].id] }); edited(); showToast("Left out"); }}>
                      Leave It Out
                    </Button>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>
          {!submitted && (
            <div className="shrink-0 space-y-2 border-t border-hair bg-card p-3">
              <ChatComposer
                value={chatInput}
                onChange={setChatInput}
                onSubmit={() => handleSendChat()}
                placeholder="Ask SwishX or request a change…"
                attachControl={<ComposerAttachButton onClick={chatFiles.open} label="Attach a file" />}
              >
                <ChatAttachmentRow attachments={chatFiles} />
                <ComposerTray
                  items={chatContexts.map((c) => ({ id: c.id, icon: <MessageSquare className="size-3" />, label: c.label, detail: c.detail }))}
                  onRemove={(id) => setChatContexts((prev) => prev.filter((c) => c.id !== id))}
                />
              </ChatComposer>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <div className="flex items-center justify-between border-b border-hair pb-2.5">
            <div>
              <div className="text-micro font-extrabold uppercase tracking-[0.12em] text-ink-3">Compliance Grounding</div>
              <h2 className="mt-0.5 text-body-lg font-[800] text-ink">
                {p.claimIds.length} approved {p.claimIds.length === 1 ? "claim" : "claims"}
              </h2>
            </div>
            <Chip tone="ok" size="xs" weight="bold" className="px-2.5">✓ PromoMats verified</Chip>
          </div>
          {claimBlocks.map((b) => claimCard(b, "✓ In this email", "text-ok"))}
          {mediaClaims.map((id) => (
            <div key={id} className="rounded-control border border-hair bg-canvas p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-glyph bg-tint px-2 py-0.5 text-micro font-bold text-brand-deep">{id}</span>
                <span className="text-caption font-bold text-ok">✓ In an inserted image or video</span>
              </div>
            </div>
          ))}
          {otherBlocks.length > 0 && (
            <>
              <div className="pt-1 text-micro font-extrabold uppercase tracking-[0.12em] text-ink-3">Not Counted</div>
              {otherBlocks.map((b) =>
                b.newClaim && !email.offBlocks.includes(b.id) ? claimCard(b, "New claim · goes to MLR", "text-warn") : approvalEnded(b.expires) ? claimCard(b, "Approval ended", "text-danger") : claimCard(b, "Approved · not used", "text-ink-4")
              )}
            </>
          )}
        </div>
      )}
    </>
  );

  return (
    <WorkbenchLayout
      className="bg-[#edf0ed]"
      panelOpen={copilotPanelOpen}
      onPanelOpenChange={setCopilotPanelOpen}
      panelWidth={copilotPanelWidth}
      onPanelWidthChange={setCopilotPanelWidth}
      panelStorageKey="swishx.copilotPanelWidth"
      autoCollapsePanelBelow="laptop"
      panelMinCanvas={240 + 420}
      header={
        <ScreenHeader onClose={() => (submitted ? exit.leave() : exit.requestExit())}>
          <SwishXMark compact />
          <div className="mx-3 h-5 w-px bg-hair" />
          <div className="min-w-0">
            <ProjectTitle kind="email" fallback={p.title} className="text-body font-[800]" />
            <div className="mt-0.5 hidden text-micro text-ink-3 sm:block">
              {submitted ? "Published" : "Saved just now"} · {p.sender.long} · {p.included.length} blocks · {p.links.length} links
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {!submitted && <ProjectMenu kind="email" fallback={p.title} cloneable />}
            <button
              type="button"
              onClick={toggleCopilotPanel}
              className={cn(
                "grid size-8 cursor-pointer place-items-center rounded-chip border transition-colors",
                copilotPanelOpen ? "border-hair-2 bg-black/5 text-ink hover:bg-black/10" : "border-hair-2 bg-card text-ink-3 shadow-2xs hover:border-brand hover:text-ink"
              )}
              title={copilotPanelOpen ? "Collapse sidebar (⌘\\)" : "Expand sidebar (⌘\\)"}
              aria-label="Toggle sidebar"
            >
              <PanelRight className="size-4" />
            </button>
            <VersionChip versions={versions} variant="button" />
            {submitted ? (
              <>
                {canEdit && (
                  <Button size="sm" variant="secondary" onClick={startEditing} className="gap-1.5 px-3.5 font-bold">
                    <Pencil className="size-3.5" />
                    Edit
                  </Button>
                )}
                {canEdit && <CloneButton status="Approved" />}
                {/* Not held for approval: MLR happens in PromoMats, and this is what goes there. */}
                {canEdit && (
                  <Button size="sm" onClick={() => setExportOpen(true)} className="gap-1.5 px-4 font-bold">
                    <Share2 className="size-3.5" />
                    Share
                  </Button>
                )}
              </>
            ) : (
              <>
                {!p.fixed && (
                  <Button size="sm" variant="secondary" onClick={() => setRepOpen(true)} className="gap-1.5 px-3.5 font-bold">
                    <Send className="size-3.5" />
                    Try It as {SENDER_AS_TITLE[email.sender]}
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => setPublishOpen(true)}
                  disabled={p.cta.status === "missing"}
                  title={p.cta.status === "missing" ? `Add the page "${p.ctaText}" opens first` : undefined}
                  className="gap-1.5 px-4 font-bold disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <LogoMark size={14} />
                  Preview and Publish
                </Button>
              </>
            )}
          </div>
        </ScreenHeader>
      }
      toolbar={toolbar}
      rail={rail}
      main={main}
      panel={panel}
      overlay={
        <>
          <Toast message={toastMessage} open={toastOpen} tone={toastTone} />
          <EmailPlatformDialog />
          {insert && (
            <EmailInsertDialogs
              request={insert.request}
              brandName={brandName}
              audience={p.unbranded ? "Consumer" : p.audience}
              lead={p.included[0]}
              onClose={() => setInsert(null)}
              onInsert={(m) => {
                const media = useEmailStore.getState().media;
                const at = insert.replace ? media.findIndex((x) => x.uid === insert.replace) : -1;
                setEmail({ media: at >= 0 ? media.map((x, i) => (i === at ? m : x)) : [...media, m] });
                setSelected(`m:${m.uid}`);
                setInsert(null);
                edited();
                showToast(`${m.title} ${at >= 0 ? "replaced" : "inserted"}`);
              }}
            />
          )}
          {repOpen && <EmailRepPreview project={p} onClose={() => setRepOpen(false)} />}
          {publishOpen && (
            <PreviewPublishModal
              title={p.title}
              version={`Version ${publishedCount + 1}`}
              kind="email"
              review={mlrReview}
              checks={checks}
              onClose={() => setPublishOpen(false)}
              onPublish={publish}
              preview={<EmailPublishPreview p={p} />}
            />
          )}
          <ShareReviewModal
            open={exportOpen}
            onClose={() => setExportOpen(false)}
            assetType="email"
            assetTitle={p.title}
            brandName={p.brandName}
            email={
              exportOpen
                ? {
                    packages: platforms.map((id) => (id === "veeva" ? veevaPackage : id === "sfdc" ? salesforcePackage : htmlPackage)(p, email.packageLinks)),
                    blocked: endedSince && `The "${endedSince.title}" block's approval ended on ${endedSince.expires}. Open Edit and choose Fix in Chat on that block, then publish again.`,
                  }
                : undefined
            }
            onShowToast={(m) => {
              showToast(m);
              if (m.startsWith("Downloaded")) setDownloaded(true);
            }}
          />
          <Modal open={linksOpen} onClose={() => setLinksOpen(false)} title="Links" description={`Every link is tracked · ${p.links.length} links`} size="md">
            <div className="space-y-2.5">
              {p.links.map((l, idx) => {
                const s = LINK_STATUS[l.status];
                /* The buttons lead the list: the primary first, then the others in order. */
                const ctaItem = l.cta ? (idx === 0 ? p.primaryCta : p.secondaryCtas[idx - 1]) : undefined;
                return (
                  <div key={`${l.tag || l.label}-${idx}`} className={cn("rounded-control border p-3", l.status === "missing" ? "border-danger-line bg-danger-bg" : "border-hair bg-canvas")}>
                    <div className="flex items-center justify-between gap-2">
                      <b className="min-w-0 truncate text-body text-ink">{l.label}</b>
                      <span className={cn("shrink-0 rounded-chip px-1.5 py-0.5 text-micro font-extrabold", TONE[s.tone])}>{s.label}</span>
                    </div>
                    <p className="mt-1 break-all text-caption text-ink-3">{l.dest}</p>
                    <p className="mt-1 font-mono text-caption text-ink-4">LinkName={l.tag}</p>
                    {ctaItem && l.status === "missing" && !submitted && (
                      <Field
                        size="sm"
                        className="mt-2"
                        placeholder="https://"
                        value={ctaItem.url}
                        onChange={(e) => {
                          const url = e.target.value.trim();
                          setEmail({
                            ...(idx === 0 ? { ctaUrl: url } : {}),
                            ...(email.ctas?.length ? { ctas: email.ctas.map((c) => (c.id === ctaItem.id ? { ...c, url } : c)) } : {}),
                          });
                          edited();
                        }}
                        aria-label="Page the button opens"
                      />
                    )}
                  </div>
                );
              })}
              <p className="text-label text-ink-3">{p.unbranded ? "" : p.professional ? "Prescribing Information, safety information, " : "Medication Guide, safety information, "}unsubscribe and privacy links are added by SwishX.</p>
            </div>
          </Modal>
          <DossierReaderModal dossier={dossier} onClose={() => setDossier(null)} />
          <SaveOrDiscardDialog
            open={!!exit.pending}
            destinationLabel={exit.pending?.label}
            onSaveDraft={() => exit.resolve(true)}
            onDiscard={() => exit.resolve(false)}
            onCancel={exit.cancel}
          />
        </>
      }
    />
  );
}
