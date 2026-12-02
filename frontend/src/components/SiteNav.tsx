import { useState } from "react";
import { Menu } from "lucide-react";
import Crest from "@/components/Crest";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export const NAV_LINKS = [
  { href: "#philosophy", label: "The Philosophy", id: "philosophy" },
  { href: "#hierarchy", label: "The Royal Hierarchy", id: "hierarchy" },
  { href: "#ledger", label: "Court Ledger", id: "ledger" },
  { href: "#join", label: "Join the Court", id: "join" },
];

export default function SiteNav() {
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
        <ul className="hidden items-center gap-10 md:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.id}>
              <a
                href={l.href}
                data-testid={`nav-link-${l.id}`}
                className="group relative mono-code text-[11px] text-platinum transition-colors duration-300 hover:text-gold-bright"
              >
                {l.label}
                <span className="absolute -bottom-2 left-0 h-px w-0 bg-gold transition-[width] duration-500 group-hover:w-full" />
              </a>
            </li>
          ))}
        </ul>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            className="md:hidden text-gold"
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
      </nav>
    </header>
  );
}
