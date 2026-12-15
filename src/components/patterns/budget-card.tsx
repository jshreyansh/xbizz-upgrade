import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The dark budget card under every cost choice: what this project costs
 * against what the team has. Video, Docs, Ads and Email plans share it.
 */
export interface BudgetCardProps {
  /** What it costs, or null while the choice that sets the cost is open. */
  credits: number | null;
  /** Shown in place of the cost until then: "Pick a length and quality". */
  prompt: string;
  balance: number;
  /** Balance left once this is made. Left out, it isn't shown. */
  showAfter?: boolean;
  /** The facts behind the cost, under the line. */
  children?: ReactNode;
}

export function BudgetCard({ credits, prompt, balance, showAfter, children }: BudgetCardProps) {
  const over = credits !== null && credits > balance;
  return (
    <div className="rounded-panel border border-white/10 bg-ink p-4 text-white shadow-md">
      <div className={cn("flex flex-col justify-between gap-2 sm:flex-row sm:items-center", children && "border-b border-white/10 pb-2.5")}>
        <div>
          <div className="text-label font-extrabold uppercase tracking-wider text-white/60">Project Budget</div>
          <div className="text-subhead font-[850] text-white">{credits === null ? prompt : <>⚡ {credits.toLocaleString()} credits</>}</div>
        </div>
        <div className="text-label text-white/70 sm:text-right">
          <div>
            Team Balance: <strong className={cn("font-bold", over ? "text-warn-on-dark" : "text-ok-on-dark")}>{balance.toLocaleString()} credits</strong>
          </div>
          {showAfter && credits !== null && !over && (
            <div>
              After This: <strong className="font-bold text-white">{(balance - credits).toLocaleString()} credits</strong>
            </div>
          )}
        </div>
      </div>
      {children && <div className="mt-2.5 text-label text-white/75">{children}</div>}
    </div>
  );
}
