import { motion } from "motion/react";
import { SCRUTINY_BELOW } from "@/lib/court";
import { cn } from "@/lib/utils";

export const loyaltyColor = (score: number) =>
  score >= 75 ? "#C5A059" : score < SCRUTINY_BELOW ? "#B3263A" : "#A8A49A";

interface Props {
  score: number;
  compact?: boolean;
  testId?: string;
  className?: string;
}

/** Loyalty Index bar: brushed gold at 75%+, crimson "Under Scrutiny" below 40%. */
export default function LoyaltyBar({ score, compact, testId, className }: Props) {
  const color = loyaltyColor(score);
  const scrutiny = score < SCRUTINY_BELOW;
  return (
    <div className={cn("w-full", className)} data-testid={testId}>
      <div className="flex items-center justify-between gap-3">
        <span className="mono-code text-[9px] text-platinum">{compact ? "Loyalty" : "Loyalty Index"}</span>
        <span className="flex items-center gap-2">
          {scrutiny && !compact && (
            <span className="mono-code whitespace-nowrap border border-[#B3263A] px-1.5 py-0.5 text-[8px] text-[#E0566A]" data-testid={testId ? `${testId}-scrutiny` : undefined}>
              Under Scrutiny
            </span>
          )}
          <span className={cn("whitespace-nowrap font-mono", compact ? "text-[11px]" : "text-sm")} style={{ color }} data-testid={testId ? `${testId}-value` : undefined}>
            {Math.round(score)}% Loyal
          </span>
        </span>
      </div>
      <div className={cn("relative mt-2 w-full overflow-hidden bg-ivory/[0.07]", compact ? "h-[3px]" : "h-[5px]")}>
        <motion.div
          className="absolute inset-y-0 left-0"
          style={{ background: score >= 75 ? "linear-gradient(90deg,#A7823F,#DFBD75,#C5A059)" : color }}
          initial={{ width: 0 }}
          whileInView={{ width: `${Math.max(0, Math.min(100, score))}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      {scrutiny && compact && (
        <span className="mono-code mt-2 inline-block whitespace-nowrap border border-[#B3263A] px-1.5 py-0.5 text-[8px] text-[#E0566A]" data-testid={testId ? `${testId}-scrutiny` : undefined}>
          Under Scrutiny
        </span>
      )}
    </div>
  );
}
