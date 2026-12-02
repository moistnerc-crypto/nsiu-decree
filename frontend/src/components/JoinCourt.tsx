import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import Crest from "@/components/Crest";
import Reveal, { SectionLabel } from "@/components/Reveal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiPost } from "@/lib/api";
import { decreeUrl, errorMessage, formatDate, type Member, type RegisterIn } from "@/lib/court";

const fieldCls =
  "rounded-none border-0 border-b border-gold/30 bg-transparent px-0 text-lg text-ivory shadow-none placeholder:text-platinum/50 focus-visible:border-gold focus-visible:ring-0";

const COVENANT = [
  "I shall honour the Emperor, who is permanent.",
  "I shall accept the rank of Jester with grace and a straight face.",
  "I shall be promoted only through loyalty, never through merit.",
  "I shall not ask what the IT Guy does.",
];

export default function JoinCourt() {
  const qc = useQueryClient();
  const [form, setForm] = useState<RegisterIn>({ name: "", email: "", pledge: "" });
  const [inducted, setInducted] = useState<Member | null>(null);

  const register = useMutation({
    mutationFn: (body: RegisterIn) => apiPost<Member>("/members/register", body),
    onSuccess: (m) => {
      setInducted(m);
      setForm({ name: "", email: "", pledge: "" });
      qc.invalidateQueries({ queryKey: ["members"] });
      qc.invalidateQueries({ queryKey: ["court-state"] });
      toast.success("You have been inducted as a Jester of the Court.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    register.mutate(form);
  };

  return (
    <section id="join" className="relative scroll-mt-20 border-t border-gold/15 py-32 lg:py-44" data-testid="join-section">
      <div className="mx-auto grid max-w-7xl gap-20 px-6 lg:grid-cols-[1fr_1.1fr] lg:px-10">
        <Reveal>
          <SectionLabel numeral="IV">Join the Court</SectionLabel>
          <h2 className="mt-8 font-heading text-5xl font-light leading-[1.02] tracking-tight text-ivory lg:text-7xl">
            Become a <span className="italic gold-text">Jester</span>
          </h2>
          <p className="mt-8 max-w-md text-base leading-relaxed text-platinum">
            Admission is open to all persons of sound mind and questionable judgement. Upon swearing the pledge, you
            shall be entered into the public roster at the rank of Jester and issued an Official Decree, suitable for
            framing, laminating, or presenting to bewildered relatives.
          </p>
          <ol className="mt-12 space-y-0 border-t border-gold/20">
            {COVENANT.map((c, i) => (
              <li key={c} className="flex gap-6 border-b border-gold/20 py-5">
                <span className="mono-code pt-1 text-[10px] text-gold">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-heading text-xl italic text-ivory/90">{c}</span>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="relative border border-gold/40 bg-panel/70 p-8 sm:p-12">
            <span className="absolute -left-px -top-px h-6 w-6 border-l border-t border-gold" />
            <span className="absolute -right-px -top-px h-6 w-6 border-r border-t border-gold" />
            <span className="absolute -bottom-px -left-px h-6 w-6 border-b border-l border-gold" />
            <span className="absolute -bottom-px -right-px h-6 w-6 border-b border-r border-gold" />
            <AnimatePresence mode="wait">
              {inducted ? (
                <motion.div
                  key="decree"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="text-center"
                  data-testid="decree-preview"
                >
                  <Crest className="mx-auto h-28 w-28" />
                  <p className="mono-code mt-6 text-[9px] text-platinum">New Society of Illuminati United</p>
                  <h3 className="mt-4 font-heading text-4xl italic text-gold-bright">Official Decree of Jesterhood</h3>
                  <p className="mt-6 font-heading text-lg italic text-platinum">Be it known that</p>
                  <p className="mt-2 font-heading text-5xl text-ivory" data-testid="decree-preview-name">
                    {inducted.name}
                  </p>
                  <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-platinum">
                    is hereby inducted into the Court at the rank of Jester, with all the privileges and none of the
                    authority pertaining thereto.
                  </p>
                  <div className="mt-8 flex justify-between border-t border-gold/20 pt-4 text-left">
                    <div>
                      <p className="mono-code text-[8px] text-gold">Inducted</p>
                      <p className="mt-1 text-sm text-ivory" data-testid="decree-preview-date">{formatDate(inducted.joined_at)}</p>
                    </div>
                    <div className="text-right">
                      <p className="mono-code text-[8px] text-gold">Decree No.</p>
                      <p className="mt-1 font-mono text-sm text-ivory" data-testid="decree-preview-number">{inducted.decree_no}</p>
                    </div>
                  </div>
                  <a
                    href={decreeUrl(inducted.id)}
                    download
                    data-testid="decree-download-button"
                    className="mt-10 inline-flex w-full items-center justify-center gap-3 bg-gold px-8 py-4 mono-code text-xs text-obsidian transition-[background-color,box-shadow] duration-300 hover:bg-gold-bright hover:shadow-[0_0_30px_rgba(197,160,89,0.3)]"
                  >
                    <Download className="h-4 w-4" /> Download Decree (PDF)
                  </a>
                  <button
                    type="button"
                    onClick={() => setInducted(null)}
                    data-testid="decree-induct-another-button"
                    className="mono-code mt-5 text-[10px] text-platinum transition-colors duration-300 hover:text-gold-bright"
                  >
                    Induct another soul
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  onSubmit={submit}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-10"
                  data-testid="join-form"
                >
                  <div>
                    <p className="mono-code text-[10px] text-gold">Form J-1 · Petition for Jesterhood</p>
                    <p className="mt-3 font-heading text-3xl text-ivory">Swear Your Allegiance</p>
                  </div>
                  <div className="space-y-3">
                    <Label htmlFor="join-name" className="mono-code text-[9px] text-platinum">Full Name</Label>
                    <Input
                      id="join-name"
                      required
                      maxLength={80}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="As it shall appear upon the Decree"
                      className={fieldCls}
                      data-testid="join-name-input"
                    />
                  </div>
                  <div className="space-y-3">
                    <Label htmlFor="join-email" className="mono-code text-[9px] text-platinum">Electronic Correspondence</Label>
                    <Input
                      id="join-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@realm.org"
                      className={fieldCls}
                      data-testid="join-email-input"
                    />
                  </div>
                  <div className="space-y-3">
                    <Label htmlFor="join-pledge" className="mono-code text-[9px] text-platinum">Pledge of Loyalty</Label>
                    <Textarea
                      id="join-pledge"
                      required
                      maxLength={500}
                      rows={3}
                      value={form.pledge}
                      onChange={(e) => setForm({ ...form, pledge: e.target.value })}
                      placeholder="I solemnly swear to uphold the Society, its Emperor, and its many forms…"
                      className={`${fieldCls} resize-none font-heading italic`}
                      data-testid="join-pledge-input"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={register.isPending}
                    data-testid="join-submit-button"
                    className="group inline-flex w-full items-center justify-center gap-4 border border-gold px-8 py-5 mono-code text-xs text-gold-bright transition-[background-color,color,box-shadow] duration-500 hover:bg-gold hover:text-obsidian hover:shadow-[0_0_40px_rgba(197,160,89,0.25)] disabled:opacity-50"
                  >
                    {register.isPending ? "Sealing the Decree…" : "Swear the Pledge"}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
