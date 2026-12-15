# SwishX for Biz: Platform Updates (December 2026)

This is a summary of what changed, section by section, with how to try each part. The
prototype is the spec: the screens, copy and rules are intended behaviour, and the data is
mock. File paths and developer detail are in
[2026-12-03-self-signup-and-new-accounts.md](2026-12-03-self-signup-and-new-accounts.md).

---

## 0. Before you try anything

```bash
npm install && npm run dev        # http://localhost:3000
```

The app keeps everything in memory, so **a page reload resets it to the demo**. Move around
with the sidebar, never with the address bar.

You need two kinds of account:

| Account | How to get it | What it shows |
|---|---|---|
| **Demo (Team/Enterprise)** | Open the app. It starts as Siva Gnanam at Velmora | The full team experience: MLR review, approval chains, Veeva, all 8 roles |
| **New account (Free)** | DevTools → `localStorage.clear()` → `/signup` → a work email that isn't in the demo, e.g. `lee.chen@meridian-tx.com` → any 6-digit code → fill the card → **Create Account** → answer the pop-ups → close pricing | An individual plan with 150 credits |

To try another plan on a new account, open **Settings → Billing and Usage → Upgrade**:
- *Individual* tab: Starter, Pro, Max.
- *Team and Enterprise* tab: **Start a Team Pilot**.

---

## 1. Sign-up, sign-in and onboarding

**What changed**
- **One email screen** handles sign-in and sign-up. Personal addresses (Gmail, Outlook…) are
  blocked. A returning email lands in its last workspace.
- **Sign-up is one short card:** first name, last name, workspace name and terms. No brand,
  company type or plan is asked here.
- **Then onboarding runs inside the app**, as pop-ups over Home:
  1. **Welcome** with confetti: "Workspace Created".
  2. **What will you use it for?** Personal, An Agency (asks for the agency name), or A Life
     Sciences Company (Pharma, Biotech or Medtech, plus the company, picked from a searchable list of
     official companies for that sector; it can't be typed). Personal never asks for an
     organisation name.
  3. **How did you hear about us?** This step can be skipped.
  4. **Pricing.** It recommends Team for agencies and companies, Pro for personal use. Closing
     it keeps you on **Free with 150 credits**.
- The account type is read-only in **Settings → Organisation**. A Personal account changes
  type only by upgrading to Team or Enterprise (see section 2).

**Try it:** sign up as in section 0. Pick Personal once and An Agency once, and check that
only the agency asks for a name. Pick A Life Sciences Company to see the company list.

---

## 2. Plans, credits and the cost step

**Personal accounts convert to reach Team or Enterprise.** Personal Use can buy only Free,
Starter, Pro and Max. Choosing Team or Enterprise in the pricing pop-up opens three steps:
Agency or Life Sciences Company → its name → payment (Team) or a request (Enterprise).
- **Until SwishX confirms it,** the account stays Personal and team features stay off. The
  status shows in notifications, pricing and Settings → Organisation. Team is paid at this
  point, so its credits are usable straight away and the sidebar reads "Team · Converting".
- **Once confirmed,** the account takes its new type, name and plan, and team features turn on.
- **Try it:** on a new Personal account, choose Team in pricing and finish the steps. Then open
  Settings → Organisation and click **Confirm as SwishX**. That button is prototype only: in
  the product, SwishX's team confirms from their side.

**The sidebar credits row** opens a Credit Summary: used, available, total and a link to billing.

**Plans** come from the pricing sheet:

| Plan | Credits | Seats | Workspaces |
|---|---|---|---|
| Free | 150, once | 1 user and 3 guests | 1 |
| Starter | 200 a month | 1 user and 10 guests | 1 |
| Pro | 750 a month | 2 users and 25 guests | 2 |
| Max | 1,800 a month | 3 users and 99 guests | 5 |
| Team | 30,000 a year | 99 users and 999 guests | 99 |
| Enterprise | Custom | Unlimited | Unlimited |

- Credits belong to the organisation and are **shared by all its workspaces**.
- Only org admins create workspaces. Going over the plan's limit asks you to upgrade.
- There are no top-ups on Free; paid plans can buy packs.

**The cost step in Need Your Input** works the same in all four studios:
- Whatever sets the cost (length, quality, pages, placements, email type) **starts
  unpicked**. You choose the cost; it isn't a default you find out about later.
- An option your balance can't cover stays visible but **locked**, with "Needs N more credits".
- A strip underneath explains the shortfall:
  - Free: **Upgrade Plan**.
  - Paid plans: **Top Up** and **Upgrade Plan**.
  - People without billing access: **Ask for a Top-Up**.
- **Confirm stays blocked** until you pick something affordable.

**Try it:** on a new Free account (150 credits), open each studio. Video's qualities are
locked, and Docs can't afford a single page.

---

## 3. The studios: Video, Docs, Ads and Email

These rules apply to all four:
- **Step 2: a product or a disease.** Pick a product (branded) or a disease from the Disease
  Library (unbranded).
- **Brand Kit and Logo** (renamed from Brand Mark) is required for branded content when no
  logo is on file. It blocks Confirm until you deal with it:
  - A **drug project** offers **Add Product Brand Kit**, which opens that product's Brand Kit tab.
  - A **disease project** offers **Workspace Brand Kit**, which opens Settings. The card is
    optional there, with **Leave It Off**.
  - Both offer **Upload for This Project**.
- **Individual plans:** **Publish** goes out straight away, with comments and the automatic
  "Run SwishX MLR Review". **Team and Enterprise** send work through their approval chain.
- Headers show the signed-in person, and budgets show the real balance.

What each studio adds:

| Studio | What sets the cost | Notes |
|---|---|---|
| **Video** | Length and quality, in **Delivery and Cost** | HD Motion 2,500 and Cinematic 4K 7,500 credits a minute. Disease projects never ask for packshots |
| **Docs** | Number of pages | 300 credits a page. The side-panel **Choose Template** now runs the same checks as Confirm (it used to skip them) |
| **Ads** | Placements | Pick them yourself, or use **Use Suggested Placements** (about 6,000 credits). Placements you can't afford are locked |
| **Email** | The new **Email Type and Cost** section | Text Only 15 credits, Rich 60 |

**Try it:**
1. On the demo, open Video → HCPs → Velmora → Product Introduction and see Delivery and Cost.
2. Repeat it on a Free account to see the locks and the Upgrade Plan strip.
3. Click **Add Product Brand Kit**. It should open Velmora's Brand Kit tab.

---

## 4. Workspace libraries

Every account, including new ones of any type and plan, starts with the same **sample
library**: 11 products, 3 diseases, sample characters and voices.

### Product Library
- Each product has the tabs Dossiers, Claims, Attachments, Images and Brand Kit.
- **Create a Brand** (and New Brand Dossier, Add a New Brand in the studio pickers) is on
  **Team and Enterprise only**. Individual plans use the sample products.
- A product someone creates is usable straight away; there is no review step.

### Disease Library (was "Therapy Library")
- It is now a **flat list of diseases**. The therapy area (Oncology, Cardiology…) is only a
  label under each name and a search term.
- Each disease has the same tabs as a product:
  - **Dossier:** read-only.
  - **Claims:** each with a code like LUN-D01, its source and its dossier section, plus search.
  - **Attachments:** a guideline summary, an epidemiology pack and patient research, with View and Add.
  - **Images**
  - **Brand Kit:** the disease's own.
- **New Disease** is on **Team and Enterprise only**.

### Claims Library
- Every approved product claim in one list, filterable by product and source. Disease claims
  live on each disease's page.

### Characters and Voices (Content Library)
- Every plan can **use** the sample characters and voices.
- **Adding your own** (New Character, New Voice, Clone) starts on **Starter**. On Free those
  buttons open "Adding your own characters and voices starts on Starter" with Upgrade Plan.

**Try it:**
1. On Free, the Product Library has no Create a Brand button.
2. Upgrade to Team: Create a Brand and New Disease appear.
3. Open Disease Library → Lung Cancer and go through the five tabs.
4. On Free, click New Character to see the upgrade prompt.

---

## 5. Permissions: what depends on account type, and what depends on plan

**The plan tier changes what people see.** Account type decides which plans an account can
have: Team and Enterprise are for Agency and Life Sciences only, so Personal never has the
team features below. Otherwise it changes wording and the organisation setup.

| | Individual plans (Free, Starter, Pro, Max) | Team and Enterprise |
|---|---|---|
| Review | Comments plus the automatic SwishX MLR check; Publish goes out directly | Plus team MLR Review, approval chains, the "waiting on you" card |
| Sidebar | No **MLR Review** tab (`/mlr-review` sends you Home) | MLR Review tab |
| Veeva PromoMats | Hidden in Integrations and Share | Available |
| Add products and diseases | No | Yes (needs Manage Product Library) |
| Default roles | **Workspace admin, Editor, Guest** | The 8 team roles: Workspace admin, Marketing, Design, Field Force, Medical / Legal / Regulatory reviewer, Read only |
| Role editor areas | MLR Review and Approval Chains hidden | All areas |
| Seats | Counted (see section 2); at the limit Invite becomes **Upgrade Plan** | Not limited in the app |

**Roles**
- Every role is a set of access levels per area: Content, Product and Claims Library, Brand
  Kit, Pronunciations, Integrations, Team, Analytics, Billing, Workspace admin, plus MLR
  Review and Approval Chains on team plans.
- Workspace admin can't be deleted. Every other role, defaults included, can be edited or
  deleted, and admins can make their own.
- **Upgrading** from an individual plan to Team adds the 8 team roles next to the existing
  ones. **Downgrading** keeps every role, since people hold them; the review areas just hide.

**Users and guests**
- Anyone whose role can **create content** (or is admin) takes a **user** seat.
- Anyone who can only **view and comment** takes a **guest** seat. Custom roles count the same way.
- On **Free and Starter**, the single user seat is the owner's, so the button reads **Invite
  Guests** and only view-and-comment roles can be picked.
- Inviting more people than there are seats left is blocked, with **Upgrade Plan** next to
  the warning.

**Try it:**
1. On a new Free account, open Settings → Team. You should see "Free: 1 of 1 user and 0 of 3
   guests" and **Invite Guests**, with Guest as the only role.
2. Upgrade to Pro: it shows 1 of 2 users. Typing two addresses for Editor shows "Pro has 1
   user seat left".
3. Upgrade to Team: the 8 team roles appear, MLR Review is back in the sidebar, and
   Compliance and MLR is back in Settings.

---

## 6. Settings

| Section | Who sees it | What's new |
|---|---|---|
| **Organisation** | Org admins | Account type, read-only, with any pending conversion. A life sciences company picks its name from the official list. The workspace list and New Workspace (limited by plan) are here |
| **Workspace Profile** | Workspace admins | Name, markets, therapy areas |
| **Workspace Brand Kit** | Brand Kit view | The fallback for every asset. Disease projects point here |
| **User Profile** | Everyone | Your details and notifications |
| **Team** | Everyone views; Team: Manage edits | Seat counts on individual plans, Invite Guests and Upgrade Plan at the limit, plan-based default roles, and Role Configuration without the review areas on individual plans |
| **Compliance and MLR** | **Team and Enterprise only** | Approval chains |
| **Integrations** | Integrations access | Veeva is **Team and Enterprise only**. Teams and iMessage stay for everyone |
| **Appearance** | Everyone | Theme and language |
| **Billing and Usage** | Billing view | Plan, shared credit balance, Upgrade (opens the pricing pop-up), Buy Credits (paid plans only), usage, top-ups and invoices |
| **Pronunciations** | Pronunciations access | How the voice says names |

---

## 7. Still open (decisions needed)

1. **Prices don't match the pricing sheet.** The prototype charges Video 2,500 credits a
   minute and Docs 300 a page; the sheet says about 220 per 30 seconds and about 75 a page.
   At today's prices, Pro (750 a month) can't make any video.
2. **Logo for drug projects:** should the plan read the logo from the product's own brand kit
   (every sample product has one), instead of the workspace kit?
3. **Guests are workspace-wide for now.** They see everything published, read-only with
   comments. Sharing one asset with a guest isn't built.
4. **Veeva mentions left on individual plans:** PromoMats "verified" chips, Email's "Vault CRM"
   channel copy, and the email export text.
5. **Characters and voices:** the sample voices show demo history ("By Siva Gnanam"), and
   Refine → New Version is still allowed on Free.
