import { useState } from "react";
import ClearanceMatrix from "@/components/ClearanceMatrix";
import CourtLedger from "@/components/CourtLedger";
import DossierDialog from "@/components/DossierDialog";
import Gazette from "@/components/Gazette";
import Hero from "@/components/Hero";
import Hierarchy from "@/components/Hierarchy";
import JoinCourt from "@/components/JoinCourt";
import Philosophy from "@/components/Philosophy";
import SiteFooter from "@/components/SiteFooter";
import SiteNav from "@/components/SiteNav";
import type { Member } from "@/lib/court";

export default function Home() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const select = (m: Member) => setSelectedId(m.id);
  return (
    <div className="min-h-svh bg-obsidian text-ivory">
      <SiteNav onOpenMine={setSelectedId} />
      <main>
        <Hero />
        <Philosophy />
        <Hierarchy onSelect={select} />
        <ClearanceMatrix />
        <CourtLedger onSelect={select} />
        <Gazette />
        <JoinCourt />
      </main>
      <SiteFooter />
      <DossierDialog memberId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
