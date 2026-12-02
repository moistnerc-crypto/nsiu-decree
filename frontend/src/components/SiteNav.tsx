import { useState } from "react";
import { Link } from "react-router-dom";
import { Show, UserButton } from "@clerk/react";
import { Menu } from "lucide-react";
import Crest from "@/components/Crest";
import { useMe } from "@/lib/me";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export const NAV_LINKS = [
  { href: "#philosophy", label: "The Philosophy", id: "philosophy" },
  { href: "#hierarchy", label: "The Royal Hierarchy", id: "hierarchy" },
  { href: "#ledger", label: "Court Ledger", id: "ledger" },
  { href: "#gazette", label: "The Gazette", id: "gazette" },
  { href: "#join", label: "Join the Court", id: "join" },
];

function MemberArea({ onOpenMine }: { onOpenMine: (id: string) => void }) {
  const { me } = useMe();
  return (
    <>
      <Show when="signed-out">
        <Link
          to="/sign-in"
          data-testid="nav-member-sign-in-button"
          className="border border-gold/70 px-4 py-2.5 mono-code text-[10px] text-gold-bright transition-[background-color,color] duration-300 hover:bg-gold hover:text-obsidian"
        >
          Member Sign In
        </Link>
      </Show>
      <Show when="signed-in">
        <div className="flex items-center gap-4">
          {me?.member ? (
            <button
              type="button"
              onClick={() => me.member && onOpenMine(me.member.id)}
              data-testid="nav-my-dossier-button"
              className="border border-gold/70 px-4 py-2.5 mono-code text-[10px] text-gold-bright transition-[background-color,color] duration-300 hover:bg-gold hover:text-obsidian"
            >
              My Dossier · {Math.round(me.member.loyalty_score)}%
            </button>
          ) : (
            <a href="#join" data-testid="nav-complete-induction-link" className="mono-code text-[10px] text-gold-bright hover:underline">
              Complete Induction
            </a>
          )}
          <UserButton />
        </div>
      </Show>
    </>
  );
}

export default function SiteNav({ onOpenMine }: { onOpenMine: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-gold/15 bg-obsidian/70 backdrop-blur-xl">
      <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-10">
        <a href="#top" className="group flex items-center gap-3" data-testid="nav-crest-link">
          <Crest detailed={false} className="h-11 w-11 transition-transform duration-700 group-hover:rotate-[30deg]" />
          <span className="flex flex-col leading-none">
            <span className="font-heading text-xl tracking-wide text-ivory">NSIU</span>
            <span className="mono-code mt-1 text-[9px] text-platinum">Societas Illuminatorum Unita</span>
          </span>
        </a>
        <ul className="hidden items-center gap-7 xl:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.id}>
              <a
                href={l.href}
                data-testid={`nav-link-${l.id}`}
                className="group relative mono-code text-[10px] text-platinum transition-colors duration-300 hover:text-gold-bright"
              >
                {l.label}
                <span className="absolute -bottom-2 left-0 h-px w-0 bg-gold transition-[width] duration-500 group-hover:w-full" />
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-4">
        <MemberArea onOpenMine={onOpenMine} />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            className="xl:hidden text-gold"
            data-testid="nav-mobile-menu-button"
            aria-label="Open navigation"
          >
            <Menu className="h-6 w-6" />
          </SheetTrigger>
          <SheetContent side="right" className="border-l border-gold/25 bg-obsidian">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="mt-16 flex flex-col gap-8 px-6">
              {NAV_LINKS.map((l) => (
                <a
                  key={l.id}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  data-testid={`nav-mobile-link-${l.id}`}
                  className="font-heading text-3xl text-ivory hover:text-gold-bright"
                >
                  {l.label}
                </a>
              ))}
            </div>
          </SheetContent>
        </Sheet>
        </div>
      </nav>
    </header>
  );
}
