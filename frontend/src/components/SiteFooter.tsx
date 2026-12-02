import { Link } from "react-router-dom";
import Crest from "@/components/Crest";
import { NAV_LINKS } from "@/components/SiteNav";

export default function SiteFooter() {
  return (
    <footer className="border-t border-gold/20 py-20" data-testid="site-footer">
      <div className="mx-auto grid max-w-7xl gap-14 px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-10">
        <div className="flex items-start gap-5">
          <Crest detailed={false} className="h-16 w-16 shrink-0" />
          <div>
            <p className="font-heading text-2xl text-ivory">New Society of Illuminati United</p>
            <p className="mt-2 font-heading text-lg italic text-platinum">In Absurditate Veritas</p>
          </div>
        </div>
        <ul className="space-y-3">
          {NAV_LINKS.map((l) => (
            <li key={l.id}>
              <a href={l.href} className="mono-code text-[10px] text-platinum transition-colors duration-300 hover:text-gold-bright" data-testid={`footer-link-${l.id}`}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="space-y-3 text-sm text-platinum">
          <p className="mono-code text-[10px] text-gold">NSIU.org</p>
          <p>Chartered in perpetuity. All rights reserved, all rites observed.</p>
          <p className="text-xs text-platinum/60">
            A satirical institution. Any resemblance to an actual secret society is regrettable and entirely coincidental.
          </p>
        </div>
      </div>
      <div className="mx-auto mt-16 flex max-w-7xl items-center justify-between border-t border-gold/10 px-6 pt-6 lg:px-10">
        <span className="mono-code text-[9px] text-platinum/60">© MMXXVI · NSIU</span>
        <Link
          to="/admin"
          className="mono-code text-[9px] text-platinum/30 transition-colors duration-500 hover:text-gold"
          data-testid="footer-admin-link"
        >
          Chancery
        </Link>
      </div>
    </footer>
  );
}
