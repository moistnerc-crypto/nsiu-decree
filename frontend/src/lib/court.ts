import { useQuery } from "@tanstack/react-query";
import { ApiError, apiGet } from "@/lib/api";

// Hand-written mirrors of backend/models/court.py — keep in sync.
export type Rank = "emperor" | "king" | "prince" | "disciple" | "geeker" | "jester" | "it";

export interface Member {
  id: string;
  name: string;
  rank: Rank;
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

export const LADDER: Rank[] = ["emperor", "king", "prince", "disciple", "geeker", "jester"];

export const RANK_META: Record<Rank, { label: string; plural: string; code: string; numeral: string }> = {
  emperor: { label: "Emperor", plural: "The Emperor", code: "RNK-I · IMP", numeral: "I" },
  king: { label: "King", plural: "The Crown", code: "RNK-II · REX", numeral: "II" },
  prince: { label: "Prince", plural: "The Heirs", code: "RNK-III · PRN", numeral: "III" },
  disciple: { label: "Disciple", plural: "The Clergy", code: "RNK-IV · DSC", numeral: "IV" },
  geeker: { label: "Geeker", plural: "The Geekers", code: "RNK-V · GKR", numeral: "V" },
  jester: { label: "Jester", plural: "The Jesters", code: "RNK-VI · JST", numeral: "VI" },
  it: { label: "IT Guy", plural: "Systems", code: "SYS-∞ · ROOT", numeral: "∞" },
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

export const useCourtState = () =>
  useQuery({ queryKey: ["court-state"], queryFn: () => apiGet<CourtState>("/court/state"), retry: false });
