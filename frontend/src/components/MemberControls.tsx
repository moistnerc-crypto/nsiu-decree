import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather, Gavel, ScrollText, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiPost, apiPut } from "@/lib/api";
import {
  MOTTO_MIN,
  PARDON_MIN,
  SCRUTINY_BELOW,
  errorMessage,
  formatDate,
  useGazette,
  useMembers,
  type MeOut,
  type Member,
} from "@/lib/court";
import { cn } from "@/lib/utils";

const NONE = "none";

function timeLeft(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  const h = Math.max(0, Math.floor(ms / 3_600_000));
  const m = Math.max(0, Math.floor((ms % 3_600_000) / 60_000));
  return `${h}h ${m}m`;
}

const btn =
  "inline-flex items-center justify-center gap-2 border px-5 py-3 mono-code text-[10px] transition-[background-color,color,border-color] duration-300 disabled:opacity-40";

/** Interactive controls shown ONLY on the signed-in member's own dossier. */
export default function MemberControls({ me }: { me: MeOut }) {
  const member = me.member as Member;
  const qc = useQueryClient();
  const { data: gazette } = useGazette();
  const { data: members } = useMembers();
  const [motto, setMotto] = useState(member.motto);
  const [note, setNote] = useState("");
  const [dispatchId, setDispatchId] = useState(NONE);

  const onMe = (msg: string) => (out: MeOut) => {
    void out;
    qc.invalidateQueries({ queryKey: ["me"] });
    qc.invalidateQueries({ queryKey: ["members"] });
    toast.success(msg);
  };
  const onErr = (e: unknown) => toast.error(errorMessage(e));

  const pledge = useMutation({
    mutationFn: () => apiPost<MeOut>("/me/pledge"),
    onSuccess: onMe("Fealty pledged. +2% loyalty recorded in the Ledger."),
    onError: onErr,
  });
  const saveMotto = useMutation({
    mutationFn: (m: string) => apiPut<MeOut>("/me/motto", { motto: m }),
    onSuccess: onMe("Your motto has been entered into the public record."),
    onError: onErr,
  });
  const directive = useMutation({
    mutationFn: () => apiPost<MeOut>("/me/directives", { note, dispatch_id: dispatchId === NONE ? null : dispatchId }),
    onSuccess: (out) => {
      setNote("");
      setDispatchId(NONE);
      onMe("Proof submitted to the High Council for judgement.")(out);
    },
    onError: onErr,
  });
  const pardon = useMutation({
    mutationFn: (target: string) => apiPost<Member>("/me/pardon", { target_id: target }),
    onSuccess: (m) => {
      qc.invalidateQueries({ queryKey: ["me"] });
      qc.invalidateQueries({ queryKey: ["members"] });
      qc.invalidateQueries({ queryKey: ["gazette"] });
      toast.success(`Royal Pardon issued. ${m.name} is restored to ${Math.round(m.loyalty_score)}%.`);
    },
    onError: onErr,
  });

  const score = member.loyalty_score;
  const dispatchLabel = Object.fromEntries([[NONE, "General service to the Realm"], ...(gazette ?? []).map((d) => [d.id, `${d.number} · ${d.headline}`])]);
  const scrutinized = (members ?? []).filter((m) => m.loyalty_score < SCRUTINY_BELOW && m.id !== member.id && m.rank !== "it");
  const submitDirective = (e: FormEvent) => {
    e.preventDefault();
    directive.mutate();
  };

  return (
    <div className="mt-8 space-y-6 border-t border-gold/30 pt-8" data-testid="member-controls">
      <p className="mono-code text-[10px] text-gold">Your Instruments of Loyalty</p>

      {/* Daily pledge */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-gold/25 bg-gold/[0.04] p-5">
        <div>
          <p className="font-heading text-xl text-ivory">Daily Pledge of Fealty</p>
          <p className="text-xs text-platinum">+2% loyalty, once every 24 hours.</p>
        </div>
        <button
          type="button"
          disabled={pledge.isPending || !!me.next_pledge_at}
          onClick={() => pledge.mutate()}
          data-testid="daily-pledge-button"
          className={cn(btn, "border-gold bg-gold text-obsidian hover:bg-gold-bright")}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {me.next_pledge_at ? `Next pledge in ${timeLeft(me.next_pledge_at)}` : pledge.isPending ? "Pledging…" : "Pledge Fealty"}
        </button>
      </div>

      {/* Motto */}
      <div className="border border-gold/25 p-5" data-testid="motto-panel">
        <div className="flex items-center gap-2">
          <Feather className="h-4 w-4 text-gold" />
          <p className="font-heading text-xl text-ivory">Set Personal Motto</p>
        </div>
        {score >= MOTTO_MIN ? (
          <form
            className="mt-3 flex gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              saveMotto.mutate(motto);
            }}
          >
            <Input
              value={motto}
              maxLength={120}
              onChange={(e) => setMotto(e.target.value)}
              placeholder="e.g. Loyal unto the last rung"
              data-testid="motto-input"
              className="rounded-none border-0 border-b border-gold/30 bg-transparent px-0 font-heading text-lg italic text-ivory focus-visible:border-gold focus-visible:ring-0"
            />
            <button type="submit" disabled={saveMotto.isPending} data-testid="motto-save-button" className={cn(btn, "border-gold/60 text-gold-bright hover:bg-gold/10")}>
              Save
            </button>
          </form>
        ) : (
          <p className="mono-code mt-3 text-[9px] text-platinum" data-testid="motto-locked">
            Locked · Requires {MOTTO_MIN}% loyalty (Sworn clearance)
          </p>
        )}
      </div>

      {/* Directive proof */}
      <form onSubmit={submitDirective} className="space-y-3 border border-gold/25 p-5" data-testid="directive-form">
        <div className="flex items-center gap-2">
          <ScrollText className="h-4 w-4 text-gold" />
          <p className="font-heading text-xl text-ivory">Submit Directive Proof</p>
        </div>
        <p className="text-xs text-platinum">Claim completion of a Gazette challenge. If the High Council approves, you receive +10% loyalty.</p>
        <Select value={dispatchId} onValueChange={(v: string) => setDispatchId(v)}>
          <SelectTrigger className="w-full rounded-none border-gold/30 bg-transparent text-ivory" data-testid="directive-dispatch-select">
            <SelectValue>{(v) => dispatchLabel[v as string] ?? "General service to the Realm"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>General service to the Realm</SelectItem>
            {(gazette ?? []).map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.number} · {d.headline}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Textarea
          value={note}
          required
          minLength={3}
          maxLength={400}
          rows={2}
          onChange={(e) => setNote(e.target.value)}
          placeholder="I saluted both pyramids at 09:00 sharp, witnessed by a Geeker."
          data-testid="directive-note-input"
          className="resize-none rounded-none border-0 border-b border-gold/30 bg-transparent px-0 text-ivory focus-visible:border-gold focus-visible:ring-0"
        />
        <button type="submit" disabled={directive.isPending || note.trim().length < 3} data-testid="directive-submit-button" className={cn(btn, "border-gold/60 text-gold-bright hover:bg-gold/10")}>
          {directive.isPending ? "Submitting…" : "Submit for Judgement"}
        </button>
        {me.directives.length > 0 && (
          <ul className="space-y-1 pt-2" data-testid="directive-history">
            {me.directives.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 text-xs text-platinum">
                <span className="truncate">{d.note}</span>
                <span
                  className={cn(
                    "mono-code shrink-0 text-[8px]",
                    d.status === "approved" ? "text-gold-bright" : d.status === "rejected" ? "text-[#E0566A]" : "text-platinum",
                  )}
                >
                  {d.status} · {formatDate(d.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </form>

      {/* Royal pardon */}
      {score >= PARDON_MIN && (
        <div className="border border-gold/40 bg-gold/[0.04] p-5" data-testid="pardon-panel">
          <div className="flex items-center gap-2">
            <Gavel className="h-4 w-4 text-gold" />
            <p className="font-heading text-xl text-ivory">Issue a Royal Pardon</p>
          </div>
          <p className="text-xs text-platinum">Restore one member under scrutiny to 40% loyalty. One pardon per day.</p>
          {me.next_pardon_at && <p className="mono-code mt-2 text-[9px] text-gold">Next pardon in {timeLeft(me.next_pardon_at)}</p>}
          {scrutinized.length === 0 ? (
            <p className="mt-3 font-heading text-base italic text-platinum">No member is presently under scrutiny. The Realm is at peace.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {scrutinized.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-ivory">
                    {m.name} <span className="font-mono text-[11px] text-[#E0566A]">{Math.round(m.loyalty_score)}%</span>
                  </span>
                  <button
                    type="button"
                    disabled={pardon.isPending || !!me.next_pardon_at}
                    onClick={() => pardon.mutate(m.id)}
                    data-testid={`pardon-button-${m.id}`}
                    className={cn(btn, "px-3 py-2 border-gold/60 text-gold-bright hover:bg-gold/10")}
                  >
                    Pardon
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
