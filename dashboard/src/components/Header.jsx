import { useState, useRef, useEffect } from 'react';
import {
  Bell,
  User,
  Settings,
  Warehouse,
  ChevronDown,
  Check,
  AlertTriangle,
  Flame,
  ShieldCheck
} from 'lucide-react';

export default function Header({
  activeView,
  onNavigate,
  silos = [],
  selectedSiloId,
  onSelectSilo,
  alerts = [],
  onOpenProfile,
  onOpenSettings
}) {
  const [openMenu, setOpenMenu] = useState(null); // 'silo' | 'alerts' | null
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const selectedSilo = silos.find((s) => s.id === selectedSiloId) || silos[0];
  const navLinks = [
    { id: 'farm', label: 'Overview' },
    { id: 'sensor', label: 'Tren IoT' },
    { id: 'culture', label: 'Budaya & Alarm' },
    { id: 'finance', label: 'Ekonomi' }
  ];

  const formatShortTime = (ts) => {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <header
      ref={menuRef}
      className="sticky top-0 z-30 bg-[#F6F5F1]/88 backdrop-blur-md border-b border-black/[0.06] px-4 sm:px-7 py-3"
    >
      <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-3">
        {/* Left: Minimal Brand Emblem + Navigation */}
        <div className="flex items-center gap-5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('farm')}
            className="flex items-center gap-2.5 group cursor-pointer shrink-0"
          >
            <span className="w-7 h-7 rounded-full bg-[#F0EFEA] border border-black/[0.06] flex items-center justify-center text-[#234232] group-hover:scale-105 transition-transform">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="2.8" fill="currentColor" />
                <path strokeLinecap="round" d="M12 2.5v3M12 18.5v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2.5 12h3M18.5 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
              </svg>
            </span>
            <span className="text-base font-bold tracking-tight text-[#1A211D]">
              Silo-Guard
            </span>
          </button>

          {/* Desktop / Tablet Minimal Tab Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[#ECEBE6]/80 p-1 rounded-full border border-black/[0.04]">
            {navLinks.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer relative ${
                    isActive
                      ? 'bg-white text-[#1A211D] shadow-pill'
                      : 'text-[#6E7771] hover:text-[#1A211D]'
                  }`}
                >
                  {item.label}
                  {item.id === 'culture' && alerts.length > 0 && (
                    <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-[#C95D4B] align-middle" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Minimal Silo Selector + 3 Utility Icon Buttons */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Custom Minimal Silo Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'silo' ? null : 'silo')}
              className="h-9 px-3 rounded-[0.625rem] bg-[#F1F0EC] hover:bg-white border border-black/[0.06] text-xs font-semibold text-[#1A211D] flex items-center gap-2 transition cursor-pointer"
              aria-haspopup="listbox"
              aria-expanded={openMenu === 'silo'}
            >
              <Warehouse className="w-3.5 h-3.5 text-[#234232] shrink-0" />
              <span className="truncate max-w-[110px] sm:max-w-[165px]">
                {selectedSilo?.nama || 'Pilih Lumbung'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#7B847E] transition-transform duration-200 ${
                  openMenu === 'silo' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openMenu === 'silo' && (
              <div
                role="listbox"
                className="absolute right-0 mt-2 w-72 rounded-2xl bg-white/95 backdrop-blur-xl border border-black/[0.08] shadow-editorial p-1.5 z-50 animate-fade-up"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#7B847E] px-3 py-1.5">
                  Unit Lumbung Terpantau
                </div>
                <div className="space-y-1">
                  {silos.map((s) => {
                    const isSelected = s.id === selectedSiloId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onSelectSilo(s.id);
                          setOpenMenu(null);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#EDF3EE] text-[#234232]'
                            : 'hover:bg-[#F6F5F1] text-[#1A211D]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">
                            {s.nama} ({s.id})
                          </div>
                          <div className="text-[11px] text-[#7B847E] truncate mt-0.5">
                            {s.komoditas} • {(s.stok_kg || 5000).toLocaleString('id-ID')} kg
                          </div>
                        </div>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-[#D4F322] text-[#1A211D] flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[2.5]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 1. Notification Bell + Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'alerts' ? null : 'alerts')}
              className="w-9 h-9 editorial-icon-btn flex items-center justify-center relative cursor-pointer"
              aria-label="Notifikasi Lumbung"
              title="Notifikasi & Peringatan"
            >
              <Bell className="w-4 h-4" />
              {alerts.length > 0 && (
                <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#C95D4B]" />
              )}
            </button>

            {openMenu === 'alerts' && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white/95 backdrop-blur-xl border border-black/[0.08] shadow-editorial p-3 z-50 animate-fade-up">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-black/[0.06]">
                  <span className="text-xs font-bold text-[#1A211D]">Peringatan Terbaru</span>
                  <span className="text-[10px] font-mono text-[#7B847E]">{alerts.length} log</span>
                </div>
                {alerts.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#7B847E]">
                    <ShieldCheck className="w-6 h-6 mx-auto text-[#3C7A57] mb-1.5 opacity-80" />
                    Kondisi lumbung stabil, belum ada anomali.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                    {alerts.slice(0, 4).map((a, idx) => (
                      <div
                        key={a.id || idx}
                        className="p-2.5 rounded-xl bg-[#F6F5F1] border border-black/[0.04] text-xs flex items-start gap-2.5"
                      >
                        {a.level === 'bahaya' ? (
                          <Flame className="w-3.5 h-3.5 text-[#C95D4B] shrink-0 mt-0.5" />
                        ) : a.level === 'waspada' ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-[#D6A136] shrink-0 mt-0.5" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#3C7A57] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-[#1A211D] line-clamp-2">
                            {a.pesan_lokal || a.pesan_teknis}
                          </p>
                          <span className="text-[10px] font-mono text-[#7B847E] mt-1 block">
                            {formatShortTime(a.created_at)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate('culture');
                  }}
                  className="mt-3 w-full py-2 rounded-xl bg-[#234232] hover:bg-[#1a3326] text-white text-xs font-semibold transition cursor-pointer"
                >
                  Buka Riwayat Lengkap
                </button>
              </div>
            )}
          </div>

          {/* 2. Profile Icon Button */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onOpenProfile();
            }}
            className="w-9 h-9 editorial-icon-btn flex items-center justify-center cursor-pointer"
            aria-label="Profil Admin"
            title="Informasi Admin Silo-Guard"
          >
            <User className="w-4 h-4" />
          </button>

          {/* 3. Settings & Simulator Icon Button */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onOpenSettings();
            }}
            className="w-9 h-9 editorial-icon-btn flex items-center justify-center cursor-pointer"
            aria-label="Pengaturan & Simulator"
            title="Pengaturan Bahasa, Kipas & Simulator IoT"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Navigation Pill Strip */}
      <div className="md:hidden mt-2.5 flex items-center gap-1 overflow-x-auto pb-0.5">
        {navLinks.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-[#234232] text-white'
                  : 'bg-[#ECEBE6] text-[#5B645E] hover:text-[#1A211D]'
              }`}
            >
              {item.label}
              {item.id === 'culture' && alerts.length > 0 && (
                <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-[#D4F322]" />
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}
