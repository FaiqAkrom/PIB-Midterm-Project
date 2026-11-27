import { X, User, ShieldCheck, Warehouse, MapPin, Radio, Globe } from 'lucide-react';
import { CULTURE_PROFILES } from '../data/siloDefaults';

export default function ProfileModal({
  isOpen,
  onClose,
  selectedSilo,
  isOnline,
  isLiveDeviceActive,
  cultureProfile,
  onOpenCultureView
}) {
  if (!isOpen) return null;

  const activeCultureLabel =
    CULTURE_PROFILES.find((c) => c.id === cultureProfile)?.label || 'Bahasa Indonesia (Standar)';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#1A211D]/28 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Informasi Admin Silo-Guard"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-[#FAF9F5] border border-black/[0.08] shadow-2xl p-5 text-[#1A211D] animate-fade-up"
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-black/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#234232] text-white flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[#1A211D]">Pengelola Lumbung</h3>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D4F322] text-[#1A211D]">
                  <ShieldCheck className="w-3 h-3" />
                  Aktif
                </span>
              </div>
              <p className="text-xs text-[#7B847E] mt-0.5">Admin Silo-Guard • Operator Utama</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[#ECEBE6] text-[#7B847E] hover:text-[#1A211D] flex items-center justify-center transition cursor-pointer"
            aria-label="Tutup profil admin"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2 text-xs">
          <div className="p-3 rounded-xl bg-white border border-black/[0.05] flex items-center justify-between gap-2">
            <span className="text-[#7B847E] flex items-center gap-1.5">
              <Warehouse className="w-3.5 h-3.5 text-[#234232]" />
              Unit Aktif
            </span>
            <span className="font-semibold text-[#1A211D] truncate max-w-[180px]">
              {selectedSilo?.nama || 'Leuit Pangraksa Sri 01'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white border border-black/[0.05] flex items-center justify-between gap-2">
            <span className="text-[#7B847E] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#234232]" />
              Lokasi
            </span>
            <span className="font-medium text-[#1A211D] truncate max-w-[180px]">
              {selectedSilo?.lokasi || 'Kasepuhan Ciptagelar'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white border border-black/[0.05] flex items-center justify-between gap-2">
            <span className="text-[#7B847E] flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-[#234232]" />
              Koneksi
            </span>
            <span
              className={`font-semibold px-2 py-0.5 rounded-full text-[11px] ${
                isLiveDeviceActive
                  ? 'bg-[#EDF3EE] text-[#234232]'
                  : isOnline
                  ? 'bg-[#D4F322]/45 text-[#1A211D]'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {isLiveDeviceActive ? 'ESP32 Wokwi Live' : isOnline ? 'Stream Siaga' : 'Offline'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white border border-black/[0.05] flex items-center justify-between gap-2">
            <span className="text-[#7B847E] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#234232]" />
              Bahasa Adat
            </span>
            <span className="font-medium text-[#1A211D] truncate max-w-[170px]">{activeCultureLabel}</span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-black/[0.06] flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCultureView?.();
            }}
            className="flex-1 py-2 px-3 rounded-xl bg-[#234232] hover:bg-[#1a3326] text-white text-xs font-semibold transition cursor-pointer"
          >
            Atur Bahasa &amp; Adat
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-4 rounded-xl bg-[#ECEBE6] hover:bg-[#E2E0D9] text-xs font-semibold text-[#1A211D] transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
