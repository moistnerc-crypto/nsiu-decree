import Reveal, { SectionLabel } from "@/components/Reveal";

// Placeholder copy — edit freely. Tone: deadpan institutional.
const TENETS = [
  {
    numeral: "I",
    title: "The Doctrine of Unchecked Confidence",
    body: "The Society holds that any statement delivered with sufficient gravitas is, for all administrative purposes, true. Members are encouraged to speak slowly, gesture minimally, and never consult a source.",
    quote: "Certainty is a posture, not a conclusion.",
  },
  {
    numeral: "II",
    title: "The Sacred Geometry of Bureaucracy",
    body: "All things are triangles if you squint. The Society is therefore organised as a pyramid, with a single Emperor at the apex and an ever-expanding foundation of Jesters, who bear the weight with dignity.",
    quote: "Form follows function. Function follows the form 27-B.",
  },
  {
    numeral: "III",
    title: "The Permanence of the Sovereign",
    body: "The Emperor is not elected, appointed, or chosen. The Emperor simply is. Inquiries regarding succession are filed, stamped, and placed in a drawer that has not been opened since the founding.",
    quote: "The throne is occupied. Please take a number.",
  },
  {
    numeral: "IV",
    title: "Loyalty as the Sole Currency",
    body: "Advancement within the Court is determined exclusively by loyalty, as measured by a proprietary instrument that the IT Guy declines to explain. Rank may rise. Rank may fall. Rank is always observed.",
    quote: "We accept loyalty, devotion, and exact change.",
  },
  {
    numeral: "V",
    title: "Illumination Through Ceremony",
    body: "The Society possesses no secret knowledge whatsoever. It does, however, possess a great deal of ceremony, which we have found to be functionally indistinguishable — and considerably more fun.",
    quote: "The mystery is that there is no mystery.",
  },
  {
    numeral: "VI",
    title: "The Nobility of the Jester",
    body: "Every member enters as a Jester, for humility is the first rung of every ladder. The Jester is the conscience of the Court, the source of its laughter, and the first to be blamed when the Wi-Fi fails.",
    quote: "From the lowest rung, the view is mostly of shoes.",
  },
];

export default function Philosophy() {
  return (
    <section id="philosophy" className="relative scroll-mt-20 border-t border-gold/15 py-32 lg:py-44" data-testid="philosophy-section">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-end">
          <Reveal>
            <SectionLabel numeral="I">The Philosophy</SectionLabel>
            <h2 className="mt-8 font-heading text-5xl font-light leading-[1.02] tracking-tight text-ivory lg:text-7xl">
              The Founding <span className="italic gold-text">Tenets</span>
            </h2>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="max-w-xl text-base leading-relaxed text-platinum lg:ml-auto">
              Ratified in perpetuity by Imperial Charter and recited at every gathering of two or more members. These
              principles are non-negotiable, except where negotiated. Revisions may be submitted in writing to the
              Disciple, who will read them aloud in a disappointed voice.
            </p>
          </Reveal>
        </div>

        <div className="mt-24 grid border-l border-t border-gold/20 md:grid-cols-2 lg:grid-cols-3">
          {TENETS.map((t, i) => (
            <Reveal key={t.numeral} delay={(i % 3) * 0.08} className="h-full">
              <article
                className="group relative flex h-full flex-col border-b border-r border-gold/20 p-10 transition-[background-color] duration-500 hover:bg-gold/[0.035] lg:p-12"
                data-testid={`tenet-card-${t.numeral}`}
              >
                <span className="absolute left-0 top-0 h-px w-0 bg-gold transition-[width] duration-700 group-hover:w-full" />
                <div className="flex items-baseline justify-between">
                  <span className="font-heading text-6xl font-light text-gold/80">{t.numeral}</span>
                  <span className="mono-code text-[9px] text-platinum">Art. {String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-10 font-heading text-[1.7rem] leading-tight text-ivory">{t.title}</h3>
                <p className="mt-5 flex-1 text-[15px] leading-relaxed text-platinum">{t.body}</p>
                <p className="mt-8 border-t border-gold/15 pt-5 font-heading text-lg italic text-gold-bright">"{t.quote}"</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
