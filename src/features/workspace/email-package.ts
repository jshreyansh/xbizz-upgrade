import type { ZipEntry } from "@/lib/zip";
import type { EmailPlatform } from "@/features/settings/settings-types";
import { emailContent } from "@/features/workspace/email-content";
import type { PackageNeed } from "@/features/workspace/email-html";
import { fetchBytes } from "@/features/workspace/email-package-files";
import type { EmailProject } from "@/features/workspace/email-project";

/** A download for one sending platform, as the Share window shows it. */
export interface EmailPackage {
  id: EmailPlatform;
  title: string;
  detail: string;
  fileName: string;
  /** A sheet that's useful on its own. */
  sheet?: { label: string; fileName: string; text: string };
  contents: Array<{ kind: "html" | "images" | "sheet" | "files"; label: string; detail: string }>;
  /** What happens after downloading. */
  steps: string[];
  /** Addresses and IDs only the customer has. */
  needs: PackageNeed[];
  /** Why the platform wouldn't take it. Any of these stops the download. */
  problems: string[];
  zip: () => Promise<Blob>;
}

/** The sample render every package carries for reviewers, with the images it shows. */
export async function previewFiles(p: EmailProject, html: string, images: ZipEntry[]): Promise<ZipEntry[]> {
  return [
    { path: "preview/preview.html", data: html },
    ...images.map((x) => ({ path: `preview/${x.path}`, data: x.data })),
    ...(emailContent(p).photo ? [{ path: "preview/sender.jpg", data: await fetchBytes("/email/rep-portrait.jpg") }] : []),
  ];
}
