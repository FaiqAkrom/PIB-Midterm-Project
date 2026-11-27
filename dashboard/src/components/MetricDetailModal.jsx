import { X, ArrowUpRight } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { METRIC_DESCRIPTIONS, SYSTEM_DISCLAIMER } from '../data/siloDefaults';

export default function MetricDetailModal({
  metricKey,
  onClose,
  telemetryHistory = [],
  currentTemp,
  currentHum,
  currentGas,
  economics = {},
  evaluatedStatus,
  timeRange = '1h',
  onRangeChange,
  onNavigateView
}) {
  if (!metricKey) return null;

  const meta = METRIC_DESCRIPTIONS[metricKey] || METRIC_DESCRIPTIONS.risk;

  // Map current real value & status per metricKey
  let displayValue = '0';
  let statusText = evaluatedStatus?.label || 'Normal';
  let chartKey = 'humidity';
  let chartColor = '#234232';
  let gradientClass = 'grad-heart-age';

  if (metricKey === 'risk') {
    displayValue = `${Math.round(Number(economics?.risk_score ?? 10))}`;
    chartKey = 'humidity';
    chartColor = '#234232';
    gradientClass = 'grad-heart-age';
  } else if (metricKey === 'humidity') {
    displayValue = `${Number(currentHum).toFixed(1)}%`;
    statusText = currentHum >= 75 ? 'Bahaya' : currentHum >= 70 ? 'Waspada' : 'Normal';
    chartKey = 'humidity';
    chartColor = '#DBC148';
    gradientClass = 'grad-blood-oxygen';
  } else if (metricKey === 'shrinkage') {
    displayValue = `${Number(economics?.est_susut_persen ?? 0.05).toFixed(2)}%`;
    statusText = `${Number(economics?.est_susut_kg ?? 2.5).toFixed(2)} kg • Suhu ${Number(currentTemp).toFixed(1)}°C`;
    chartKey = 'temp';
    chartColor = '#DF9B78';
    gradientClass = 'grad-inflammation';
  } else if (metricKey === 'gas') {
    displayValue = `${Math.round(Number(currentGas) || 0)} ppm`;
    statusText = currentGas >= 700 ? 'Bahaya' : currentGas >= 400 ? 'Waspada' : 'Normal';
    chartKey = 'gas';
    chartColor = '#C6AF69';
    gradientClass = 'grad-measurements';
  } else if (metricKey === 'economics') {
    const dicegah = Math.round(Number(economics?.est_dicegah_rp ?? 120000));
    displayValue = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(dicegah);
    statusText = `Rugi: Rp${Math.round(Number(economics?.est_kerugian_rp ?? 33750)).toLocaleString('id-ID')}`;
    chartKey = 'gas';
    chartColor = '#779F74';
    gradientClass = 'grad-bloodwork';
  }

  const chartData = [...telemetryHistory]
    .reverse()
    .map((item) => ({
      time: item.created_at
        ? new Date(item.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        : '',
      temp: Number(item.temp),
      humidity: Number(item.humidity),
      gas: Number(item.gas)
    }));

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#1A211D]/25 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[#FAF9F5] border border-black/[0.08] shadow-2xl overflow-hidden animate-fade-up"
      >
        {/* Top Gradient Header Banner */}
        <div className={`${gradientClass} p-6 text-white flex items-start justify-between gap-4`}>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
              Detail Metrik Silo-Guard
            </span>
            <h3 className="text-xl sm:text-2xl font-medium tracking-tight mt-1">{meta.title}</h3>
            <div className="flex flex-wrap items-baseline gap-3 mt-3">
              <span className="text-3xl sm:text-4xl font-light font-mono tabular-nums">
                {displayValue}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-medium">
                {statusText}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="Tutup detail metrik"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-5">
          <p className="text-xs sm:text-sm text-[#4A554E] leading-relaxed">{meta.description}</p>

          {/* Period Filter & Chart */}
          <div className="bg-white rounded-xl p-4 border border-black/[0.06]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-[#1A211D]">
                Riwayat Perkembangan ({chartKey === 'temp' ? 'Suhu °C' : chartKey === 'gas' ? 'Gas ppm' : 'Kelembapan %'})
              </span>
              <div className="flex items-center gap-1 bg-[#F1F0EC] p-0.5 rounded-full text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => onRangeChange?.('1h')}
                  className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
                    timeRange === '1h' ? 'bg-white text-[#1A211D] shadow-sm' : 'text-[#7B847E]'
                  }`}
                >
                  1 Jam
                </button>
                <button
                  type="button"
                  onClick={() => onRangeChange?.('24h')}
                  className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
                    timeRange === '24h' ? 'bg-white text-[#1A211D] shadow-sm' : 'text-[#7B847E]'
                  }`}
                >
                  24 Jam
                </button>
              </div>
            </div>

            <div className="h-44 w-full">
              {chartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#7B847E]">
                  Belum ada riwayat telemetri tersedia.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="modalAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chartColor} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,33,29,0.06)" vertical={false} />
                    <XAxis dataKey="time" stroke="#7B847E" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#7B847E" fontSize={10} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: 'rgba(26,33,29,0.08)',
                        borderRadius: '10px',
                        fontSize: '11px'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey={chartKey}
                      stroke={chartColor}
                      strokeWidth={2}
                      fill="url(#modalAreaGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Disclaimer & Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-black/[0.06]">
            <p className="text-[11px] text-[#7B847E] max-w-md">{SYSTEM_DISCLAIMER}</p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const target = metricKey === 'economics' || metricKey === 'shrinkage' ? 'finance' : 'sensor';
                  onClose();
                  onNavigateView?.(target);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#234232] hover:bg-[#1a3326] text-white text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
              >
                <span>Buka Panel Lengkap</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
