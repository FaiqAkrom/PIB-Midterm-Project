import { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend
} from 'recharts';
import { Activity, Clock } from 'lucide-react';

export default function TrendsChart({ telemetryHistory = [], onRangeChange, currentRange = '1h' }) {
  const [activeMetric, setActiveMetric] = useState('all'); // 'all' | 'temp' | 'humidity' | 'gas'

  const formattedData = [...telemetryHistory]
    .reverse()
    .map((item) => {
      const date = item.created_at ? new Date(item.created_at) : new Date();
      const timeStr = date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      return {
        time: timeStr,
        temp: Number(item.temp),
        humidity: Number(item.humidity),
        gas: Number(item.gas),
        fan: item.fan_on ? 1 : 0
      };
    });

  const metricTabs = [
    { id: 'all', label: 'Semua', activeClass: 'bg-white text-slate-900 shadow-sm' },
    { id: 'temp', label: 'Suhu', activeClass: 'bg-white text-orange-600 shadow-sm' },
    { id: 'humidity', label: 'RH %', activeClass: 'bg-white text-[#1E5336] shadow-sm' },
    { id: 'gas', label: 'Gas', activeClass: 'bg-white text-rose-600 shadow-sm' }
  ];

  return (
    <div className="glass-card p-5 sm:p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-white/70">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#1E5336]/10 text-[#1E5336] border border-[#1E5336]/15 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
              Grafik Tren Mikroklimat &amp; Ambang Batas
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Data historis telemetri sensor lumbung secara real-time
            </p>
          </div>
        </div>

        {/* Pemilih Tab & Rentang Waktu */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Filter Metrik */}
          <div className="flex bg-[#DDE4E6]/90 p-1 rounded-full border border-white/70 text-xs font-semibold">
            {metricTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveMetric(tab.id)}
                className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${activeMetric === tab.id
                  ? tab.activeClass
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Pemilih Rentang Waktu */}
          <div className="flex items-center gap-1 bg-[#DDE4E6]/90 p-1 rounded-full border border-white/70 text-xs">
            <Clock className="w-3.5 h-3.5 text-slate-500 ml-2 mr-0.5" />
            <button
              onClick={() => onRangeChange?.('1h')}
              className={`px-3 py-1.5 rounded-full font-semibold transition cursor-pointer ${currentRange === '1h'
                ? 'bg-[#B5EA3A] text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              1 Jam
            </button>
            <button
              onClick={() => onRangeChange?.('24h')}
              className={`px-3 py-1.5 rounded-full font-semibold transition cursor-pointer ${currentRange === '24h'
                ? 'bg-[#B5EA3A] text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              24 Jam
            </button>
          </div>
        </div>
      </div>

      {/* Area Grafik Recharts */}
      <div className="mt-5 glass-tile p-3 sm:p-4">
        <div className="h-64 sm:h-72 lg:h-80 w-full">
          {formattedData.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs gap-2">
              <Activity className="w-7 h-7 text-slate-400 opacity-70" />
              <span>Menunggu data telemetri pertama dari sensor ESP32...</span>
            </div>
          ) : (
            <>
              {formattedData.length === 1 && (
                <div className="text-[11px] font-medium text-amber-800 bg-amber-50/90 border border-amber-200/80 px-3 py-1.5 rounded-xl mb-2 text-center">
                  Baru 1 titik telemetri tercatat. Kurva garis akan otomatis tersambung saat titik berikutnya masuk.
                </div>
              )}
              <ResponsiveContainer width="100%" height={formattedData.length === 1 ? '88%' : '100%'}>
                <LineChart data={formattedData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.28)" vertical={false} />
                  <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.94)',
                      backdropFilter: 'blur(12px)',
                      borderColor: 'rgba(255, 255, 255, 0.9)',
                      borderRadius: '16px',
                      boxShadow: '0 10px 25px -5px rgba(27, 36, 40, 0.12)',
                      fontSize: '12px',
                      color: '#1B2428'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />

                  {/* Garis Ambang Batas Kritis */}
                  {(activeMetric === 'all' || activeMetric === 'temp') && (
                    <ReferenceLine
                      y={32}
                      stroke="#EF4444"
                      strokeDasharray="3 3"
                      label={{ value: 'Batas Suhu 32°C', fill: '#EF4444', fontSize: 10, position: 'insideTopRight' }}
                    />
                  )}
                  {(activeMetric === 'all' || activeMetric === 'humidity') && (
                    <ReferenceLine
                      y={70}
                      stroke="#F59E0B"
                      strokeDasharray="3 3"
                      label={{ value: 'Batas RH 70%', fill: '#D97706', fontSize: 10, position: 'insideTopLeft' }}
                    />
                  )}
                  {(activeMetric === 'all' || activeMetric === 'gas') && (
                    <ReferenceLine
                      y={400}
                      stroke="#EF4444"
                      strokeDasharray="4 2"
                      label={{ value: 'Batas Gas 400 ppm', fill: '#EF4444', fontSize: 10, position: 'insideTopRight' }}
                    />
                  )}

                  {/* Garis Suhu */}
                  {(activeMetric === 'all' || activeMetric === 'temp') && (
                    <Line
                      type="monotone"
                      dataKey="temp"
                      name="Suhu (°C)"
                      stroke="#E87A38"
                      strokeWidth={2.5}
                      dot={formattedData.length <= 3 ? { r: 4, fill: '#E87A38' } : false}
                      activeDot={{ r: 5, fill: '#E87A38' }}
                    />
                  )}

                  {/* Garis Kelembapan */}
                  {(activeMetric === 'all' || activeMetric === 'humidity') && (
                    <Line
                      type="monotone"
                      dataKey="humidity"
                      name="Kelembapan (%)"
                      stroke="#1E5336"
                      strokeWidth={2.5}
                      dot={formattedData.length <= 3 ? { r: 4, fill: '#1E5336' } : false}
                      activeDot={{ r: 5, fill: '#1E5336' }}
                    />
                  )}

                  {/* Garis Gas */}
                  {(activeMetric === 'all' || activeMetric === 'gas') && (
                    <Line
                      type="monotone"
                      dataKey="gas"
                      name="Gas Busuk (PPM)"
                      stroke="#EF4444"
                      strokeWidth={2}
                      dot={formattedData.length <= 3 ? { r: 4, fill: '#EF4444' } : false}
                      activeDot={{ r: 4, fill: '#EF4444' }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-white/70 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
        <span className="inline-flex items-center gap-2 bg-white/55 px-3 py-1 rounded-full border border-white/80 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Kondisi Ideal: Suhu 24°C – 30°C | RH 60% – 68%
        </span>
        <span className="inline-flex items-center gap-2 bg-white/55 px-3 py-1 rounded-full border border-white/80 font-medium">
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          Ambang Waspada Kipas: RH &gt; 70% atau Gas &gt; 400 PPM
        </span>
      </div>
    </div>
  );
}
