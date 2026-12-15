> Research report, 2026-11-04. Kept as written. Superseded where the 15 December reports disagree.

## Pharma email hand-off research: what each non-Veeva destination expects

Short version: public documentation is thin outside Veeva. The two firmest specs I found are the IQVIA OCE Content quick-start guide and the Salesforce Life Sciences Cloud (LSC) object docs, and I only saw the LSC docs as search excerpts. Several developer.salesforce.com and help.salesforce.com pages returned 403 or a script-only shell to the fetcher. Anything I couldn't see first-hand is marked **UNCONFIRMED**.

### 1. IQVIA OCE (OCE Content → OCE Personal)
- **Authoring happens inside IQVIA.** OCE Content is IQVIA's hosted system for modular content: components, fragments and templates. Rep emails are assembled in it from an "OCE Personal Rep Email Template" by dragging library components and fragments into drop zones, or by writing new text in place. https://www.customerservice.iqvia.com/support/sfc/servlet.shepherd/version/download/0682K00000lz4U9QAI
- **Email sections:** subject line (several options allowed), preheader, body, a footer only admins can change, and "Rep Email Attachments" (PDF, Word, JPG, GIF, PNG). Same source.
- **Merge fields:** inserted as "Variables" from a dropdown in the text editor. The token syntax is **UNCONFIRMED**.
- **Metadata:** a "Create & Classify" step with required fields marked by asterisks. The screenshot appears to show audience ("HCPs") and type ("Promotional"), but the exact field list is **UNCONFIRMED**. Separately, templates can be linked to product(s) and, where consent is needed, to a consent topic. https://www.customerservice.iqvia.com/support/sfc/servlet.shepherd/version/download/0682K00000jk149QAA
- **Lifecycle:** Draft → Approved. Approval can't be undone, and an approved email can later move to Expired or Withdrawn. Only Drafts can be deleted. (Quick-start guide above.)
- **Outputs:** a job PDF, a job report, and a "Job Output File (zip)" built "according to OCE Personal Packaging requirements". The ZIP's internal layout is **UNCONFIRMED**.
- **Third-party exporter (eWizard)** produces an OCE build containing `index.html` (the entry point), `thumbnail.jpg` and `banner.txt`. https://try.ewizard.io/docs/ewizardjs/guide/email-export/export-email-iqvia-oce.html
- **Consent:** OCE Digital is the system of record for consent and topics, and it shares that data with OCE Personal. https://www.customerservice.iqvia.com/support/sfc/servlet.shepherd/version/download/0682K00000QkQftQAF

### 2. Salesforce Life Sciences Cloud
- **Template object:** `LifeSciEmailTemplate` is described as "pre-designed and approved email templates that end users send to HCPs" (API 65.0+). Fields include effective start/end dates, an active flag, a reply-to address, and a flag to send regardless of opt-in (default false). https://developer.salesforce.com/docs/atlas.en-us.life_sciences_dev_guide.meta/life_sciences_dev_guide/sforce_api_objects_lifesciemailtemplate.htm
- **Fragments:** stored in `LifeSciEmailTmplFragment` and joined to templates by `LifeSciEmailTmplRelaFrgmt` (master-detail to both). https://developer.salesforce.com/docs/atlas.en-us.life_sciences_dev_guide.meta/life_sciences_dev_guide/sforce_api_objects_lifesciemailtmplfragment.htm
- **Versioning:** `LifeSciEmailTmplSnapshot` holds versions. Status is Active/Inactive, a new upload becomes active immediately, and the previous version is deactivated. There is no MLR or approval state on the object. https://developer.salesforce.com/docs/atlas.en-us.260.0.life_sciences_dev_guide.meta/life_sciences_dev_guide/sforce_api_objects_lifesciemailtmplsnapshot.htm
- **Upload:** an admin uploads a **ZIP** via Admin Console → Email → Email Templates. That requires the Life Sciences Commercial Admin permission set. If the ZIP has an `index.html` per language, the admin picks which languages to use. The full list of required ZIP contents is **UNCONFIRMED** (truncated in search). https://help.salesforce.com/s/articleView?language=en_US&id=ind.lsc_email_templates_upload_create.htm&type=5
- **API route:** `POST /connect/life-sciences/commercial/bulk-email-template` takes name, emailSubject, description, languages and topics. https://developer.salesforce.com/docs/atlas.en-us.life_sciences_dev_guide.meta/life_sciences_dev_guide/connect_resources_bulk_email_template.htm
- **Merge fields:** **Mustache** syntax `{{...}}` over `sender` and `recipient` JSON (User and Account fields only, e.g. `{{surveyDeveloperName}}`). https://help.salesforce.com/s/articleView?language=en_US&id=ind.lsc_email_template_json_structure.htm&type=5 and https://help.salesforce.com/s/articleView?language=en_US&id=ind.lsc_email_template_attributes.htm&type=5
- **Where MLR happens:** outside LSC. Vodori, for example, says it pushes only MLR-approved assets into LSC and withdraws expired ones. https://www.vodori.com/blog/why-vodori-is-the-backbone-of-salesforce-life-sciences-cloud-mlr-review

### 3. Salesforce Marketing Cloud (patient/consumer email)
- **Ways to build an email in Content Builder:** a template, **HTML Paste**, text-only, or a copy of an existing email. Images go in via Create → Upload. Content blocks (Image, Text, Dynamic) are stored for reuse. https://trailhead.salesforce.com/content/learn/modules/email-creation-and-sending/build-emails-with-content-builder
- **API asset types:** `htmlemail` (208), `templatebasedemail` (207), `htmlblock` (197). https://developer.salesforce.com/docs/marketing/marketing-cloud/guide/base-asset-types
- **Personalization strings:** `%%FirstName%%`-style, case-insensitive, typed straight into HTML-paste emails. https://developer.salesforce.com/docs/atlas.en-us.mc-programmatic-content.meta/mc-programmat-content/personalizationStringsAMPscript.htm
- **Footer tokens:** `%%unsub_center_url%%`, `%%member_busname%%`, `%%member_addr%%` (CAN-SPAM unsubscribe link and physical address). This comes from a third-party source, so treat it as **UNCONFIRMED** against Salesforce docs. https://dev.to/sapotacorp/can-spam-unsubscribe-in-sfmc-minimum-you-have-to-get-right-47cd
- **Image limits:** images must be 3 MB or less (bmp/gif/jpeg/png), per a university user group, not Salesforce. https://mc-user-group.umn.edu/image-size-limits-and-file-types
- **Uploading a ZIP of HTML plus images** into Content Builder: **UNCONFIRMED**. The usual path is HTML paste with images uploaded separately.
- **Tracking MLR approval IDs or job codes in SFMC:** no native field found, **UNCONFIRMED**. In practice the job code is printed in the email footer and kept in the asset name or a custom attribute.

### 4. Generic agency/ESP hand-off norms
- **What goes into a pharma HTML build:** a visual guide (PSD), a manuscript (Word) including the ISI (Important Safety Information), a **link matrix** (each link's location, its plain URL, and its tracked URL), a QA scope, and a client-set **naming convention**. QA checks copy, links, alt text, subject line, preview line, and sender name and address. https://www.digitaland.tv/ebooks/Digitaland-How_to_Develop_HTML_Emails_For_Pharmaceutical_Market.pdf
- **Build rules from the same guide:** HTML of 100 KB or less (Gmail clips above about 102 KB), table-based layout with inline cellpadding/cellspacing/border set to 0, a preheader, images 600–640 px wide.
- **UK (ABPI Code 2021) footer obligations:**
  - prescribing information, or a "clear, and prominent, direct, single click link" to it, in emails (12.1/12.4)
  - "the date on which the promotional material was created or last revised" (12.8)
  - an adverse-event statement starting "Adverse events should be reported" with a Yellow Card link (12.9)
  - the black triangle next to the first mention of the product, where required (12.10)
  - Source: https://www.pmcpa.org.uk/the-code/2021-interactive-abpi-code-of-practice/clause-12-prescribing-information-and-other-obligatory-information/
- **Reusing old approved emails is risky:** the PMCPA ruled against a company whose email, modified from an old approved one, carried out-of-date prescribing information. https://www.pmcpa.org.uk/cases/completed-cases/case03041024-voluntary-admission-by-pierre-fabre/
- **Job code / job bag number:** none of the codes I read mandates it by name. It is industry practice, and IQVIA's own work requires a "unique material identification reference number" on final materials. https://www.iqvia.com/-/media/iqvia/pdfs/library/case-studies/regulatory-review-of-promotional-materials-for-an-eu-based-pharmaceutical-company.pdf
- **Not confirmed from any official source:** a job-code-based file naming format, a required plain-text version, expiry dates printed on the email, and an inline-CSS requirement. All of these are widely practised but **UNCONFIRMED**.

### 5. MLR tools other than Veeva
- **Zinc MAPS** (common in the UK/EU) was bought by Veeva in 2015, and Veeva committed to support it only "through at least 2020". UK teams now mostly use Vault PromoMats. https://www.veeva.com/wp-content/uploads/2015/09/Veeva-Systems-Acquires-Zinc-Ahead.pdf
- **Vodori Pepper Flow:** a "job" carries content, metadata, reviewers, comments, tasks, votes, certifications and an audit trail. Claims are linked to references, and Digital Review lets reviewers annotate live web or HTML content. The field list is configurable per customer, so it is **UNCONFIRMED**. https://help.vodori.com/hc/en-us/articles/45823817382804-Vodori-Key-Terminology-Glossary and https://vodori.com/press-releases/smart-reference-linking-announced
- **Aprimo:** governed metadata for claim and reference alignment, market and language classification, and version/status. It also prepares the FDA 2253 submission. Email-specific fields are **UNCONFIRMED**. https://www.aprimo.com/solutions/industries/life-sciences and https://www.aprimo.com/blog/deconstructing-fda-2253-requirements-and-what-that-means-for-the-content-lifecycle
- **Adobe Workfront Proof:** users upload a ZIP of HTML plus assets as an "interactive proof", alongside a JPG for copy review. Carrying project metadata onto proofs is a known gap. https://experienceleaguecommunities.adobe.com/t5/workfront-questions/is-it-possible-to-proof-an-email-in-workfront/m-p/483398
- **Ziflow:** proofs HTML and web versions of emails. No life-sciences metadata model found, **UNCONFIRMED**. https://www.trustradius.com/reviews/ziflow-2022-03-17-07-33-23
- **IQVIA "OCE Approve":** no such product found, **UNCONFIRMED**. In OCE Content, approval is a status change, and IQVIA also sells MLR review as a service.
- **Metadata that recurs across these tools:** product/brand, market/country, language, audience, channel, intended use (promotional or not), claims linked to references, version, approval date and expiry date. https://improvado.io/blog/mlr-review-process

### What each package must contain

| Destination | Package / hand-off must contain |
|---|---|
| IQVIA OCE Personal | Content built in OCE Content: subject line(s), preheader, body (fragments plus text), admin footer, attachments. Classification with audience and type (field list UNCONFIRMED), linked product(s) and consent topic. Status Draft→Approved (→Expired/Withdrawn). Output is a ZIP with `index.html` + `thumbnail.jpg` (full layout UNCONFIRMED). |
| Salesforce Life Sciences Cloud | ZIP with `index.html` (one per language), Mustache `{{sender.*}}` / `{{recipient.*}}` merge fields, fragments as separate records. Metadata: name, subject, description, languages, topics, effective start/end dates, reply-to, consent override flag. Version goes Active/Inactive; MLR approval is done outside LSC. |
| Salesforce Marketing Cloud | HTML-paste email (`htmlemail`) or `htmlblock` blocks, images uploaded to Content Builder (≤3 MB, UNCONFIRMED), `%%Field%%` personalization, unsubscribe and address footer tokens, subject and preheader. Job code in the footer and asset name (practice, UNCONFIRMED). |
| Agency / generic ESP | Single HTML file (≤100 KB) + images folder, alt text, preheader, link matrix (plain and tracked URLs), manuscript with ISI, client naming convention, QA scope. Plain-text version and inline CSS are norms (UNCONFIRMED). |
| UK / EU (ABPI) on-email items | Prescribing information or a one-click link to it, created/revised date, adverse-event statement + Yellow Card link, black triangle where required, material reference / job code (practice). |
| MLR tools (Vodori, Aprimo, Workfront, Ziflow) | Reviewable render (zipped HTML or a URL, plus a PDF/JPG), claims annotated to references, metadata (product, market, language, audience, channel, intended use, version, expiry). US-specific: FDA 2253 at first use. |

To pin down the open items (exact ZIP layouts for OCE and LSC, OCE token syntax, the OCE classify fields), the fastest route is the customer's IQVIA or Salesforce admin, or the full help.salesforce.com pages when someone signed in opens them.
