import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Download, KeyRound } from "lucide-react";
import { toast } from "sonner";
import Crest from "@/components/Crest";
import Reveal, { SectionLabel } from "@/components/Reveal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiPost } from "@/lib/api";
import { decreeUrl, errorMessage, formatDate, type MeOut, type Member, type RegisterIn } from "@/lib/court";
import { useMe } from "@/lib/me";

const fieldCls =
  "rounded-none border-0 border-b border-gold/30 bg-transparent px-0 text-lg text-ivory shadow-none placeholder:text-platinum/50 focus-visible:border-gold focus-visible:ring-0";

const goldBtn =
  "group inline-flex w-full items-center justify-center gap-4 border border-gold px-8 py-5 mono-code text-xs text-gold-bright transition-[background-color,color,box-shadow] duration-500 hover:bg-gold hover:text-obsidian hover:shadow-[0_0_40px_rgba(197,160,89,0.25)] disabled:opacity-50";

const COVENANT = [
  "I shall honour the Emperor, who is permanent.",
  "I shall accept the rank of Jester with grace and a straight face.",
  "I shall be promoted only through loyalty, never through merit.",
  "I shall not ask what the IT Guy does.",
];

function Decree({ m }: { m: Member }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="text-center"
      data-testid="decree-preview"
    >
      <Crest className="mx-auto h-28 w-28" />
      <p className="mono-code mt-6 text-[9px] text-platinum">New Society of Illuminati United</p>
      <h3 className="mt-4 font-heading text-4xl italic text-gold-bright">Official Decree of Jesterhood</h3>
      <p className="mt-6 font-heading text-lg italic text-platinum">Be it known that</p>
      <p className="mt-2 font-heading text-5xl text-ivory" data-testid="decree-preview-name">{m.name}</p>
      <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-platinum">
        is a sworn member of the Court, with all the privileges and none of the authority pertaining thereto.
      </p>
      <div className="mt-8 flex justify-between border-t border-gold/20 pt-4 text-left">
        <div>
          <p className="mono-code text-[8px] text-gold">Inducted</p>
          <p className="mt-1 text-sm text-ivory" data-testid="decree-preview-date">{formatDate(m.joined_at)}</p>
        </div>
        <div className="text-right">
          <p className="mono-code text-[8px] text-gold">Decree No.</p>
          <p className="mt-1 font-mono text-sm text-ivory" data-testid="decree-preview-number">{m.decree_no}</p>
        </div>
      </div>
      <a
        href={decreeUrl(m.id)}
        download
        data-testid="decree-download-button"
        className="mt-10 inline-flex w-full items-center justify-center gap-3 bg-gold px-8 py-4 mono-code text-xs text-obsidian transition-[background-color,box-shadow] duration-300 hover:bg-gold-bright hover:shadow-[0_0_30px_rgba(197,160,89,0.3)]"
      >
        <Download className="h-4 w-4" /> Download Decree (PDF)
      </a>
    </motion.div>
  );
}

function SwearForm() {
  const qc = useQueryClient();
  const [form, setForm] = useState<RegisterIn>({ name: "", pledge: "" });
  const [claimCode, setClaimCode] = useState("");
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["me"] });
    qc.invalidateQueries({ queryKey: ["members"] });
    qc.invalidateQueries({ queryKey: ["court-state"] });
  };
  const register = useMutation({
    mutationFn: (body: RegisterIn) => apiPost<Member>("/members/register", body),
    onSuccess: () => {
      refresh();
      toast.success("You have been inducted as a Jester of the Court.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const claim = useMutation({
    mutationFn: (code: string) => apiPost<MeOut>("/me/claim", { claim_code: code }),
    onSuccess: (out) => {
      refresh();
      toast.success(`Welcome back, ${out.member?.name}. Your profile is now bound to your account.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    register.mutate(form);
  };
  return (
    <div>
      <form onSubmit={submit} className="space-y-10" data-testid="join-form">
        <div>
          <p className="mono-code text-[10px] text-gold">Form J-1 · Petition for Jesterhood</p>
          <p className="mt-3 font-heading text-3xl text-ivory">Swear Your Allegiance</p>
        </div>
        <div className="space-y-3">
          <Label htmlFor="join-name" className="mono-code text-[9px] text-platinum">Court Name</Label>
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
        <button type="submit" disabled={register.isPending} data-testid="join-submit-button" className={goldBtn}>
          {register.isPending ? "Sealing the Decree…" : "Swear the Pledge"}
        </button>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          claim.mutate(claimCode);
        }}
        className="mt-12 border-t border-gold/20 pt-8"
        data-testid="claim-form"
      >
        <p className="mono-code flex items-center gap-2 text-[10px] text-gold">
          <KeyRound className="h-3.5 w-3.5" /> Founding member? Claim your profile
        </p>
        <p className="mt-2 text-xs text-platinum">Enter the one-time claim code issued to you by the High Council.</p>
        <div className="mt-4 flex gap-3">
          <Input
            value={claimCode}
            onChange={(e) => setClaimCode(e.target.value.toUpperCase())}
            placeholder="NSIU-XXXXXX"
            className={`${fieldCls} font-mono text-base tracking-[0.2em]`}
            data-testid="claim-code-input"
          />
          <button
            type="submit"
            disabled={claim.isPending || claimCode.trim().length < 4}
            data-testid="claim-submit-button"
            className="shrink-0 border border-gold/60 px-5 mono-code text-[10px] text-gold-bright transition-colors duration-300 hover:bg-gold/10 disabled:opacity-40"
          >
            {claim.isPending ? "Verifying…" : "Claim"}
          </button>
        </div>
      </form>
    </div>
  );
}

function SignedOutCta() {
  return (
    <div className="space-y-8 text-center" data-testid="join-signed-out">
      <Crest className="mx-auto h-24 w-24" />
      <div>
        <p className="mono-code text-[10px] text-gold">Step I · Identify Yourself</p>
        <p className="mt-3 font-heading text-3xl text-ivory">Every Jester Requires a Seal</p>
        <p className="mx-auto mt-3 max-w-sm text-sm text-platinum">
          Create your personal login with Google, then choose your Court Name and swear the pledge. Founding members can
          claim their existing profile the same way.
        </p>
      </div>
      <Link to="/sign-up" className={goldBtn} data-testid="join-create-account-button">
        Create Your Court Login
      </Link>
      <Link to="/sign-in" className="mono-code inline-block text-[10px] text-platinum transition-colors duration-300 hover:text-gold-bright" data-testid="join-sign-in-link">
        Already sworn? Member Sign In
      </Link>
    </div>
  );
}

export default function JoinCourt() {
  const { isSignedIn, me, isPending } = useMe();

  return (
    <section id="join" className="relative scroll-mt-20 border-t border-gold/15 py-32 lg:py-44" data-testid="join-section">
      <div className="mx-auto grid max-w-7xl gap-20 px-6 lg:grid-cols-[1fr_1.1fr] lg:px-10">
        <Reveal>
          <SectionLabel numeral="VI">Join the Court</SectionLabel>
          <h2 className="mt-8 font-heading text-5xl font-light leading-[1.02] tracking-tight text-ivory lg:text-7xl">
            Become a <span className="italic gold-text">Jester</span>
          </h2>
          <p className="mt-8 max-w-md text-base leading-relaxed text-platinum">
            Admission is open to all persons of sound mind and questionable judgement. Upon swearing the pledge, you
            shall be entered into the public roster at the lowest rank and issued an Official Decree, suitable for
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
            {!isSignedIn ? (
              <SignedOutCta />
            ) : isPending && !me ? (
              <p className="mono-code py-16 text-center text-[10px] text-platinum">Consulting the archive…</p>
            ) : me?.member ? (
              <Decree m={me.member} />
            ) : (
              <SwearForm />
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
