import { ArrowUpRight } from 'lucide-react';

export default function InflammationCard({
  susutPersen = 0.05,
  susutKg = 2.5,
  onClick
}) {
  const safePercent = Math.max(0, Number(susutPersen) || 0);
  // Active tier index 0..3: Optimal | Rendah | Sedang | Tinggi
  const activeTier =
    safePercent >= 1.5 ? 3 : safePercent >= 0.5 ? 2 : safePercent >= 0.15 ? 1 : 0;

  const dotPositions = [32, 118, 198, 256];
  const activeX = dotPositions[activeTier];

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick?.(); }}
      className="metric-art-card grad-inflammation p-5 flex flex-col justify-between text-white cursor-pointer min-h-[195px]"
    >
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2 z-10">
        <span className="text-xs font-medium text-white/90 tracking-wide">
          Estimasi Susut (kg)
        </span>
        <ArrowUpRight className="w-4 h-4 text-white/80" />
      </div>

      {/* Main Number */}
      <div className="flex items-baseline justify-between gap-2 mt-2 z-10">
        <span className="text-3xl sm:text-4xl font-light tracking-tight font-mono tabular-nums">
          {safePercent.toFixed(2)}%
        </span>
        <span className="text-xs font-mono text-white/85">
          {Number(susutKg || 0).toFixed(2)} kg
        </span>
      </div>

      {/* Layered Curved Arcs SVG (Reference 4) */}
      <div className="relative mt-2 z-10">
        <svg viewBox="0 0 280 95" className="w-full h-24 overflow-visible">
          {/* 3 Concentric Arcs originating at left point (32, 78) */}
          <path
            d="M 32 78 A 48 48 0 0 1 118 78"
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="0.95"
            className="svg-draw-line"
          />
          <path
            d="M 32 78 A 88 74 0 0 1 198 78"
            fill="none"
            stroke="rgba(255,255,255,0.58)"
            strokeWidth="0.95"
            className="svg-draw-line"
            style={{ animationDelay: '120ms' }}
          />
          <path
            d="M 32 78 A 116 90 0 0 1 256 78"
            fill="none"
            stroke="rgba(255,255,255,0.48)"
            strokeWidth="0.95"
            className="svg-draw-line"
            style={{ animationDelay: '240ms' }}
          />

          {/* Baseline subtle dots */}
          {[56, 78, 98, 144, 170, 224].map((x, idx) => (
            <circle key={idx} cx={x} cy="78" r="1.2" fill="rgba(255,255,255,0.55)" />
          ))}

          {/* Tier milestone dots */}
          {dotPositions.map((x, idx) => (
            <circle
              key={x}
              cx={x}
              cy="78"
              r={idx === activeTier ? 4 : 2.8}
              fill={idx === activeTier ? '#D4F322' : 'rgba(255,255,255,0.9)'}
            />
          ))}

          {/* Active halo */}
          <circle cx={activeX} cy="78" r="8.5" fill="#D4F322" fillOpacity="0.25" />
        </svg>

        {/* Tier Labels */}
        <div className="flex items-center justify-between text-[11px] font-normal mt-0.5">
          <span className={activeTier === 0 ? 'text-white font-medium' : 'text-white/60'}>Optimal</span>
          <span className={activeTier === 1 ? 'text-white font-medium' : 'text-white/60'}>Rendah</span>
          <span className={activeTier === 2 ? 'text-white font-medium' : 'text-white/60'}>Sedang</span>
          <span className={activeTier === 3 ? 'text-white font-medium' : 'text-white/60'}>Tinggi</span>
        </div>
      </div>
    </div>
  );
}
