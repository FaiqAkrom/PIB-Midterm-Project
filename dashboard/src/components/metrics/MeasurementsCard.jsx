import { ArrowUpRight } from 'lucide-react';

export default function MeasurementsCard({
  gas = 180,
  onClick
}) {
  const safeGas = Math.round(Number(gas) || 0);

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick?.(); }}
      className="metric-art-card grad-measurements p-4 sm:p-5 flex flex-col justify-between text-white cursor-pointer min-h-[168px]"
    >
      <div className="flex items-start justify-between gap-2 z-10">
        <div>
          <div className="text-2xl sm:text-[1.75rem] font-normal tracking-tight leading-none font-mono tabular-nums">
            {safeGas}
            <span className="text-xs font-light text-white/80 ml-1">ppm</span>
          </div>
          <div className="text-[11px] font-medium text-white/85 mt-1">Gas Pembusukan</div>
        </div>
        <ArrowUpRight className="w-4 h-4 text-white/80 shrink-0" />
      </div>

      {/* Orbital Ellipses SVG (Reference 2 Left) */}
      <div className="relative flex items-center justify-center mt-2 z-10">
        <svg viewBox="0 0 140 95" className="w-28 h-20 overflow-visible">
          <g fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.85">
            <ellipse cx="70" cy="48" rx="44" ry="26" transform="rotate(0 70 48)" className="svg-draw-line" />
            <ellipse cx="70" cy="48" rx="42" ry="24" transform="rotate(32 70 48)" className="svg-draw-line" />
            <ellipse cx="70" cy="48" rx="42" ry="24" transform="rotate(-32 70 48)" className="svg-draw-line" />
            <ellipse cx="70" cy="48" rx="34" ry="38" transform="rotate(8 70 48)" className="svg-draw-line" />
          </g>
          <circle cx="70" cy="48" r="4" fill="#D4F322" />
          <circle cx="70" cy="48" r="8" fill="#D4F322" fillOpacity="0.25" />
        </svg>
      </div>
    </div>
  );
}
