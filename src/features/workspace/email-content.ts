import type { EmailBlock, EmailTemplate } from "@/features/workspace/email-options";
import type { EmailProject } from "@/features/workspace/email-project";

/**
 * What the email says and shows, apart from how it's drawn. The canvas and
 * every download read it from here, so what's approved on screen is what goes
 * out.
 */

export type SafetyLink = "pi" | "isi" | "guide";
export const SAFETY_LINK_LABEL: Record<SafetyLink, string> = {
  pi: "Prescribing Information",
  isi: "Important Safety Information",
  guide: "Medication Guide",
};
export const PRIVACY_URL = "https://www.corvane.com/privacy";
export const COMPANY_LINE = "© 2026 Corvane Pharma US, 200 W Madison St, Chicago, IL 60606. All rights reserved.";

type Run = string | { link: SafetyLink; text: string };

export function emailContent(p: EmailProject, template?: EmailTemplate | null) {
  const { email, textOnly } = p;
  const look = template === undefined ? p.template : template;
  const brandCode = p.brandName.slice(0, 3).toUpperCase();

  /* The image SwishX generates for the header, unless left out or the layout is a plain letter.
     Stand-in photos in public/email are from Unsplash, under the Unsplash License. */
  const hero =
    textOnly || look?.header === "letter" || email.offImages.includes("header")
      ? null
      : p.professional
        ? { src: "/email/hcp-clinic.jpg", alt: "A specialist talking with a patient in clinic." }
        : p.unbranded
          ? { src: "/email/awareness-together.jpg", alt: "Friends together outdoors at sunset." }
          : { src: "/email/patient-support.jpg", alt: "A nurse talking with a patient." };

  /* No product named, so no safety information. */
  const safety: { warning?: { title: string; text: string }; lead?: string; paragraphs: Array<{ label?: string; runs: Run[] }> } | null = p.unbranded
    ? null
    : p.professional
      ? {
          warning: p.boxedWarning
            ? {
                title: "WARNING: SERIOUS INFECTIONS, MORTALITY, MALIGNANCY, MAJOR ADVERSE CARDIOVASCULAR EVENTS AND THROMBOSIS",
                text: "Serious infections leading to hospitalisation or death have occurred. Evaluate and test for latent infection before treatment.",
              }
            : undefined,
          paragraphs: [
            { label: "Infections:", runs: ["Serious infections that may lead to hospitalisation or death have been reported. Monitor patients closely during and after treatment."] },
            { label: "Laboratory monitoring:", runs: ["Check blood counts before starting and during treatment."] },
            { runs: ["Please see ", { link: "pi", text: "full Prescribing Information" }, `${p.boxedWarning ? ", including Boxed Warning" : ""}, and `, { link: "guide", text: "Medication Guide" }, "."] },
          ],
        }
      : {
          lead: p.boxedWarning ? `${p.brandName} can cause serious side effects, including serious infections that can lead to death.` : undefined,
          paragraphs: [
            { runs: ["Tell your doctor right away if you have a fever, cough, chills or feel unwell. Your doctor will check your blood counts during treatment."] },
            {
              runs: [
                "Please read the ",
                { link: "guide", text: "Medication Guide" },
                " and talk to your doctor about your treatment. You are encouraged to report side effects to the FDA at 1-800-FDA-1088.",
              ],
            },
          ],
        };

  return {
    look,
    hero,
    heading: p.unbranded ? `Understanding ${p.condition}` : p.brandName,
    strapline: p.professional ? "For US healthcare professionals only" : p.unbranded ? "Information about the condition" : `For people prescribed ${p.brandName}`,
    opening: p.purpose.opening(p.brandName, p.condition),
    /** The safety links at the top. */
    topLinks: (p.unbranded ? [] : p.professional ? ["pi", "isi"] : ["guide", "isi"]) as SafetyLink[],
    /** The indication near the top, as US promotional email states it. An MSL's email isn't promotional. */
    topIndication: p.professional && email.sender !== "msl" ? p.wording : undefined,
    /** The indication again, with the safety information. */
    safetyIndication: p.professional ? p.wording : undefined,
    safety,
    /** Product shot beside the first block. Text only carries no image, whatever was attached before. */
    packshot: textOnly || email.offImages.includes("packshot") ? undefined : email.packshots[0],
    /** The chart drawn from the lead number: "52% … vs 18% with placebo" becomes two bars. */
    bars(b: EmailBlock, index: number): [number, number] | null {
      if (index !== 0 || !b.stat || textOnly || email.offImages.includes("chart")) return null;
      /* Only the number said against placebo is placebo's: a claim can hold others, such as "at least 35% reduction". */
      const ours = b.text.match(/(\d+(?:\.\d+)?)%/);
      const placebo = b.text.match(/(?:vs\.?|versus|compared with)\s+(\d+(?:\.\d+)?)%[^.]*placebo/i);
      return ours && placebo ? [Number(ours[1]), Number(placebo[1])] : null;
    },
    photo: !p.isHQ && !textOnly && !email.offImages.includes("rep"),
    footer: [
      ...(p.professional ? [] : ["You are receiving this email because you signed up for updates. We never sell your information."]),
      ...(p.unbranded ? [] : [`${p.brandName} is a registered trademark of Corvane Pharma US.`]),
      COMPANY_LINE,
    ],
    jobCode: `US-${brandCode}-2611-0042`,
  };
}
export type EmailContent = ReturnType<typeof emailContent>;
