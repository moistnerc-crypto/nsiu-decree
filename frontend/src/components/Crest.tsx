import { useId } from "react";
import { cn } from "@/lib/utils";

const TICKS = Array.from({ length: 72 }, (_, i) => i);
const LEAVES = Array.from({ length: 9 }, (_, i) => i);
const RAYS = Array.from({ length: 24 }, (_, i) => i);

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

interface CrestProps {
  className?: string;
  detailed?: boolean;
  spin?: boolean;
}

/** The NSIU crest: ringed seal, laurel, crown, and the all-seeing eye within the pyramid. */
export default function Crest({ className, detailed = true, spin = false }: CrestProps) {
  const uid = useId().replace(/:/g, "");
  const ring = `ring-${uid}`;
  const grad = `grad-${uid}`;
  return (
    <svg viewBox="0 0 200 200" className={cn("text-gold", className)} role="img" aria-label="NSIU royal crest">
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A7823F" />
          <stop offset="45%" stopColor="#F3DDA6" />
          <stop offset="100%" stopColor="#B38D48" />
        </linearGradient>
        <path id={ring} d="M100,100 m-77,0 a77,77 0 1,1 154,0 a77,77 0 1,1 -154,0" />
      </defs>
      <g fill="none" stroke={`url(#${grad})`} strokeWidth="0.8">
        <circle cx="100" cy="100" r="97" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="92" strokeWidth="0.4" />
        <g className={cn(spin && "origin-center animate-slow-spin")} style={{ transformBox: "fill-box" }}>
          {TICKS.map((i) => {
            const a = polar(100, 100, 88, i * 5);
            const b = polar(100, 100, i % 6 === 0 ? 84 : 86, i * 5);
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth={i % 6 === 0 ? 0.8 : 0.4} />;
          })}
        </g>
        {detailed && (
          <text fill={`url(#${grad})`} stroke="none" fontSize="7.2" letterSpacing="3.1" fontFamily="JetBrains Mono Variable, monospace">
            <textPath href={`#${ring}`}>NOVA SOCIETAS ILLUMINATORUM UNITA · IN ABSURDITATE VERITAS ·</textPath>
          </text>
        )}
        <circle cx="100" cy="100" r="68" strokeWidth="0.6" />

        {/* sunburst behind the pyramid */}
        <g strokeWidth="0.35" opacity="0.7">
          {RAYS.map((i) => {
            const a = polar(100, 96, 34, i * 15);
            const b = polar(100, 96, i % 2 ? 44 : 50, i * 15);
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
          })}
        </g>

        {/* laurel */}
        {[-1, 1].map((side) => (
          <g key={side}>
            <path
              d={side < 0 ? "M86,150 C58,142 44,118 46,88" : "M114,150 C142,142 156,118 154,88"}
              strokeWidth="0.7"
            />
            {LEAVES.map((i) => {
              const deg = side < 0 ? 100 + i * 9.5 : 80 - i * 9.5;
              const p = polar(100, 100, 56, deg);
              const rot = side < 0 ? deg + 60 : deg - 60;
              return (
                <ellipse
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  rx="5.2"
                  ry="2"
                  transform={`rotate(${rot} ${p.x} ${p.y})`}
                  fill={`url(#${grad})`}
                  fillOpacity="0.18"
                  strokeWidth="0.5"
                />
              );
            })}
          </g>
        ))}

        {/* crown */}
        <path d="M86,48 L88,38 L93,44 L100,34 L107,44 L112,38 L114,48 Z" strokeWidth="0.8" fill={`url(#${grad})`} fillOpacity="0.15" />
        <line x1="86" y1="50.5" x2="114" y2="50.5" strokeWidth="0.6" />
        <circle cx="100" cy="32.5" r="1.4" fill={`url(#${grad})`} stroke="none" />

        {/* pyramid */}
        <path d="M100,56 L62,124 L138,124 Z" strokeWidth="1.1" />
        <path d="M100,62 L67,121 L133,121 Z" strokeWidth="0.35" opacity="0.7" />
        <g strokeWidth="0.35" opacity="0.6">
          <line x1="78" y1="110" x2="122" y2="110" />
          <line x1="72" y1="116" x2="128" y2="116" />
          <line x1="90" y1="110" x2="90" y2="116" />
          <line x1="110" y1="110" x2="110" y2="116" />
          <line x1="80" y1="116" x2="80" y2="121" />
          <line x1="100" y1="116" x2="100" y2="121" />
          <line x1="120" y1="116" x2="120" y2="121" />
        </g>

        {/* eye */}
        <path d="M84,94 C92,84 108,84 116,94 C108,104 92,104 84,94 Z" strokeWidth="0.9" />
        <circle cx="100" cy="94" r="5.4" strokeWidth="0.7" />
        <circle cx="100" cy="94" r="2.4" fill={`url(#${grad})`} stroke="none" className="animate-glint" />

        {/* base star + banner */}
        <path d="M100,134 L102,140 L108,140 L103,144 L105,150 L100,146 L95,150 L97,144 L92,140 L98,140 Z" strokeWidth="0.6" fill={`url(#${grad})`} fillOpacity="0.25" />
        {detailed && (
          <text x="100" y="161" textAnchor="middle" fill={`url(#${grad})`} stroke="none" fontSize="8" letterSpacing="2.4" fontFamily="Cormorant Garamond, serif" fontStyle="italic">
            MMXXVI
          </text>
        )}
      </g>
    </svg>
  );
}
