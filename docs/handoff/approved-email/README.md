# Approved Email: development handover

15 December 2026 · prototype on the `main` branch

**To share this with someone,** send `share/Approved-Email-Handover.zip`. It opens as a website and adds numbered screens and highlighted Veeva, Salesforce and FDA pages as the source of each rule.

This covers how a marketer makes an Approved Email in SwishX, what they can configure, how it is previewed and edited, what they download, and the rules and edge cases to build for.

**How to read it.** The prototype shows the intended experience, and all three downloads now work. Each part is marked:

| Mark | Meaning |
|---|---|
| **Decided** | The product owner decided it; the date is given |
| **Confirmed** | Checked against official documentation on 15 December 2026 |
| **Proposed** | Our recommendation, not yet approved |
| **Open** | Needs an answer from the product owner or a customer |

Nothing here has been tested in a live Veeva, Salesforce or IQVIA system. The packages follow the published documentation; the first upload to a sandbox is still to be done.

## 1. What it is

A sales rep can't freely write promotional email to a doctor. The marketer prepares an email in advance: fixed content, optional blocks, approved subject lines and room for a short personal note. Medical, legal and regulatory reviewers (MLR) approve it. The rep then picks, personalises within those limits, and sends from the CRM.

SwishX covers the first part only.

| Step | Who | Where |
|---|---|---|
| Brief, draft, configure, preview | Marketer | SwishX |
| Download the package | Marketer | SwishX |
| Upload, fill in fields, link related documents | Marketer or content administrator | Veeva PromoMats |
| MLR review and approval | Reviewers | Veeva PromoMats |
| Sync to the CRM, test send | CRM administrator | Vault CRM |
| Pick blocks, add a note, check consent, send | Rep, MSL or account manager | Vault CRM |
| Expire, replace or withdraw | Content owner | PromoMats, then the CRM |

**SwishX does not send email, capture consent or track opens.** (Decided 2 November)

### Words used here

| Word | Meaning |
|---|---|
| Template | The email's fixed content, as one HTML document |
| Block | A section built on an approved claim. Veeva calls an optional one an Email Fragment |
| ISI / PI | Important Safety Information / Prescribing Information |
| Token | A placeholder the CRM fills in, such as `{{accLname}}` |
| P&T Committee | The hospital group that decides which drugs are on its formulary |
| MSL | Medical Science Liaison: medical, non-promotional |

## 2. Decisions so far

| Date | Decision |
|---|---|
| 2 Nov | SwishX authors; the CRM sends |
| 2 Nov | Documents are linked, not attached (changed 15 December for Salesforce, which attaches them). Images are hosted, never embedded. Uploads go to MLR as their own item |
| 2 Nov | No invented link destinations: the marketer pastes every URL |
| 2 Nov | The template is chosen on the Email Plan, between Need Your Input and the editor |
| 2 Nov | Reps may choose from several approved subject lines |
| 4 Nov | "We will not do MLR on our side, but it will be done on Veeva PromoMats only", with status shown in SwishX |
| 5 Nov | No Veeva integration for now. The marketer downloads a package and uploads it by hand, and Share does not wait for approval in SwishX |
| 5 Nov | Audiences are HCPs and P&T Committee only |
| 3 Dec | Individual plans (Free to Max) have no approval chain and no Veeva; comments and the automatic check only |
| 15 Dec | Emails skip SwishX's own approval chain on every plan. MLR happens only in PromoMats |
| 15 Dec | Version 1 destinations: Veeva, Salesforce Life Sciences Cloud and HTML Package. The rest are hidden |
| 15 Dec | Sending platforms, one or several, are chosen once in Settings and not in each project. Share offers a download for each one |
| 15 Dec | What a rep or MSL can change depends on the platforms set in Settings. With none set, the email asks for one |
| 15 Dec | No fewest or most blocks. The sender can add any number of Optional blocks, or none |
| 15 Dec | A marketer can attach documents in **What Reps Can Change**: from Approved Materials, or by uploading. An upload is new, so it goes to MLR |
| 15 Dec | A block whose approval has ended is fixed in chat, from one **Fix in Chat** button on its card |
| 15 Dec | Documents are attachments in Salesforce and links in Veeva and the HTML Package. The editor shows which |
| 15 Dec | Preview tabs are Desktop, Phone and What Reps Can Change. Images Off is removed |
| 15 Dec | Rich Email is a flat 60 credits per email, and Text Only 15. (The pricing sheet still says 60 "per page".) |

## 3. The flow

[Flow map](flow-map/index.html): every screen as it was **before** the fixes, with the problems marked by number. ([One image](flow-map/whole-map.png))

### 3.1 Start
[Start screen](screens/01-start.png) · [New project window](screens/02-new-email-project.png) · [Brief](screens/03-brief.png)

1. Pick a starting tile or **New Email**.
2. **Audience:** HCPs (with optional specialty) or P&T Committee.
3. **What it's about:** a product, with its indications, or a disease with no product named.
4. **Who sends it** and **what it's for.**
5. Write a brief or use a sample, click approved materials to attach them (one row of small tiles under the brief; **Browse All** opens the library), then **Generate Plan**. Other emails are never offered as materials.

| Sender | Purposes offered | What they can personalise |
|---|---|---|
| Sales Rep | Meeting Follow-Up, New Data, Launch, Congress Invite, Access and Support, Formulary Review, Value and Outcomes | Note, subject, blocks, documents |
| MSL | Answer a Medical Question, Share a Publication, Congress Follow-Up | Same, medical content only |
| Head Office | New Data, Launch, Congress Invite, Access and Support, Formulary Review, Value and Outcomes | Nothing; sent as approved |

Formulary Review and Value and Outcomes are offered for P&T Committee only. An email about a disease offers Disease Education, Meeting Follow-Up and Congress Invite (MSL: Disease Education and the three medical purposes), each worded without a product. Its blocks come from the claims in the Disease Library.

### 3.2 Need Your Input

Sending platforms are not asked here. An admin picks one or several in **Settings → Integrations → Email Sending Platforms**. Veeva needs Team or Enterprise. A new account starts with none: emails can be written, but nothing can be downloaded until one is chosen. The choice can be opened from inside the email too. People without permission to manage integrations are told to ask an admin.

[Screen](screens/04-need-your-input.png)

| Section | Required | What it sets |
|---|---|---|
| Research and Sources | Yes | The dossier, plus the marketer's own files |
| Approved Brand Materials | No | Approved pieces to link and draw claims from |
| Audience and Sender | Pre-filled | Indication, therapy area, audience, sender, purpose |
| Email Type and Cost | Yes | Text Only (15 credits): no images at all, letter layouts only, materials as text links. Rich Email (60 credits): header image, chart, product image, picture cards. Approved materials are reused at no extra credits, and no video is ever made |
| Product and Device Visuals | No | Product images. Hidden for Text Only |
| Visual and Creative References | No | Look to follow. Never a source for claims |
| Brand Kit and Logo | When no logo is on file | The header mark |
| Buttons and Links | Yes | Main button, extra buttons, links to sources |
| What Sales Reps Can Change | Pre-filled, hidden for Head Office | The sender's permissions |

**What … Can Change, by platform in Settings**

| Platform | Options shown |
|---|---|
| None set | A prompt to choose one. Until then every ticked block is sent as approved |
| Veeva | Note (255 characters), subject line, content blocks, each document Mandatory or Optional, and buttons to add or upload a document. States that reps can always reorder the blocks they add |
| Salesforce | The same, with no note limit and no mention of reordering |
| HTML Package only | None: sent exactly as approved |
| More than one | One set of options with the stricter limit; differences are labelled by platform |

SwishX adds the ISI, unsubscribe link, company address, job code, references and tracked links itself.

### 3.3 Email Plan
[Screen](screens/05-email-plan.png) · [Block rules](screens/06-block-rules.png)

- **Subject lines:** three drafted, plus the marketer's own (80 characters at most). One fixed, or several for the rep to choose from.
- **Content blocks:** each shows its claim, source and approval end date. The marketer ticks which are in the set, sets each block's rules, and can attach buttons or source links to it.
- **Expired blocks:** a block whose approval has ended can't be ticked. [Fix in Chat](screens/16-fix-in-chat.png) sends it to chat, where SwishX asks for a renewed approval, attached with **+**, or offers another approved claim. The block then comes back into the email. In the prototype the end date is read from the message, or set two years on; the real product must read it from the file and have it confirmed.
- **Loader:** after Content Blocks, [a short wait](screens/17-preparing-templates.png) while templates are prepared for the chosen blocks.
- **Template and layout:** SwishX layouts or the brand's own templates, previewed with the real content.

### 3.4 Editor
[Screen](screens/07-editor-attachments.png)

**Attachments.** With Salesforce chosen, documents sit in an attachment row under the subject. With Veeva or HTML they are link cards in the body. With both, both show, each labelled. Videos and ads are always links.

The left side lists the email's parts, the middle is the email, and the right side has Chat, Claims and Comments. Clicking a part changes the toolbar.

| Part | Type | Edits offered |
|---|---|---|
| Logo, safety links | Locked | View guidelines; view the links table |
| Hero image | Locked for the rep | Regenerate, replace, hide |
| Subject heading | Locked for the rep | Size, bold, rewrite, shorten |
| Greeting | Filled in by the CRM | Text size |
| Personal note | Rep types | Turn on or off, text size |
| Opening and indication | Locked for the rep | Size, rewrite, shorten |
| Content blocks | Rep chooses, or fixed | Tick in or out, rep choice, hide chart, rewrite |
| Inserted image or video | Locked for the rep | Alt text, still or GIF thumbnail, replace, remove |
| Attached documents | Rep chooses the Optional ones | Add, remove, allow a choice |
| Button | Locked for the rep | Size, colour, alignment, rewrite |
| Sign-off | Filled in by the CRM | Show or hide the photo |
| ISI, footer | Locked | None beyond viewing and size |

**Simulated in the prototype:** regenerating images only shows a message, and chat rewrites reply "Done" without changing the copy. Chat can really remove the note and lock the blocks. **Replace Hero** adds a second image instead of replacing the first.

### 3.5 Previews

| View | What it shows |
|---|---|
| Desktop | The email as received, on a computer |
| [Phone](screens/08-phone.png) | 360 px wide |
| [What Reps Can Change](screens/18-what-reps-can-change.png) | Every part marked Locked, Filled In, Sender Chooses or Sender Types |
| [Try It as a Rep](screens/10-try-it-as-a-rep.png) | A simulated send: subject, blocks, order, note, documents; plus no consent, opted out, and expired block |
| [Preview and Publish](screens/11-preview-and-publish.png) | The final email, the list of items for MLR, and every link |

**Proposed additions:** dark mode, plain text, and the email with the fewest and the most blocks a rep could send. Both extremes must carry balanced safety information.

### 3.6 Publish and Share
[Share window](screens/12-share.png)

1. Run the automatic check. Blockers stop publishing; warnings don't.
2. Publish. This creates a version and opens comments.
3. **Share:** copy a review link or download the package.
4. **Edit** reopens the email; publishing again makes the next version.

**Decided 15 December:** publishing an email never starts SwishX's approval chain. **Publish** creates the version straight away.

**Proposed:** after download, show "With PromoMats". The marketer then records Approved, with document number and expiry, or Changes Requested.

## 4. What can be configured, and what each system supports

| Setting in SwishX | Veeva | Salesforce Life Sciences Cloud |
|---|---|---|
| Mandatory block | Fixed in the template HTML | Fixed in `index.html` |
| Optional block | Email Fragment, through `{{insertEmailFragments}}` | File in `fragments/`, through `<table class="LSC_EmailFragments" min="0" max="N">`, where N is every Optional block |
| Fewest and most blocks | Supported; not used (15 December) | Supported; not used |
| Rep reorders blocks | Optional blocks only. November research found no Veeva setting to turn it off | Not confirmed |
| Rep's note in the template | `{{customText(255)}}` | `<div class="LSC_RichTextInput">`; no character limit documented |
| Rep's note inside an optional block | **Not supported** | Not confirmed |
| Choose a subject line | `{{customText[A\|B\|C]}}` as the whole subject | `LSC_DropDownInput` with `subject` |
| Choose documents | Not a separate feature. Needs each document in its own optional block | `attachments/`; the `required__` prefix locks one on |
| "Block A needs block B" | Not found | Not supported; only minimum and maximum |
| Consent check | `check_consent__v`: Yes, No or Default | Communication subscription and opt-out settings |
| Expiry | Field on each document; needs an expiry policy in that Vault to act on it | Start and end dates |

**Rules to build (Proposed; 1 to 4 are in the prototype)**

Veeva has one fragment token per template, so Optional documents and Optional blocks are in the same list for the rep.

1. Every block is Mandatory or Optional. "Choose Which Blocks" is on when at least one is Optional. Remove it as a separate switch.
2. No limit on how many Optional blocks are added: none, some or all.
3. Allow a note inside a block only when that block is Mandatory.
4. Limit reordering to optional blocks, and show it only for Veeva. There is no on/off switch.
5. Keep the ISI, PI link, address and opt-out in the fixed content, never in an optional block.
6. If a block needs safety text beside it, put both in the same block.

## 5. The download

One download for each platform chosen in Settings. All are built from one shared drawing of the email, so they carry the same layout, chart, pictures, buttons, links and references as the screen. [Samples of all three](sample-packages/).

**Values only the customer has** (addresses of the Prescribing Information and unsubscribe pages, Vault document IDs, the web folder for images) can be typed under **Add Your Links** in Share. One left blank becomes a marker such as `[[UNSUBSCRIBE PAGE]]` in the file and is listed in the README. Nothing is invented. **Open:** should a blank value stop the download in the real product?

**References.** Mandatory blocks are numbered and listed in the footer. An Optional block carries its own reference under its text, so nothing is renumbered when a rep leaves one out. This replaces the earlier idea of using Veeva's citation tokens, which aren't on Veeva's current token page.

### 5.1 Veeva package

A Veeva email is a set of documents, not one file. (Confirmed)

| File | Becomes in PromoMats |
|---|---|
| `template/email-template.html` | Email Template |
| `template/assets.zip` | The template's Assets. Only when the email has images; paths in the HTML match the ZIP |
| `template-fragment/isi-footer.html` | Template Fragment |
| `fragments/NN-name.html` | One Email Fragment per optional block |
| `metadata-sheet.csv` | Values to type into each document's fields |
| `relationships.csv` | Links to add by hand: PI, ISI, pieces, fragments, footer |
| `content-rules.csv`, `claims-references.csv`, `links.csv` | For reviewers; not uploaded |
| `vault-loader/documents.csv` | Optional bulk load |
| `preview/preview.html`, `README.txt` | Sample render and upload steps |

**"The metadata"** customers ask about is the fields plus the relationships.

| Field | API name | Notes |
|---|---|---|
| Product | `product__v` | Matches the CRM by External ID. One per fragment |
| Country, Language | `country__v`, `language__v` | The country needs a Vault abbreviation or the sync fails |
| Expiration Date | `expiration_date__v` | API name not confirmed first-hand |
| Subject | `subject__v` | 255 characters at most |
| From Address, From Name | `from_address__v`, `from_name__v` | `{{userEmailAddress}}`, `{{userName}}` for personal senders; a fixed address for Head Office |
| Reply To Address, Name | `reply_to_address__v`, `reply_to_name__v` | Optional |
| Consent Check | `check_consent__v` | "Yes" means consent is checked, not that only opted-in doctors receive it |
| Email Template Type | `email_template_type__v` | Blank means standard |
| Restrict Fragments by Product | `restrict_fragments_by_product__v` | Older Vaults may spell it `restrict_fargments_by_product__v` |
| Hide from CRM Library | `crm_hidden__v` | An administrator may need to add it |
| Key Message | `key_message__v` | Must be an existing record. Leave blank unless supplied |
| Target Platform | `crm_target_platform__v` | Optional; blank is read as Salesforce |

**HTML rules (Confirmed unless noted)**

- UTF-8, 131,072 characters at most, table layout, inline CSS, no external stylesheets.
- The fragment token appears once, alone in an empty `<table>`. Each fragment is wrapped in `<tr>`.
- `{{customText}}` works only in the template and the subject.
- `{{$123}}` needs the real Vault document ID, not the document number.
- Outside links carry `?{{AppDocId}}` for click tracking. Never add it to Vault links.
- Asset file names can't contain `%`, `/` or `?`. Images become public.
- Keep the finished email under 100 KB with every block included, because Gmail is widely reported to cut off longer email. (Proposed limit)

### 5.2 Salesforce Life Sciences Cloud package

Salesforce publishes this format. (Confirmed)

The download holds the ZIP to upload, and beside it `setup-sheet.csv`, `images-to-host/`, a preview and a README. The ZIP to upload contains:

```
index.html                 required
index_fr.html              one per extra language (not built: English only)
thumbnail.jpg              required, 2.97 MB at most, ideally 220 × 280
fragments/<name>.html      optional; <tr><td>…</td></tr>, no <html> or <body>
attachments/<file>         optional; each under 2.97 MB, 6 MB together; required__ locks one on
```

- The setup sheet lists name, subject, dates, product, sender and reply-to. Topics, territories and the communication subscription are left for the administrator.
- Salesforce has no MLR step for email templates, so MLR must be finished **before** the upload.
- Share stops the download when an attachment is too large, and names the file.
- Library documents are placeholder PDFs in the prototype. Uploaded documents are the real files.
- Tokens are lowercase, such as `{{recipient.firstname}}` and `{{sender.email}}`.
- **Always export the complete package.** Uploading without `fragments/` deletes the previous fragments.
- No unsubscribe token or image folder was found in the documentation. Use hosted image URLs, and list unsubscribe as something the administrator must supply.

### 5.3 HTML Package

`index.html`, `images/`, `documents/` (what the marketer uploaded), `email.txt`, `links.csv`, a preview and a README. It can't offer choices, so every chosen block is in it. The name and sender are markers to swap for the platform's own fields.

### 5.4 Other destinations

Version 1 includes only the HTML Package from this table. The others are hidden and kept here for later.

| Destination | What we can promise |
|---|---|
| Salesforce Marketing Cloud | `email.html`, `images/`, plain text, subject and preheader, and an image list. No ZIP import is documented: the HTML is pasted and images uploaded separately, 5 MB each at most. Uses `%%unsub_center_url%%`, `%%member_addr%%`. Head Office sends only; rep choices don't carry over |
| IQVIA OCE | Provisional. The package format isn't public, so the customer's IQVIA administrator must confirm it. IQVIA said in 2024 that OCE is supported to 2029, with customers moving to Salesforce |
| HTML Package | One HTML file, images, plain text, link list |
| HubSpot, Braze | Not researched. Proposed: remove, or offer the HTML Package |

**Older Veeva CRM** runs on the Salesforce platform but uses Veeva's package, not this one. Its support now ends in December 2029. Ask each customer which they mean by "Salesforce".

## 6. Content rules

These need sign-off from the customer's regulatory team.

| Email | Rule |
|---|---|
| Rep promotional | Risk information comparable in prominence to benefits. Indication near the top. Generic name with the brand name. Full PI available |
| Boxed warning product | Warning shown in the email itself. No name-only reminder emails |
| MSL | Separate from promotional email; no promotional blocks or marketing buttons |
| Formulary Review, Value and Outcomes | Economic claims go to payers and formulary committees, **not ordinary doctors** |
| Disease, unbranded | No product name, claims, ISI or trademark line |
| All commercial email | Accurate sender and subject, postal address, working unsubscribe (CAN-SPAM) |

Promotional pieces are filed with FDA on Form 2253 at first use. Whether each block combination needs its own filing is a question for regulatory.

In May 2026 FDA cited two emails because the full indication appeared only at the bottom in small type, important risks were missing, and risks weren't in order of severity. Our layouts put the indication near the top; keep it that way.

## 7. Problems found, and where they stand

Found by walking the app, reading the code and opening a downloaded package. [The old package is kept here](current-package-known-faults/) as evidence; **don't copy it**. Use [the samples](sample-packages/).

### Must fix

All 15 are fixed in the prototype.

| # | Problem | Fix |
|---|---|---|
| 1 | **The download isn't the email on screen.** It drops the chosen layout, chart, product image, inserted images, videos and links, extra buttons, source links, block links, text styles, references and privacy link | **Fixed 15 December:** the screen and the files share one source. Checked with an inserted image, a video, attached documents, Text Only and Rich |
| 2 | **A disease email comes out branded:** "Heart Failure®", "Heart Failure met its primary endpoint", ISI, trademark line. [Screenshot](screens/before-fixes/13-bug-disease-email-branded.png) | Use the saved disease topic; make the email unbranded throughout. **Fixed in the prototype 15 December:** email, plan and downloaded files checked with Heart Failure |
| 3 | **Every new email starts with another brand's links:** `onkavia-hcp.com` and an Onkavia study | Start with one empty main button. **Fixed in the prototype 15 December:** one empty main button, and anything added starts empty |
| 4 | **Optional blocks are compulsory.** With one optional block the token is `[1,1]` | **Fixed 15 December:** the token has no limits, so a rep can add none, some or all. An Optional document gets its own fragment |
| 5 | **All blocks default to Mandatory** while "Choose Which Blocks" is on | Rule 1 in section 4. **Fixed in the prototype 15 December:** the lead block starts Mandatory and the rest Optional; the separate switch is gone |
| 6 | **Notes inside optional blocks**, which Veeva doesn't support | Rule 3 in section 4. **Fixed in the prototype 15 December:** a note can only go in a Mandatory block |
| 7 | **The From Address is one sample person's** for every rep | **Fixed 15 December:** `{{userEmailAddress}}`; a fixed address only for Head Office |
| 8 | **The header image path doesn't match the ZIP:** `assets/hero.jpg` against `hero.jpg` | **Fixed 15 December:** paths match the ZIP. Still to test in a Vault |
| 9 | **The safety footer isn't related to the template** | **Fixed 15 December:** Related Template Fragments is in `relationships.csv` |
| 10 | **Document links use invented Vault IDs** from the second document on | **Fixed 15 December:** the ID is asked for in Share, or marked in the file |
| 11 | **Fixed footnote numbers and no reference list in the HTML** | **Fixed 15 December:** see References in section 5 |
| 12 | **Only the Veeva package can be downloaded.** Share lists every platform chosen in Settings, but Salesforce and HTML Package say "Download Not Ready Yet" | **Fixed 15 December:** all three download |
| 13 | **Economic purposes are offered for ordinary HCPs** | P&T Committee only. **Fixed in the prototype 15 December:** only P&T Committee sees Formulary Review, and Value and Outcomes |
| 14 | **An already expired email downloads** with only a warning | Block expired content. **Fixed in the prototype 15 December:** an expired block can't be ticked; if one expires after publishing, Share stops every download |
| 15 | **Two approval processes.** The banner says sharing opens after approval while Share already works | Decided 15 December: remove SwishX's approval chain from emails. **Fixed in the prototype 15 December:** Publish publishes on every plan, with no chain and no banner |

### Should fix

Rows without "Fixed" are still open. Two more were found and fixed on 15 December: files attached in chat were silently dropped in every studio, and the lead chart could show the wrong placebo number (35% for a claim that says 1%).

| # | Problem | Fix |
|---|---|---|
| 16 | PI and ISI links sit inside the footer fragment, where Veeva doesn't list them as supported | **Fixed 15 December:** the links are in the template, not the fragment |
| 17 | `{{AppDocId}}` is listed in `links.csv` but missing from the HTML | **Fixed 15 December:** added to every outside link |
| 18 | (Open) The bulk-load CSV uses plain names for Product, Country and Key Message, and can't load images | Use record lookups, or drop it from version 1 |
| 19 | Apostrophes are removed from subject lines: "you're" becomes "youre" | **Fixed 15 December:** apostrophes are kept. A `"` or `\|` stops the download with a message |
| 20 | Preview and Publish lists every block as a fragment, with different document numbers from the package | Use the same model as the package |
| 21 | When the rep picks another subject, the heading inside the email stays the same | Give the heading its own approved text |
| 22 | Individual plans get a PDF, PNG or JPG, and the bar still mentions PromoMats | Offer the HTML Package |
| 23 | An insecure `http://` link passes the final check | Block it |
| 24 | The link check always says "the page loads" | Really check it, or say it wasn't checked |
| 25 | The Share window says "21 CFR Part 11 and Veeva Audit Trail Verified", with nothing behind it | **Fixed 15 December:** removed for emails |
| 26 | An MSL email shows no indication on screen, but the download includes it | Agree the rule and use it in both |
| 27 | With several indications selected, only the first appears | Show all, or require one |

## 8. Edge cases to build for

| Case | Expected behaviour |
|---|---|
| No approved pieces in the library | Empty state; the email still works from the dossier |
| All blocks unticked | Can't build |
| Too many blocks for the layout | Warn, and suggest one that fits |
| Block expires soon | Warn. The template's expiry is its earliest fixed claim |
| Block already expired | Block the download until it's removed or renewed |
| Upload shows a number with no approved claim | Goes to MLR as a new claim |
| Missing alt text | Warn in the editor, block at download |
| Missing or insecure URL | Block publishing |
| Doctor has no title or last name in the CRM | Agree a greeting fallback with the CRM administrator |
| Subject options over 255 characters together | Warn; whether Veeva counts the whole list is unconfirmed |
| Sender changed after configuring | Keep the content, reset that sender's permissions, and say so |
| Audience changed after blocks were picked | Warn before blocks and materials are cleared |
| Edited after download | Mark the earlier package out of date |
| Approved email needs a change | Upload as a **new version** of the same PromoMats document, not a new document |
| Linked PI, ISI or piece not approved in Vault | Veeva won't send. List them in the package README |
| Withdrawal | A downloaded ZIP can't be recalled. Print version and expiry inside it |
| Template expires while a rep has a draft | Veeva lets the rep only discard it; an expired block is removed after an alert |
| Token left over from another system | Stop the download |
| No consent, or opted out | Handled by the CRM; shown only in the simulation |

## 9. Questions to answer

**For the pilot customer**

1. Vault CRM, older Veeva CRM, or Salesforce Life Sciences Cloud?
2. Can their Vault administrator export one approved template, one fragment and one footer, with fields and relationships? This settles most open Veeva points.
3. Classic templates or Veeva's Email Builder? Email Builder needs a different package and isn't covered here.
4. Can we test one package in a sandbox?

## 10. Ready to ship when

- [ ] The email on screen and in the package match for every layout and insert.
- [ ] Every setting in section 4 changes the package.
- [ ] A disease email contains no product name, ISI or trademark line.
- [ ] Expired content, missing URLs, unknown document IDs and leftover tokens stop the download.
- [ ] The smallest and largest versions a rep can send have both been reviewed.
- [ ] One Veeva package uploads, syncs and test-sends in a customer sandbox.
- [ ] One Salesforce package does the same.

## 11. Where things are

| What | Where (`src/features/workspace/`) |
|---|---|
| Audiences, senders, purposes, blocks, destinations, links | `email-options.ts` |
| The email being made | `email-store.ts`, `email-project.ts` |
| Need Your Input, Email Plan | `email-directions-screen.tsx`, `email-plan-inputs.tsx`, `email-plan-step.tsx` |
| Editor, email drawing | `email-studio-screen.tsx`, `email-canvas.tsx` |
| Email type and cost, materials cards | `email-type-cost.tsx`, `email-materials-shelf.tsx` |
| What the sender can change, platform prompt | `email-sender-options.tsx`, `email-platform-notice.tsx`; rules in `platformRules()` in `email-options.ts` |
| Insert and upload | `email-insert.tsx`, `email-upload-document.tsx` |
| Rep simulation | `email-rep-preview.tsx` |
| Fixing an expired block in chat | `email-block-fix.ts` |
| Publish preview | `email-export.tsx` |
| The email's words and pictures, shared by screen and files | `email-content.ts` |
| The email as HTML, and what differs by platform | `email-html.ts` (`EmailDialect`) |
| Packages | `email-veeva-package.ts`, `email-sfdc-package.ts`, `email-html-package.ts`, with `email-package.ts` and `email-package-files.ts` |
| Share window | `share-review-modal.tsx`, `email-package-card.tsx` |
| Approval chain | `../review/asset-review.tsx`, `../review/review-store.ts` |

The prototype has no backend. Data is sample data, and a reload clears it.

**Research,** with sources for the claims above:

- [Veeva recheck, 15 December](research/2026-12-15-veeva-recheck.md)
- [Salesforce, IQVIA, workflow and content rules, 15 December](research/2026-12-15-salesforce-iqvia-industry.md)
- November reports: [PromoMats](research/2026-11-04-veeva-promomats.md), [Veeva CRM](research/2026-11-04-veeva-crm.md), [other platforms](research/2026-11-04-other-crms-and-marketing-platforms.md)
- November artifacts, partly out of date: [flow document](https://claude.ai/artifact/MQfGVj65563qjMLssx4QHC), [first mockup](https://claude.ai/artifact/TkRA26tD3DL9YUuqce1uci), [post-publish mockup](https://claude.ai/artifact/HUkSmSsBjsAnEEWLByQghf)
