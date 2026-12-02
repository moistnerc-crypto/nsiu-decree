import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import Crest from "@/components/Crest";
import { useCourtState } from "@/lib/court";

const ease = [0.16, 1, 0.3, 1] as const;

export default function Hero() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const crestY = useTransform(scrollY, [0, 800], [0, reduce ? 0 : 160]);
  const crestOpacity = useTransform(scrollY, [0, 700], [1, 0.15]);
  const { data: state, isError } = useCourtState();

  return (
    <section id="top" className="relative flex min-h-svh items-center overflow-hidden pt-20" data-testid="hero-section">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_40%,rgba(197,160,89,0.10)_0%,rgba(13,13,15,0)_55%)]" />
      <div className="grain pointer-events-none absolute inset-0 opacity-[0.04]" />
      {/* architectural hairlines */}
      <div className="pointer-events-none absolute inset-y-0 left-6 w-px bg-gold/10 lg:left-10" />
      <div className="pointer-events-none absolute inset-y-0 right-6 w-px bg-gold/10 lg:right-10" />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-16 px-6 py-24 lg:grid-cols-[1.25fr_1fr] lg:px-10">
        <div>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease }}
            className="mono-code text-[11px] text-gold"
            data-testid="hero-establishment-badge"
          >
            Decree No. 0001 &nbsp;//&nbsp; Est. MMXXIV &nbsp;//&nbsp; By Imperial Charter
          </motion.p>
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.3, delay: 0.15, ease }}
            className="mt-10 font-heading text-6xl font-light leading-[0.92] tracking-tight text-ivory sm:text-7xl lg:text-[7.2rem]"
            data-testid="hero-title"
          >
            New Society
            <br />
            <span className="italic text-platinum">of</span> <span className="gold-text">Illuminati</span>
            <br />
            United
          </motion.h1>
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.2, delay: 0.6 }}
            className="mt-12 max-w-xl border-l border-gold/40 pl-6"
          >
            <p className="font-heading text-2xl italic leading-snug text-ivory/90">
              "We do not know where we are going. We are, however, going there in an extremely orderly fashion."
            </p>
            <p className="mono-code mt-4 text-[10px] text-platinum">— Proclamation of the Permanent Sovereign</p>
          </motion.div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.85, ease }}
            className="mt-14 flex flex-wrap items-center gap-8"
          >
            <a
              href="#join"
              data-testid="hero-enter-court-button"
              className="group relative inline-flex items-center gap-4 border border-gold px-10 py-5 mono-code text-xs text-gold-bright transition-[background-color,color,box-shadow] duration-500 hover:bg-gold hover:text-obsidian hover:shadow-[0_0_40px_rgba(197,160,89,0.25)]"
            >
              Enter the Court
              <span className="h-px w-8 bg-current transition-[width] duration-500 group-hover:w-12" />
            </a>
            <a
              href="#hierarchy"
              data-testid="hero-view-hierarchy-link"
              className="mono-code text-[11px] text-platinum underline-offset-8 transition-colors duration-300 hover:text-ivory hover:underline"
            >
              Consult the Hierarchy
            </a>
          </motion.div>
        </div>

        <motion.div style={{ y: crestY, opacity: crestOpacity }} className="relative mx-auto w-full max-w-md">
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.8, delay: 0.3, ease }}
            className="relative"
          >
            <div className="absolute inset-[12%] rounded-full bg-gold/10 blur-3xl" />
            <Crest spin className="relative w-full drop-shadow-[0_0_30px_rgba(197,160,89,0.18)]" />
          </motion.div>
          <div className="mt-10 flex items-center justify-between border-t border-gold/20 pt-4 mono-code text-[10px] text-platinum">
            <span>Sigillum Magnum</span>
            <span data-testid="hero-member-count">
              {state && !isError ? `${String(state.member_count).padStart(4, "0")} Sworn` : "—— Sworn"}
            </span>
          </div>
        </motion.div>
      </div>

      <div className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 md:flex">
        <span className="mono-code text-[9px] text-platinum">Descend</span>
        <span className="h-12 w-px bg-gradient-to-b from-gold to-transparent" />
      </div>
    </section>
  );
}
