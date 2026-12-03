# Handoff: self sign-up, new accounts, shared credits (2026-12-03)

Commit `c3ce622` on `main`. This prototype is the spec for the real build: the UI, the
copy and the basic rules here are intended behaviour, and the data behind them is
mocked. Read the "Prototype-only" notes before copying any logic.

Screenshots of the key states: `docs/new-account-review/`.

---

## 1. How to see it

```bash
npm install
npm run dev            # http://localhost:3000
```

The app keeps all state in memory (zustand) and starts on the seeded demo
(Velmora / Brightwave). To see a **new account**:

1. Open DevTools and run `localStorage.clear()`, then go to `/signup`.
2. Enter any work email that isn't in the demo, e.g. `lee.chen@meridian-tx.com`.
   Personal addresses (gmail, outlook…) are blocked. Any 6-digit code works.
3. Fill in the short card → **Create Account**.
4. Follow the pop-ups: Welcome → What Will You Use It For? → How Did You Hear (or Skip) → Pricing.
   Close pricing to stay on Free with 150 credits.

**Don't hard-refresh while testing**: a reload resets to the demo. Move around with the sidebar.

---

## 2. The flows

### 2.1 Sign-up → in-app onboarding

```
/signup  email → code
   └─ new email → "Create Your Account": First name, Last name, Workspace name, terms
        └─ app opens on Home, with pop-ups over a dimmed, blurred Home:
             1. Welcome: confetti, "Workspace Created", "Welcome, {first}!"
             2. Step 1 of 2: Personal / Agency / Life Sciences (Pharma·Biotech·Medtech inside the card)
                + Agency Name or Company Name in the same pop-up (hidden for Personal)
             3. Step 2 of 2: How did you hear (icon tiles; Back · Skip · See Plans)
             4. Pricing (recommended plan: Team for agency/company, Pro for personal)
                × or close = Free plan, 150 credits
```

Rules:
- **No brand is asked at sign-up.** One workspace can hold products from any number of brands.
- The org is named from the email domain (`meridian-tx.com` → "Meridian Tx") until step 1
  is answered. Personal accounts take the person's name.
- Account type stays editable in **Settings → Organisation**. Switching Personal → Agency
  or Company asks for the org name in a pop-up.
- Returning emails skip all of this and land in their last workspace.

| Where | What |
|---|---|
| `src/features/auth/auth-steps.tsx` → `StartScreen` | The short "Create Your Account" card |
| `src/features/auth/sign-in-screen.tsx`, `auth-flow.ts` | One email screen for both sign-in and sign-up; `routeEmail()` decides new / member / invite / join / blocked |
| `src/features/onboarding/onboarding.tsx` | `Welcome`, `UseQuestion`, `HeardQuestion`, the pricing hand-off; mounted in `AppShell` |
| `src/features/onboarding/celebration.tsx` | Confetti (CSS only, keyframes in `globals.css`) |
| `src/features/onboarding/ai-logos.tsx` | ChatGPT / Claude / Gemini marks for "An AI Chat" |
| `src/features/onboarding/use-cases.ts` | The use-type and sector options |
| `settings-store.ts` → `startNewAccount`, `answerUse`, `finishQuestions`, `choosePlan`, `onboarding` | The state machine: `"welcome" → "questions" → "pricing" → null` |

Removed: `account-type-screen.tsx`, `team-screen.tsx`, `workspace-screen.tsx` (the old
multi-step sign-up) and `client-picker.tsx` (agency "Select a Client").

### 2.2 Plans, credits and workspaces

- **Pricing is taken from `SwishX_Pricing_Page.html`**: plans, the create tables, top-up packs
  and FAQ. The pop-up is also used by Settings → Billing (Change Plan / Upgrade).
- **Credits belong to the organisation and are shared across its workspaces.** A new
  workspace starts with no credits of its own.
- **Only org admins create workspaces**, from Settings → Organisation → New Workspace or the
  bottom-left workspace menu → Create Workspace.
- **The workspace count is limited by plan**: Free 1 · Starter 1 · Pro 2 · Max 5 · Team 99 ·
  Enterprise unlimited. Over the limit, the user gets an "Upgrade to Add a Workspace" pop-up
  that opens pricing.

| Where | What |
|---|---|
| `src/features/billing/pricing.ts` | All plan data: `PLANS`, `PLAN_LIMITS`, `TOP_UP_PACKS`, `CREATE_TABLES`, `FAQS`, `planCredits()` |
| `src/features/billing/pricing-modal.tsx` | The pricing pop-up |
| `settings-store.ts` → `BILLING_KEYS` | `planName, renewsOn, creditBalance, usage, topUps, invoices, topUpRequests`: org level, **not** per workspace (`SLICE_KEYS` holds per-workspace fields) |
| `src/features/settings/workspace-modals.tsx` → `CreateWorkspaceModal` | Plan limit check, then `CreateWorkspaceForm` |
| `section-billing.tsx`, `section-organisation.tsx`, `section-workspace.tsx` | Copy says "shared credits"; Buy Credits lists the HTML packs (none on Free) |

### 2.3 A new account is empty

New accounts no longer inherit any demo data. Whether a workspace is demo is decided in one place:

- `src/features/settings/demo-seed.ts` → `isSeededWorkspace(id)`, and the hook `useIsDemoWorkspace()` in `settings-store.ts`.

Gated with it:
- the brand catalogue (`brand-catalogue.ts`)
- characters and voices (per-workspace stash in `characters-store.ts` and `voices-store.ts`)
- analytics, which shows an empty state
- Product Library, which shows a "No products yet" state
- `workspaceAssets()` in `workspace-assets.tsx`, the single source of every "From Workspace" suggestion across seven screens
- Email approved materials: `libraryPieces()` in `email-options.ts`
- in Video and Docs plans: the demo uploaded files and packshots, plus the "214 approved claims" copy

> **Prototype-only:** in the real product "seeded vs new" doesn't exist. Every one of these
> reads the workspace's real data, and new workspaces are simply empty. Use these spots as
> the list of **empty states that need designing**.

### 2.4 Products: create, open, pick

- **A product is usable as soon as it's created.** There is no dossier review or approval step; this
  is the user's decision. `create-brand-modal.tsx` sets `dossiersVerified = dossiersTotal`.
- The studio picker only lists products with a verified dossier. When the list is empty, it
  offers **Go to Product Library** (`brand-dossier-modal.tsx`).
- **Routing gotcha:** the app is a static export (`next.config.ts` → `output: "export"`),
  so `/product-library/[id]` only pre-renders seeded ids. Products created in the session open
  through a stand-in: `/product-library/created?product=<id>` (and
  `/product-library/created/dossier/<type>?product=<id>`).
  - Build links with `productPath(id, dossierType?)` in `src/features/product-library/product-path.ts`.
  - Read the id with `useProductRouteId()` from `use-product-route-id.ts`.
  - Never write `` `/product-library/${id}` `` directly.

> **Prototype-only:** the stand-in exists only because of static export. A real app with a
> server uses `/product-library/<id>` for everything.

### 2.5 Need Your Input (Video, Docs, Ads, Email)

| Rule | Where |
|---|---|
| **Brand Mark is required for branded content** when the brand kit has no logo. It shows "Needs you", "Add your logo to continue", **Add to Brand Kit** and **Upload for This Project**, and **blocks Confirm** | `plan-decisions.tsx` → `useBrandMarkMissing()`, `useKitLogoEmpty()`, `BrandMarkContent` |
| Therapy (unbranded) projects get the same card, marked **Optional**, plus **Leave It Off** | same; `workspace-store.ts` → `unbrandedProject` (set in `brand-dossier-modal.tsx` on Start) |
| Confirm blocking per studio | Video: `unresolvedCount` in `directions-screen.tsx`. Docs: `planBlock`/`barBlock` in `infographic-directions-screen.tsx`. Ads and Email: `blocker` in `ads-directions-screen.tsx` and `email-directions-screen.tsx` |
| Therapy projects never ask for product packshots | `directions-screen.tsx` → `isProductFocus` is false when `unbrandedProject` |
| The header shows the signed-in user | `useMyName()` in `settings-store.ts`; used in every studio header (was hardcoded "Maya Kapoor") |
| The budget shows the real balance | `directions-screen.tsx` "Team Balance" (was hardcoded 50,000) |

### 2.6 Individual plans vs Team and Enterprise

**Individual plans** are Free, Starter, Pro and Max. They get comments and SwishX's automatic MLR
check ("Run SwishX MLR Review" in the publish window), and Publish publishes straight away.
**Team and Enterprise** add the team review layer.

| Hidden on individual plans | Where |
|---|---|
| The tier rule, in one place | `settings-store.ts` → `isTeamPlan()` / `useIsTeamPlan()`. It reads the org plan; no plan = Free; the seeded demo counts as team |
| The MLR Review sidebar tab, plus a redirect from `/mlr-review` to Home | `sidebar.tsx` (`teamOnly`), `src/app/mlr-review/page.tsx` |
| Settings → Compliance and MLR (approval chains) | `settings-shell.tsx` (`teamOnly`) |
| Veeva in Settings → Integrations | `section-integrations.tsx` |
| Approval chains in Video, Docs, Ads and Email, so Publish publishes directly | `review/asset-review.tsx` → `useAssetReview` |
| The Home "waiting on you" card, review notifications and review states | `review-store.ts` → `useWorkspaceReviewItems` returns nothing |
| "Send to Veeva PromoMats", the email PromoMats package and the audit-trail line in Share | `share-review-modal.tsx` |

Upgrading to Team or Enterprise in the pricing pop-up brings all of it back at once.

---

## 3. Decisions made today (keep these)

1. No brand at sign-up; a workspace holds any number of brands.
2. Sign-up is name + workspace only. Use type, org name and "how heard" are asked in the app,
   after the welcome. "How heard" can be skipped.
3. Personal accounts never see an org-name field. Switching to Agency or Company in Settings asks for it.
4. Credits are shared across workspaces. Only org admins create workspaces, and the plan limits how many.
5. Brand Mark is required for branded content only.
6. A product someone creates is ready to use immediately (no review).
7. Individual plans (Free–Max) have comments and the automatic MLR check only. Team MLR review, approval chains and Veeva PromoMats are Team and Enterprise.

---

## 4. Known gaps (next up, not done)

- **Free plan vs cost:** the default 2,500-credit render against 150 credits needs an "Upgrade" path, not "top up".
- **Demo characters still appear** in Video and Ads: Dr. Maya Kapoor, Rohan, Aisha.
- **Sample prompts and chat chips don't match the therapy area:** psoriasis/EMBRACE-3 on an oncology drug; "Phase III dosing of Oncology".
- **A new product shows invented data:** attachments (5), images (15) and variants (vials, syringe) nobody entered.
- **Product images from Create Brand don't carry over:** they should auto-attach as packshots in new projects.
- **MLR "Reset Samples" button** still shows for new accounts.
- **Feature locks per plan** (from the pricing sheet) are being done by Sujal and Krisna.

## 5. Also in this commit (earlier work)

- **Ads placements as per-account pills:** `placement-pills.tsx`, `placement-picker.tsx`.
- **Banner sizes as chips:** `banner-sizes.tsx`.
- **Sidebar account/workspace menu reorganised:** org on top, workspaces nested under it.
- **Editor artboard reference images:** `docs/editor-artboard/`, `swishx-editors-artboard.png`.
