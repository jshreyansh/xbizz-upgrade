Velmora · Meeting Follow-Up email — Veeva PromoMats package
Prepared by SwishX · US-VEL-2611-0042 · 2026-12-15

WHAT'S INSIDE
  template/email-template.html           Email Template source file
  template/assets.zip                    Images for the template (add under the Assets field)
  template-fragment/isi-footer.html      Template Fragment: the ISI footer
  fragments/01-secondary-endpoint.html   Email Fragment: Secondary endpoint
  metadata-sheet.csv                     Every field value to enter, per document, and its Vault CRM field
  content-rules.csv                      What's locked, what a rep can pick, leave out or annotate
  claims-references.csv                  Every claim in the email, its source and where it sits
  relationships.csv                      Related PI, ISI, pieces and fragments, to add on each document
  vault-loader/documents.csv             The same fields, as a Vault Loader CSV
  links.csv                              Every link and how it is tracked
  preview/preview.html                   The email with sample values, for reviewers

UPLOADING BY HAND (Vault PromoMats)
  1. Create > Upload. Choose template/email-template.html; set the document type to Email Template.
  2. Fill the fields from metadata-sheet.csv. Product, Country, Language, Subject and From Address are required.
  3. Under Assets, upload template/assets.zip.
  4. Upload the ISI footer as a Template Fragment with the same Product, Country and Language.
  5. Upload each file in fragments/ as an Email Fragment: one product each, with its Expiration Date.
  6. Add the relationships in relationships.csv: Related PI, Related ISI, Related Pieces and
     Related Email Fragments. The PI, ISI and pieces must already be approved in PromoMats.
  7. Start your MLR review workflow. After approval, move the documents to Staged to test-send, then Approved.

BULK LOADING (Vault Loader)
  Upload the files to file staging, then load vault-loader/documents.csv as Documents > Create.
  Product, Country and Language are object references: Loader may need their Vault record IDs in place of names.
  Vault Loader creates custom relationship types only, so add the relationships by hand afterwards.

NOTES
  • Field API names are Veeva's standard ones for Approved Email. Your Vault may add or rename fields: check with your Vault admin.
    Veeva's 18R1 notes spell one restrict_fargments_by_product__v; use whichever your Vault shows.
  • The PromoMats product needs an External ID matching the Vault CRM product (VEL-001 here), or the email won't sync.
  • The Country needs a Vault country abbreviation, or the sync to Vault CRM fails.
  • Every linked document (PI, ISI, pieces, fragments) must be Approved, or sends fail.
  • Tokens in the HTML are Veeva Approved Email tokens; Vault and CRM fill them when a rep sends.
  • US-VEL-… numbers are SwishX's (external_id__v). Vault assigns its own document numbers on upload.
