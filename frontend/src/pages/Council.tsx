import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowUp, Check, LogOut, Pencil, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import CouncilGate, { COUNCIL_KEY } from "@/components/CouncilGate";
import { AccountsPanel, DirectivesPanel, GazettePanel, LoyaltyControl, PollsPanel } from "@/components/council/Panels";
import Crest from "@/components/Crest";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiPatch, apiPost } from "@/lib/api";
import {
  IT_RANK,
  errorMessage,
  formatDate,
  rankIndex,
  rankInfo,
  useMembers,
  useRanks,
  type Member,
  type MemberUpdateIn,
  type RankCreateIn,
  type RankDef,
  type RankUpdateIn,
} from "@/lib/court";
import { cn } from "@/lib/utils";

interface RankFields {
  label: string;
  plural: string;
  abbr: string;
  title: string;
  duties: string;
}

const EMPTY: RankFields = { label: "", plural: "", abbr: "", title: "", duties: "" };
const inputCls =
  "rounded-none border-0 border-b border-gold/30 bg-transparent px-0 text-ivory shadow-none placeholder:text-platinum/50 focus-visible:border-gold focus-visible:ring-0";

function RankForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
  testPrefix,
  positions,
}: {
  initial: RankFields;
  submitLabel: string;
  busy: boolean;
  onSubmit: (f: RankFields, position: number) => void;
  onCancel: () => void;
  testPrefix: string;
  positions?: { value: string; label: string }[];
}) {
  const [f, setF] = useState<RankFields>(initial);
  const [pos, setPos] = useState(positions?.[positions.length - 1]?.value ?? "0");
  const posLabel = Object.fromEntries((positions ?? []).map((p) => [p.value, p.label]));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(f, Number(pos));
  };
  const field = (k: keyof RankFields, label: string, placeholder: string, max: number) => (
    <label className="block">
      <span className="mono-code text-[9px] text-platinum">{label}</span>
      <Input
        value={f[k]}
        maxLength={max}
        onChange={(e) => setF({ ...f, [k]: e.target.value })}
        placeholder={placeholder}
        className={inputCls}
        data-testid={`${testPrefix}-${k}-input`}
      />
    </label>
  );
  return (
    <form onSubmit={submit} className="grid gap-5 border border-gold/40 bg-gold/[0.04] p-6 md:grid-cols-2" data-testid={`${testPrefix}-form`}>
      {positions && (
        <label className="block md:col-span-2">
          <span className="mono-code text-[9px] text-platinum">Place in the Hierarchy</span>
          <Select value={pos} onValueChange={(v: string) => setPos(v)}>
            <SelectTrigger className="mt-1 w-full rounded-none border-gold/30 bg-transparent text-ivory" data-testid={`${testPrefix}-position-select`}>
              <SelectValue>{(v) => posLabel[v as string]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {positions.map((p) => (
                <SelectItem key={p.value} value={p.value} data-testid={`${testPrefix}-position-${p.value}`}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      )}
      {field("label", "Rank Name", "e.g. Archduke", 40)}
      {field("plural", "Tier Heading", "e.g. The Archdukes", 60)}
      {field("title", "Member Title", "e.g. Archduke of the Realm", 80)}
      {field("abbr", "Rank Code", "e.g. ARD", 6)}
      <label className="block md:col-span-2">
        <span className="mono-code text-[9px] text-platinum">Duties</span>
        <Textarea
          value={f.duties}
          maxLength={400}
          rows={2}
          onChange={(e) => setF({ ...f, duties: e.target.value })}
          placeholder="What this rank is solemnly obliged to do"
          className={`${inputCls} resize-none`}
          data-testid={`${testPrefix}-duties-input`}
        />
      </label>
      <div className="flex gap-3 md:col-span-2">
        <button
          type="submit"
          disabled={busy || !f.label.trim()}
          data-testid={`${testPrefix}-submit-button`}
          className="border border-gold bg-gold px-6 py-3 mono-code text-[10px] text-obsidian transition-colors duration-300 hover:bg-gold-bright disabled:opacity-40"
        >
          {busy ? "Decreeing…" : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          data-testid={`${testPrefix}-cancel-button`}
          className="border border-platinum/30 px-6 py-3 mono-code text-[10px] text-platinum transition-colors duration-300 hover:text-ivory"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function InsertSlot({ position, active, onOpen }: { position: number; active: boolean; onOpen: (p: number) => void }) {
  if (active) return null;
  return (
    <button
      type="button"
      onClick={() => onOpen(position)}
      data-testid={`council-insert-rank-${position}`}
      className="group flex w-full items-center gap-4 py-2 text-gold/50 transition-colors duration-300 hover:text-gold-bright"
    >
      <span className="h-px flex-1 bg-current opacity-30" />
      <span className="mono-code inline-flex items-center gap-1.5 text-[9px]">
        <Plus className="h-3 w-3" /> Insert rank here
      </span>
      <span className="h-px flex-1 bg-current opacity-30" />
    </button>
  );
}

function RankRegistry({ code, ranks, members }: { code: string; ranks: RankDef[]; members: Member[] }) {
  const qc = useQueryClient();
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const [topAdd, setTopAdd] = useState(false);
  const positions = [
    { value: "0", label: "At the very top (above all ranks)" },
    ...ranks.map((r, i) => ({ value: String(i + 1), label: `Directly below ${r.label}` })),
  ];
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const refresh = (list: RankDef[]) => {
    qc.setQueryData(["ranks"], list);
    qc.invalidateQueries({ queryKey: ["members"] });
  };
  const create = useMutation({
    mutationFn: (body: RankCreateIn) => apiPost<RankDef[]>("/council/ranks", body),
    onSuccess: (list, v) => {
      refresh(list);
      setInsertAt(null);
      setTopAdd(false);
      toast.success(`The rank of ${v.label} has been established.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const update = useMutation({
    mutationFn: ({ key, body }: { key: string; body: RankUpdateIn }) => apiPatch<RankDef[]>(`/council/ranks/${key}`, body),
    onSuccess: (list) => {
      refresh(list);
      setEditing(null);
      toast.success("The rank has been renamed by decree.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (key: string) => apiPost<RankDef[]>(`/council/ranks/${key}/delete`, { code }),
    onSuccess: (list) => {
      refresh(list);
      setConfirmDel(null);
      toast.success("The rank has been dissolved. Its holders were reassigned.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const addForm = (pos: number) =>
    insertAt === pos && (
      <div className="py-3">
        <RankForm
          initial={EMPTY}
          submitLabel="Establish Rank"
          busy={create.isPending}
          testPrefix="council-new-rank"
          onCancel={() => setInsertAt(null)}
          onSubmit={(f) => create.mutate({ code, ...f, position: pos })}
        />
      </div>
    );

  return (
    <section className="mt-12" data-testid="council-rank-registry">
      <div className="flex items-end justify-between border-b border-gold/20 pb-4">
        <div>
          <p className="mono-code text-[10px] text-gold">Article I · Rank Registry</p>
          <h2 className="mt-2 font-heading text-3xl text-ivory">The Order of Precedence</h2>
        </div>
        <div className="flex items-center gap-5">
          <span className="mono-code text-[9px] text-platinum">{ranks.length} ranks</span>
          <button
            type="button"
            onClick={() => {
              setTopAdd(true);
              setInsertAt(null);
            }}
            data-testid="council-add-rank-button"
            className="inline-flex items-center gap-2 border border-gold bg-gold px-5 py-3 mono-code text-[10px] text-obsidian transition-[background-color,box-shadow] duration-300 hover:bg-gold-bright hover:shadow-[0_0_25px_rgba(197,160,89,0.3)]"
          >
            <Plus className="h-3.5 w-3.5" /> Establish New Rank
          </button>
        </div>
      </div>
      {topAdd && (
        <div className="py-4">
          <RankForm
            initial={EMPTY}
            submitLabel="Establish Rank"
            busy={create.isPending}
            testPrefix="council-add-rank"
            positions={positions}
            onCancel={() => setTopAdd(false)}
            onSubmit={(f, position) => create.mutate({ code, ...f, position })}
          />
        </div>
      )}
      <InsertSlot position={0} active={insertAt === 0} onOpen={setInsertAt} />
      {addForm(0)}
      {ranks.map((r, i) => {
        const info = rankInfo(ranks, r.key);
        const count = members.filter((m) => m.rank === r.key).length;
        return (
          <div key={r.key}>
            {editing === r.key ? (
              <div className="py-3">
                <RankForm
                  initial={{ label: r.label, plural: r.plural, abbr: r.abbr, title: r.title, duties: r.duties }}
                  submitLabel="Ratify Changes"
                  busy={update.isPending}
                  testPrefix="council-edit-rank"
                  onCancel={() => setEditing(null)}
                  onSubmit={(f) => update.mutate({ key: r.key, body: { code, ...f } })}
                />
              </div>
            ) : (
              <div
                className="grid items-center gap-4 border border-gold/20 bg-panel/60 px-6 py-5 transition-colors duration-300 hover:border-gold/50 md:grid-cols-[60px_1.3fr_1.4fr_auto]"
                data-testid={`council-rank-row-${r.key}`}
              >
                <span className="font-heading text-3xl text-gold/80">{info.numeral}</span>
                <div>
                  <p className="font-heading text-2xl text-ivory" data-testid={`council-rank-label-${r.key}`}>{r.label}</p>
                  <p className="mono-code text-[9px] text-platinum">{info.code} · {r.plural}</p>
                </div>
                <div className="text-sm text-platinum">
                  <p className="font-heading text-base italic text-gold-bright">{r.title}</p>
                  <p className="mono-code mt-1 text-[9px]">{count} {count === 1 ? "holder" : "holders"}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(r.key);
                      setInsertAt(null);
                    }}
                    data-testid={`council-rename-rank-${r.key}`}
                    className="inline-flex items-center gap-1.5 border border-gold/40 px-3 py-2 mono-code text-[9px] text-gold-bright transition-colors duration-300 hover:border-gold hover:bg-gold/10"
                  >
                    <Pencil className="h-3 w-3" /> Rename
                  </button>
                  {confirmDel === r.key ? (
                    <>
                      <button
                        type="button"
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(r.key)}
                        data-testid={`council-confirm-delete-rank-${r.key}`}
                        className="inline-flex items-center gap-1.5 border border-[#E06C75] bg-[#E06C75]/15 px-3 py-2 mono-code text-[9px] text-[#E06C75]"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDel(null)}
                        data-testid={`council-cancel-delete-rank-${r.key}`}
                        className="border border-platinum/30 px-2 py-2 text-platinum"
                        aria-label="Cancel"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={ranks.length <= 1}
                      onClick={() => setConfirmDel(r.key)}
                      data-testid={`council-delete-rank-${r.key}`}
                      className="inline-flex items-center gap-1.5 border border-[#E06C75]/40 px-3 py-2 mono-code text-[9px] text-[#E06C75] transition-colors duration-300 hover:border-[#E06C75] hover:bg-[#E06C75]/10 disabled:opacity-30"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  )}
                </div>
              </div>
            )}
            <InsertSlot position={i + 1} active={insertAt === i + 1} onOpen={setInsertAt} />
            {addForm(i + 1)}
          </div>
        );
      })}
      <p className="mono-code mt-3 text-[9px] text-platinum/70">
        Dissolving a rank moves its holders one rung down (or up, if it was the lowest). New members always enter at the lowest rank.
      </p>
    </section>
  );
}

function Roster({ code, ranks, members }: { code: string; ranks: RankDef[]; members: Member[] }) {
  const qc = useQueryClient();
  const move = useMutation({
    mutationFn: ({ id, dir }: { id: string; dir: "promote" | "demote" }) => apiPost<Member>(`/council/members/${id}/${dir}`, { code }),
    onSuccess: (m, v) => {
      qc.invalidateQueries({ queryKey: ["members"] });
      qc.invalidateQueries({ queryKey: ["court-state"] });
      toast.success(`By override, ${m.name} has been ${v.dir}d to ${rankInfo(ranks, m.rank).label}.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", joined_at: "" });
  const edit = useMutation({
    mutationFn: ({ id, body }: { id: string; body: MemberUpdateIn }) => apiPatch<Member>(`/council/members/${id}`, body),
    onSuccess: (m) => {
      qc.invalidateQueries({ queryKey: ["members"] });
      setEditing(null);
      toast.success(`The records of ${m.name} have been amended.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const startEdit = (m: Member) => {
    setEditing(m.id);
    setDraft({ name: m.name, joined_at: m.joined_at.slice(0, 10) });
  };
  const saveEdit = (e: FormEvent, id: string) => {
    e.preventDefault();
    edit.mutate({ id, body: { code, name: draft.name, joined_at: draft.joined_at || undefined } });
  };
  const sorted = members.slice().sort((a, b) => rankIndex(ranks, a.rank) - rankIndex(ranks, b.rank));
  return (
    <section className="mt-16" data-testid="council-roster">
      <div className="border-b border-gold/20 pb-4">
        <p className="mono-code text-[10px] text-gold">Article II · Unrestricted Ladder</p>
        <h2 className="mt-2 font-heading text-3xl text-ivory">The Roster</h2>
      </div>
      {sorted.map((m) => {
        const idx = ranks.findIndex((r) => r.key === m.rank);
        const isIT = m.rank === IT_RANK;
        const busy = move.isPending && move.variables?.id === m.id;
        return (
          <div
            key={m.id}
            className="grid grid-cols-1 items-center gap-4 border-b border-gold/10 px-2 py-5 transition-colors duration-300 hover:bg-gold/[0.03] md:grid-cols-[1.3fr_0.8fr_auto_auto]"
            data-testid={`council-row-${m.id}`}
          >
            {editing === m.id ? (
              <form onSubmit={(e) => saveEdit(e, m.id)} className="flex flex-wrap items-end gap-3 md:col-span-4" data-testid={`council-edit-member-form-${m.id}`}>
                <label className="block min-w-[180px] flex-1">
                  <span className="mono-code text-[9px] text-platinum">Name</span>
                  <Input
                    value={draft.name}
                    maxLength={80}
                    required
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className={inputCls}
                    data-testid={`council-edit-member-name-${m.id}`}
                  />
                </label>
                <label className="block">
                  <span className="mono-code text-[9px] text-platinum">Date Joined</span>
                  <Input
                    type="date"
                    value={draft.joined_at}
                    onChange={(e) => setDraft({ ...draft, joined_at: e.target.value })}
                    className={`${inputCls} [color-scheme:dark]`}
                    data-testid={`council-edit-member-date-${m.id}`}
                  />
                </label>
                <button
                  type="submit"
                  disabled={edit.isPending || !draft.name.trim()}
                  aria-label="Save"
                  data-testid={`council-save-member-${m.id}`}
                  className="border border-gold bg-gold p-2 text-obsidian transition-colors duration-300 hover:bg-gold-bright disabled:opacity-40"
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Cancel"
                  onClick={() => setEditing(null)}
                  data-testid={`council-cancel-member-${m.id}`}
                  className="border border-platinum/30 p-2 text-platinum hover:text-ivory"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-start gap-3">
                <div>
                  <p className="font-heading text-2xl text-ivory" data-testid={`council-member-name-${m.id}`}>{m.name}</p>
                  <p className="font-mono text-[10px] tracking-[0.15em] text-platinum">
                    {m.decree_no} · <span data-testid={`council-member-joined-${m.id}`}>Joined {formatDate(m.joined_at)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startEdit(m)}
                  aria-label={`Edit ${m.name}`}
                  data-testid={`council-edit-member-${m.id}`}
                  className="mt-1 border border-gold/30 p-1.5 text-gold transition-colors duration-300 hover:border-gold hover:bg-gold/10"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className={cn("mono-code text-[10px]", isIT ? "text-[#00E5FF]" : "text-gold")} data-testid={`council-rank-${m.id}`}>
                {rankInfo(ranks, m.rank).label}
              </span>
              {m.protected && (
                <span className="inline-flex items-center gap-1 border border-gold-bright px-1.5 py-0.5 text-gold-bright" data-testid={`council-override-${m.id}`}>
                  <ShieldCheck className="h-3 w-3" />
                  <span className="mono-code text-[8px]">Lock overridden</span>
                </span>
              )}
            </div>
            <LoyaltyControl key={`${m.id}-${m.loyalty_score}`} code={code} member={m} />
            <div className="flex items-center gap-2">
              {isIT ? (
                <span className="mono-code text-[9px] text-[#00E5FF]/70">Outside the ladder</span>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy || idx <= 0}
                    onClick={() => move.mutate({ id: m.id, dir: "promote" })}
                    data-testid={`council-promote-${m.id}`}
                    className="inline-flex items-center gap-1.5 border border-gold/40 px-3 py-2 mono-code text-[9px] text-gold-bright transition-[border-color,background-color] duration-300 hover:border-gold hover:bg-gold/10 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" /> Promote
                  </button>
                  <button
                    type="button"
                    disabled={busy || idx < 0 || idx === ranks.length - 1}
                    onClick={() => move.mutate({ id: m.id, dir: "demote" })}
                    data-testid={`council-demote-${m.id}`}
                    className="inline-flex items-center gap-1.5 border border-platinum/30 px-3 py-2 mono-code text-[9px] text-platinum transition-[border-color,background-color] duration-300 hover:border-platinum hover:bg-platinum/10 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" /> Demote
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default function Council() {
  const [code, setCode] = useState<string | null>(() => sessionStorage.getItem(COUNCIL_KEY));
  const { data: members, isError } = useMembers();
  const { data: ranks, isError: ranksError } = useRanks();
  const seal = () => {
    sessionStorage.removeItem(COUNCIL_KEY);
    setCode(null);
  };

  if (!code) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-obsidian px-6 text-ivory">
        <div className="w-full max-w-md border border-gold/40 bg-panel/70 p-10">
          <Crest detailed={false} className="mx-auto mb-8 h-20 w-20" />
          <CouncilGate onUnlock={setCode} />
          <Link to="/" className="mono-code mt-6 block text-center text-[10px] text-platinum hover:text-gold" data-testid="council-gate-back-link">
            ← Return to the Court
          </Link>
        </div>
      </div>
    );
  }

  const r = !ranksError && ranks ? ranks : [];
  const m = !isError && members ? members : [];
  return (
    <div className="min-h-svh bg-obsidian text-ivory">
      <div className="mx-auto max-w-6xl px-6 py-14 lg:px-10">
        <header className="flex flex-wrap items-center justify-between gap-6 border-b border-gold/20 pb-8">
          <div className="flex items-center gap-4">
            <Crest detailed={false} className="h-14 w-14" />
            <div>
              <p className="mono-code text-[10px] text-gold">Executive Override · Level Ω</p>
              <h1 className="font-heading text-4xl text-ivory" data-testid="council-title">High Council Chancellery</h1>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/#hierarchy" className="mono-code inline-flex items-center gap-2 text-[10px] text-platinum hover:text-gold" data-testid="council-back-link">
              <ArrowLeft className="h-3.5 w-3.5" /> The Court
            </Link>
            <button type="button" onClick={seal} className="mono-code inline-flex items-center gap-2 text-[10px] text-platinum hover:text-gold" data-testid="council-seal-button">
              <LogOut className="h-3.5 w-3.5" /> Adjourn Council
            </button>
          </div>
        </header>

        <div className="mt-10 flex items-start gap-4 border border-gold/50 bg-gold/5 p-6" data-testid="council-override-banner">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-bright" />
          <p className="text-sm leading-relaxed text-platinum">
            <span className="text-ivory">Unrestricted authority is in effect.</span> The Imperial lock does not bind the High Council:
            any member, including the Emperor, may be promoted or demoted. Ranks may be established, renamed, or dissolved, and
            every change takes effect on the public hierarchy immediately.
          </p>
        </div>

        <RankRegistry code={code} ranks={r} members={m} />
        <Roster code={code} ranks={r} members={m} />
        <DirectivesPanel code={code} />
        <AccountsPanel code={code} />
        <GazettePanel code={code} />
        <PollsPanel code={code} />
      </div>
    </div>
  );
}
