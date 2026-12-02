import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import Reveal, { SectionLabel } from "@/components/Reveal";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IT_RANK, formatDate, rankIndex, rankInfo, useMembers, useRanks, type Member } from "@/lib/court";
import { cn } from "@/lib/utils";

export default function CourtLedger({ onSelect }: { onSelect: (m: Member) => void }) {
  const { data, isError, isPending } = useMembers();
  const { data: rankData } = useRanks();
  const ranks = useMemo(() => rankData ?? [], [rankData]);
  const filters = useMemo(
    () => [
      { key: "all", label: "All" },
      ...ranks.map((r) => ({ key: r.key, label: r.label })),
      { key: IT_RANK, label: "Systems" },
    ],
    [ranks],
  );
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");

  const rows = useMemo(() => {
    const list = !isError && data ? data : [];
    const needle = q.trim().toLowerCase();
    return list
      .filter((m) => filter === "all" || m.rank === filter)
      .filter((m) => !needle || m.name.toLowerCase().includes(needle) || m.decree_no.toLowerCase().includes(needle))
      .sort((a, b) => rankIndex(ranks, a.rank) - rankIndex(ranks, b.rank));
  }, [data, isError, filter, q, ranks]);

  return (
    <section id="ledger" className="relative scroll-mt-20 border-t border-gold/15 py-32 lg:py-44" data-testid="ledger-section">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <Reveal>
          <SectionLabel numeral="III">Court Ledger</SectionLabel>
          <h2 className="mt-8 font-heading text-5xl font-light leading-[1.02] tracking-tight text-ivory lg:text-7xl">
            The Public <span className="italic gold-text">Register</span>
          </h2>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-16 flex flex-col gap-6 border-y border-gold/20 py-5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1" role="tablist">
              {filters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  data-testid={`ledger-filter-${f.key}`}
                  className={cn(
                    "mono-code border px-4 py-2 text-[10px] transition-[border-color,color,background-color] duration-300",
                    filter === f.key
                      ? "border-gold bg-gold/10 text-gold-bright"
                      : "border-transparent text-platinum hover:text-ivory",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative md:w-80">
              <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name or decree"
                data-testid="ledger-search-input"
                className="rounded-none border-0 border-b border-gold/30 bg-transparent pl-7 text-ivory placeholder:text-platinum/60 focus-visible:border-gold focus-visible:ring-0"
              />
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.15}>
          <Table className="mt-2" data-testid="ledger-table">
            <TableHeader>
              <TableRow className="border-gold/15 hover:bg-transparent">
                {["Decree", "Name", "Rank", "Loyalty", "Inducted"].map((h) => (
                  <TableHead key={h} className="mono-code h-14 text-[9px] text-platinum">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((m) => (
                <TableRow
                  key={m.id}
                  onClick={() => onSelect(m)}
                  data-testid={`ledger-row-${m.id}`}
                  className="cursor-pointer border-gold/10 transition-colors duration-300 hover:bg-gold/[0.05]"
                >
                  <TableCell className="py-5 font-mono text-[11px] tracking-[0.15em] text-platinum">{m.decree_no}</TableCell>
                  <TableCell className="py-5 font-heading text-xl text-ivory">{m.name}</TableCell>
                  <TableCell className="py-5">
                    <span className={cn("mono-code text-[10px]", m.rank === IT_RANK ? "text-[#00E5FF]" : "text-gold")}>
                      {rankInfo(ranks, m.rank).label}
                    </span>
                  </TableCell>
                  <TableCell className="py-5 text-sm text-platinum">{m.loyalty_status}</TableCell>
                  <TableCell className="py-5 text-sm text-platinum">{formatDate(m.joined_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {(rows.length === 0 || isError) && (
            <p className="py-14 text-center font-heading text-xl italic text-platinum" data-testid="ledger-empty">
              {isPending ? "Unrolling the ledger…" : isError ? "The ledger is presently under seal." : "No entries match this inquiry."}
            </p>
          )}
        </Reveal>
      </div>
    </section>
  );
}
