import { ArrowUpRight } from 'lucide-react';

export default function BloodworkCard({
  dicegahRp = 120000,
  kerugianRp = 33750,
  onClick
}) {
  const formatCompactRp = (val) => {
    const n = Math.round(Number(val) || 0);
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}jt`;
    if (n >= 1000) return `${Math.round(n / 1000)}rb`;
    return `${n}`;
  };

  // Stacked vertical perspective ellipses (Reference 2 Right)
  const funnelRings = [
    { cy: 16, rx: 46, ry: 10 },
    { cy: 26, rx: 40, ry: 8.5 },
    { cy: 36, rx: 34, ry: 7.2 },
    { cy: 46, rx: 28, ry: 6 },
    { cy: 56, rx: 22, ry: 5 },
    { cy: 66, rx: 16, ry: 3.8 },
    { cy: 76, rx: 10, ry: 2.6 }
  ];

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick?.(); }}
      className="metric-art-card grad-bloodwork p-4 sm:p-5 flex flex-col justify-between text-white cursor-pointer min-h-[168px]"
    >
      <div className="flex items-start justify-between gap-2 z-10">
        <div>
          <div className="text-2xl sm:text-[1.75rem] font-normal tracking-tight leading-none font-mono tabular-nums">
            Rp{formatCompactRp(dicegahRp)}
          </div>
          <div className="text-[11px] font-medium text-white/85 mt-1">
            Dicegah • Rugi Rp{formatCompactRp(kerugianRp)}
          </div>
        </div>
        <ArrowUpRight className="w-4 h-4 text-white/80 shrink-0" />
      </div>

      {/* Elliptical Funnel Spiral SVG (Reference 2 Right) */}
      <div className="relative flex items-center justify-center mt-2 z-10">
        <svg viewBox="0 0 120 92" className="w-28 h-20 overflow-visible">
          <line x1="60" y1="8" x2="60" y2="85" stroke="rgba(255,255,255,0.42)" strokeWidth="0.75" />
          <g fill="none" stroke="rgba(255,255,255,0.62)" strokeWidth="0.8">
            {funnelRings.map((ring, idx) => (
              <ellipse
                key={idx}
                cx="60"
                cy={ring.cy}
                rx={ring.rx}
                ry={ring.ry}
                className="svg-draw-line"
                style={{ animationDelay: `${idx * 55}ms` }}
              />
            ))}
          </g>
          <circle cx="60" cy="85" r="3.5" fill="#D4F322" />
          <circle cx="60" cy="85" r="7.5" fill="#D4F322" fillOpacity="0.25" />
        </svg>
      </div>
    </div>
  );
}
