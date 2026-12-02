import { useQuery } from "@tanstack/react-query";
import { ApiError, apiGet } from "@/lib/api";

// Hand-written mirrors of backend/models/court.py — keep in sync.
export const IT_RANK = "it";
export const EMPEROR = "emperor";

export interface RankDef {
  id: string;
  key: string;
  label: string;
  plural: string;
  abbr: string;
  title: string;
  duties: string;
  order: number;
}

export interface Member {
  id: string;
  name: string;
  rank: string;
  title: string;
  duties: string;
  loyalty_status: string;
  loyalty_score: number;
  pledge: string;
  decree_no: string;
  protected: boolean;
  joined_at: string;
}

export interface RegisterIn {
  name: string;
  email: string;
  pledge: string;
}

export interface CourtState {
  emperor_resigned: boolean;
  member_count: number;
}

export interface OkOut {
  ok: boolean;
}

export interface RankCreateIn {
  code: string;
  label: string;
  plural?: string;
  abbr?: string;
  title?: string;
  duties?: string;
  position: number;
}

export interface RankUpdateIn {
  code: string;
  label?: string;
  plural?: string;
  abbr?: string;
  title?: string;
  duties?: string;
}

export interface MemberUpdateIn {
  code: string;
  name?: string;
  joined_at?: string; // YYYY-MM-DD
}

const ROMAN: [number, string][] = [
  [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];
export function toRoman(n: number): string {
  let out = "";
  let rest = n;
  for (const [v, s] of ROMAN) {
    while (rest >= v) {
      out += s;
      rest -= v;
    }
  }
  return out;
}

export interface RankInfo {
  label: string;
  plural: string;
  code: string;
  numeral: string;
}

const IT_INFO: RankInfo = { label: "IT Guy", plural: "Systems", code: "SYS-∞ · ROOT", numeral: "∞" };

/** `ranks` is top-first, as returned by GET /api/ranks. */
export function rankInfo(ranks: RankDef[], key: string): RankInfo {
  if (key === IT_RANK) return IT_INFO;
  const i = ranks.findIndex((r) => r.key === key);
  if (i < 0) return { label: key, plural: key, code: "RNK-?", numeral: "?" };
  const r = ranks[i];
  const numeral = toRoman(i + 1);
  return { label: r.label, plural: r.plural, code: `RNK-${numeral} · ${r.abbr}`, numeral };
}

/** Sort index for a rank key (top-first; IT after the ladder's top tiers, unknown last). */
export const rankIndex = (ranks: RankDef[], key: string) => {
  if (key === IT_RANK) return ranks.length - 0.5;
  const i = ranks.findIndex((r) => r.key === key);
  return i < 0 ? ranks.length + 1 : i;
};

export const decreeUrl = (id: string) => `/api/members/${id}/decree.pdf`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function errorMessage(err: unknown, fallback = "The Court encountered an irregularity.") {
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") return body.detail;
    if (err.status === 422) return "The Court finds your submission improperly formed.";
  }
  return fallback;
}

export const useMembers = () =>
  useQuery({ queryKey: ["members"], queryFn: () => apiGet<Member[]>("/members"), retry: false });

export const useRanks = () =>
  useQuery({ queryKey: ["ranks"], queryFn: () => apiGet<RankDef[]>("/ranks"), retry: false });

export const useCourtState = () =>
  useQuery({ queryKey: ["court-state"], queryFn: () => apiGet<CourtState>("/court/state"), retry: false });
