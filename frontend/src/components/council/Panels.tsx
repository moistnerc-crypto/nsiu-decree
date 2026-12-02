import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, KeyRound, Plus, Trash2, Unlink, X } from "lucide-react";
import { toast } from "sonner";
import { loyaltyColor } from "@/components/LoyaltyBar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiPatch, apiPost } from "@/lib/api";
import { today } from "@/lib/today";
import {
  errorMessage,
  formatDate,
  useGazette,
  usePolls,
  type CouncilMember,
  type Directive,
  type Dispatch,
  type Member,
  type OkOut,
  type Poll,
} from "@/lib/court";
import { cn } from "@/lib/utils";

export const inputCls =
  "rounded-none border-0 border-b border-gold/30 bg-transparent px-0 text-ivory shadow-none placeholder:text-platinum/50 focus-visible:border-gold focus-visible:ring-0";
const smallBtn =
  "inline-flex items-center gap-1.5 border px-3 py-2 mono-code text-[9px] transition-[border-color,background-color] duration-300 disabled:opacity-30";
const goldBtn = "border-gold/40 text-gold-bright hover:border-gold hover:bg-gold/10";
const redBtn = "border-[#E06C75]/40 text-[#E06C75] hover:border-[#E06C75] hover:bg-[#E06C75]/10";

function PanelHead({ article, title, right }: { article: string; title: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gold/20 pb-4">
      <div>
        <p className="mono-code text-[10px] text-gold">{article}</p>
        <h2 className="mt-2 font-heading text-3xl text-ivory">{title}</h2>
      </div>
      {right}
    </div>
  );
}

/** Slider + number input to set a member's loyalty 0–100. */
export function LoyaltyControl({ code, member }: { code: string; member: Member }) {
  const qc = useQueryClient();
  const [value, setValue] = useState<number | null>(null);
  const shown = value ?? Math.round(member.loyalty_score);
  const save = useMutation({
    mutationFn: (v: number) => apiPatch<Member>(`/council/members/${member.id}`, { code, loyalty_score: v }),
    onSuccess: (m) => {
      setValue(null);
      qc.invalidateQueries({ queryKey: ["members"] });
      qc.invalidateQueries({ queryKey: ["council-members"] });
      toast.success(`${m.name}'s loyalty set to ${Math.round(m.loyalty_score)}%.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const dirty = value !== null && value !== Math.round(member.loyalty_score);
  return (
    <div className="flex items-center gap-3" data-testid={`council-loyalty-control-${member.id}`}>
      <input
        type="range"
        min={0}
        max={100}
        value={shown}
        onChange={(e) => setValue(Number(e.target.value))}
        aria-label={`Loyalty of ${member.name}`}
        data-testid={`council-loyalty-slider-${member.id}`}
        className="h-1 w-28 cursor-pointer"
        style={{ accentColor: loyaltyColor(shown) }}
      />
      <Input
        type="number"
        min={0}
        max={100}
        value={shown}
        onChange={(e) => setValue(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
        data-testid={`council-loyalty-input-${member.id}`}
        className="h-8 w-16 rounded-none border-gold/30 bg-transparent px-2 text-center font-mono text-xs"
        style={{ color: loyaltyColor(shown) }}
      />
      <span className="font-mono text-[10px] text-platinum">%</span>
      <button
        type="button"
        disabled={!dirty || save.isPending}
        onClick={() => value !== null && save.mutate(value)}
        aria-label="Save loyalty"
        data-testid={`council-loyalty-save-${member.id}`}
        className={cn(smallBtn, "px-2", goldBtn)}
      >
        <Check className="h-3 w-3" />
      </button>
    </div>
  );
}

export function AccountsPanel({ code }: { code: string }) {
  const qc = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: ["council-members"],
    queryFn: () => apiPost<CouncilMember[]>("/council/members/list", { code }),
    retry: false,
  });
  const done = (msg: string) => () => {
    qc.invalidateQueries({ queryKey: ["council-members"] });
    qc.invalidateQueries({ queryKey: ["members"] });
    toast.success(msg);
  };
  const issue = useMutation({
    mutationFn: (id: string) => apiPost<CouncilMember>(`/council/members/${id}/claim-code`, { code }),
    onSuccess: done("A one-time claim code has been issued."),
    onError: (e) => toast.error(errorMessage(e)),
  });
  const unlink = useMutation({
    mutationFn: (id: string) => apiPost<CouncilMember>(`/council/members/${id}/unlink`, { code }),
    onSuccess: done("The account has been unbound from this profile."),
    onError: (e) => toast.error(errorMessage(e)),
  });
  const list = !isError && data ? data : [];
  return (
    <section className="mt-16" data-testid="council-accounts">
      <PanelHead article="Article IV · Accounts & Claims" title="Profile Bindings" />
      <p className="mt-4 max-w-2xl text-sm text-platinum">
        Issue a one-time claim code and give it to the person privately. After signing in with Google, they enter it under
        “Claim your profile” in the Join section to take over their profile.
      </p>
      <div className="mt-4">
        {list.map((m) => (
          <div key={m.id} className="grid items-center gap-3 border-b border-gold/10 py-4 md:grid-cols-[1.2fr_1.4fr_auto]" data-testid={`council-account-row-${m.id}`}>
            <p className="font-heading text-xl text-ivory">{m.name}</p>
            <div className="text-sm">
              {m.claimed ? (
                <span className="text-gold-bright" data-testid={`council-account-status-${m.id}`}>
                  Bound · <span className="text-platinum">{m.email || "account linked"}</span>
                </span>
              ) : m.claim_code ? (
                <span className="font-mono tracking-[0.2em] text-ivory" data-testid={`council-claim-code-${m.id}`}>
                  {m.claim_code}
                </span>
              ) : (
                <span className="mono-code text-[9px] text-platinum" data-testid={`council-account-status-${m.id}`}>Unclaimed · no code issued</span>
              )}
            </div>
            <div className="flex gap-2">
              {m.claimed ? (
                <button type="button" disabled={unlink.isPending} onClick={() => unlink.mutate(m.id)} data-testid={`council-unlink-${m.id}`} className={cn(smallBtn, redBtn)}>
                  <Unlink className="h-3 w-3" /> Unbind
                </button>
              ) : (
                <button type="button" disabled={issue.isPending} onClick={() => issue.mutate(m.id)} data-testid={`council-issue-code-${m.id}`} className={cn(smallBtn, goldBtn)}>
                  <KeyRound className="h-3 w-3" /> {m.claim_code ? "Reissue Code" : "Issue Claim Code"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DirectivesPanel({ code }: { code: string }) {
  const qc = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: ["council-directives"],
    queryFn: () => apiPost<Directive[]>("/council/directives/list", { code }),
    retry: false,
  });
  const decide = useMutation({
    mutationFn: ({ id, verdict }: { id: string; verdict: "approve" | "reject" }) =>
      apiPost<Directive>(`/council/directives/${id}/${verdict}`, { code }),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["council-directives"] });
      qc.invalidateQueries({ queryKey: ["members"] });
      toast.success(d.status === "approved" ? `Approved. ${d.member_name} receives +10% loyalty.` : "The proof has been rejected.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const list = !isError && data ? data : [];
  const pending = list.filter((d) => d.status === "pending");
  const judged = list.filter((d) => d.status !== "pending").slice(0, 8);
  return (
    <section className="mt-16" data-testid="council-directives">
      <PanelHead
        article="Article III · Directive Proofs"
        title="Awaiting Judgement"
        right={<span className="mono-code text-[9px] text-gold" data-testid="council-directives-pending-count">{pending.length} pending</span>}
      />
      {pending.length === 0 && <p className="mt-6 font-heading text-lg italic text-platinum" data-testid="council-directives-empty">No proofs await the Council.</p>}
      {pending.map((d) => (
        <div key={d.id} className="grid items-start gap-4 border-b border-gold/10 py-5 md:grid-cols-[1fr_auto]" data-testid={`council-directive-${d.id}`}>
          <div>
            <p className="font-heading text-xl text-ivory">{d.member_name}</p>
            {d.dispatch_headline && <p className="mono-code mt-1 text-[9px] text-gold">Re: {d.dispatch_headline}</p>}
            <p className="mt-2 text-sm text-platinum">{d.note}</p>
            <p className="mono-code mt-2 text-[8px] text-platinum/70">{formatDate(d.created_at)}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={decide.isPending} onClick={() => decide.mutate({ id: d.id, verdict: "approve" })} data-testid={`council-approve-${d.id}`} className={cn(smallBtn, goldBtn)}>
              <Check className="h-3 w-3" /> Approve +10%
            </button>
            <button type="button" disabled={decide.isPending} onClick={() => decide.mutate({ id: d.id, verdict: "reject" })} data-testid={`council-reject-${d.id}`} className={cn(smallBtn, redBtn)}>
              <X className="h-3 w-3" /> Reject
            </button>
          </div>
        </div>
      ))}
      {judged.length > 0 && (
        <ul className="mt-6 space-y-1">
          {judged.map((d) => (
            <li key={d.id} className="flex justify-between gap-4 text-xs text-platinum">
              <span className="truncate">{d.member_name} — {d.note}</span>
              <span className={cn("mono-code shrink-0 text-[8px]", d.status === "approved" ? "text-gold-bright" : "text-[#E06C75]")}>{d.status}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function GazettePanel({ code }: { code: string }) {
  const qc = useQueryClient();
  const { data } = useGazette();
  const [form, setForm] = useState({ headline: "", date: today(), summary: "" });
  const publish = useMutation({
    mutationFn: () => apiPost<Dispatch>("/council/gazette", { code, ...form }),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["gazette"] });
      setForm({ headline: "", date: today(), summary: "" });
      toast.success(`${d.number} has been published to the Gazette.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiPost<OkOut>(`/council/gazette/${id}/delete`, { code }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gazette"] });
      toast.success("The dispatch has been withdrawn from circulation.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    publish.mutate();
  };
  return (
    <section className="mt-16" data-testid="council-gazette">
      <PanelHead article="Article V · The Imperial Gazette" title="Publish New Dispatch" />
      <form onSubmit={submit} className="mt-6 grid gap-5 border border-gold/40 bg-gold/[0.04] p-6 md:grid-cols-[1fr_180px]" data-testid="council-gazette-form">
        <label className="block">
          <span className="mono-code text-[9px] text-platinum">Headline</span>
          <Input required maxLength={140} value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="e.g. Emperor Approves New Ceremonial Hat" className={inputCls} data-testid="council-gazette-headline-input" />
        </label>
        <label className="block">
          <span className="mono-code text-[9px] text-platinum">Date</span>
          <Input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={`${inputCls} [color-scheme:dark]`} data-testid="council-gazette-date-input" />
        </label>
        <label className="block md:col-span-2">
          <span className="mono-code text-[9px] text-platinum">Description</span>
          <Textarea required maxLength={1200} rows={3} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder="What the Society has been up to, and any directive members should complete." className={`${inputCls} resize-none`} data-testid="council-gazette-summary-input" />
        </label>
        <div className="md:col-span-2">
          <button type="submit" disabled={publish.isPending || !form.headline.trim() || !form.summary.trim()} data-testid="council-gazette-publish-button" className="border border-gold bg-gold px-6 py-3 mono-code text-[10px] text-obsidian transition-colors duration-300 hover:bg-gold-bright disabled:opacity-40">
            {publish.isPending ? "Printing…" : "Publish Dispatch"}
          </button>
        </div>
      </form>
      <div className="mt-6">
        {(data ?? []).map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-4 border-b border-gold/10 py-4" data-testid={`council-dispatch-row-${d.id}`}>
            <div className="min-w-0">
              <p className="mono-code text-[9px] text-gold">{d.number} · {d.date}</p>
              <p className="truncate font-heading text-xl text-ivory">{d.headline}</p>
            </div>
            <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(d.id)} data-testid={`council-delete-dispatch-${d.id}`} className={cn(smallBtn, redBtn)}>
              <Trash2 className="h-3 w-3" /> Delete
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PollsPanel({ code }: { code: string }) {
  const qc = useQueryClient();
  const { data } = usePolls();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["polls"] });
  const create = useMutation({
    mutationFn: () => apiPost<Poll>("/council/polls", { code, question, options: options.filter((o) => o.trim()) }),
    onSuccess: () => {
      refresh();
      setQuestion("");
      setOptions(["", ""]);
      toast.success("The matter has been placed before the Court.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const toggle = useMutation({
    mutationFn: (id: string) => apiPost<Poll>(`/council/polls/${id}/toggle`, { code }),
    onSuccess: (p) => {
      refresh();
      toast.success(p.open ? "Ballot reopened." : "Ballot closed.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiPost<OkOut>(`/council/polls/${id}/delete`, { code }),
    onSuccess: () => {
      refresh();
      toast.success("The poll has been struck from the record.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const filled = options.filter((o) => o.trim()).length;
  return (
    <section className="mt-16" data-testid="council-polls">
      <PanelHead article="Article VI · Council Polls" title="Matters Before the Court" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
        className="mt-6 space-y-4 border border-gold/40 bg-gold/[0.04] p-6"
        data-testid="council-poll-form"
      >
        <label className="block">
          <span className="mono-code text-[9px] text-platinum">Question</span>
          <Input required maxLength={200} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Should the Emperor's birthday become a week?" className={inputCls} data-testid="council-poll-question-input" />
        </label>
        {options.map((o, i) => (
          <Input
            key={i}
            value={o}
            maxLength={100}
            onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
            placeholder={`Answer ${i + 1}`}
            className={inputCls}
            data-testid={`council-poll-option-input-${i}`}
          />
        ))}
        <div className="flex flex-wrap gap-3">
          {options.length < 6 && (
            <button type="button" onClick={() => setOptions([...options, ""])} data-testid="council-poll-add-option-button" className={cn(smallBtn, goldBtn)}>
              <Plus className="h-3 w-3" /> Add Answer
            </button>
          )}
          <button type="submit" disabled={create.isPending || question.trim().length < 3 || filled < 2} data-testid="council-poll-create-button" className="border border-gold bg-gold px-6 py-2.5 mono-code text-[10px] text-obsidian transition-colors duration-300 hover:bg-gold-bright disabled:opacity-40">
            Open Ballot
          </button>
        </div>
      </form>
      <div className="mt-6">
        {(data ?? []).map((p) => (
          <div key={p.id} className="grid items-center gap-3 border-b border-gold/10 py-4 md:grid-cols-[1fr_auto]" data-testid={`council-poll-row-${p.id}`}>
            <div>
              <p className="font-heading text-xl text-ivory">{p.question}</p>
              <p className="mono-code mt-1 text-[9px] text-platinum">
                {p.open ? "Open" : "Closed"} · {p.total_votes} votes · {p.options.map((o) => `${o.label} (${o.votes})`).join(" · ")}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={toggle.isPending} onClick={() => toggle.mutate(p.id)} data-testid={`council-poll-toggle-${p.id}`} className={cn(smallBtn, goldBtn)}>
                {p.open ? "Close" : "Reopen"}
              </button>
              <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(p.id)} data-testid={`council-poll-delete-${p.id}`} className={cn(smallBtn, redBtn)}>
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

