import Reveal, { SectionLabel } from "@/components/Reveal";
import { useGazette } from "@/lib/court";

const fmt = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

export default function Gazette() {
  const { data, isError, isPending } = useGazette();
  const items = !isError && data ? data : [];
  const [lead, ...rest] = items;

  return (
    <section id="gazette" className="relative scroll-mt-20 border-t border-gold/15 py-32 lg:py-44" data-testid="gazette-section">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal>
          <SectionLabel numeral="V">The Imperial Gazette</SectionLabel>
          <div className="mt-10 border-y-2 border-double border-gold/50 py-8 text-center">
            <p className="mono-code text-[10px] text-platinum">Official Intelligence Briefing · Published by Authority of the Court</p>
            <h2 className="mt-4 font-heading text-5xl font-medium uppercase tracking-[0.06em] text-ivory lg:text-7xl" data-testid="gazette-title">
              The Imperial Gazette
            </h2>
            <p className="mt-3 font-heading text-xl italic text-gold-bright">— Recent Society Activities —</p>
          </div>
        </Reveal>

        {isPending && <p className="mono-code mt-12 text-[10px] text-platinum">Setting the type…</p>}
        {!isPending && items.length === 0 && (
          <p className="mt-14 text-center font-heading text-xl italic text-platinum" data-testid="gazette-empty">
            {isError ? "The presses are temporarily silent." : "No dispatches have yet been issued."}
          </p>
        )}

        {lead && (
          <Reveal delay={0.1}>
            <article className="mt-14 grid gap-10 border-b border-gold/20 pb-14 lg:grid-cols-[220px_1fr]" data-testid={`gazette-dispatch-${lead.id}`}>
              <div className="space-y-2">
                <p className="mono-code text-[10px] text-gold" data-testid="gazette-lead-number">{lead.number}</p>
                <p className="font-mono text-xs text-platinum">{fmt(lead.date)}</p>
                <p className="mono-code inline-block border border-gold/50 px-2 py-1 text-[8px] text-gold-bright">Latest Dispatch</p>
              </div>
              <div>
                <h3 className="font-heading text-4xl leading-tight text-ivory lg:text-5xl" data-testid="gazette-lead-headline">{lead.headline}</h3>
                <p className="mt-6 max-w-3xl text-[17px] leading-relaxed text-platinum first-letter:float-left first-letter:mr-3 first-letter:font-heading first-letter:text-6xl first-letter:leading-[0.8] first-letter:text-gold">
                  {lead.summary}
                </p>
              </div>
            </article>
          </Reveal>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-3">
          {rest.map((d, i) => (
            <Reveal key={d.id} delay={(i % 3) * 0.06} className="h-full">
              <article
                className="flex h-full flex-col border-b border-gold/15 py-10 md:border-r md:px-8 md:first:pl-0 lg:[&:nth-child(3n)]:border-r-0"
                data-testid={`gazette-dispatch-${d.id}`}
              >
                <div className="flex items-center justify-between">
                  <span className="mono-code text-[9px] text-gold">{d.number}</span>
                  <span className="font-mono text-[10px] text-platinum">{fmt(d.date)}</span>
                </div>
                <h4 className="mt-5 font-heading text-2xl leading-snug text-ivory">{d.headline}</h4>
                <p className="mt-4 text-sm leading-relaxed text-platinum">{d.summary}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
