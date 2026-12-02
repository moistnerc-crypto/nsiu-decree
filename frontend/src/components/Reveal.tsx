import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}

/** Fades content upward into view once, as the visitor scrolls the archive. */
export default function Reveal({ children, delay = 0, className, y = 24 }: RevealProps) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function SectionLabel({ numeral, children, testId }: { numeral: string; children: ReactNode; testId?: string }) {
  return (
    <div className="flex items-center gap-4" data-testid={testId}>
      <span className="mono-code text-[11px] text-gold">§ {numeral}</span>
      <span className="h-px w-12 bg-gold/40" />
      <span className="mono-code text-[11px] text-platinum">{children}</span>
    </div>
  );
}
