import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowUp, Lock, LockOpen, LogOut } from "lucide-react";
import { toast } from "sonner";
import Crest from "@/components/Crest";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/api";
import {
  IT_RANK,
  errorMessage,
  rankIndex,
  rankInfo,
  useRanks,
  useCourtState,
  useMembers,
  type CourtState,
  type Member,
  type OkOut,
} from "@/lib/court";
import { cn } from "@/lib/utils";

const KEY = "nsiu-admin-pass";

function Gate({ onUnlock }: { onUnlock: (p: string) => void }) {
  const [pw, setPw] = useState("");
  const verify = useMutation({
    mutationFn: (password: string) => apiPost<OkOut>("/admin/verify", { password }),
    onSuccess: () => {
      sessionStorage.setItem(KEY, pw);
      onUnlock(pw);
      toast.success("Access granted. Welcome to the Chancery.");
    },
    onError: (e) => toast.error(errorMessage(e, "Access denied.")),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    verify.mutate(pw);
  };
  return (
    <div className="flex min-h-svh items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-md border border-gold/40 bg-panel/70 p-10 text-center" data-testid="admin-gate-form">
        <Crest detailed={false} className="mx-auto h-20 w-20" />
        <p className="mono-code mt-8 text-[10px] text-gold">Restricted · Chancery of the Court</p>
        <h1 className="mt-3 font-heading text-4xl text-ivory">State Your Credentials</h1>
        <Input
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="Password"
          autoFocus
          data-testid="admin-password-input"
          className="mt-10 rounded-none border-0 border-b border-gold/30 bg-transparent text-center font-mono tracking-[0.4em] text-ivory focus-visible:border-gold focus-visible:ring-0"
        />
        <button
          type="submit"
          disabled={verify.isPending || !pw}
          data-testid="admin-unlock-button"
          className="mt-8 w-full border border-gold py-4 mono-code text-xs text-gold-bright transition-[background-color,color] duration-300 hover:bg-gold hover:text-obsidian disabled:opacity-40"
        >
          {verify.isPending ? "Verifying…" : "Unlock"}
        </button>
        <Link to="/" className="mono-code mt-6 inline-block text-[10px] text-platinum hover:text-gold" data-testid="admin-gate-back-link">
          ← Return to the Court
        </Link>
      </form>
    </div>
  );
}

function ResignationToggle({ password, resigned }: { password: string; resigned: boolean }) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: (value: boolean) => apiPost<CourtState>("/admin/resignation", { password, resigned: value }),
    onSuccess: (s) => {
      qc.setQueryData(["court-state"], s);
      toast(s.emperor_resigned ? "Voluntary Resignation recorded. The Imperial lock is released." : "The Imperial lock is re-engaged.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className={cn("flex flex-col gap-6 border p-8 md:flex-row md:items-center md:justify-between", resigned ? "border-[#E06C75]/50 bg-[#E06C75]/5" : "border-gold/50 bg-gold/5")} data-testid="resignation-panel">
      <div className="flex items-start gap-5">
        {resigned ? <LockOpen className="mt-1 h-6 w-6 text-[#E06C75]" /> : <Lock className="mt-1 h-6 w-6 text-gold-bright" />}
        <div>
          <p className="mono-code text-[10px] text-gold">Hard System Rule · Article III</p>
          <p className="mt-2 font-heading text-2xl text-ivory">
            {resigned ? "The Emperor has voluntarily resigned." : "Emperor Hunter Gunn is permanently locked."}
          </p>
          <p className="mt-1 max-w-xl text-sm text-platinum">
            The sovereign cannot be edited, demoted, or interchanged unless Voluntary Resignation is activated. Crowning a
            new Emperor re-engages the lock automatically.
          </p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={resigned}
        disabled={m.isPending}
        onClick={() => m.mutate(!resigned)}
        data-testid="resignation-toggle"
        className="flex shrink-0 items-center gap-4"
      >
        <span className="mono-code text-[10px] text-platinum">Voluntary Resignation</span>
        <span className={cn("relative h-7 w-14 border transition-colors duration-300", resigned ? "border-[#E06C75] bg-[#E06C75]/20" : "border-gold/60 bg-transparent")}>
          <span className={cn("absolute top-1 h-[18px] w-[18px] transition-[left,background-color] duration-300", resigned ? "left-8 bg-[#E06C75]" : "left-1 bg-gold")} />
        </span>
      </button>
    </div>
  );
}

function Dashboard({ password, onLock }: { password: string; onLock: () => void }) {
  const qc = useQueryClient();
  const { data, isError, isPending } = useMembers();
  const { data: state } = useCourtState();
  const { data: rankData } = useRanks();
  const ranks = rankData ?? [];
  const resigned = !!state?.emperor_resigned;
  const members = (!isError && data ? data : []).slice().sort((a, b) => rankIndex(ranks, a.rank) - rankIndex(ranks, b.rank));

  const move = useMutation({
    mutationFn: ({ id, dir }: { id: string; dir: "promote" | "demote" }) =>
      apiPost<Member>(`/admin/members/${id}/${dir}`, { password }),
    onSuccess: (m, v) => {
      qc.invalidateQueries({ queryKey: ["members"] });
      qc.invalidateQueries({ queryKey: ["court-state"] });
      toast.success(`${m.name} has been ${v.dir}d to ${rankInfo(ranks, m.rank).label}.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const locked = (m: Member) => m.protected && !resigned;

  return (
    <div className="mx-auto max-w-6xl px-6 py-14 lg:px-10">
      <header className="flex flex-wrap items-center justify-between gap-6 border-b border-gold/20 pb-8">
        <div className="flex items-center gap-4">
          <Crest detailed={false} className="h-12 w-12" />
          <div>
            <p className="mono-code text-[10px] text-gold">Chancery · Loyalty Ladder Controls</p>
            <h1 className="font-heading text-4xl text-ivory">Administration of the Court</h1>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/" className="mono-code inline-flex items-center gap-2 text-[10px] text-platinum hover:text-gold" data-testid="admin-back-link">
            <ArrowLeft className="h-3.5 w-3.5" /> The Court
          </Link>
          <button type="button" onClick={onLock} className="mono-code inline-flex items-center gap-2 text-[10px] text-platinum hover:text-gold" data-testid="admin-lock-button">
            <LogOut className="h-3.5 w-3.5" /> Seal Chancery
          </button>
        </div>
      </header>

      <div className="mt-10">
        <ResignationToggle password={password} resigned={resigned} />
      </div>

      <div className="mt-12 border border-gold/20" data-testid="admin-roster">
        <div className="hidden grid-cols-[1.4fr_1fr_1fr_auto] gap-4 border-b border-gold/20 px-6 py-4 md:grid">
          {["Member", "Rank", "Loyalty", "Ladder Controls"].map((h) => (
            <span key={h} className="mono-code text-[9px] text-platinum">{h}</span>
          ))}
        </div>
        {isPending && <p className="p-6 mono-code text-[10px] text-platinum">Loading roster…</p>}
        {isError && <p className="p-6 font-heading text-xl italic text-platinum">The roster could not be retrieved.</p>}
        {members.map((m) => {
          const idx = ranks.findIndex((r) => r.key === m.rank);
          const isIT = m.rank === IT_RANK;
          const busy = move.isPending && move.variables?.id === m.id;
          return (
            <div
              key={m.id}
              className="grid grid-cols-1 items-center gap-4 border-b border-gold/10 px-6 py-5 transition-colors duration-300 last:border-b-0 hover:bg-gold/[0.03] md:grid-cols-[1.4fr_1fr_1fr_auto]"
              data-testid={`admin-row-${m.id}`}
            >
              <div>
                <p className="font-heading text-2xl text-ivory">{m.name}</p>
                <p className="font-mono text-[10px] tracking-[0.15em] text-platinum">{m.decree_no}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn("mono-code text-[10px]", isIT ? "text-[#00E5FF]" : "text-gold")} data-testid={`admin-rank-${m.id}`}>
                  {rankInfo(ranks, m.rank).label}
                </span>
                {m.protected && (
                  <span className={cn("inline-flex items-center gap-1 border px-1.5 py-0.5", locked(m) ? "border-gold text-gold-bright" : "border-[#E06C75] text-[#E06C75]")} data-testid={`admin-lock-${m.id}`}>
                    {locked(m) ? <Lock className="h-3 w-3" /> : <LockOpen className="h-3 w-3" />}
                    <span className="mono-code text-[8px]">{locked(m) ? "Locked" : "Unlocked"}</span>
                  </span>
                )}
              </div>
              <span className="text-sm text-platinum">{m.loyalty_status}</span>
              <div className="flex items-center gap-2">
                {isIT ? (
                  <span className="mono-code text-[9px] text-[#00E5FF]/70">Outside the ladder</span>
                ) : locked(m) ? (
                  <span className="mono-code text-[9px] text-gold">Immutable</span>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busy || idx <= 0}
                      onClick={() => move.mutate({ id: m.id, dir: "promote" })}
                      data-testid={`admin-promote-${m.id}`}
                      className="inline-flex items-center gap-1.5 border border-gold/40 px-3 py-2 mono-code text-[9px] text-gold-bright transition-[border-color,background-color] duration-300 hover:border-gold hover:bg-gold/10 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" /> Promote
                    </button>
                    <button
                      type="button"
                      disabled={busy || idx === ranks.length - 1}
                      onClick={() => move.mutate({ id: m.id, dir: "demote" })}
                      data-testid={`admin-demote-${m.id}`}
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
      </div>
    </div>
  );
}

export default function Admin() {
  const [password, setPassword] = useState<string | null>(() => sessionStorage.getItem(KEY));
  const lock = () => {
    sessionStorage.removeItem(KEY);
    setPassword(null);
  };
  return (
    <div className="min-h-svh bg-obsidian text-ivory">
      {password ? <Dashboard password={password} onLock={lock} /> : <Gate onUnlock={setPassword} />}
    </div>
  );
}
