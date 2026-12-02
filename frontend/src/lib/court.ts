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
  motto: string;
  claimed: boolean;
  decree_no: string;
  protected: boolean;
  joined_at: string;
}

export interface RegisterIn {
  name: string;
  pledge: string;
}

export interface Directive {
  id: string;
  member_id: string;
  member_name: string;
  dispatch_id: string | null;
  dispatch_headline: string;
  note: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface MeOut {
  member: Member | null;
  next_pledge_at: string | null;
  next_pardon_at: string | null;
  directives: Directive[];
  voted_polls: string[];
}

export interface Dispatch {
  id: string;
  number: string;
  date: string;
  headline: string;
  summary: string;
  created_at: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  open: boolean;
  total_votes: number;
  created_at: string;
}

export interface CouncilMember extends Member {
  claim_code: string | null;
  email: string | null;
}

// Mirrors backend/lib/clearance.py
export const MOTTO_MIN = 25;
export const VOTE_MIN = 50;
export const PARDON_MIN = 75;
export const GAZETTE_MIN = 90;
export const SCRUTINY_BELOW = 40;

export interface ClearanceTier {
  min: number;
  max: number;
  name: string;
  code: string;
  abilities: string[];
  blurb: string;
}

export const CLEARANCE_TIERS: ClearanceTier[] = [
  { min: 0, max: 24, name: "Uninitiated", code: "CLR-0", abilities: ["Daily Pledge of Fealty", "Submit Directive proofs"], blurb: "Present. Observed. Not yet trusted with a pen." },
  { min: 25, max: 49, name: "Sworn", code: "CLR-I", abilities: ["Set a personal motto"], blurb: "Permitted to have opinions, provided they fit on one line." },
  { min: 50, max: 74, name: "Trusted", code: "CLR-II", abilities: ["Vote in Council polls"], blurb: "Your voice now counts, approximately." },
  { min: 75, max: 89, name: "Confidant", code: "CLR-III", abilities: ["Issue a Royal Pardon (one per day)"], blurb: "Entrusted with mercy, which is to be rationed." },
  { min: 90, max: 100, name: "Inner Circle", code: "CLR-IV", abilities: ["Co-author Gazette dispatches"], blurb: "Privy to the secret that there is no secret." },
];

export const tierFor = (score: number) =>
  [...CLEARANCE_TIERS].reverse().find((t) => score >= t.min) ?? CLEARANCE_TIERS[0];

export const unlockedAbilities = (score: number) =>
  CLEARANCE_TIERS.filter((t) => score >= t.min).flatMap((t) => t.abilities);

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

export const useGazette = () =>
  useQuery({ queryKey: ["gazette"], queryFn: () => apiGet<Dispatch[]>("/gazette"), retry: false });

export const usePolls = () =>
  useQuery({ queryKey: ["polls"], queryFn: () => apiGet<Poll[]>("/polls"), retry: false });

export const useCourtState = () =>
  useQuery({ queryKey: ["court-state"], queryFn: () => apiGet<CourtState>("/court/state"), retry: false });
