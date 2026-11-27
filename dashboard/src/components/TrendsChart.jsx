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
      return {
        time: date.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        }),
        temp: Number(item.temp),
        humidity: Number(item.humidity),
        gas: Number(item.gas)
      };
    });

  const metricTabs = [
    { id: 'all', label: 'Semua' },
    { id: 'temp', label: 'Suhu' },
    { id: 'humidity', label: 'RH %' },
    { id: 'gas', label: 'Gas' }
  ];

  return (
    <div className="editorial-panel p-5 sm:p-7 animate-fade-up">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-black/[0.06]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EDF3EE] text-[#234232] flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-medium tracking-tight text-[#1A211D]">
              Grafik Tren Mikroklimat &amp; Ambang Batas
            </h2>
            <p className="text-xs text-[#7B847E]">
              Data historis telemetri sensor lumbung secara real-time
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex bg-[#F1F0EC] p-1 rounded-full border border-black/[0.05] text-xs font-semibold">
            {metricTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveMetric(tab.id)}
                className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                  activeMetric === tab.id
                    ? 'bg-white text-[#1A211D] shadow-pill'
                    : 'text-[#7B847E] hover:text-[#1A211D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#F1F0EC] p-1 rounded-full border border-black/[0.05] text-xs">
            <Clock className="w-3.5 h-3.5 text-[#7B847E] ml-2 mr-0.5" />
            <button
              type="button"
              onClick={() => onRangeChange?.('1h')}
              className={`px-3 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                currentRange === '1h'
                  ? 'bg-[#234232] text-white'
                  : 'text-[#7B847E] hover:text-[#1A211D]'
              }`}
            >
              1 Jam
            </button>
            <button
              type="button"
              onClick={() => onRangeChange?.('24h')}
              className={`px-3 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                currentRange === '24h'
                  ? 'bg-[#234232] text-white'
                  : 'text-[#7B847E] hover:text-[#1A211D]'
              }`}
            >
              24 Jam
            </button>
          </div>
        </div>
      </div>

      <div className="mt-5 bg-[#FAF9F5] rounded-xl p-4 border border-black/[0.05]">
        <div className="h-64 sm:h-80 w-full">
          {formattedData.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-[#7B847E] text-xs gap-2">
              <Activity className="w-7 h-7 opacity-60" />
              <span>Menunggu data telemetri pertama dari sensor ESP32...</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 33, 29, 0.06)" vertical={false} />
                <XAxis dataKey="time" stroke="#7B847E" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#7B847E" fontSize={11} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: 'rgba(26, 33, 29, 0.08)',
                    borderRadius: '12px',
                    boxShadow: '0 8px 24px -6px rgba(26, 33, 29, 0.1)',
                    fontSize: '12px',
                    color: '#1A211D'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />

                {(activeMetric === 'all' || activeMetric === 'temp') && (
                  <ReferenceLine
                    y={32}
                    stroke="#C95D4B"
                    strokeDasharray="3 3"
                    label={{ value: 'Batas Suhu 32°C', fill: '#C95D4B', fontSize: 10, position: 'insideTopRight' }}
                  />
                )}
                {(activeMetric === 'all' || activeMetric === 'humidity') && (
                  <ReferenceLine
                    y={70}
                    stroke="#D6A136"
                    strokeDasharray="3 3"
                    label={{ value: 'Batas RH 70%', fill: '#B68523', fontSize: 10, position: 'insideTopLeft' }}
                  />
                )}
                {(activeMetric === 'all' || activeMetric === 'gas') && (
                  <ReferenceLine
                    y={400}
                    stroke="#647F8F"
                    strokeDasharray="4 2"
                    label={{ value: 'Batas Gas 400 ppm', fill: '#647F8F', fontSize: 10, position: 'insideTopRight' }}
                  />
                )}

                {(activeMetric === 'all' || activeMetric === 'temp') && (
                  <Line
                    type="monotone"
                    dataKey="temp"
                    name="Suhu (°C)"
                    stroke="#DF9B78"
                    strokeWidth={2.4}
                    dot={formattedData.length <= 3 ? { r: 4, fill: '#DF9B78' } : false}
                    activeDot={{ r: 5, fill: '#DF9B78' }}
                  />
                )}
                {(activeMetric === 'all' || activeMetric === 'humidity') && (
                  <Line
                    type="monotone"
                    dataKey="humidity"
                    name="Kelembapan (%)"
                    stroke="#234232"
                    strokeWidth={2.4}
                    dot={formattedData.length <= 3 ? { r: 4, fill: '#234232' } : false}
                    activeDot={{ r: 5, fill: '#234232' }}
                  />
                )}
                {(activeMetric === 'all' || activeMetric === 'gas') && (
                  <Line
                    type="monotone"
                    dataKey="gas"
                    name="Gas Busuk (PPM)"
                    stroke="#647F8F"
                    strokeWidth={2}
                    dot={formattedData.length <= 3 ? { r: 4, fill: '#647F8F' } : false}
                    activeDot={{ r: 4, fill: '#647F8F' }}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-black/[0.06] flex flex-wrap items-center justify-between text-xs text-[#7B847E] gap-2">
        <span className="inline-flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#3C7A57]" />
          Kondisi Ideal: Suhu 24°C – 30°C | RH 60% – 68%
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#C95D4B]" />
          Ambang Waspada Kipas: RH &gt; 70% atau Gas &gt; 400 PPM
        </span>
      </div>
    </div>
  );
}
