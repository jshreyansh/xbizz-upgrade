> Research report, 2026-12-15. Kept as written. Line numbers refer to `email-veeva-package.ts` at commit 7a0a4df.

# HCP email export: findings outside Veeva (checked 15 Dec 2026)

**Build decisions**
- **Life Sciences Cloud (LSC):** Salesforce publishes the ZIP spec, and I read it first-hand. Build this one exactly.
- **Marketing Cloud Engagement:** I found no documented ZIP import. Ship HTML, images and instructions.
- **Marketing Cloud Next:** treat as a manual rebuild.
- **IQVIA OCE:** the package layout is not public. Label that export "confirm with your IQVIA admin".

Pages marked † were seen only as search snippets. "SF" = `https://help.salesforce.com/s/articleView?type=5&id=`

## 1. Claims tested

| Claim | Verdict | Source |
|---|---|---|
| LSC ZIP contents unknown | **Now confirmed** (section 2) | SF`ind.lsc_email_template_zip_files.htm` |
| LSC uses language folders, or one `index.html` per language | **Wrong.** The main file is `index.html`. Extra languages are suffixed files such as `index_en_US.html` or `index_fr.html`; codes are case-sensitive | same |
| LSC merge fields are Mustache | **Confirmed.** Lowercase, e.g. `{{recipient.firstname}}`, `{{sender.email}}` | SF`ind.lsc_email_template_attributes.htm` |
| LSC merge fields cover User and Account only | **Partly wrong.** True on desktop; mobile also supports associated objects | same |
| LSC fragments are only separate records | **Wrong.** They travel in the ZIP's `fragments` folder, and records are created on upload | SF`ind.lsc_email_manage_fragments.htm` |
| LSC template object has no MLR state | **Confirmed.** Versions are only Active/Inactive | Dev Guide v68 PDF: https://resources.docs.salesforce.com/latest/latest/en-us/sfdc/pdf/life_sciences_dev_guide.pdf |
| LSC content arrives from PromoMats | **Unconfirmed.** I found no native connector. Documented routes are admin upload and REST API. Vodori claims an AppExchange sync (vendor claim) | https://www.vodori.com/blog/why-vodori-is-the-backbone-of-salesforce-life-sciences-cloud-mlr-review |
| Marketing Cloud images ≤3 MB | **Wrong as a limit.** It is 5 MB per file. Images: jpg, jpeg, png, gif | SF`mktg.mc_ceb_supported_file_types.htm` |
| Marketing Cloud accepts ZIP of HTML plus images | **No evidence.** `.zip` is not in the supported file types. Documented route: paste or browse to HTML, upload images, replace each `src` with its Content Builder URL | SF`mktg.mc_es_build_email_from_html_using_content_builder.htm` |
| `%%unsub_center_url%%`, `%%member_busname%%`, `%%member_addr%%` | **Confirmed** | SF`mktg.mc_es_available_personalization_strings.htm` |
| OCE token syntax unknown | **Partly confirmed.** IQVIA notes show `{{sender.Firstname}}` and `{{recipient.Id}}`, documented for data queries (2022). Fragments support Mustache on Web (2023) | https://www.customerservice.iqvia.com/support/s/article/OCE-Personal-Mar-2022-Release-Notes ; https://www.customerservice.iqvia.com/support/sfc/servlet.shepherd/version/download/0682K00000l3VmCQAU |
| OCE ZIP = `index.html`, `thumbnail.jpg`, `banner.txt` | **One vendor's export, not IQVIA's spec.** `banner.txt` only holds eWizard version data; omit it | https://try.ewizard.io/docs/ewizardjs/guide/email-export/export-email-iqvia-oce.html |
| OCE supported through 2029 | **Confirmed** (April 2024). OCE CRM software licensed to Salesforce, with a "coordinated transition" to LSC. No later official date found | https://www.iqvia.com/newsroom/2024/04/iqvia-and-salesforce-expand-global-partnership-to-accelerate-the-development-of-life-sciences-cloud |
| IQVIA and Veeva dispute over | **Confirmed†** (Aug 2025). Data and software access deals; nothing found changing OCE | https://www.veeva.com/eu/resources/iqvia-and-veeva-announce-long-term-clinical-and-commercial-partnerships-and-resolution-of-all-disputes/ |
| Legacy Veeva CRM (on Salesforce) ends 2030 | **Wrong now.** Support ends December 2029. It uses Veeva's email format, not LSC's | https://www.veeva.com/resources/more-than-125-customers-worldwide-live-on-vault-crm-as-veeva-accelerates-the-industrys-agentic-transformation/ |
| Gmail clips around 102 KB | **Widely reported†, no Google source found** | https://docs.bird.com/applications/content/email-templates/concepts/gmail-clipping-of-emails |
| Outlook drops its Word engine in October 2026 | **Wrong.** Microsoft supports existing classic Outlook until at least 2029 and recommends opt-out migration from March 2027 | https://learn.microsoft.com/en-us/microsoft-365-apps/outlook/get-started/guide-product-availability |
| 2018 payer guidance is the latest word | **Outdated.** FDA issued a revised draft in June 2026. Until finalised, the 2018 version is the final one | https://www.fda.gov/media/133620/download |

## 2. What each package must contain

| Destination | Package |
|---|---|
| **LSC (admin-uploaded ZIP)** | `index.html` (required); `index_<ISO>.html` per extra language; `thumbnail.jpg` (required, ≤2.97 MB, ideally 220×280); `attachments/` (optional, each <2.97 MB, no semicolons in names, `required__` prefix locks one on); `fragments/*.html` (optional). The docs also say attachments "must be under 6 MB" for emails to process; I read that as the total. |
| **LSC setup sheet (typed by the admin)** | Template name, subject, start/end dates, product, topics, sender and reply-to type, communication subscription, languages, territories, whether the subject is editable. Leave "Ignore opt-out preferences" off. |
| **Marketing Cloud Engagement** | `email.html`, `images/`, plain text, subject and preheader, and an image map (filename → paste Content Builder URL). Footer needs the physical address and a profile center link; include `%%unsub_center_url%%` too. Optional blocks must be flattened or supplied as separate HTML blocks. It is a central-send tool, so the rep-choice model does not carry over. |
| **Marketing Cloud Next/Growth** | Copy deck, images and settings sheet. Documented creation is by components, with Physical Address and Unsubscribe merge fields. PDF attachments ≤5 MB. Hand-added HTML needs `data-contentblock-*` attributes to stay editable. Whole-email HTML import: **unconfirmed**. |
| **IQVIA OCE** | Provisional: HTML, thumbnail, fragments, attachments, plus a sheet with subject options, preheader, product, consent topic and status. Confirmed: OCE's Content API accepts email ZIPs containing fragments. Not confirmed: filenames, fragment markup, limits. LSC drew on licensed OCE software, but do not assume the formats match. |
| **MLR reviewer pack (all destinations)** | See section 3. |

**LSC markup** (SF`ind.lsc_email_template_supported_content.htm`):
- **Optional blocks:** `<table class="LSC_EmailFragments" min="1" max="3"></table>`; `min="0"` makes them optional.
- **Fragment file:** wrap in `<tr><td>…</td></tr>`, with no `<html>` or `<body>`. Filename maps to record name: case-sensitive, under 80 characters.
- **Approved subjects:** `<span class="LSC_DropDownInput" subject><span default>A</span><span>B</span></span>`
- **Personal note:** `<div class="LSC_RichTextInput"></div>`; add `required="true"` to make it mandatory. **No character limit is documented**, so put the limit in the instructions and do not claim it is enforced.
- **Rep's own subject:** possible only when both the org setting and the template setting are on (SF`ind.lsc_email_settings_subject_options.htm`).

**LSC API:** `POST /connect/life-sciences/commercial/bulk-email-template`. Required: `name`, one of `fileId` or `contentDocumentId`, and `emailSubject` with it.

## 3. Workflow and roles

Steps 1–4 and 8 are practice, drawn from vendor and agency guides (https://www.anthill.technology/modular-content-guide, https://blog.pulsehealth.tech/approved-email-in-pharma-9-program-design-elements-teams-often-miss/). I found no industry standard. Steps 5–7 use LSC documentation.

1. **Brief (brand or medical owner):** audience, sender role, product, indication, channel, dates.
2. **Claims and modules (marketer, agency):** each module carries its claims, references, copy, graphics and usage rules.
3. **Business rules (brand with MLR):** typical example: an efficacy module must always travel with a safety module. Others cover placement, channel, country, and minimum/maximum blocks.
4. **MLR review:** reviewers comment, then approve or reject. Modules are reviewed once; the finished email gets a lighter check that rules were followed.
   - My recommended pack, anchored on FDA's annotated-material model: clean render (desktop, mobile, images off), annotated render, every block, every subject and preheader, rules table, note limits, references with highlighted passages, current PI, link list, attachments, material ID, version and expiry.
5. **Regulatory:** Form FDA 2253 at first use. **CRM admin** uploads, sets dates, topics and territories, tests, then activates.
6. **Rep, MSL or key account manager:** picks template, subject and blocks; previews; checks consent; sends or schedules. LSC cancels sends to opted-out recipients.
7. **Change:** a new LSC version replaces the old one immediately if the template is active. Omitting `fragments/` **deletes the previous fragments**. Export complete packages, never deltas.
8. **Withdrawal:** the owner expires the master and the admin deactivates each destination copy. A downloaded ZIP cannot be recalled, so print the version and expiry in the setup sheet.

## 4. Content rules by email type

| Type | Rules |
|---|---|
| **Rep promotional** | Fair balance, with risk information of comparable prominence and readability (21 CFR 202.1(e)). Product-descriptive mailings are labeling and need full prescribing information under 21 CFR 201.100(d). Whether a PI link alone suffices is for regulatory to decide; I found no FDA text settling it for email. Generic name with each featured brand name. |
| **Boxed warning** | Name-only "reminder" ads are not allowed for these drugs (202.1(e)(2)(i)). Prominent placement in the email body is my recommendation. |
| **Form 2253** | Submit at initial dissemination with current labeling (21 CFR 314.81(b)(3)(i)). Revised pieces are submitted again using the eCTD "replace" operator. Annotated copies are encouraged, not required. https://www.fda.gov/media/128163/download |
| **CAN-SPAM** | No B2B exemption. Accurate headers and subject, ad disclosure, postal address, working opt-out for 30 days, honoured within 10 business days. https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business |
| **MSL / medical** | FDA recommends that emails on unapproved uses be **separate** from promotional emails, with an unapproved-use statement, current labeling and contraindications (nonbinding, Jan 2025). Use a separate template type with no promotional blocks. https://www.fda.gov/media/184871/download |
| **P&T / payer (HCEI)** | Only for payors, formulary committees and similar bodies, not ordinary HCPs. Must relate to an approved indication and rest on competent and reliable evidence. Needs a conspicuous statement of material differences from labeling. FDA's draft adds study design, limitations, risk information, indication, current labeling and funding bias. FDA treats it as promotional labeling, so **2253 applies**. |
| **Unapproved product information to payers** | Separate route (section 502(gg)): "not approved" statement, development stage, no safety or efficacy conclusions. The draft says FDA does not intend to enforce 2253-type submission here. |

**Directly relevant enforcement:** FDA's 26 May 2026 untitled letter on two Sucraid emails cited three faults: the full indication appeared only at the bottom in small plain type; material risks were missing; and risks were not in order of severity. https://www.fda.gov/media/192843/download

## 5. HTML build rules

- **Size:** warn at 90 KB and block at 100 KB (my thresholds), measured with **all** allowed blocks and the longest note. Clipping could hide the safety information.
- **Layout:** nested tables with `role="presentation"`, inline CSS, explicit widths. Outlook's Word engine does not support `max-width`, `float`, `position` or CSS background images. https://learn.microsoft.com/en-us/previous-versions/office/developer/office-2007/aa338201(v=office.12)
- **Gmail `<style>`:** head only, 16,384 characters total; overflowing blocks are dropped. https://developers.google.com/workspace/gmail/design/css
- **Images:** PNG or JPG at absolute HTTPS URLs. No base64 (fails in Gmail) or WebP (fails in classic Outlook). Never put claims or safety text only in an image. https://www.caniemail.com
- **Dark mode:** Gmail ignores `prefers-color-scheme` (2022 test). Set text and background colours together and test logos on dark.
- **Accessibility:** `lang`, descriptive links, meaningful alt text, `alt=""` for decoration, 4.5:1 contrast.
- **Plain text:** generate it, including the indication, safety text, PI URL, address and opt-out. Both Marketing Cloud products support it; LSC documents no plain-text file.

## 6. Edge cases to handle

1. **LSC images:** the overview says include images in the ZIP, but the file spec defines no image folder. Use hosted URLs and flag any without one.
2. **LSC unsubscribe:** I found no unsubscribe token in the pages I read. Emit a visible "admin must supply" item, never an invented token.
3. **LSC merge fields:** Salesforce's own pages disagree on nested names (`healthcareprovider` vs `healthcareproviders.0`). Limit the picker to direct `sender` and `recipient` fields.
4. **Blank names:** provide a greeting fallback.
5. **Token conversion:** translate per destination and fail the export if a foreign or unresolved token remains.
6. **Pairing rules** ("block A requires block B"): LSC documents only min/max. Merge paired content into one fragment or put safety in the fixed body.
7. **Safety text, PI link, address and opt-out** belong in the fixed body, never in optional blocks.
8. **No-block and maximum-block sends** must both be balanced; render and review both.
9. **LSC replaces content on upload**, so check PI date and expiry at export.
10. **Attachments:** LSC reps can select up to 12; validate per-file and total size.
11. **Mixed audiences:** block HCEI blocks in HCP templates, and promotional blocks in MSL templates.
12. **Marketing Cloud:** use a commercial send classification; transactional sends go to unsubscribed people. Its file URLs are public and survive deletion.

## Could not verify

- OCE's official ZIP layout, fragment markup, limits and classification fields. IQVIA's public ZIP spec covers presentations only†, and that site's security certificate has expired.
- OCE's status in IQVIA's latest 10-K (SEC blocked access).
- Any FDA statement on whether every block combination needs its own 2253 submission. Regulatory must decide.
- Any actual upload. Nothing here was tested in a live org; run one sample ZIP through a customer sandbox before calling the export "ready to load".
