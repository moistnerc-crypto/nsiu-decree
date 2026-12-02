import { Lock, Terminal } from "lucide-react";
import Crest from "@/components/Crest";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { IT_RANK, formatDate, rankInfo, useRanks, type Member } from "@/lib/court";
import { cn } from "@/lib/utils";

interface Props {
  member: Member | null;
  onClose: () => void;
}

export default function DossierDialog({ member, onClose }: Props) {
  const isIT = member?.rank === IT_RANK;
  const { data: ranks } = useRanks();
  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className={cn(
          "max-w-xl gap-0 overflow-hidden rounded-none border p-0 sm:max-w-xl",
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
              <span className="mono-code text-[10px] text-platinum" data-testid="dossier-decree-no">
                {member.decree_no}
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
                  <dt className="mono-code text-[9px] text-platinum">Loyalty Index</dt>
                  <dd className="mt-2 flex items-center gap-3">
                    <span className="font-mono text-sm text-gold-bright" data-testid="dossier-loyalty-score">
                      {member.loyalty_score.toFixed(1)}%
                    </span>
                    <span className="h-px flex-1 bg-gold/15">
                      <span className="block h-px bg-gold" style={{ width: `${member.loyalty_score}%` }} />
                    </span>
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
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
