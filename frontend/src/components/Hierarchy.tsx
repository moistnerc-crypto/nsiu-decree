import { Lock, ShieldAlert } from "lucide-react";
import LoyaltyBar from "@/components/LoyaltyBar";
import Reveal, { SectionLabel } from "@/components/Reveal";
import { useMe } from "@/lib/me";
import { EMPEROR, IT_RANK, rankInfo, useCourtState, useMembers, useRanks, type Member, type RankDef } from "@/lib/court";
import { cn } from "@/lib/utils";

interface Props {
  onSelect: (m: Member) => void;
}

const JESTER_LIMIT = 30;

function YouBadge() {
  return (
    <span className="mono-code absolute -top-3 left-5 border border-gold bg-gold px-2 py-0.5 text-[8px] text-obsidian" data-testid="hierarchy-you-badge">
      You
    </span>
  );
}

function MemberCard({ m, onSelect, large, mine }: { m: Member; onSelect: (m: Member) => void; large?: boolean; mine?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(m)}
      data-testid={`hierarchy-member-${m.id}`}
      className={cn(
        "group relative flex min-w-[220px] flex-1 flex-col items-start border bg-panel/60 text-left transition-[border-color,transform,box-shadow] duration-500 hover:-translate-y-1 hover:border-gold/70 hover:shadow-[0_0_30px_rgba(197,160,89,0.14)]",
        large ? "border-gold/50 p-8" : "border-gold/20 p-6",
        mine && "border-gold shadow-[0_0_40px_rgba(197,160,89,0.22)] ring-1 ring-gold/60",
      )}
    >
      {mine && <YouBadge />}
      <span className="mono-code text-[9px] text-platinum">{m.decree_no}</span>
      <span className={cn("mt-3 font-heading leading-none text-ivory", large ? "text-5xl" : "text-3xl")}>{m.name}</span>
      <span className="mt-2 font-heading text-base italic text-gold-bright">{m.title}</span>
      {m.motto && <span className="mt-2 font-heading text-sm italic text-platinum">“{m.motto}”</span>}
      <LoyaltyBar score={m.loyalty_score} compact className="mt-5" testId={`hierarchy-loyalty-${m.id}`} />
      <span className="mt-4 flex w-full items-center justify-between gap-4">
        <span className="mono-code text-[9px] text-platinum">Loyalty · {m.loyalty_status}</span>
        <span className="mono-code text-[9px] text-gold opacity-0 transition-opacity duration-300 group-hover:opacity-100">Open Dossier →</span>
      </span>
      {m.protected && (
        <span
          className="absolute -top-3 right-5 inline-flex items-center gap-1.5 border border-gold bg-obsidian px-2.5 py-1"
          data-testid="emperor-lock-badge"
        >
          <Lock className="h-3 w-3 text-gold-bright" />
          <span className="mono-code text-[8px] text-gold-bright">Permanent Sovereign · Locked</span>
        </span>
      )}
    </button>
  );
}

interface TierProps {
  rank: RankDef;
  ranks: RankDef[];
  isTop: boolean;
  isBottom: boolean;
  members: Member[];
  onSelect: (m: Member) => void;
  resigned: boolean;
  myId?: string;
}

function TierRow({ rank, ranks, isTop, isBottom, members, onSelect, resigned, myId }: TierProps) {
  const meta = rankInfo(ranks, rank.key);
  const shown = isBottom ? members.slice(0, JESTER_LIMIT) : members;
  return (
    <div className="relative grid gap-6 py-10 md:grid-cols-[180px_1fr]" data-testid={`tier-${rank.key}`}>
      <div className="relative md:pt-4">
        <span className="absolute -left-[5px] top-6 hidden h-[9px] w-[9px] rotate-45 border border-gold bg-obsidian md:block" />
        <div className="md:pl-8">
          <p className="font-heading text-4xl font-light text-gold/80">{meta.numeral}</p>
          <p className="mono-code mt-2 text-[10px] text-ivory" data-testid={`tier-label-${rank.key}`}>{meta.plural}</p>
          <p className="mono-code mt-1 text-[9px] text-platinum">{meta.code}</p>
        </div>
      </div>
      <div>
        {isBottom && !isTop ? (
          members.length === 0 ? (
            <p className="font-heading text-xl italic text-platinum" data-testid="tier-bottom-empty">
              The benches await their first {rank.label}. Perhaps it is you.
            </p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {shown.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelect(m)}
                  data-testid={`hierarchy-member-${m.id}`}
                  className={cn(
                    "relative w-[230px] border border-gold/20 px-4 pb-3 pt-3 text-left text-sm text-ivory transition-[border-color,background-color,color] duration-300 hover:border-gold/70 hover:bg-gold/10 hover:text-gold-bright",
                    m.id === myId && "border-gold ring-1 ring-gold/60",
                  )}
                >
                  {m.id === myId && <YouBadge />}
                  <span className="block truncate">{m.name}</span>
                  <LoyaltyBar score={m.loyalty_score} compact className="mt-2" testId={`hierarchy-loyalty-${m.id}`} />
                </button>
              ))}
              {members.length > JESTER_LIMIT && (
                <a href="#ledger" className="mono-code self-center px-2 text-[10px] text-gold" data-testid="tier-jester-more-link">
                  + {members.length - JESTER_LIMIT} more in the Ledger
                </a>
              )}
            </div>
          )
        ) : members.length === 0 ? (
          <div className="border border-dashed border-gold/25 p-6" data-testid={`tier-${rank.key}-vacant`}>
            <p className="font-heading text-2xl italic text-platinum">
              {isTop ? "The Throne stands vacant." : "This office is presently vacant."}
            </p>
            {rank.key === EMPEROR && resigned && (
              <p className="mono-code mt-2 text-[9px] text-gold">Voluntary Resignation on record</p>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-5">
            {members.map((m) => (
              <MemberCard key={m.id} m={m} onSelect={onSelect} large={isTop} mine={m.id === myId} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ClassifiedBox({ it, onSelect, myId }: { it: Member[]; onSelect: (m: Member) => void; myId?: string }) {
  return (
    <div className="relative overflow-hidden border border-cyan-400/30 bg-[#0B1015] p-6 font-mono" data-testid="it-classified-box">
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,255,102,0.03)_0px,rgba(0,255,102,0.03)_1px,transparent_1px,transparent_3px)]" />
      <div className="relative flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-[0.25em] text-[#00E5FF]">Special Oversight</span>
        <span className="-rotate-3 border border-[#FF3344] px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-[#FF3344]">
          Classified
        </span>
      </div>
      <p className="relative mt-6 text-[11px] uppercase tracking-[0.2em] text-[#88B090]">
        <span className="text-[#00FF66]">root@nsiu</span>:~# whoami
      </p>
      {it.length === 0 && <p className="relative mt-3 text-sm text-[#88B090]">// no root user found</p>}
      {it.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onSelect(m)}
          data-testid={`hierarchy-member-${m.id}`}
          className={cn(
            "relative mt-3 block w-full border border-[#00FF66]/25 p-4 text-left transition-[border-color,background-color] duration-300 hover:border-[#00FF66]/70 hover:bg-[#00FF66]/5",
            m.id === myId && "border-[#00FF66] ring-1 ring-[#00FF66]/60",
          )}
        >
          {m.id === myId && <span className="absolute right-3 top-3 border border-[#00FF66] px-1.5 text-[9px] uppercase tracking-[0.2em] text-[#00FF66]" data-testid="hierarchy-you-badge">You</span>}
          <span className="block text-xl text-[#00FF66]">{m.name}</span>
          <span className="mt-1 block text-[11px] uppercase tracking-[0.18em] text-[#FFB000]">System Architect &amp; Root Access</span>
          <span className="mt-4 block">
            <span className="flex justify-between text-[10px] uppercase tracking-[0.2em] text-[#88B090]">
              <span>Loyalty Index</span>
              <span className="text-[#00FF66]">{Math.round(m.loyalty_score)}%</span>
            </span>
            <span className="mt-1.5 block h-[3px] bg-[#00FF66]/10">
              <span className="block h-full bg-[#00FF66]" style={{ width: `${m.loyalty_score}%` }} />
            </span>
          </span>
          <span className="mt-4 block text-[10px] uppercase tracking-[0.2em] text-[#88B090]">
            Clearance: Ω-ROOT · Status: <span className="text-[#00FF66]">Online</span>
            <span className="ml-1 inline-block h-3 w-1.5 translate-y-0.5 animate-blink bg-[#00FF66]" />
          </span>
        </button>
      ))}
      <div className="relative mt-6 space-y-1 border-t border-cyan-400/15 pt-4 text-[10px] uppercase tracking-[0.18em] text-[#88B090]">
        <p>&gt; Operates outside the ladder</p>
        <p>&gt; Not subject to promotion or demotion</p>
        <p>&gt; Has seen the database. Will not elaborate.</p>
      </div>
      <ShieldAlert className="pointer-events-none absolute -bottom-4 -right-4 h-24 w-24 text-[#00E5FF]/5" />
    </div>
  );
}

export default function Hierarchy({ onSelect }: Props) {
  const { data, isError, isPending } = useMembers();
  const { data: state } = useCourtState();
  const { data: rankData, isError: ranksError } = useRanks();
  const { me } = useMe();
  const myId = me?.member?.id;
  const members = !isError && data ? data : [];
  const ranks = !ranksError && rankData ? rankData : [];
  const byRank = (key: string) => members.filter((m) => m.rank === key);

  return (
    <section id="hierarchy" className="relative scroll-mt-20 border-t border-gold/15 py-32 lg:py-44" data-testid="hierarchy-section">
      <div className="pointer-events-none absolute left-1/2 top-40 h-[480px] w-[640px] -translate-x-1/2 rounded-full bg-gold/[0.05] blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal>
          <SectionLabel numeral="II">The Royal Hierarchy</SectionLabel>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
            <h2 className="font-heading text-5xl font-light leading-[1.02] tracking-tight text-ivory lg:text-7xl">
              The Loyalty <span className="italic gold-text">Ladder</span>
            </h2>
            <p className="max-w-md text-base leading-relaxed text-platinum">
              The living order of the Court, updated as loyalty is weighed and found sufficient — or wanting. Select
              any member to inspect their official dossier.
            </p>
          </div>
        </Reveal>

        <div className="mt-20 grid gap-14 lg:grid-cols-[1fr_330px]">
          <div className="relative md:border-l md:border-gold/25" data-testid="hierarchy-ladder">
            {isPending && <p className="mono-code py-10 text-[10px] text-platinum md:pl-8">Consulting the archive…</p>}
            {isError && (
              <p className="py-10 font-heading text-xl italic text-platinum md:pl-8" data-testid="hierarchy-offline">
                The archive is temporarily sealed. The hierarchy remains, unseen.
              </p>
            )}
            {!isPending &&
              !isError &&
              ranks.map((r, i) => (
                <Reveal key={r.key} delay={i * 0.05}>
                  <TierRow
                    rank={r}
                    ranks={ranks}
                    isTop={i === 0}
                    isBottom={i === ranks.length - 1}
                    members={byRank(r.key)}
                    onSelect={onSelect}
                    resigned={!!state?.emperor_resigned}
                    myId={myId}
                  />
                </Reveal>
              ))}
          </div>
          <Reveal delay={0.2}>
            <div className="lg:sticky lg:top-28">
              <ClassifiedBox it={byRank(IT_RANK)} onSelect={onSelect} myId={myId} />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
