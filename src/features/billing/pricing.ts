/**
 * SwishX plans, prices, credits and top-up packs.
 *
 * Copied from the approved pricing page (SwishX_Pricing_Page.html). Numbers
 * and feature lines are the page's; only the casing of badges and buttons
 * follows DESIGN.md §11. Change a price here and every screen follows.
 */

export type PlanId = "free" | "starter" | "pro" | "max" | "team" | "enterprise";
export type Billing = "monthly" | "annual";
export type Audience = "individual" | "team";

/** What one plan costs and grants on one billing period. */
export interface PlanPricing {
  /** Struck-through list price, in US dollars. */
  was?: number;
  /** Price paid, in US dollars. */
  now: number;
  /** Shown before the price, e.g. "Starts at" on Enterprise. */
  prefix?: string;
  /** "/ month" or "/ year"; omitted on Free. */
  per?: "month" | "year";
  /** Launch-pricing savings line. */
  savings?: string;
  /** Short line under the price where it says something the price does not. */
  note?: string;
  /** Headline credits line, e.g. "200 credits / month". */
  credits: string;
  /** e.g. "Credits expire after 1 month". */
  expiry: string;
}

export interface Plan {
  id: PlanId;
  name: string;
  audience: Audience;
  bestFor: string;
  /** One line under "best for", from the pricing System of Record. */
  tagline: string;
  /** The page's own badge ("Most Popular", "Best for Pilots"). */
  badge?: string;
  /** The page's featured card in its tab. */
  featured?: boolean;
  /** Team and Enterprise have no monthly billing. */
  annualOnly: boolean;
  /** Pricing per billing period. Plans without a monthly option repeat the annual one. */
  pricing: Record<Billing, PlanPricing>;
  cta: string;
  /** Team and Enterprise call out "2K video, unlimited edits". */
  highlight?: string;
  /** "Includes:" or "Everything in X, plus:". */
  includesHeading: string;
  includes: string[];
}

export const FREE_CREDITS = 150;

const FREE_PRICING: PlanPricing = {
  now: 0,
  note: "One time. No credit card required",
  credits: "150 free credits (one time)",
  expiry: "Expire after 60 days",
};

const TEAM_PRICING: PlanPricing = {
  was: 7499,
  now: 4999,
  per: "year",
  savings: "Save 33%, launch pricing",
  note: "per year, billed annually",
  credits: "30,000 credits / year, upfront",
  expiry: "Credits expire after 12 months",
};

const ENTERPRISE_PRICING: PlanPricing = {
  now: 36000,
  prefix: "Starts at",
  per: "year",
  note: "per year, invoiced. Contact us",
  credits: "Custom credits",
  expiry: "Credits expire after 12 months",
};

/** The page prints this under every individual paid price, both periods. */
const IND_NOTE = "per month, or per year when billed annually";

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    audience: "individual",
    bestFor: "Exploring SwishX",
    tagline: "Try SwishX, no card needed",
    annualOnly: false,
    pricing: { monthly: FREE_PRICING, annual: FREE_PRICING },
    cta: "Start for Free",
    includesHeading: "Includes:",
    includes: [
      "150 free credits, one time, valid 60 days",
      "Social Ads, Approved Email, Video, and Sales Aids and Docs studios",
      "2K and 720p video",
      "Character, voice and music libraries",
      "Build your own character and clone a voice",
      "AI digital co-workers to create assets",
      "1 user, 3 guests, 1 workspace",
      "Email support, response within 48 hours",
      "SwishX branding on exports",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    audience: "individual",
    bestFor: "Solo creators at pharma, biotech, medtech or agencies",
    tagline: "Everything you need to start creating",
    annualOnly: false,
    pricing: {
      monthly: {
        was: 99, now: 29, per: "month",
        savings: "Save 71%, launch pricing",
        note: IND_NOTE,
        credits: "200 credits / month",
        expiry: "Credits expire after 1 month",
      },
      annual: {
        was: 499, now: 299, per: "year",
        savings: "Save 40%, launch pricing. Save 14% vs paying monthly.",
        note: IND_NOTE,
        credits: "2,400 credits / year, upfront",
        expiry: "Credits expire after 12 months",
      },
    },
    cta: "Get Starter",
    includesHeading: "Everything in Free, plus:",
    includes: [
      "200 credits / month, or 2,400 / year",
      "Top-up credit packs",
      "Unlimited brand kits (one per drug or device, plus one company kit)",
      "Exports without SwishX branding",
      "1 user, 10 guests, 1 workspace",
      "Email support",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    audience: "individual",
    bestFor: "Creators who want more output",
    tagline: "More credits, priority speed",
    badge: "Most Popular",
    featured: true,
    annualOnly: false,
    pricing: {
      monthly: {
        was: 199, now: 99, per: "month",
        savings: "Save 50%, launch pricing",
        note: IND_NOTE,
        credits: "750 credits / month",
        expiry: "Credits expire after 1 month",
      },
      annual: {
        was: 1499, now: 999, per: "year",
        savings: "Save 33%, launch pricing. Save 16% vs paying monthly.",
        note: IND_NOTE,
        credits: "9,000 credits / year, upfront",
        expiry: "Credits expire after 12 months",
      },
    },
    cta: "Get Pro",
    includesHeading: "Everything in Starter, plus:",
    includes: [
      "750 credits / month (3.8x Starter), or 9,000 / year",
      "2 users, 25 guests, 2 workspaces",
      "Priority email support",
      "Priority generation queue",
    ],
  },
  {
    id: "max",
    name: "Max",
    audience: "individual",
    bestFor: "Power creators and small collaborating groups",
    tagline: "Built for heavy content volume",
    annualOnly: false,
    pricing: {
      monthly: {
        was: 299, now: 199, per: "month",
        savings: "Save 33%, launch pricing",
        note: IND_NOTE,
        credits: "1,800 credits / month",
        expiry: "Credits expire after 1 month",
      },
      annual: {
        was: 2499, now: 1999, per: "year",
        savings: "Save 20%, launch pricing. Save 16% vs paying monthly.",
        note: IND_NOTE,
        credits: "21,600 credits / year, upfront",
        expiry: "Credits expire after 12 months",
      },
    },
    cta: "Get Max",
    includesHeading: "Everything in Pro, plus:",
    includes: [
      "1,800 credits / month (2.4x Pro), or 21,600 / year",
      "3 users, 99 guests, 5 workspaces",
      "Version history and asset comments",
      "Early access to new studios and features",
      "MS Teams and phone support, 8am to 6pm ET",
    ],
  },
  {
    id: "team",
    name: "Team",
    audience: "team",
    bestFor: "Mid-market companies and agency teams running pilots",
    tagline: "Secure, collaborative, pilot-ready",
    badge: "Best for Pilots",
    featured: true,
    annualOnly: true,
    pricing: { monthly: TEAM_PRICING, annual: TEAM_PRICING },
    cta: "Start a Team Pilot",
    highlight: "2K video, unlimited edits",
    includesHeading: "Everything in Max, plus:",
    includes: [
      "30,000 credits / year, upfront",
      "99 users, 999 guests, 99 workspaces",
      "Your content is never used to train models",
      "ISO 27001 report access, standard DPA and security questionnaire response",
      "Basic audit trail (90-day log), role-based access and 2FA",
      "Centralized billing and user management",
      "Veeva PromoMats metadata download",
      "Shared customer success manager and onboarding",
      "24-hour response SLA",
      "3-month credit rollover on timely renewal",
      "Pilot credit: your Team fee counts toward your first Enterprise invoice",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    audience: "team",
    bestFor: "Large pharma, biotech, medtech and agency teams at scale",
    tagline: "Web Studio, Business Services and enterprise security",
    annualOnly: true,
    pricing: { monthly: ENTERPRISE_PRICING, annual: ENTERPRISE_PRICING },
    cta: "Contact Us",
    highlight: "2K video, unlimited edits",
    includesHeading: "Everything in Team, plus:",
    includes: [
      "Custom credits, with per-user credit allocation",
      "Unlimited users and guests (fair use)",
      "Web Destination Studio: AI chatbot, HCP site, patient site, content and hosting",
      "Business Services by Platinum Agency Partners, typically within 12 business hours",
      "Invite clients and agencies at workspace or project level",
      "SSO, full exportable audit trail and centralized analytics",
      "SOC 2, ISO 27001 and GDPR documentation, custom MSA and DPA, unlimited security questionnaires",
      "On-prem hosting option",
      "Veeva PromoMats two-way API sync with metadata auto-upload",
      "Veeva MedComms, Salesforce Marketing Cloud, Indegene Cortex and custom in-house integrations",
      "Dedicated customer success manager and 3-business-hour response SLA",
      "Invoice billing",
      "Migration of your data from individual plans",
    ],
  },
];

export function getPlan(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id)!;
}

const CREDITS: Record<PlanId, Record<Billing, number>> = {
  free: { monthly: FREE_CREDITS, annual: FREE_CREDITS },
  starter: { monthly: 200, annual: 2400 },
  pro: { monthly: 750, annual: 9000 },
  max: { monthly: 1800, annual: 21600 },
  team: { monthly: 30000, annual: 30000 },
  /** Custom, agreed in the Enterprise quote. */
  enterprise: { monthly: 0, annual: 0 },
};

/** Credits granted per billing period. Team is annual only; Enterprise is custom (0). */
export function planCredits(id: PlanId, billing: Billing): number {
  return CREDITS[id][billing];
}

export const PRICING_SUBLINE =
  "Create MLR-ready content in minutes. Start free, no credit card required. Pay for what you create.";
export const PRICING_INTRO =
  "Every plan is built for companies and agencies. Individual plans are for creators at pharma, biotech, medtech or agencies who pay by card. Team and Enterprise are for teams.";
export const LAUNCH_RIBBON =
  "Launch pricing: limited-time offer. Your price is locked for 12 months of continuous subscription.";
export const ANNUAL_SAVING = "Save up to 16%";
export const TEAM_BILLING_NOTE = "Team and Enterprise are billed annually.";

/* ── What you can create with your credits ─────────────────────────────── */

/**
 * The most of one asset a plan's credits buy. `null` is "not enough credits"
 * (✕ on the page); a string is a value such as "Custom".
 */
export type CreateCell = number | string | null;

export interface CreateTable {
  columns: PlanId[];
  rows: { item: string; cells: CreateCell[] }[];
}

export const CREATE_LEAD =
  "Credits are how you pay for what you create. Each row shows the most you can make if all your credits go to that one asset.";
export const CREATE_EDIT_NOTE = "Each additional edit costs 50 credits (2K) or 40 credits (720p).";

const CREATE_ITEMS = [
  "30-second videos, 2K (0 edits)",
  "30-second videos, 720p (0 edits)",
  "30-second videos, 2K (unlimited edits)",
  "30-second videos, 720p (unlimited edits)",
  "Video ads, up to 10 seconds",
  "Video ads, up to 30 seconds",
  "Image ads (per ad size)",
  "Carousel ad pages",
  "Characters",
  "Infographic pages",
  "Detailed aid pages",
  "Congress poster pages",
  "Emails, text only",
  "Emails, text + image + docs + video (per page)",
] as const;

const x = null;

/** Monthly credits: Free, Starter, Pro, Max. Shown while billing is Monthly. */
const CREATE_MONTHLY: CreateCell[][] = [
  [x, x, 2, 6],
  [x, x, 3, 8],
  [x, x, 1, 2],
  [x, x, 1, 3],
  [1, 2, 9, 22],
  [x, x, 3, 7],
  [3, 5, 18, 45],
  [6, 8, 30, 72],
  [3, 4, 15, 36],
  [2, 3, 12, 30],
  [7, 10, 37, 90],
  [5, 6, 25, 60],
  [10, 13, 50, 120],
  [2, 3, 12, 30],
];

/**
 * Annual credits: Starter, Pro, Max, Team, Enterprise. Shown while billing is
 * Annual (always, on the Team tab). The source page shifts every number one
 * column right with a blank under Starter; the numbers only fit the plans'
 * credits (2,400 / 9,000 / 21,600 / 30,000) in this order, so Enterprise,
 * which has custom credits, reads "Custom".
 */
const C = "Custom";
const CREATE_ANNUAL: CreateCell[][] = [
  [8, 30, 72, 100, C],
  [10, 40, 98, 136, C],
  [3, 12, 28, 40, C],
  [4, 15, 36, 50, C],
  [30, 112, 270, 375, C],
  [10, 37, 90, 125, C],
  [60, 225, 540, 750, C],
  [96, 360, 864, 1200, C],
  [48, 180, 432, 600, C],
  [40, 150, 360, 500, C],
  [120, 450, 1080, 1500, C],
  [80, 300, 720, 1000, C],
  [160, 600, 1440, 2000, C],
  [40, 150, 360, 500, C],
];

export const CREATE_TABLES: Record<Billing, CreateTable> = {
  monthly: {
    columns: ["free", "starter", "pro", "max"],
    rows: CREATE_ITEMS.map((item, i) => ({ item, cells: CREATE_MONTHLY[i] })),
  },
  annual: {
    columns: ["starter", "pro", "max", "team", "enterprise"],
    rows: CREATE_ITEMS.map((item, i) => ({ item, cells: CREATE_ANNUAL[i] })),
  },
};

export interface TopUpPack {
  name: string;
  priceUsd: number;
  credits: number;
  validFor: string;
  bestFor: string;
}

export const TOP_UP_PACKS: TopUpPack[] = [
  { name: "Spark", priceUsd: 50, credits: 125, validFor: "12 months", bestFor: "All paid plans" },
  { name: "Boost", priceUsd: 150, credits: 400, validFor: "12 months", bestFor: "All paid plans" },
  { name: "Surge", priceUsd: 500, credits: 1500, validFor: "12 months", bestFor: "All paid plans" },
  { name: "Scale", priceUsd: 1000, credits: 3200, validFor: "12 months", bestFor: "All paid plans" },
  { name: "Volume", priceUsd: 2500, credits: 8300, validFor: "12 months", bestFor: "Team and Enterprise" },
  { name: "Team Pack", priceUsd: 5000, credits: 17500, validFor: "12 months", bestFor: "Team and Enterprise" },
  { name: "Team Plus", priceUsd: 10000, credits: 35000, validFor: "12 months", bestFor: "Team and Enterprise" },
];

export const TOP_UP_LEAD = "Need more credits? Top up anytime on any paid plan.";
export const TOP_UP_NOTE =
  "Packs work while your plan is active. Credits that expire first are used first. Not available on Free.";

/* ── Compare plans ─────────────────────────────────────────────────────── */

/**
 * One cell: `true` included, `false` not included, a string for a value
 * ("Priority", "n/a"), or included with a qualifier ("✓ In app, auto-invoiced").
 */
export type CompareCell = boolean | string | { included: true; note: string };

/** Cells in PLANS order: Free, Starter, Pro, Max, Team, Enterprise. */
export type CompareCells = [CompareCell, CompareCell, CompareCell, CompareCell, CompareCell, CompareCell];

export interface CompareRow {
  feature: string;
  tip?: string;
  cells: CompareCells;
}

export interface CompareGroup {
  title: string;
  rows: CompareRow[];
}

export const COMPARE_COLUMNS: PlanId[] = ["free", "starter", "pro", "max", "team", "enterprise"];

export const COMPARE_LEAD =
  "Every plan includes all studios except Web Destination Studio, which is part of Enterprise.";

const ALL: CompareCells = [true, true, true, true, true, true];
const ENTERPRISE_ONLY: CompareCells = [false, false, false, false, false, true];
const TEAM_UP: CompareCells = [false, false, false, false, true, true];
const MAX_UP: CompareCells = [false, false, false, true, true, true];
const IND_ANNUAL_EXPIRY = "1 month (monthly), 12 months (annual)";

export const COMPARE_GROUPS: CompareGroup[] = [
  {
    title: "Credits and Billing",
    rows: [
      { feature: "Billing options", tip: "Individual plans switch between monthly and annual.",
        cells: ["One time", "Monthly or annual", "Monthly or annual", "Monthly or annual", "Annual only", "Annual, invoiced"] },
      { feature: "Payment method",
        cells: ["No credit card required", "Credit card", "Credit card", "Credit card", "Credit card", "Invoice"] },
      { feature: "Credits, monthly billing", tip: "Credits are how you pay for what you create.",
        cells: ["150 (one time)", "200 / month", "750 / month", "1,800 / month", "n/a", "Custom"] },
      { feature: "Credits, annual billing", tip: "Annual plans grant 12 months of credits upfront.",
        cells: ["n/a", "2,400 / year, upfront", "9,000 / year, upfront", "21,600 / year, upfront", "30,000 / year, upfront", "Custom"] },
      { feature: "Credit expiry",
        cells: ["60 days", IND_ANNUAL_EXPIRY, IND_ANNUAL_EXPIRY, IND_ANNUAL_EXPIRY, "12 months", "12 months"] },
      { feature: "Credit rollover on timely renewal", tip: "Only if you renew on time.",
        cells: [false, "Annual plans: 1 month", "Annual plans: 1 month", "Annual plans: 1 month", "3 months", "3 months"] },
      { feature: "Top-up credit packs",
        tip: "Packs work while your plan is active and are valid for 12 months. Credits that expire first are used first.",
        cells: [false, true, true, true, true, { included: true, note: "In app, auto-invoiced" }] },
      { feature: "Pilot credit toward Enterprise",
        tip: "Your Team fee is credited toward your first Enterprise invoice if you upgrade within 12 months.",
        cells: [false, false, false, false, true, "n/a"] },
    ],
  },
  {
    title: "Studios and Content Creation",
    rows: [
      { feature: "Social Ads Studio", tip: "Image, carousel and video ads", cells: ALL },
      { feature: "Approved Email Studio", tip: "Text-only and rich emails", cells: ALL },
      { feature: "Video Studio", tip: "Cinematic videos from 30 seconds", cells: ALL },
      { feature: "Sales Aids and Docs Studio", tip: "Infographics, detailed aids, congress posters", cells: ALL },
      { feature: "Web Destination Studio",
        tip: "AI chatbot, HCP site, patient site, content and hosting. See the Web Destination Studio section.",
        cells: ENTERPRISE_ONLY },
      { feature: "Video output", tip: "Choose the output before you generate. The credit cost is shown upfront.",
        cells: ["720p and 2K", "720p and 2K", "720p and 2K", "720p and 2K", "720p and 2K", "720p and 2K"] },
      { feature: "Unlimited edits on 2K video", tip: "Flat credit price per video. Other options charge per edit.",
        cells: ALL },
      { feature: "AI digital co-workers to create assets", cells: ALL },
      { feature: "Character library", tip: "Ready-made characters", cells: ALL },
      { feature: "Build your own character", cells: ALL },
      { feature: "Upload your character", cells: ALL },
      { feature: "Voice library", cells: ALL },
      { feature: "Clone a voice", cells: ALL },
      { feature: "Background music library", cells: ALL },
      { feature: "Unlimited brand kits", tip: "One kit per drug or device, plus one company brand kit.",
        cells: [false, true, true, true, true, true] },
      { feature: "SwishX branding on exports", cells: ["Yes", "No", "No", "No", "No", "No"] },
      { feature: "Priority generation queue", cells: [false, false, true, true, true, true] },
      { feature: "Version history and asset comments", cells: MAX_UP },
      { feature: "Early access to new studios and features", cells: MAX_UP },
    ],
  },
  {
    title: "Collaboration",
    rows: [
      { feature: "Users (create content)",
        tip: "A user creates content and uses credits. Only the workspace admin is charged.",
        cells: ["1", "1", "2", "3", "99", "Unlimited (fair use)"] },
      { feature: "Guests (external reviewers)",
        tip: "External people you invite to an asset to comment, review and approve. Guests cannot create or use credits.",
        cells: ["3", "10", "25", "99", "999", "Unlimited (fair use)"] },
      { feature: "Workspaces", tip: "Fair use applies to unlimited plans.",
        cells: ["1", "1", "2", "5", "99", "Custom"] },
      { feature: "Invite guests to an asset", cells: ALL },
      { feature: "Invite clients and agencies at workspace or project level", cells: ENTERPRISE_ONLY },
      { feature: "Centralized billing", cells: TEAM_UP },
      { feature: "Centralized user management", cells: TEAM_UP },
      { feature: "Centralized analytics", cells: ENTERPRISE_ONLY },
      { feature: "Team member based credit allocation", cells: ENTERPRISE_ONLY },
    ],
  },
  {
    title: "Security and Data",
    rows: [
      { feature: "Model training on your content",
        tip: "Your content is never used to train models on Team and Enterprise.",
        cells: ["May apply", "May apply", "May apply", "May apply", "No training", "No training"] },
      { feature: "Encryption in transit and at rest", cells: ALL },
      { feature: "Role-based access and 2FA", cells: TEAM_UP },
      { feature: "ISO 27001 report access", cells: TEAM_UP },
      { feature: "Data processing agreement", cells: [false, false, false, false, "Standard DPA", "Custom MSA and DPA"] },
      { feature: "Security questionnaire response", cells: [false, false, false, false, "1 per year", "Unlimited"] },
      { feature: "Audit trail", cells: [false, false, false, false, "Basic, 90-day log", "Full, exportable"] },
      { feature: "SOC 2 and GDPR documentation", cells: ENTERPRISE_ONLY },
      { feature: "SSO", cells: ENTERPRISE_ONLY },
      { feature: "On-prem hosting option", cells: ENTERPRISE_ONLY },
    ],
  },
  {
    title: "Integrations",
    rows: [
      { feature: "Veeva PromoMats",
        tip: "Team downloads metadata manually. Enterprise syncs automatically through the API.",
        cells: [false, false, false, false, "Metadata download", "Two-way API sync with metadata auto-upload"] },
      { feature: "Veeva MedComms", cells: ENTERPRISE_ONLY },
      { feature: "Salesforce Marketing Cloud", cells: ENTERPRISE_ONLY },
      { feature: "Indegene Cortex", cells: ENTERPRISE_ONLY },
      { feature: "Custom in-house integrations", cells: ENTERPRISE_ONLY },
      { feature: "Migration of your data from individual plans", cells: ENTERPRISE_ONLY },
    ],
  },
  {
    title: "Support",
    rows: [
      { feature: "Email support", cells: ["Within 48 hours", true, "Priority", "Priority", "Priority", "Priority"] },
      { feature: "MS Teams support", cells: MAX_UP },
      { feature: "Phone support (8am to 6pm ET)", cells: MAX_UP },
      { feature: "Response SLA", cells: [false, false, false, false, "24 hours", "3 business hours"] },
      { feature: "Customer success manager", cells: [false, false, false, false, "Shared", "Dedicated"] },
      { feature: "Onboarding", cells: [false, false, false, false, true, "Dedicated"] },
    ],
  },
  {
    title: "Business Services",
    rows: [
      { feature: "Business Services by Platinum Agency Partners",
        tip: "Typically within 12 business hours. Priced in credits and quoted separately.",
        cells: ENTERPRISE_ONLY },
    ],
  },
];

/* ── Web Destination Studio and Business Services ──────────────────────── */

export const WEB_STUDIO = {
  title: "Web Destination Studio",
  badge: "Enterprise Only",
  items: [
    { name: "AI chatbot", detail: "An AI chatbot that answers questions about your drug. Unlimited conversations per session." },
    { name: "HCP-facing site", detail: "A site built for healthcare professionals." },
    { name: "Patient-facing site", detail: "A site built for patients and caregivers." },
    { name: "Site content", detail: "Dossier, research and website content generation." },
    { name: "Hosting", detail: "Your sites are hosted on the SwishX platform." },
  ],
  note: "Available on Enterprise only. Included in your Enterprise quote.",
};

export const BUSINESS_SERVICES = {
  title: "Business Services, Delivered by Platinum Agency Partners",
  body: "Need content without building it yourself? Our Platinum Agency Partners are trained on SwishX. They work in the platform for you and deliver compliant content, typically within 12 business hours.",
  note: "Enterprise plans. Priced in credits and quoted separately. Contact us.",
  cta: "Talk to Us",
};

/* ── FAQ, closing call to action, footnotes ────────────────────────────── */

export const FAQS: { q: string; a: string }[] = [
  { q: "What is a credit?",
    a: "Credits are how you pay for what you create. Each asset uses a set number of credits, shown in the \"How much you can create\" table." },
  { q: "Who are these plans for?",
    a: "Every plan is built for companies and agencies. Individual plans are for creators at pharma, biotech, medtech or agencies who pay by card. Team is for mid-market companies and agency teams running pilots. Enterprise is for larger organizations and agencies." },
  { q: "What is the difference between a user and a guest?",
    a: "A user creates content and uses credits. A guest is an external person, such as a client or reviewer, invited to a single asset to comment and approve. Guests cannot create content or use credits." },
  { q: "Do unused credits roll over?",
    a: "Monthly plan credits expire at the end of each month. Annual plan credits expire after 12 months, and unused credits roll over for 1 more month if you renew on time. Team and Enterprise credits expire after 12 months and roll over for 3 months if you renew on time. Free credits expire after 60 days. Top-up credits are valid for 12 months, and credits that expire first are used first." },
  { q: "Can I buy more credits without upgrading?",
    a: "Yes. Top-up packs are available on Starter, Pro, Max, Team and Enterprise plans while your plan is active. On Free, upgrade to a paid plan to buy packs. Enterprise customers can top up from their settings and receive an invoice automatically." },
  { q: "What can I create on the Free plan?",
    a: "Everything except Web Destination Studio, within your 150 free credits. That is enough for a few image ads, carousel ads and characters. A 30-second video needs at least 220 credits (720p, no edits), more than the Free plan includes." },
  { q: "Can I change or cancel my plan?",
    a: "Yes. You can cancel at any time. Your promotional price is guaranteed for up to 12 months of continuous subscription. If you cancel and return later, the promotion running at that time applies. When you upgrade or downgrade, the credits you have not used are credited toward your new plan." },
  { q: "Why is the price a promotional price?",
    a: "We are running launch pricing for a limited time. Your launch price is locked for up to 12 months of continuous subscription. After that, the then-current price applies." },
  { q: "Is the content MLR-ready?",
    a: "Yes. SwishX creates medically grounded content that is ready for MLR review." },
  { q: "Is my content used to train AI models?",
    a: "On Team and Enterprise plans, your content is never used to train models. On Free, Starter, Pro and Max, model training may apply." },
  { q: "What does the Team plan include?",
    a: "Everything in Max, plus 99 users, 999 guests, no model training, ISO 27001 report access, a standard DPA, a basic audit trail, centralized billing and user management, a shared customer success manager, a 24-hour response SLA, and a 3-month credit rollover. It is billed annually. If you upgrade to Enterprise within 12 months, your Team fee is credited toward your first Enterprise invoice." },
  { q: "What does Enterprise include?",
    a: "Custom credits, Web Destination Studio (AI chatbot, HCP site, patient site, content and hosting), Business Services by Platinum Agency Partners, SSO, a full audit trail, a custom MSA and DPA, integrations with Veeva, Salesforce Marketing Cloud, Indegene Cortex and your in-house systems, an on-prem hosting option, a dedicated customer success manager and a 3-business-hour response SLA. Enterprise starts at $36,000 per year. Contact us for a quote." },
  { q: "What are Business Services?",
    a: "Our Platinum Agency Partners are trained on SwishX. They work in the platform for you and deliver compliant content, typically within 12 business hours. Business Services are available on Enterprise plans and are priced in credits. Contact us for a quote." },
  { q: "How do I pay, and are taxes included?",
    a: "Free, Starter, Pro, Max and Team are paid by credit card in US dollars. Enterprise is invoiced. Taxes are calculated at checkout." },
];

export const CLOSING_CTA = {
  title: "Ready to create MLR-ready content in minutes?",
  body: "Start free today, or talk to us about Team and Enterprise.",
  start: "Start for Free",
  contact: "Talk to Us",
};

export const PRICING_FOOTNOTES = [
  "Prices are in US dollars. Taxes are calculated at checkout.",
  "Launch pricing is a limited-time offer. Your price is locked for up to 12 months of continuous subscription.",
  "Numbers in \"How much you can create\" assume all credits go to one asset type. Mixed usage uses credits across assets.",
  "Model training may apply on Free, Starter, Pro and Max. No training on Team and Enterprise.",
];

/**
 * What each plan allows, from the pricing System of Record (plan rules,
 * 2 Dec 2026). Enterprise is custom, so it has no cap here. Seeded contract
 * workspaces have no `plan` and aren't capped either.
 */
export const PLAN_LIMITS: Record<PlanId, { users: number; guests: number; workspaces: number }> = {
  free: { users: 1, guests: 3, workspaces: 1 },
  starter: { users: 1, guests: 10, workspaces: 1 },
  pro: { users: 2, guests: 25, workspaces: 2 },
  max: { users: 3, guests: 99, workspaces: 5 },
  team: { users: 99, guests: 999, workspaces: 99 },
  enterprise: { users: Infinity, guests: Infinity, workspaces: Infinity },
};
