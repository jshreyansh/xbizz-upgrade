import { Dna, FlaskConical, Handshake, Pill, Stethoscope, User, type LucideIcon } from "lucide-react";
import type { Sector, UseCase } from "@/features/settings/settings-store";

/** What an account is for, asked once in onboarding. Personal use comes first: it's the lightest. */
export const USE_CASES: Array<{ id: UseCase; label: string; body: string; icon: LucideIcon }> = [
  { id: "personal", label: "Personal Use", body: "Just you for now", icon: User },
  { id: "agency", label: "An Agency", body: "For life sciences clients", icon: Handshake },
  { id: "company", label: "A Life Sciences Company", body: "For your own brands", icon: FlaskConical },
];

export const SECTORS: Array<{ id: Sector; icon: LucideIcon }> = [
  { id: "Pharma", icon: Pill },
  { id: "Biotech", icon: Dna },
  { id: "Medtech", icon: Stethoscope },
];
