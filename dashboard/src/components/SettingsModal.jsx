import { X, SlidersHorizontal, Fan, RotateCcw, Globe, Warehouse } from 'lucide-react';
import { CULTURE_PROFILES } from '../data/siloDefaults';

export default function SettingsModal({
  isOpen,
  onClose,
  silos = [],
  selectedSiloId,
  onSelectSilo,
  cultureProfile,
  onChangeCultureProfile,
  fanOn,
  isFanManual,
  manualRemainingMin,
  onToggleFan,
  onReleaseManual,
  isLiveDeviceActive,
  simulationMode,
  onToggleSimulationMode,
  isSimulatorLocked,
  currentTemp,
  currentHum,
  currentGas,
  onChangeTemp,
  onChangeHum,
  onChangeGas,
  onApplyPreset
}) {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#1A211D]/28 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan & Simulator Silo-Guard"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAF9F5] border border-black/[0.08] shadow-2xl p-5 sm:p-6 text-[#1A211D] space-y-5 animate-fade-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#234232] text-white flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#1A211D]">Pengaturan &amp; Simulator IoT</h3>
              <p className="text-xs text-[#7B847E]">Unit lumbung, bahasa lokal, kendali kipas &amp; simulasi sensor</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[#ECEBE6] text-[#7B847E] flex items-center justify-center transition cursor-pointer"
            aria-label="Tutup pengaturan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Unit Lumbung */}
        <div>
          <label className="text-xs font-bold text-[#4A554E] flex items-center gap-1.5 mb-2">
            <Warehouse className="w-3.5 h-3.5 text-[#234232]" />
            Unit Lumbung Aktif
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {silos.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSilo(s.id)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  s.id === selectedSiloId
                    ? 'bg-[#EDF3EE] border-[#234232] text-[#234232]'
                    : 'bg-white border-black/[0.06] hover:border-black/15'
                }`}
              >
                <div className="text-xs font-bold">{s.nama}</div>
                <div className="text-[11px] text-[#7B847E] mt-0.5">
                  {s.komoditas} • {(s.stok_kg || 5000).toLocaleString('id-ID')} kg
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Bahasa & Kearifan Lokal */}
        <div>
          <label className="text-xs font-bold text-[#4A554E] flex items-center gap-1.5 mb-2">
            <Globe className="w-3.5 h-3.5 text-[#234232]" />
            Profil Bahasa &amp; Kearifan Lokal
          </label>
          <div className="grid grid-cols-2 gap-2">
            {CULTURE_PROFILES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeCultureProfile(item.id)}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  cultureProfile === item.id
                    ? 'bg-[#EDF3EE] border-[#234232] text-[#234232]'
                    : 'bg-white border-black/[0.06] hover:border-black/15'
                }`}
              >
                <div className="text-xs font-bold">{item.label}</div>
                <div className="text-[10px] text-[#7B847E]">{item.granary}</div>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Kontrol Kipas Ventilasi */}
        <div className="p-4 rounded-xl bg-white border border-black/[0.06] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                fanOn ? 'bg-[#234232] text-[#D4F322]' : 'bg-[#F1F0EC] text-[#7B847E]'
              }`}
            >
              <Fan className={`w-4 h-4 ${fanOn ? 'fan-running' : ''}`} />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1A211D]">
                Kipas Ventilasi: {fanOn ? 'AKTIF' : 'SIAGA'}
              </div>
              <div className="text-[11px] text-[#7B847E]">
                {isFanManual
                  ? `Kunci manual (${manualRemainingMin !== null ? `${manualRemainingMin} mnt` : 'aktif'})`
                  : 'Mode otomasi histeresis aktif'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFan}
              className="px-3 py-1.5 rounded-lg bg-[#234232] hover:bg-[#1a3326] text-white text-xs font-semibold transition cursor-pointer"
            >
              {fanOn ? 'Matikan Manual' : 'Nyalakan Manual'}
            </button>
            {isFanManual && (
              <button
                type="button"
                onClick={onReleaseManual}
                className="px-3 py-1.5 rounded-lg bg-[#F1F0EC] hover:bg-[#E5E3DC] text-[#1A211D] text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Auto
              </button>
            )}
          </div>
        </div>

        {/* 4. Virtual IoT Simulator */}
        <div className="p-4 rounded-xl bg-white border border-black/[0.06] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  isLiveDeviceActive ? 'bg-[#3C7A57] animate-pulse' : 'bg-[#8DA391]'
                }`}
              />
              <span className="text-xs font-bold text-[#1A211D]">
                {isLiveDeviceActive ? 'ESP32 Wokwi Live' : 'Simulator Sensor Virtual'}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F0EC] text-[#4A554E]">
                {isSimulatorLocked ? 'Read-Only (Terkunci Wokwi)' : 'Manual Virtual'}
              </span>
            </div>

            {isLiveDeviceActive && (
              <button
                type="button"
                onClick={onToggleSimulationMode}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EFECE6] hover:bg-[#E4E1D9] text-[#234232] cursor-pointer"
              >
                {simulationMode === 'manual' ? 'Kembali ke Wokwi' : 'Override Manual'}
              </button>
            )}
          </div>

          {/* Presets */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isSimulatorLocked}
              onClick={() => onApplyPreset('safe')}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-[#EDF3EE] text-[#234232] hover:bg-[#DFEBDF] disabled:opacity-40 cursor-pointer"
            >
              Skenario Normal
            </button>
            <button
              type="button"
              disabled={isSimulatorLocked}
              onClick={() => onApplyPreset('warn')}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
            >
              Skenario Lembap
            </button>
            <button
              type="button"
              disabled={isSimulatorLocked}
              onClick={() => onApplyPreset('danger')}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
            >
              Bahaya Jamur
            </button>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
            <label className="block">
              <div className="flex justify-between mb-1 text-[11px]">
                <span className="text-[#7B847E]">Suhu</span>
                <span className="font-mono font-semibold">{currentTemp.toFixed(1)}°C</span>
              </div>
              <input
                type="range"
                min="18"
                max="45"
                step="0.5"
                disabled={isSimulatorLocked}
                value={currentTemp}
                onChange={(e) => onChangeTemp(parseFloat(e.target.value))}
                className="w-full accent-[#234232] cursor-pointer disabled:cursor-not-allowed"
              />
            </label>

            <label className="block">
              <div className="flex justify-between mb-1 text-[11px]">
                <span className="text-[#7B847E]">Kelembapan</span>
                <span className="font-mono font-semibold">{Math.round(currentHum)}%</span>
              </div>
              <input
                type="range"
                min="30"
                max="100"
                step="1"
                disabled={isSimulatorLocked}
                value={currentHum}
                onChange={(e) => onChangeHum(parseFloat(e.target.value))}
                className="w-full accent-[#234232] cursor-pointer disabled:cursor-not-allowed"
              />
            </label>

            <label className="block">
              <div className="flex justify-between mb-1 text-[11px]">
                <span className="text-[#7B847E]">Gas Organik</span>
                <span className="font-mono font-semibold">{Math.round(currentGas)}ppm</span>
              </div>
              <input
                type="range"
                min="100"
                max="1000"
                step="10"
                disabled={isSimulatorLocked}
                value={currentGas}
                onChange={(e) => onChangeGas(parseFloat(e.target.value))}
                className="w-full accent-[#234232] cursor-pointer disabled:cursor-not-allowed"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
