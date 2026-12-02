import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Lock } from "lucide-react";
import { toast } from "sonner";
import Reveal, { SectionLabel } from "@/components/Reveal";
import { apiPost } from "@/lib/api";
import { CLEARANCE_TIERS, VOTE_MIN, errorMessage, tierFor, usePolls, type Poll } from "@/lib/court";
import { useMe } from "@/lib/me";
import { cn } from "@/lib/utils";

function PollCard({ poll, canVote, voted }: { poll: Poll; canVote: boolean; voted: boolean }) {
  const qc = useQueryClient();
  const vote = useMutation({
    mutationFn: (optionId: string) => apiPost<Poll>(`/me/polls/${poll.id}/vote`, { option_id: optionId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["polls"] });
      qc.invalidateQueries({ queryKey: ["me"] });
      toast.success("Your vote has been sealed and counted.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const active = canVote && poll.open && !voted;
  return (
    <div className="border border-gold/25 bg-panel/60 p-7" data-testid={`poll-card-${poll.id}`}>
      <div className="flex items-center justify-between">
        <span className="mono-code text-[9px] text-gold">{poll.open ? "Open Ballot" : "Ballot Closed"}</span>
        <span className="mono-code text-[9px] text-platinum">{poll.total_votes} votes</span>
      </div>
      <p className="mt-4 font-heading text-2xl leading-snug text-ivory">{poll.question}</p>
      <ul className="mt-6 space-y-3">
        {poll.options.map((o) => {
          const pct = poll.total_votes ? Math.round((o.votes / poll.total_votes) * 100) : 0;
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={!active || vote.isPending}
                onClick={() => vote.mutate(o.id)}
                data-testid={`poll-option-${o.id}`}
                className={cn(
                  "relative w-full overflow-hidden border px-4 py-3 text-left transition-[border-color] duration-300",
                  active ? "border-gold/40 hover:border-gold" : "cursor-default border-gold/15",
                )}
              >
                <span className="absolute inset-y-0 left-0 bg-gold/10" style={{ width: `${pct}%` }} />
                <span className="relative flex items-center justify-between gap-4 text-sm text-ivory">
                  {o.label}
                  <span className="font-mono text-[11px] text-gold-bright">{pct}%</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mono-code mt-4 text-[9px] text-platinum">
        {voted ? "Your vote is recorded" : !poll.open ? "Voting has concluded" : canVote ? "Select an answer to vote" : `Voting requires ${VOTE_MIN}% loyalty & sign-in`}
      </p>
    </div>
  );
}

export default function ClearanceMatrix() {
  const { me } = useMe();
  const { data: polls, isError } = usePolls();
  const score = me?.member?.loyalty_score;
  const current = score !== undefined ? tierFor(score) : null;

  return (
    <section id="clearance" className="relative scroll-mt-20 border-t border-gold/15 py-32 lg:py-44" data-testid="clearance-section">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal>
          <SectionLabel numeral="III">Clearance &amp; Abilities</SectionLabel>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
            <h2 className="font-heading text-5xl font-light leading-[1.02] tracking-tight text-ivory lg:text-7xl">
              The Clearance <span className="italic gold-text">Matrix</span>
            </h2>
            <p className="max-w-md text-base leading-relaxed text-platinum">
              Loyalty is measured, and measurement is rewarded. Each threshold confers new privileges of escalating
              ceremonial importance and diminishing practical use.
            </p>
          </div>
        </Reveal>

        <div className="mt-20 grid border-l border-t border-gold/20 md:grid-cols-5">
          {CLEARANCE_TIERS.map((t, i) => {
            const mine = current?.code === t.code;
            const reached = score !== undefined && score >= t.min;
            return (
              <Reveal key={t.code} delay={i * 0.06} className="h-full">
                <div
                  className={cn(
                    "relative flex h-full flex-col border-b border-r border-gold/20 p-7 transition-[background-color] duration-500",
                    mine ? "bg-gold/[0.08]" : "hover:bg-gold/[0.03]",
                  )}
                  data-testid={`clearance-tier-${t.code}`}
                >
                  {mine && (
                    <span className="mono-code absolute -top-3 left-6 border border-gold bg-obsidian px-2 py-0.5 text-[8px] text-gold-bright" data-testid="clearance-current-badge">
                      Your Clearance
                    </span>
                  )}
                  <span className="mono-code text-[10px] text-gold">{t.code}</span>
                  <span className="mt-6 font-mono text-2xl text-ivory">
                    {t.min}–{t.max}%
                  </span>
                  <span className="mt-2 font-heading text-2xl italic text-gold-bright">{t.name}</span>
                  <p className="mt-4 flex-1 text-[13px] leading-relaxed text-platinum">{t.blurb}</p>
                  <ul className="mt-6 space-y-2 border-t border-gold/15 pt-4">
                    {t.abilities.map((a) => (
                      <li key={a} className="flex items-start gap-2 text-[13px] text-ivory/90">
                        {reached ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" /> : <Lock className="mt-0.5 h-3 w-3 shrink-0 text-platinum/60" />}
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-28" id="polls" data-testid="polls-section">
            <p className="mono-code text-[10px] text-gold">Council Polls · Clearance CLR-II and above</p>
            <h3 className="mt-3 font-heading text-4xl text-ivory">Matters Before the Court</h3>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {(isError ? [] : polls ?? []).map((p) => (
                <PollCard key={p.id} poll={p} canVote={!!me?.member && (score ?? 0) >= VOTE_MIN} voted={!!me?.voted_polls.includes(p.id)} />
              ))}
              {(isError || (polls && polls.length === 0)) && (
                <p className="font-heading text-xl italic text-platinum" data-testid="polls-empty">No matters are presently before the Court.</p>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
