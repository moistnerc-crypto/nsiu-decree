import { Lock, Terminal } from "lucide-react";
import Crest from "@/components/Crest";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import LoyaltyBar from "@/components/LoyaltyBar";
import MemberControls from "@/components/MemberControls";
import { IT_RANK, formatDate, rankInfo, tierFor, unlockedAbilities, useMembers, useRanks } from "@/lib/court";
import { useMe } from "@/lib/me";
import { cn } from "@/lib/utils";

interface Props {
  memberId: string | null;
  onClose: () => void;
}

export default function DossierDialog({ memberId, onClose }: Props) {
  const { data: members } = useMembers();
  const member = memberId ? (members ?? []).find((m) => m.id === memberId) ?? null : null;
  const isIT = member?.rank === IT_RANK;
  const { data: ranks } = useRanks();
  const { me } = useMe();
  const isMine = !!member && me?.member?.id === member.id;
  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className={cn(
          "max-h-[90svh] max-w-xl gap-0 overflow-y-auto rounded-none border p-0 sm:max-w-xl",
          isIT ? "border-cyan-400/30 bg-[#0B1015]" : "border-gold/35 bg-obsidian/95 backdrop-blur-2xl",
        )}
        data-testid="dossier-dialog"
      >
        {member && (
          <>
            <div className={cn("flex items-center justify-between border-b px-8 py-4", isIT ? "border-cyan-400/20" : "border-gold/20")}>
              <span className={cn("mono-code text-[10px]", isIT ? "text-[#00FF66]" : "text-gold")}>
                {isIT ? "Classified Dossier // Eyes Only" : "Dossier of the Court"}
              </span>
              <span className="flex items-center gap-3">
                {isMine && (
                  <span className="mono-code border border-gold bg-gold px-2 py-0.5 text-[8px] text-obsidian" data-testid="dossier-own-badge">
                    Your Dossier
                  </span>
                )}
                <span className="mono-code text-[10px] text-platinum" data-testid="dossier-decree-no">
                  {member.decree_no}
                </span>
              </span>
            </div>
            <div className="relative px-8 pb-8 pt-10">
              {!isIT && <Crest detailed={false} className="pointer-events-none absolute -right-10 -top-6 h-48 w-48 opacity-[0.07]" />}
              {isIT && <Terminal className="pointer-events-none absolute right-8 top-8 h-20 w-20 text-[#00FF66]/10" />}
              <p className={cn("mono-code text-[11px]", isIT ? "text-[#FFB000]" : "text-gold")} data-testid="dossier-rank-code">
                {rankInfo(ranks ?? [], member.rank).code} · {rankInfo(ranks ?? [], member.rank).label}
              </p>
              <DialogTitle
                className={cn("mt-4 font-heading text-5xl font-light leading-none tracking-tight", isIT ? "font-mono text-3xl text-[#00FF66]" : "text-ivory")}
                data-testid="dossier-name"
              >
                {member.name}
              </DialogTitle>
              <DialogDescription className={cn("mt-3 font-heading text-xl italic", isIT ? "font-mono text-sm not-italic text-[#00E5FF]" : "text-gold-bright")} data-testid="dossier-title">
                {member.title}
              </DialogDescription>

              {member.motto && (
                <p className="mt-4 font-heading text-lg italic text-ivory/80" data-testid="dossier-motto">
                  “{member.motto}”
                </p>
              )}
              {member.protected && (
                <div className="mt-6 inline-flex items-center gap-2 border border-gold/60 bg-gold/10 px-3 py-2" data-testid="dossier-lock-badge">
                  <Lock className="h-3.5 w-3.5 text-gold-bright" />
                  <span className="mono-code text-[9px] text-gold-bright">Protected Role · Cannot be interchanged, demoted, or replaced</span>
                </div>
              )}

              <dl className="mt-8 grid grid-cols-2 border-t border-gold/15">
                <div className="border-b border-r border-gold/15 py-4 pr-4">
                  <dt className="mono-code text-[9px] text-platinum">Loyalty Status</dt>
                  <dd className={cn("mt-2 text-sm", isIT ? "text-[#00FF66]" : "text-ivory")} data-testid="dossier-loyalty-status">
                    {member.loyalty_status}
                  </dd>
                </div>
                <div className="border-b border-gold/15 py-4 pl-4">
                  <dt className="mono-code text-[9px] text-platinum">Clearance</dt>
                  <dd className="mt-2 text-sm text-gold-bright" data-testid="dossier-clearance">
                    {tierFor(member.loyalty_score).code} · {tierFor(member.loyalty_score).name}
                  </dd>
                </div>
                <div className="col-span-2 border-b border-gold/15 py-4">
                  <LoyaltyBar score={member.loyalty_score} testId="dossier-loyalty" />
                </div>
                <div className="col-span-2 border-b border-gold/15 py-4">
                  <dt className="mono-code text-[9px] text-platinum">Unlocked Abilities</dt>
                  <dd className="mt-3 flex flex-wrap gap-2" data-testid="dossier-abilities">
                    {unlockedAbilities(member.loyalty_score).map((a) => (
                      <span key={a} className="border border-gold/30 px-2.5 py-1 text-xs text-ivory/90">
                        {a}
                      </span>
                    ))}
                  </dd>
                </div>
                <div className="col-span-2 border-b border-gold/15 py-4">
                  <dt className="mono-code text-[9px] text-platinum">Duties &amp; Obligations</dt>
                  <dd className="mt-2 text-[15px] leading-relaxed text-ivory/90" data-testid="dossier-duties">
                    {member.duties}
                  </dd>
                </div>
                {member.pledge && (
                  <div className="col-span-2 border-b border-gold/15 py-4">
                    <dt className="mono-code text-[9px] text-platinum">Pledge of Loyalty</dt>
                    <dd className="mt-2 font-heading text-lg italic text-gold-bright" data-testid="dossier-pledge">
                      "{member.pledge}"
                    </dd>
                  </div>
                )}
                <div className="col-span-2 pt-4">
                  <dt className="mono-code text-[9px] text-platinum">Date of Induction</dt>
                  <dd className="mt-2 text-sm text-ivory" data-testid="dossier-joined">
                    {formatDate(member.joined_at)}
                  </dd>
                </div>
              </dl>
              {isMine && me && <MemberControls me={me} />}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
