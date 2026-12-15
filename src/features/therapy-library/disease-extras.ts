import type { DocumentFileType } from "@/features/product-library/product-library-types";
import type { TherapyDossier } from "@/features/therapy-library/therapy-library-store";

/**
 * What a disease page holds besides its dossier: the claims the dossier
 * cites and the files it was grounded in. Sample data (mock, not medical
 * guidance) so every account opens a disease that looks lived in.
 */

export interface DiseaseClaim {
  id: string;
  /** "LUN-D01": the disease's first three letters and a running number. */
  code: string;
  text: string;
  /** Where anyone can check it. */
  source: string;
  /** The dossier section it is filed under. */
  section: string;
}

export interface DiseaseAttachment {
  id: string;
  name: string;
  comment: string;
  fileType: DocumentFileType;
  size: string;
  addedOn: string;
  addedBy: string;
}

const CLAIMS: Record<string, Omit<DiseaseClaim, "id" | "code">[]> = {
  "td-lung-cancer": [
    { text: "Lung cancer is the leading cause of cancer death worldwide.", source: "WHO Global Cancer Observatory", section: "Epidemiology" },
    { text: "Most people with lung cancer are diagnosed once the disease has already spread.", source: "American Cancer Society", section: "Diagnosis" },
    { text: "Low-dose CT screening of people at high risk lowers lung cancer deaths.", source: "USPSTF Recommendation", section: "Diagnosis" },
    { text: "A cough that won't go away, or coughing up blood, should be checked by a doctor.", source: "NHS Conditions", section: "Signs and Symptoms" },
    { text: "Stopping smoking at any age lowers the risk of lung cancer.", source: "CDC", section: "Patient Journey and Unmet Need" },
  ],
  "td-breast-cancer": [
    { text: "Breast cancer is the most commonly diagnosed cancer in women worldwide.", source: "WHO Global Cancer Observatory", section: "Epidemiology" },
    { text: "Found early, breast cancer is more likely to be treated successfully.", source: "American Cancer Society", section: "Diagnosis" },
    { text: "A new lump, or a change in the size or shape of a breast, should be checked by a doctor.", source: "NHS Conditions", section: "Signs and Symptoms" },
    { text: "Regular screening mammograms can find breast cancer before symptoms appear.", source: "CDC", section: "Diagnosis" },
  ],
  "td-heart-failure": [
    { text: "Heart failure affects tens of millions of people worldwide.", source: "Global Burden of Disease Study", section: "Epidemiology" },
    { text: "Breathlessness, tiredness and swollen ankles can be signs of heart failure.", source: "NHS Conditions", section: "Signs and Symptoms" },
    { text: "Heart failure is a leading cause of hospital admission in people over 65.", source: "European Society of Cardiology", section: "Patient Journey and Unmet Need" },
    { text: "Treatment and lifestyle changes can help people with heart failure live longer and feel better.", source: "American Heart Association", section: "Treatment Landscape" },
  ],
};

/** Any other disease gets claims of the same shape, worded around its name. */
function generic(disease: string): Omit<DiseaseClaim, "id" | "code">[] {
  const d = disease.toLowerCase();
  return [
    { text: `Many people living with ${d} are not yet diagnosed.`, source: "WHO", section: "Epidemiology" },
    { text: `Early symptoms of ${d} are often mistaken for something else.`, source: "NHS Conditions", section: "Signs and Symptoms" },
    { text: `Seeing a doctor early can change how ${d} is managed.`, source: "CDC", section: "Patient Journey and Unmet Need" },
  ];
}

function codeFor(disease: string, n: number): string {
  const letters = disease.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase().padEnd(3, "X");
  return `${letters}-D${String(n).padStart(2, "0")}`;
}

export function diseaseClaims(dossier: Pick<TherapyDossier, "id" | "disease" | "status">): DiseaseClaim[] {
  if (dossier.status === "making") return [];
  return (CLAIMS[dossier.id] ?? generic(dossier.disease)).map((c, i) => ({
    ...c,
    id: `${dossier.id}-claim-${i}`,
    code: codeFor(dossier.disease, i + 1),
  }));
}

const ATTACHMENTS: Omit<DiseaseAttachment, "id" | "name">[] = [
  { comment: "Clinical guideline summary the dossier's diagnosis and treatment sections draw on.", fileType: "PDF", size: "2.4 MB", addedOn: "14 Oct 2026", addedBy: "Medical Affairs" },
  { comment: "Prevalence and incidence by region, for any figure that goes into awareness content.", fileType: "XLSX", size: "640 KB", addedOn: "9 Oct 2026", addedBy: "Market Access" },
  { comment: "Patient interviews on the path to diagnosis. Quotes are consented for internal use only.", fileType: "PPTX", size: "8.1 MB", addedOn: "2 Oct 2026", addedBy: "Insights" },
];
const ATTACHMENT_NAMES = ["Clinical Guideline Summary.pdf", "Epidemiology Data Pack.xlsx", "Patient Journey Research.pptx"];

export function diseaseAttachments(dossier: TherapyDossier): DiseaseAttachment[] {
  return ATTACHMENTS.map((a, i) => ({ ...a, id: `${dossier.id}-doc-${i}`, name: `${dossier.disease} · ${ATTACHMENT_NAMES[i]}` }));
}
