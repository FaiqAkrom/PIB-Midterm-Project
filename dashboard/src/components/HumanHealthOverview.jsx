import { Activity, Fan, SlidersHorizontal, RotateCcw } from 'lucide-react';
import Lumbung3DModel from './Lumbung3DModel';

export default function HumanHealthOverview({
  granaryTerm = 'Lumbung Pangan',
  fanTerm = 'Kipas Ventilasi',
  selectedSilo,
  temp = 27.5,
  humidity = 65.0,
  gas = 180,
  fanOn = false,
  isFanManual = false,
  manualRemainingMin = null,
  onToggleFan,
  onReleaseManual,
  onNavigateSensor,
  onToggleSimulator
}) {
  const tempState =
    temp >= 34 ? 'Tinggi' : temp >= 30.5 ? 'Hangat' : 'Optimal';
  const humState =
    humidity >= 75 ? 'Tinggi' : humidity >= 70 ? 'Pantau' : 'Optimal';
  const gasState =
    gas >= 700 ? 'Bahaya' : gas >= 400 ? 'Pantau' : 'Normal';

  return (
    <div className="relative flex flex-col justify-between h-full min-h-[430px] sm:min-h-[480px] select-none">
      {/* Editorial Title Block */}
      <div className="relative z-10 pr-2">
        <div className="mb-1.5">
          <span className="text-[11px] font-medium text-[#7B847E]">
            {selectedSilo?.komoditas || 'Padi Ciherang (GKP)'}
          </span>
        </div>

        <h1 className="text-[2rem] sm:text-[2.45rem] font-normal tracking-[-0.03em] leading-[1.1] text-[#1A211D]">
          Mikroklimat &amp;
          <span className="block font-medium">{granaryTerm}</span>
        </h1>
      </div>

      {/* Center Interactive Visual Area (Left Floating Rail + Granary Silhouette + 4 Floating Data Labels) */}
      <div className="relative flex-1 flex items-center justify-center my-4 min-h-[300px] sm:min-h-[340px]">
        {/* Left Vertical Micro-Toolbar (matches reference 3 stacked icon pills) */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 z-20 hidden sm:flex flex-col gap-2">
          <button
            type="button"
            onClick={onNavigateSensor}
            className="w-9 h-9 editorial-icon-btn flex items-center justify-center cursor-pointer"
            title="Lihat Grafik Tren Mikroklimat"
            aria-label="Tren Mikroklimat"
          >
            <Activity className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleFan}
            className={`w-9 h-9 rounded-[0.625rem] border flex items-center justify-center transition cursor-pointer ${fanOn
                ? 'bg-[#234232] text-[#D4F322] border-[#234232] shadow-sm'
                : 'editorial-icon-btn'
              }`}
            title={fanOn ? 'Matikan Kipas Manual' : 'Nyalakan Kipas Manual'}
            aria-label="Kontrol Kipas"
          >
            <Fan className={`w-4 h-4 ${fanOn ? 'fan-running' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onToggleSimulator}
            className="w-9 h-9 editorial-icon-btn flex items-center justify-center cursor-pointer"
            title="Buka Pengaturan & Simulator Sensor"
            aria-label="Simulator Sensor"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive 3D Papercraft Lumbung Padi / Leuit Diorama */}
        <div className="relative z-10 flex items-center justify-center">
          <Lumbung3DModel
            temp={temp}
            humidity={humidity}
            gas={gas}
            fanOn={fanOn}
            onToggleFan={onToggleFan}
            onOpenSensor={onToggleSimulator}
          />
        </div>

        {/* Floating Indicator 1: Bottom-Left — Suhu Ruang */}
        <div className="absolute left-0 sm:left-12 bottom-3 z-20">
          <div className="flex items-baseline gap-0.5">
            <span className="text-2xl sm:text-[1.85rem] font-normal tracking-tight text-[#1A211D] font-mono tabular-nums">
              {temp.toFixed(1)}
            </span>
            <span className="text-sm font-light text-[#8D958F]">/30°C</span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <div>
              <div className="text-[11px] font-semibold text-[#1A211D]">suhu ruang</div>
              <div className="text-[10px] text-[#7B847E]">{tempState}</div>
            </div>
            <span
              className="w-2.5 h-2.5 rounded-full shadow-sm ring-4 ring-[#D4F322]/25"
              style={{
                backgroundColor:
                  temp >= 34 ? '#C95D4B' : temp >= 30.5 ? '#D6A136' : '#D4F322'
              }}
            />
          </div>
        </div>

        {/* Floating Indicator 2: Top-Right — Kelembapan Udara */}
        <div className="absolute right-0 sm:right-4 top-2 z-20 text-right flex flex-col items-end">
          <svg className="w-7 h-7 text-[#4A554E] mb-1 opacity-75" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="10" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 2.5" />
            <circle cx="16" cy="16" r="5" stroke="currentColor" strokeWidth="0.9" />
            <circle cx="16" cy="16" r="1.8" fill="currentColor" />
          </svg>
          <div className="text-[11px] font-semibold text-[#1A211D]">Kelembapan</div>
          <div className="text-[10px] font-mono text-[#7B847E]">
            {humidity.toFixed(1)}% • {humState}
          </div>
        </div>

        {/* Floating Indicator 3: Mid-Right — Gas Pembusukan */}
        <div className="absolute right-0 sm:right-4 top-[38%] z-20 text-right flex flex-col items-end">
          <svg className="w-7 h-7 text-[#4A554E] mb-1 opacity-75" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="0.8" opacity="0.45" />
            <circle cx="16" cy="16" r="7.5" stroke="currentColor" strokeWidth="0.8" opacity="0.7" />
            <circle cx="16" cy="16" r="4" stroke="currentColor" strokeWidth="1" />
          </svg>
          <div className="text-[11px] font-semibold text-[#1A211D]">Gas organik</div>
          <div className="text-[10px] font-mono text-[#7B847E]">
            {Math.round(gas)} ppm • {gasState}
          </div>
        </div>

        {/* Floating Indicator 4: Lower-Right — Kipas Ventilasi (Interactive Toggle) */}
        <div className="absolute right-0 sm:right-6 bottom-5 z-20 text-right flex flex-col items-end">
          <button
            type="button"
            onClick={onToggleFan}
            className="group text-right cursor-pointer"
            title="Klik untuk menyalakan/mematikan kipas secara manual"
          >
            <div className="flex items-center justify-end gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full transition ${fanOn
                    ? 'bg-[#D4F322] ring-4 ring-[#D4F322]/35'
                    : 'bg-[#B9C0BA] ring-4 ring-black/[0.04]'
                  }`}
              />
              <span className="text-xl sm:text-2xl font-normal tracking-tight text-[#1A211D] group-hover:text-[#234232] transition">
                {fanOn ? 'AKTIF' : 'SIAGA'}
              </span>
            </div>
            <div className="text-[11px] font-semibold text-[#1A211D] mt-0.5">{fanTerm}</div>
            <div className="text-[10px] text-[#7B847E]">
              {isFanManual
                ? `Manual ${manualRemainingMin !== null ? `(${manualRemainingMin}m)` : ''}`
                : fanOn
                  ? 'Sirkulasi Otomatis'
                  : 'Standby Otomatis'}
            </div>
          </button>

          {isFanManual && (
            <button
              type="button"
              onClick={onReleaseManual}
              className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFECE6] hover:bg-white border border-black/[0.08] text-[10px] font-semibold text-[#234232] transition cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Lepas Manual
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
