import { ChevronDown } from 'lucide-react';

export default function HeartAgeCard({
  riskScore = 10,
  riskLevelLabel = 'Aman & Optimal',
  timeRange = '1h',
  onToggleRange,
  onClick
}) {
  const safeScore = Math.min(100, Math.max(0, Number(riskScore) || 0));
  const dotPercent = Math.min(92, Math.max(8, safeScore));

  // Generate 10 concentric overlapping circles per lobe (top & bottom figure-8 orbital mandala)
  const rings = Array.from({ length: 9 }, (_, i) => 16 + i * 5.2);

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick?.(); }}
      className="metric-art-card grad-heart-age p-5 sm:p-6 flex flex-col justify-between text-white cursor-pointer min-h-[340px] sm:h-full"
    >
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2 z-10">
        <span className="text-xs font-medium text-white/90 tracking-wide">Skor Risiko</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleRange?.();
          }}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-white/85 hover:text-white bg-white/10 hover:bg-white/20 px-2.5 py-0.5 rounded-full transition cursor-pointer"
        >
          <span>Rentang: {timeRange === '24h' ? '24 Jam' : '1 Jam'}</span>
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {/* Main Value Row */}
      <div className="flex items-baseline justify-between gap-2 mt-3 z-10">
        <div>
          <div className="text-4xl sm:text-[2.75rem] font-light tracking-tight leading-none font-mono tabular-nums">
            {Math.round(safeScore)}
          </div>
          <span className="text-[11px] text-white/75 mt-1 block">indeks / 100</span>
        </div>
        <div className="text-right">
          <span className="text-sm sm:text-base font-normal text-white/95">
            {riskLevelLabel}
          </span>
        </div>
      </div>

      {/* Orbital Circular Visualization (Reference 3 style) */}
      <div className="relative flex-1 flex items-center justify-center my-3 min-h-[175px]">
        <svg viewBox="0 0 220 230" className="w-44 sm:w-48 h-44 sm:h-48 overflow-visible">
          <g stroke="rgba(255, 255, 255, 0.34)" fill="none" strokeWidth="0.75">
            {rings.map((r, idx) => (
              <circle
                key={`top-${idx}`}
                cx="110"
                cy={115 - r * 0.62}
                r={r}
                className="svg-draw-line"
                style={{ animationDelay: `${idx * 45}ms` }}
              />
            ))}
            {rings.map((r, idx) => (
              <circle
                key={`bot-${idx}`}
                cx="110"
                cy={115 + r * 0.62}
                r={r}
                className="svg-draw-line"
                style={{ animationDelay: `${idx * 45}ms` }}
              />
            ))}
          </g>
          {/* Glowing center lime dot */}
          <circle cx="110" cy="115" r="4.5" fill="#D4F322" />
          <circle cx="110" cy="115" r="9" fill="#D4F322" fillOpacity="0.24" />
        </svg>
      </div>

      {/* Bottom Category Scale */}
      <div className="z-10 pt-2">
        <div className="relative h-2 mb-1.5">
          <span
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-white shadow-sm transition-all duration-500"
            style={{ left: `${dotPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-medium">
          <span className={safeScore <= 30 ? 'text-white' : 'text-white/55'}>Aman</span>
          <span className={safeScore > 30 && safeScore <= 60 ? 'text-white' : 'text-white/55'}>Waspada</span>
          <span className={safeScore > 60 ? 'text-white' : 'text-white/55'}>Bahaya</span>
        </div>
      </div>
    </div>
  );
}
