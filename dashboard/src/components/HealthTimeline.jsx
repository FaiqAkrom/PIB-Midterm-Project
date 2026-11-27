import { useState, useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';

export default function HealthTimeline({
  telemetryHistory = [],
  onOpenTrends
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Sample up to 6 chronological points from real telemetryHistory
  const timelinePoints = useMemo(() => {
    if (!telemetryHistory || telemetryHistory.length === 0) {
      return [];
    }
    const ordered = [...telemetryHistory].reverse();
    const maxSlots = 6;
    if (ordered.length <= maxSlots) return ordered;

    const step = (ordered.length - 1) / (maxSlots - 1);
    return Array.from({ length: maxSlots }, (_, idx) => ordered[Math.round(idx * step)]);
  }, [telemetryHistory]);

  const activePoint = timelinePoints[selectedIndex] || timelinePoints[timelinePoints.length - 1];

  const formatTime = (ts) => {
    if (!ts) return '--:--';
    return new Date(ts).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="pt-3 border-t border-black/[0.06]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-semibold text-[#1A211D]">Data Hari Ini</span>
          {activePoint && (
            <span className="text-[11px] font-mono text-[#7B847E] bg-white/80 px-2 py-0.5 rounded-full border border-black/[0.05]">
              {Number(activePoint.temp).toFixed(1)}°C • {Number(activePoint.humidity).toFixed(0)}% • {Math.round(Number(activePoint.gas) || 0)}ppm
            </span>
          )}
        </div>

        {/* Horizontal Timeline Track */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {timelinePoints.length === 0 ? (
            <span className="text-[11px] text-[#7B847E]">Menunggu riwayat telemetri...</span>
          ) : (
            <div className="relative flex items-center justify-between flex-1 bg-[#EAE9E3]/75 rounded-lg p-1 overflow-x-auto">
              {timelinePoints.map((pt, idx) => {
                const isSelected = idx === Math.min(selectedIndex, timelinePoints.length - 1);
                return (
                  <button
                    key={pt.id || idx}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`relative px-2.5 py-1.5 rounded-md text-[11px] font-mono transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#8BA18C] to-[#748D79] text-white font-semibold shadow-sm'
                        : 'text-[#6E7771] hover:text-[#1A211D]'
                    }`}
                  >
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#D4F322]" />}
                    <span>{formatTime(pt.created_at)}</span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenTrends}
            className="w-7 h-7 rounded-lg hover:bg-white text-[#4A554E] hover:text-[#1A211D] flex items-center justify-center transition cursor-pointer shrink-0 border border-transparent hover:border-black/[0.06]"
            title="Buka Grafik Tren Lengkap"
            aria-label="Buka Grafik Tren Lengkap"
          >
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
