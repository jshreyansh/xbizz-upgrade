> Research report, 2026-12-15. Kept as written. Line numbers refer to `email-veeva-package.ts` at commit 7a0a4df.

# Veeva Approved Email export: what official docs say (checked 2026-12-15)

I opened every source below except those marked "snippet". No repo files were changed. Nothing was tested in a live Vault.

**Two sync models now exist.** Findings marked [DM] are documented only for the newer "Document Model" integration. Customers may still be on the Object Model.

**Sources**
- **TOK** https://vaultcrmhelp.veeva.com/doc/Content/CRM_topics/Multichannel/ApprovedEmail/CreatingContent/ConfigTokens.htm
- **TPL** …/ApprovedEmail/CreatingContent/CreatingAETemplates.htm (same base path as TOK)
- **FRG** …/ApprovedEmail/CreatingContent/CreatingAEFragments.htm
- **CIT** …/ApprovedEmail/CreatingContent/AddingFootnotesCitations.htm
- **PLAT** …/ApprovedEmail/CreatingContent/SettingTargetPlatform.htm
- **HDR** …/ApprovedEmail/ManagingContent/CustomizeHeaders.htm
- **CONS** …/ApprovedEmail/ManagingContent/SetConsentEmailTemplate.htm
- **TRK** …/ApprovedEmail/ReportAE/TrackingActivity.htm
- **TAB** …/ApprovedEmail/SendAE/ApprovedEmailTab.htm
- **INT** …/ApprovedEmail/ConfiguringAE/AECRMVaultIntegration.htm
- **INT-DM** https://vaultcrmhelp.veeva.com/doc/Content/CRM_topics/Multichannel/ApprovedEmailDocModel/ConfiguringAE/AECRMVaultIntegration.htm
- **PDF** https://crmhelp.veeva.com/doc/Content/Print-only_topics/Approved%20Email%20Content%20Creation%20Guide.pdf (25R2, legacy CRM)
- **PM-SET** https://commercial.veevavault.help/en/gr/12080/
- **PM-REL** https://commercial.veevavault.help/en/gr/11974/
- **PM-EXP** https://commercial.veevavault.help/en/gr/10193/
- **18R1** https://rn.veevavault.help/en/gr/archive/18r1/18r1-data-model-changes-promomats/
- **22R3** https://rn.veevavault.help/en/gr/archive/22r3/22r3-data-model-changes-commercial/
- **24R1** https://rn.veevavault.help/en/gr/archive/24r1/24r1-data-model-changes-commercial/
- **LD-DOC** https://platform.veevavault.help/en/gr/26605/
- **LD-REL** https://commercial.veevavault.help/en/gr/43263/
- **LD-REN** https://commercial.veevavault.help/en/gr/26915/

## 1. Claims and verdicts

| Claim | Verdict | Source |
|---|---|---|
| `{{customText}}`, `(255)` and picklist work inside an Email Fragment | **Wrong.** Email Templates and Subject only. `:Required` and `customRichText` are templates only | TOK, PDF |
| `{{PILink}}`, `{{ISILink}}`, `{{PieceLink}}`, `{{$id}}` work in a Template Fragment | **Not listed as supported.** Only Templates and Email Fragments are. A components page does say template fragments may hold Vault links, so test it | TOK, PDF |
| `{{$ID}}` for linked documents | Confirmed, e.g. `{{$20}}`. It is the integer after `#doc_info/` in the Vault URL, not the document number. Target should be in Other Related Documents | TOK, FRG |
| `{{insertEmailFragments[min,max]}}` | Confirmed. One per template, in an otherwise empty `<table>`. Max 0 or blank means no limit; `[,]` means no limits | TOK, TPL |
| Fragments must be wrapped in `<tr>` | Confirmed | FRG |
| `{{emailTemplateFragment}}` inserts the footer | Confirmed, templates only. No wrapper markup is documented | TOK |
| How a Template Fragment is bound | **New finding:** a **Related Template Fragments** relationship [DM]. The PromoMats relationship page does not list it, so ask the Vault admin | INT-DM vs PM-REL |
| `{{AppDocId}}` | Confirmed: `https://site.com/?{{AppDocId}}` expands to `?AppDocId=…`. For non-Vault links only; on Vault links it breaks preview and edit access | TOK, TRK |
| Picklist subject `{{customText[A\|B]}}` | Confirmed. Must be the only text in Subject, on one line. No `\|`, `"` or `quot;` in values; no HTML | TOK |
| `{{accTitle}}`, `{{accFname}}`, `{{accLname}}`, `{{userName}}`, `{{userEmailAddress}}` | Confirmed; case-sensitive | TOK |
| `{{unsubscribe_product_link}}` | Confirmed for Templates and Email Fragments. No official example of it inside `href` was found | TOK |
| Fields `subject__v`, `from_address__v`, `from_name__v`, `reply_to_address__v`, `reply_to_name__v`, `email_template_type__v` | Confirmed. The earlier "unconfirmed" is resolved | 18R1, INT-DM |
| `check_consent__v` | Confirmed API name. PromoMats help labels it **Consent Check** | INT-DM, PM-SET |
| `restrict_fragments_by_product__v` | Confirmed in the current mapping table. 18R1 spells it `restrict_fargments_by_product__v`. Read the target Vault | INT-DM, 18R1 |
| `crm_hidden__v` | Confirmed. An admin may need to add it to the document types | INT-DM; …/ManagingContent/HideAEContent.htm |
| `key_message__v` | Confirmed, but it is an **object reference matched on External ID**, and an admin must add it | PM-SET, INT-DM |
| `product__v`, `country__v`, `language__v` | Confirmed | 22R3, INT-DM |
| `expiration_date__v` | Field confirmed by label; API name seen only in a search query/snippet context, not on an opened page | PM-EXP |
| `assets__v` as a document field | **Unconfirmed.** Assets is a *rendition type* shown in the UI; its API name is not documented | PM-REL |
| Loader can create the standard relationships | **No**, custom types only. The API says the same | LD-REL |
| Relationship API names | `related_pi__v` and `related_isi__v` are documented. Pieces, Email Fragments, Template Fragments and Other are **not** | 22R3 |
| Passing an expiration date expires the email | **Conditional.** Only if the lifecycle has an expiration policy with a day-0 notification | PM-EXP |
| Draft → Staged → Approved → Deleted, default states required | Confirmed | PM-REL |
| Template ≤131,072 characters, Subject ≤255, UTF-8 | Confirmed | TPL, PM-SET |
| Assets ZIP | Names cannot contain `%`, `/`, `?`. Only `<img>` is processed, not CSS. Images go to a **public** server. Files must be >0 bytes and <4 GB. No smaller ZIP limit found | PM-SET, PM-REL |

## 2. What is wrong in `email-veeva-package.ts`

**Breaks or misleads on upload or send**

1. **Lines 102, 243, 281: `{{customText(255)}}` in fragments.** Unsupported. Keep it only when the block is fixed in the template. For optional blocks, remove the note, or place one `customText` in the template beside the fragment slot.
2. **Line 191 (also 297): `{{$4180+i}}` are invented IDs.** A wrong ID could resolve to someone else's document. Require the real Vault document ID, or stop the export.
3. **Line 141: From Address is a literal person's address** for rep, MSL and nurse senders, while From Name is `{{userName}}`. Every rep's email would come from one person. Use `{{userEmailAddress}}` for personal senders (HDR, Example 1). Keep the fixed address for HQ.
4. **Line 210 vs 369: image path mismatch.** The HTML uses `assets/hero.jpg`, but the ZIP holds `hero.jpg` at its root. Veeva documents relative URLs but not the base folder, so matching is the safe reading: use `src="hero.jpg"`, and update the replace on line 348.
5. **Line 238: `{{PILink}}` and `{{ISILink}}` in the Template Fragment.** Not listed as supported. Keep the ISI text in the footer and put the links in the template HTML; the header on line 208 already has them.
6. **Lines 71, 173-185: no footer relationship.** Add template → footer, "Related Template Fragments". Without it nothing in the package says which footer `{{emailTemplateFragment}}` should load.
7. **Line 220 (also 296): the CTA never gets `{{AppDocId}}`**, though links.csv mentions it. Append `?{{AppDocId}}`, or `&{{AppDocId}}` if there is already a query string, before any `#`. The `&` form is my extrapolation.
8. **Line 220: a missing CTA ships as `https://[ADD THE PAGE…]`.** Block the export.
9. **Lines 101, 215, 243: hard-coded `<sup>` claim numbers, and no reference list in the email HTML.** Reps choose and reorder fragments, so fixed numbers will go wrong. In fragments use `{{CitationNumber[n]}}` plus `{{CitationStart}}<tr>…</tr>{{CitationEnd}}`, with `{{InsertCitations}}` in a `<table>` in the template (CIT). How these number alongside citations fixed in the template is undocumented, so test it.

**Wrong values or wording**

10. **Line 117: strips apostrophes from subjects** ("you're" becomes "youre"), changing the copy. Veeva bans `|`, `"` and `quot;`, not `'`. Reject or flag banned characters rather than silently editing. Also check that the whole field is ≤255; nothing does today.
11. **Line 218 (also 284): the minimum is always 1.** With one optional block, `[1,1]` makes it compulsory, contradicting "Rep can leave it out" (line 277). Use a deliberate minimum. `[,]` is the documented "no limits" form; `[,N]` is not shown.
12. **Line 287: "Yes: only HCPs who opted in… receive it" is wrong.** Yes means consent is always *checked*; an account set to Opt-in Not Required can still be emailed (CONS). PM-SET words it more loosely.
13. **Line 145:** label it "Consent Check", matching PromoMats.
14. **Line 41: "Expired in CRM on the next sync after this date" overclaims.** It depends on the customer's expiration policy.
15. **Line 149, 168: Key Message is free text from a block title.** It must reference an existing Key Message record. Leave it blank unless the user supplies one.
16. **Missing `crm_target_platform__v` (24R1).** Veeva says set Vault when content has no API-name tokens; blank is read as Salesforce (PLAT). Add it as an optional field, on template and fragments.
17. **Line 252: do not present `assets__v` as a field API name.**
18. **Lines 109, 118, 177-184, 344:** document numbers, PI/ISI numbers and the product External ID are generated, and `US-VEL-…` is hard-coded in the README. Replace with user input or mark as placeholders.
19. **Line 325:** only Subject and From Address are documented as required headers (HDR), and one Product for fragments (PM-SET). Say other required fields depend on the Vault.

**Loader CSV (lines 256-261)**

- Documented required columns: `name__v` (unless auto-named), `type__v`, `lifecycle__v`. Use `file` for the staging path including extension; dates as `YYYY-MM-DD`. Add `subtype__v` and `classification__v` only if the type has them.
- Object references need a record ID or a lookup header. Use `product__v.external_id__v`, `key_message__v.external_id__v`, and `country__v.` plus a unique field. Bare `product__v` with a brand name is wrong. The exact unique field varies by Vault.
- Yes/No fields: use `true`/`false` (`crm_hidden__v`, and Restrict Fragments if it is Yes/No type). Picklists accept labels.
- Assets cannot go in this CSV. They need a second Document Renditions load with `id`, `file`, `major_version_number__v`, `minor_version_number__v`, `rendition_type__v`, in **Document Migration Mode**. The `id` exists only after the first load, so manual upload is more realistic.
- A separate CSV per document type avoids sending template-only columns for fragments.
- Line 79's claim that Loader accepts a BOM is unverified; the docs say only UTF-8.

**Already right:** the fragment token inside an empty table, `<tr>`-wrapped fragments, `customText(255)` in the template, `{{PieceLink}}` for the first piece with Other Related Documents for the rest, and adding standard relationships by hand.

## 3. Edge cases to handle

- **One target each** for Related PI, ISI and Pieces. PI and ISI relationship types may need activating (https://commercial.veevavault.help/en/gr/520164/). Multichannel Presentations and Slides cannot be related to templates.
- **Upload order:** upload → fields → Assets → relationships → review → Staged test → Approved. Linked PI, ISI and pieces must already be in a steady state.
- **MLR:** Veeva says only that documents move "through a workflow or a configured state change". Where MLR sits relative to Staged is the customer's choice; README line 330 should not fix the order.
- **Not steady at send:** legacy docs say a non-steady template or fragment makes the email Failed. A non-steady linked document is retried daily for four days.
- **Expired while in drafts or scheduled (TAB):** an expired template can only be discarded; an expired fragment is removed after an alert.
- **Revising [DM]:** a new draft does not affect the live version; the new approved version syncs as a new version. So upload a revision as a **new version of the same document**, not a new document. For the Object Model I found only a support-article snippet: drafts can expire the CRM record if the sync filter includes `status__v`.
- **Withdrawal:** [DM] delete, or move to an Obsolete state, and CRM shows Expired. Approved Email's own default lifecycle has Deleted, not "Withdrawn".
- **Staged sync conflict:** legacy CRM syncs Staged and Approved. [DM] syncs steady state only by default, so test-sending Staged content may need admin setup.
- **Country:** needs a Vault abbreviation or the sync errors (TPL). [DM] also filters by country.
- **Products match on External ID.** Templates and fragments must come from the same PromoMats Vault.
- **Validate before export:** character limits, non-ASCII URLs converted to Punycode, no tokens in HTML comments, safe file names, no unresolved placeholders. No maximum fragment count is documented.
- **Licence:** Approved Email types are inactive without it, and uploading can cause a server error.

## 4. What changed in 2026

- **Legacy Veeva CRM support now ends December 2029**, moved from September 2030 (Veeva, 3 March 2026, 125+ customers live on Vault CRM). https://www.veeva.com/eu/resources/more-than-125-customers-worldwide-live-on-vault-crm-as-veeva-accelerates-the-industrys-agentic-transformation/
- **Approved Email as Document Model** arrived in Vault CRM 26R2.2 and is optional. Authoring tokens checked here are the same. https://vaultcrmhelp.veeva.com/doc/Content/CRM_topics/ReleaseNotes/26R2.2/NewIn26R2.2.htm
- **PromoMats 26R3** (general release 4 December 2026) includes the PromoMats-CRM Approved Email connection, which moves steady-state templates and fragments and keeps relationships. https://rn.veevavault.help/en/gr/whats-new-in-26r3/
- **CRM Content Studio** (26R2.3) is Veeva's own email authoring tool. It creates templates only so far, and its export ZIP holds source HTML, `assets.zip` and a details CSV, which is close to our package shape. https://vaultcrmhelp.veeva.com/doc/Content/CRM_topics/Multichannel/ContentStudio/CreatingContent/CreatingAEContent.htm
- **Email Builder** uses a CRM Email content module and `{{insertEmailBuilder}}`. It cannot be combined with `insertEmailFragments`, allows no rep free text, and is single-product. It is a separate format; leave it out of this export. https://commercial.veevavault.help/en/gr/689127/
- **`{{insertZoomDialInNumbers}}`** stops working in 26R3.2 (January 2027). We do not use it. https://vaultcrmhelp.veeva.com/doc/Content/CRM_topics/ReleaseNotes/26R3.0/NewIn26R3.0.htm

## 5. Could not verify

- API names for the Assets rendition and the Pieces, Email Fragments, Template Fragments and Other relationships.
- Whether PI/ISI tokens actually resolve in Template Fragments.
- The base folder for relative image paths.
- Whether the 255 limit counts the whole picklist token or only the chosen subject.
- Support articles (support.veeva.com returned 403).

**Best next step:** ask the pilot customer's Vault admin for a Loader extract of one existing approved template, one fragment and one template fragment, including fields, relationships and renditions. That would settle most of this list.
