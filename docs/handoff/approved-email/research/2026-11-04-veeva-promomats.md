> Research report, 2026-11-04. Kept as written. Superseded where the 15 December reports disagree.

## PromoMats requirements for Approved Email: sourced report

All sources are official Veeva pages, and I read the full text of each one. Bracketed codes point to the source list at the end.

**Two corrections to the brief:**
- **The lifecycle states in the brief are wrong for Approved Email.** "In MLR Review" and "Approved for Distribution" are PromoMats *Material* lifecycle states, not Approved Email ones.
- **There are now two possible targets.** Vault CRM 26R2.2 added "Approved Email as Document Model", where templates and fragments are documents stored inside Vault CRM itself rather than synced from PromoMats [S8]. The export needs to support both targets.

### 1. Document types, files, renditions
- **The four document types:**
  - **Email Template:** the main container. Always an HTML file, inline CSS allowed [S4].
  - **Email Fragment:** HTML that gets inserted into a template. Exactly **one** product unless multi-product is enabled [S2][S4].
  - **Master Email Fragment:** a pattern that Vault uses to auto-generate fragments from other documents [S2].
  - **Template Fragment:** a header or footer snippet, inserted with `{{emailTemplateFragment}}`, "typically used to append a standard disclaimer or ISI" [S1][S4].
- **Licence:** these types stay inactive without the Approved Email licence, and uploading to an inactive type can cause a server error [S2].
- **Source file:** the HTML file, UTF-8 encoded [S2].
  - Template minimum: a standard HTML document plus an **empty `<table>` containing only `{{insertEmailFragments}}`** [S1][S5].
  - Fragments must be wrapped in `<tr>` [S1].
  - Comment tags must be preceded by a space or other indentation.
  - Use `<table>` layout, not `<div>`.
  - No external CSS.
  - Non-ASCII URLs must be Punycoded [S5].
- **Limits:**
  - Template HTML can be at most **131,072 characters** [S1][S5].
  - Subject can be at most **255 characters** [S5].
  - Any file must be under 4 GB, and 0-byte files are rejected [S2].
- **Images:** upload a **ZIP under the document's "Assets" field/rendition**.
  - The ZIP may contain a directory structure.
  - The HTML references images by **relative URLs**.
  - Images are published immediately to a public web server, so don't put sensitive images in it.
  - Only `<img>` tags are processed, not CSS or `style` references.
  - File names cannot contain `%`, `/` or `?` [S2][S3].
  - Vault-hosted images cannot be used in CSS [S1].
- **Rendition types** [S3]:
  - Assets (the ZIP)
  - Veeva HTML (the tokenised HTML)
  - **Veeva Preview**: generated automatically, with all assets inlined, for CRM offline use
  - Email Editor (only with the BEE editor)
  - Preview Email (Litmus device previews: 1 per version, 25 per month) [S13]
- HTML gets a normal viewable rendition, so reviewers can annotate it [S14].
- **UNCONFIRMED:** the API names of the rendition types, including Assets. Read them from the target Vault's metadata.

### 2. Fields
**Required:**
- **Product** (one), matched to CRM by External ID: Vault Product External ID must equal CRM `VExternal_Id_vod` [S1].
- **Subject** [S1].
- **From Address** [S1].

**Optional header fields:** From Name, Reply To Address, Reply To Name, Sending Email Domain (overrides `APPROVED_EMAIL_DOMAIN_vod`) [S1]. The Vault Email Domain field is documented as `email_domain_v` [S2].

**Language:** syncs to `Language_vod` [S1].

**Country:** must have an abbreviation in Vault, or the sync fails [S5].

**Other fields documented on the Vault side** [S1][S2]:
- Detail Group
- Restrict Fragments by Product (default Yes)
- Consent Check (Yes / No / Default; the CRM field is `Check_Consent_vod`)
- Email Template Type (the CRM entry point; Standard if blank)
- Content Type `crm_content_type__v`
- Hide from CRM Library `crm_hidden__v` (maps to `Hidden_vod`)
- Key Message (reference to `key_message__v`, matched by `external_id__v`)
- Survey
- Multi-product: `crm_product__v`, `crm_product_group__v` (one CRM record per product) [S1]
- Content group: `crm_content_group__v` [S1]

**CRM-side fields that the sync fills** on Vault CRM `approved_document__v` [S7]:
- Record types: `email_template__v`, `email_fragment__v`
- Header fields: `email_subject__v`, `email_from_address__v`, `email_from_name__v`, `email_replyto_address__v`, `email_replyto_name__v`, `email_domain__v`
- Product and grouping: `product__v`, `detail_group__v`, `language__v`, `territory__v`, `status__v`
- Linked documents: `isi_document_id__v`, `pi_document_id__v`, `piece_document_id__v`, `other_document_id_list__v`
- Template fragment: `email_template_fragment_document_id__v`
- Fragment rules: `allow_any_product_fragment__v`, `allowed_document_ids__v`
- Vault identity: `vault_document_id__v`

The sync matches Vault and CRM fields by case-insensitive API name, and picklists by label [S6].

**UNCONFIRMED:** the exact PromoMats document-field API names for Subject, From and Reply-To. They are probably the same as the CRM names because of the matching rule, but I could not verify that.

### 3. Relationships
Available on Email Template, Email Fragment and Master Email Fragment [S3]:
- **Related Pieces** → `{{PieceLink}}`. Single target; version-specific when fragment publishing is on.
- **Related ISI** → `{{ISILink}}`. Single target.
- **Related PI** → `{{PILink}}`. Single target.
- **Other**: multiple targets.
- **Based On**: links a fragment to its master.

Template-only relationships:
- **Related Email Fragments**: limits which fragments reps can pick for that template [S2][S3].
- **Related Secure Message Notification** [S3].

Notes:
- Related ISI and Related PI may need activating in PromoMats Settings [S12].
- `{{$VaultDocID}}` (for example `{{$20}}`): the target document "should be added to … Other Related Documents" [S1].
- **Must exist before use:**
  - Every linked document must be in a steady state.
  - At send time CRM checks the template, its fragments and every related document; the email fails if any is not steady (it retries for 4 days, then marks Failed) [S6].
  - In staged testing, the related ISI, PI and other documents must already be approved [S1].
  - At least one template must exist [S1].
- **UNCONFIRMED:** how a template is bound to a specific Template Fragment in Vault. CRM has `email_template_fragment_document_id__v`, but I found no Vault-side instructions.

### 4. Tokens [S1]
All tokens are case-sensitive and must not sit inside HTML comments. Do not put multi-line tokens in the Subject.

- **Fragment insertion:**
  - `{{insertEmailFragments}}` or `{{insertEmailFragments[min,max]}}`, once per template.
  - `{{emailTemplateFragment}}`
  - `{{insertEmailBuilder}}` (not allowed in fragments).
- **Personalisation:**
  - Account: `{{accTitle}}`, `{{accFname}}`, `{{accLname}}`, `{{accCredentials}}`
  - User: `{{userName}}`, `{{userEmailAddress}}`, `{{userPhoto}}`
  - Any field: `{{Object.Field}}`, with optional `(FORMAT)`
  - Query: `{{customContent[QUERY]}}`
- **Vault links:** `{{$VaultDocID}}`, `{{ISILink}}`, `{{PILink}}`, `{{PieceLink}}`, `{{DynamicContentLink}}`, `{{surveyLink}}`.
- **Rep input**, usable **only in Email Templates and the Subject field**:
  - `{{customText}}`, `{{customText(Length|Default)}}`, `{{customText:Required}}`, `{{customText[options]}}`
  - `{{customRichText}}`
  - Rep input is checked against the restricted-words list.
- **Unsubscribe:** `{{unsubscribe_product_link}}`, plus `[,Identifier]` and `[ExternalURL,Identifier]` variants. These record opt-out per product in `Multichannel_Consent_vod`.
- **Other:**
  - `{{addToCalendar}}`, `{{insertSignature}}`, `{{insertConsentLines}}`
  - Footnote and citation tokens: `{{FootnoteSymbol[n]}}`, `{{InsertFootnotes}}`, `{{InsertCitations}}`
  - `{{EmailId}}`, `{{AppDocId}}`
- **UNCONFIRMED:** I found no documented automatic "Approved Email Content Validation" on upload. The validation that is documented is the send-time steady-state check, the restricted words check, and sync errors (missing country abbreviation, templates with no HTML) [S5][S6].

### 5. Lifecycle and sync
- The **Approved Email lifecycle is mandatory and its default states cannot be changed**: Draft → Staged → Approved → Deleted, with restore possible [S3].
- **Staged** is visible only to CRM content admins for test sends. **Approved** is visible to reps [S1][S6].
- Getting there is "a workflow or a configured state change user action" [S2].
- Steady state for fragments requires an **Expiration Date** by default [S2].
- **Sync is pull-based:**
  - CRM runs an Incremental Refresh (at least daily via the Process Scheduler) or a Force Full Refresh.
  - It pulls both Staged and Approved documents.
  - An error on one document does not stop the rest [S6].
- Entry actions [S2]:
  - "Set state for prior Email Fragment versions" moves earlier fragment versions to a chosen state.
  - "Update Email Fragment State" moves auto-created fragments when their source document changes state.
- Removing a CRM product expires that product's CRM record on the next sync [S1].
- **UNCONFIRMED:** what exactly happens to templates and fragments when the expiration date passes. My inference: they leave steady state, so sends fail.
- **UNCONFIRMED:** where MLR review runs for Approved Email documents. It is either a workflow on the Approved Email lifecycle or review of a companion Material document.

### 6. Bulk loading and API
**Vault Loader CSV** [S9]:
- Must be UTF-8.
- Columns:
  - `name__v` (required unless auto-named)
  - `type__v` (required)
  - `subtype__v` and `classification__v` (if the type has them)
  - `lifecycle__v` (required)
  - `file` (a path on file staging, including the extension)
  - Object references: `product__v` (record ID) or `country__v.external_id__c` (lookup by a unique field)
  - Picklists by label; multi-value as comma-separated with no spaces
  - Dates as YYYY-MM-DD
  - `suppressRendition`
- Files must be uploaded to file staging first.
- Document Migration Mode allows creating documents, renditions and relationships in any state.
- Relationship rows use `source_doc_id__v` and `target_doc_id__v`, or external IDs.

**API:**
- `POST /api/{v}/objects/documents`: multipart, with `file`, `name__v`, `type__v`, `lifecycle__v` [S10a].
- Assets ZIP: `POST /api/{v}/objects/documents/{id}/renditions/{rendition_type}` [S10b].
- Relationships: `POST …/documents/{id}/versions/{maj}/{min}/relationships`, with `target_doc_id__v`, `relationship_type__v`, and target version fields for version-specific relationships [S10c].
- Caveat: **auto-creation of fragments from masters does not run for documents created via the API** [S2].

### 7. MLR and claims
- Link annotations to reference anchors automatically create "Linked Document" relationships [S11b].
- Text and Claims Management "Suggest Links" [S11a]:
  - Exact matches become Auto-Accepted Links; other matches are Suggested Links that a reviewer must accept.
  - It runs on lifecycle entry or on demand.
  - It does nothing on non-text content.
  - The optional LLM Claims Agent can link to the approved Claims library automatically.
- Footnotes and citations can be built into fragments with tokens [S1].
- **UNCONFIRMED:** any email-specific MLR package format. Reviewers see the HTML viewable rendition plus the Litmus previews [S13][S14].

### What the PromoMats export package must contain
- [ ] Template HTML: UTF-8, at most 131,072 characters, an empty `<table>` holding only `{{insertEmailFragments}}`, no tokens in comments, inline CSS, table layout.
- [ ] One HTML file per fragment, each wrapped in `<tr>`.
- [ ] A Template Fragment HTML file for the header or footer (ISI or disclaimer), if used.
- [ ] One Assets ZIP per document: images referenced by relative paths, `<img>` only, no `%`, `/` or `?` in file names.
- [ ] A Loader CSV or API calls giving each document its type, lifecycle (Approved Email) and fields:
  - Template and fragments: Product (one, or `crm_product__v`), Country, Language, Detail Group.
  - Template only: Subject (255 characters or fewer, single line), From Address, optional From Name, Reply-To and Email Domain, Restrict Fragments by Product, Consent Check, Email Template Type.
  - Optional: Hidden, Key Message.
- [ ] Relationships: Related ISI, Related PI and Related Pieces (one each), Other Related Documents for every `{{$id}}`, and Related Email Fragments on the template.
- [ ] A product External ID mapping that matches the CRM catalogue.
- [ ] A list of every referenced ISI, PI or piece that must already be in steady state.
- [ ] Expiration dates for fragments.
- [ ] Reviewer copy: the HTML rendition plus claim and reference anchors for Suggest Links.

### Sources
- S1: https://crmhelp.veeva.com/doc/Content/Print-only_topics/Approved%20Email%20Content%20Creation%20Guide.pdf (25R2)
- S2: https://commercial.veevavault.help/en/gr/12080/
- S3: https://commercial.veevavault.help/en/gr/11974/
- S4: https://commercial.veevavault.help/en/gr/11933/
- S5: https://vaultcrmhelp.veeva.com/doc/Content/CRM_topics/Multichannel/ApprovedEmail/CreatingContent/CreatingAETemplates.htm
- S6: https://crmhelp.veeva.com/doc/Content/CRM_topics/Multichannel/ApprovedEmail/InitialConfig/ConfiguringAE/AECRMVaultIntegration.htm
- S7: https://vaultcrmhelp.veeva.com/doc/Content/CRM_topics/Multichannel/ApprovedEmail/ConfiguringAE/AEConfigEndUsers.htm
- S8: https://vaultcrmhelp.veeva.com/doc/Content/CRM_topics/ReleaseNotes/26R2.2/NewIn26R2.2.htm and https://vaultcrmhelp.veeva.com/doc/Content/CRM_topics/Multichannel/ApprovedEmailDocModel/Overview.htm
- S9: https://platform.veevavault.help/en/gr/26605/
- S10a: https://limited.veevavault.dev/vault-api/api-reference/26.1/documents/create-documents/create-single-document
- S10b: https://limited.veevavault.dev/vault-api/api-reference/26.1/documents/document-renditions/add-single-document-rendition
- S10c: https://limited.veevavault.dev/vault-api/api-reference/26.1/documents/document-relationships/create-single-document-relationship
- S11a: https://commercial.veevavault.help/en/gr/57395/
- S11b: https://commercial.veevavault.help/en/gr/15303/
- S12: https://commercial.veevavault.help/en/gr/520164/
- S13: https://commercial.veevavault.help/en/gr/36971/
- S14: https://platform.veevavault.help/en/lr/25210/
