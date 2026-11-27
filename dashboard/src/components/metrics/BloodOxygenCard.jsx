import { ArrowUpRight } from 'lucide-react';

export default function BloodOxygenCard({
  humidity = 65.0,
  onClick
}) {
  const safeHum = Math.min(100, Math.max(0, Number(humidity) || 0));
  const statusLabel = safeHum >= 75 ? 'Bahaya' : safeHum >= 70 ? 'Waspada' : 'Normal';
  const dotX = 24 + (safeHum / 100) * 232;

  // 6 multi-phase sinusoidal paths anchored at x=24 and x=256 (matching Reference 1 & 5)
  const wavePaths = [
    'M 24 55 C 62 10, 92 92, 134 55 C 176 18, 212 96, 256 55',
    'M 24 55 C 68 20, 100 84, 140 55 C 180 26, 214 82, 256 55',
    'M 24 55 C 58 28, 96 78, 138 55 C 180 32, 218 74, 256 55',
    'M 24 55 C 66 86, 104 22, 142 55 C 180 88, 216 20, 256 55',
    'M 24 55 C 56 76, 98 30, 144 55 C 190 80, 220 34, 256 55',
    'M 24 55 C 72 95, 114 14, 154 55 C 194 94, 224 26, 256 55'
  ];

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick?.(); }}
      className="metric-art-card grad-blood-oxygen p-5 flex flex-col justify-between text-white cursor-pointer min-h-[175px]"
    >
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2 z-10">
        <span className="text-xs font-medium text-white/90 tracking-wide">Kelembapan (RH)</span>
        <ArrowUpRight className="w-4 h-4 text-white/80" />
      </div>

      {/* Stat & Status */}
      <div className="flex items-baseline justify-between gap-2 mt-2 z-10">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl sm:text-4xl font-light tracking-tight font-mono tabular-nums">
            {safeHum.toFixed(0)}
          </span>
          <span className="text-sm font-light text-white/80">%</span>
        </div>
        <span className="text-xs sm:text-sm font-normal text-white/95">{statusLabel}</span>
      </div>

      {/* Intersecting Sine Waves SVG (Reference 1 & 5) */}
      <div className="relative mt-2 z-10">
        <svg viewBox="0 0 280 105" className="w-full h-24 overflow-visible">
          {/* Baseline */}
          <line x1="8" y1="55" x2="272" y2="55" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8" />
          {/* Waves */}
          {wavePaths.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke="rgba(255,255,255,0.72)"
              strokeWidth={idx === 0 || idx === 3 ? '1.15' : '0.8'}
              className="svg-draw-line"
              style={{ animationDelay: `${idx * 70}ms` }}
            />
          ))}
          {/* Anchor dot left */}
          <circle cx="24" cy="55" r="3" fill="#FFFFFF" />
          {/* Live humidity lime indicator dot */}
          <circle cx={dotX} cy="55" r="4" fill="#D4F322" />
          <circle cx={dotX} cy="55" r="8" fill="#D4F322" fillOpacity="0.28" />
        </svg>
        <div className="flex items-center justify-between text-[10px] font-mono text-white/75 -mt-1 px-1">
          <span>0</span>
          <span>100</span>
        </div>
      </div>
    </div>
  );
}
