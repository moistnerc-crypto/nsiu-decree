import { useState } from "react";
import CourtLedger from "@/components/CourtLedger";
import DossierDialog from "@/components/DossierDialog";
import Hero from "@/components/Hero";
import Hierarchy from "@/components/Hierarchy";
import JoinCourt from "@/components/JoinCourt";
import Philosophy from "@/components/Philosophy";
import SiteFooter from "@/components/SiteFooter";
import SiteNav from "@/components/SiteNav";
import type { Member } from "@/lib/court";

export default function Home() {
  const [selected, setSelected] = useState<Member | null>(null);
  return (
    <div className="min-h-svh bg-obsidian text-ivory">
      <SiteNav />
      <main>
        <Hero />
        <Philosophy />
        <Hierarchy onSelect={setSelected} />
        <CourtLedger onSelect={setSelected} />
        <JoinCourt />
      </main>
      <SiteFooter />
      <DossierDialog member={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
