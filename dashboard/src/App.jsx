import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Home,
  LayoutGrid,
  FileText,
  Wallet,
  SlidersHorizontal,
  User,
  ArrowLeft,
  Warehouse,
  Globe,
  ChevronDown,
  Sun,
  Droplets,
  Wind,
  Thermometer,
  Fan,
  BookOpen,
  Sprout,
  BarChart3,
  Maximize2,
  Minimize2,
  Layers,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  RotateCcw,
  Check,
  X,
  ShieldCheck,
  MapPin,
  Radio
} from 'lucide-react';
import TrendsChart from './components/TrendsChart';
import EconomicsPanel from './components/EconomicsPanel';
import AlertsList from './components/AlertsList';
import TraditionReminders from './components/TraditionReminders';

import {
  fetchSilos,
  fetchTelemetry,
  fetchAlerts,
  fetchEconomics,
  fetchLocaleData,
  updateCultureProfile,
  setFanStateWithDuration,
  releaseFanManual,
  fetchFanStatus,
  pushManualTelemetry,
  subscribeRealtimeEvents
} from './services/api';

const NAV_ITEMS = [
  { id: 'farm', label: 'Overview', title: 'Overview (My Farm)', icon: Home },
  { id: 'sensor', label: 'Tren IoT', title: 'Sensor IoT Trends', icon: LayoutGrid },
  { id: 'culture', label: 'Budaya', title: 'Kearifan Budaya & Peringatan', icon: FileText },
  { id: 'finance', label: 'Ekonomi', title: 'Kalkulasi Finansial & Susut', icon: Wallet }
];

const CULTURE_OPTIONS = [
  { id: 'indonesia', label: 'Bahasa Indonesia (Standar)', subtitle: 'Standar & Modern' },
  { id: 'indonesia_desa', label: 'Indonesia Desa (Lugas)', subtitle: 'Lugas & Praktis' },
  { id: 'sunda', label: 'Sunda (Leuit Kasepuhan)', subtitle: 'Kearifan Pasundan' },
  { id: 'jawa', label: 'Jawa (Lumbung Kejawen)', subtitle: 'Kearifan Kejawen' }
];

const YIELD_BARS = [
  { label: 'Yield 1', expectedRem: 3.0, actualRem: 3.5, expectedVal: 420, actualVal: 470 },
  { label: 'Yield 2', expectedRem: 3.5, actualRem: 3.0, expectedVal: 460, actualVal: 410 },
  { label: 'Yield 3', expectedRem: 4.0, actualRem: 4.5, expectedVal: 510, actualVal: 560, peak: true },
  { label: 'Yield 4', expectedRem: 3.75, actualRem: 3.5, expectedVal: 485, actualVal: 460 },
  { label: 'Yield 5', expectedRem: 2.75, actualRem: 3.75, expectedVal: 390, actualVal: 495 }
];

export default function App() {
  // Navigation View: 'farm' | 'sensor' | 'culture' | 'finance'
  const [activeView, setActiveView] = useState('farm');

  // Silo & Locale States
  const [silos, setSilos] = useState([
    {
      id: 'silo-01',
      nama: 'Leuit Pangraksa Sri 01',
      komoditas: 'Padi Ciherang (GKP)',
      stok_kg: 5000,
      harga_per_kg: 13500,
      lokasi: 'Kasepuhan Ciptagelar, Sukabumi'
    },
    {
      id: 'silo-02',
      nama: 'Lumbung Makmur Jaya 02',
      komoditas: 'Padi IR-64',
      stok_kg: 8500,
      harga_per_kg: 13200,
      lokasi: 'Desa Karanganyar, Boyolali'
    }
  ]);
  const [selectedSiloId, setSelectedSiloId] = useState('silo-01');
  const [cultureProfile, setCultureProfile] = useState(() => {
    try {
      return localStorage.getItem('silo_culture_profile') || 'indonesia';
    } catch {
      return 'indonesia';
    }
  });
  const [localeData, setLocaleData] = useState(null);

  // Telemetry & Fan State
  const [telemetryHistory, setTelemetryHistory] = useState([]);
  const [currentTemp, setCurrentTemp] = useState(27.5);
  const [currentHum, setCurrentHum] = useState(65.0);
  const [currentGas, setCurrentGas] = useState(180);
  const [fanOn, setFanOn] = useState(false);
  const [isFanManual, setIsFanManual] = useState(false);
  const [manualOverrideExpiresAt, setManualOverrideExpiresAt] = useState(null);
  const [sensorOk, setSensorOk] = useState(true);

  // Alerts & Economics
  const [alerts, setAlerts] = useState([]);
  const [economics, setEconomics] = useState({
    risk_score: 10,
    est_susut_persen: 0.05,
    est_susut_kg: 2.5,
    est_kerugian_rp: 33750,
    est_dicegah_rp: 120000
  });

  // UI & Map Controls
  const [isOnline, setIsOnline] = useState(true);
  const [timeRange, setTimeRange] = useState('1h');
  const [toastMessage, setToastMessage] = useState(null);
  const [showSimulator, setShowSimulator] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(Date.now());
  const [lastLiveTelemetryAt, setLastLiveTelemetryAt] = useState(null);
  const [simulationMode, setSimulationMode] = useState('auto');
  const [mapZoom, setMapZoom] = useState(1);
  const [showNdviLayer, setShowNdviLayer] = useState(true);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [hoveredYieldIdx, setHoveredYieldIdx] = useState(null);
  const [openDropdown, setOpenDropdown] = useState(null); // 'silo' | 'culture' | null
  const [showProfilePopup, setShowProfilePopup] = useState(false);

  const dropdownAreaRef = useRef(null);
  const manualTelemetryTimeoutRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const simulationModeRef = useRef(simulationMode);
  simulationModeRef.current = simulationMode;

  // Close custom dropdowns & profile popup on outside click or Escape key
  useEffect(() => {
    const handlePointerDown = (e) => {
      if (dropdownAreaRef.current && !dropdownAreaRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setShowProfilePopup(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isLiveDeviceActive = Boolean(lastLiveTelemetryAt && currentTimeMs - lastLiveTelemetryAt < 12000);
  const isSimulatorLocked = isLiveDeviceActive && simulationMode === 'auto';

  // Live countdown & manual override expiry sync
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setCurrentTimeMs(now);
      if (isFanManual && manualOverrideExpiresAt && now >= manualOverrideExpiresAt) {
        setIsFanManual(false);
        setManualOverrideExpiresAt(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isFanManual, manualOverrideExpiresAt]);

  const showToast = (msg) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  // Draggable Floating Card State & Handlers
  const mapContainerRef = useRef(null);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ startMouseX: 0, startMouseY: 0, startPosX: 0, startPosY: 0 });

  const clampDragPosition = (nextX, nextY) => {
    if (!mapContainerRef.current) return { x: nextX, y: nextY };
    const rect = mapContainerRef.current.getBoundingClientRect();
    const cardWidth = 240;
    const cardHeight = 220;
    const minX = -(Math.max(0, rect.width - 32 - cardWidth));
    const maxX = 8;
    const minY = -8;
    const maxY = Math.max(0, rect.height - cardHeight - 32);
    return {
      x: Math.max(minX, Math.min(maxX, nextX)),
      y: Math.max(minY, Math.min(maxY, nextY))
    };
  };

  const handleCardMouseDown = (e) => {
    if (e.target.closest('button') || e.target.closest('input')) return;
    e.preventDefault();
    isDraggingRef.current = true;
    dragStartRef.current = {
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startPosX: dragPos.x,
      startPosY: dragPos.y
    };

    const handleMouseMove = (ev) => {
      if (!isDraggingRef.current) return;
      const dx = ev.clientX - dragStartRef.current.startMouseX;
      const dy = ev.clientY - dragStartRef.current.startMouseY;
      setDragPos(clampDragPosition(dragStartRef.current.startPosX + dx, dragStartRef.current.startPosY + dy));
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleCardTouchStart = (e) => {
    if (e.target.closest('button') || e.target.closest('input')) return;
    const touch = e.touches[0];
    isDraggingRef.current = true;
    dragStartRef.current = {
      startMouseX: touch.clientX,
      startMouseY: touch.clientY,
      startPosX: dragPos.x,
      startPosY: dragPos.y
    };

    const handleTouchMove = (ev) => {
      if (!isDraggingRef.current) return;
      const t = ev.touches[0];
      const dx = t.clientX - dragStartRef.current.startMouseX;
      const dy = t.clientY - dragStartRef.current.startMouseY;
      setDragPos(clampDragPosition(dragStartRef.current.startPosX + dx, dragStartRef.current.startPosY + dy));
    };

    const handleTouchEnd = () => {
      isDraggingRef.current = false;
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };

    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);
  };

  const handleCultureProfileChange = async (newProfile) => {
    setCultureProfile(newProfile);
    try {
      localStorage.setItem('silo_culture_profile', newProfile);
    } catch {
      // ignore storage quota errors
    }

    const profileLabels = {
      indonesia: 'Bahasa Indonesia (Standar)',
      indonesia_desa: 'Indonesia Desa (Lugas)',
      sunda: 'Kearifan Pasundan (Sunda)',
      jawa: 'Kearifan Kejawen (Jawa)'
    };
    showToast(`Bahasa dialihkan ke: ${profileLabels[newProfile] || newProfile}`);

    try {
      await updateCultureProfile(newProfile);
    } catch (err) {
      console.warn('[CULTURE UPDATE ERROR]:', err.message);
    }
  };

  // 1. Initial Data Fetch
  useEffect(() => {
    async function initData() {
      try {
        const savedProfile = (() => {
          try {
            return localStorage.getItem('silo_culture_profile');
          } catch {
            return null;
          }
        })();

        const [silosRes, localeRes] = await Promise.all([fetchSilos(), fetchLocaleData()]);

        if (silosRes?.data && silosRes.data.length > 0) setSilos(silosRes.data);
        if (localeRes?.data) setLocaleData(localeRes.data);

        const effectiveProfile = savedProfile || localeRes?.currentProfile || 'indonesia';
        setCultureProfile(effectiveProfile);
        if (savedProfile && savedProfile !== localeRes?.currentProfile) {
          updateCultureProfile(savedProfile).catch(() => { });
        }
      } catch (err) {
        console.warn('[INIT ERROR]:', err.message);
      }
    }
    initData();
  }, []);

  // 2. Load selected silo data
  useEffect(() => {
    if (!selectedSiloId) return;

    async function loadSiloData() {
      try {
        const [teleRes, alertsRes, ecoRes, fanRes] = await Promise.all([
          fetchTelemetry(selectedSiloId, timeRange),
          fetchAlerts(selectedSiloId),
          fetchEconomics(selectedSiloId),
          fetchFanStatus(selectedSiloId)
        ]);

        if (teleRes?.data && teleRes.data.length > 0) {
          setTelemetryHistory(teleRes.data);
          const latest = teleRes.data[0];
          setCurrentTemp(Number(latest.temp) || 27.5);
          setCurrentHum(Number(latest.humidity) || 65.0);
          setCurrentGas(Number(latest.gas) || 180);
          setFanOn(Boolean(latest.fan_on));
          setSensorOk(latest.sensor_ok !== false);
        }

        if (fanRes?.data) {
          setFanOn(Boolean(fanRes.data.fanOn));
          setIsFanManual(Boolean(fanRes.data.manualOverride));
          setManualOverrideExpiresAt(fanRes.data.manualOverrideExpiresAt);
        }

        if (alertsRes?.data) setAlerts(alertsRes.data);
        if (ecoRes?.economics) setEconomics(ecoRes.economics);
      } catch (err) {
        console.warn('[LOAD SILO DATA ERROR]:', err.message);
      }
    }

    loadSiloData();
  }, [selectedSiloId, timeRange]);

  // 3. Realtime Event Stream
  useEffect(() => {
    const unsubscribe = subscribeRealtimeEvents({
      onConnectionChange: (online) => setIsOnline(online),
      onTelemetry: (data) => {
        if (data.silo_id === selectedSiloId) {
          const t = Number(data.temp);
          const h = Number(data.humidity);
          const g = Number(data.gas) || 180;

          if (data.source !== 'simulator') {
            setLastLiveTelemetryAt(Date.now());
          }

          if (simulationModeRef.current === 'auto' || data.source === 'simulator') {
            setCurrentTemp(t);
            setCurrentHum(h);
            setCurrentGas(g);
          }

          setFanOn(Boolean(data.fan_on ?? data.fan));
          setSensorOk(data.sensor_ok !== false);
          setTelemetryHistory((prev) => [data, ...prev.slice(0, 39)]);
        }
      },
      onAlert: (data) => {
        if (data.silo_id === selectedSiloId) {
          setAlerts((prev) => [data, ...prev]);
        }
      },
      onLoss: (data) => {
        if (data.silo_id === selectedSiloId) {
          setEconomics(data);
        }
      },
      onFan: (data) => {
        if (data.silo_id === selectedSiloId) {
          setFanOn(data.aksi === 'ON');
        }
      }
    });

    return () => unsubscribe();
  }, [selectedSiloId]);

  // Status evaluation aligned with Silo-Guard thresholds
  const evaluatedStatus = useMemo(() => {
    const profile = localeData?.profiles?.[cultureProfile];
    const levels = profile?.levels;

    const isDanger =
      (currentHum >= 75 && currentTemp >= 32) ||
      currentHum >= 80 ||
      currentTemp >= 34 ||
      currentGas >= 700;
    const isWarning =
      !isDanger && (currentHum >= 70 || currentGas >= 400 || currentTemp >= 30.5);

    if (isDanger) {
      return {
        level: 'danger',
        label: levels?.bahaya?.label || 'Bahaya (Kritis)',
        color: '#EF4444',
        needleDeg: 54,
        pestRisk: cultureProfile === 'sunda' ? 'Kritis' : cultureProfile === 'jawa' ? 'Bebaya Dhuwur' : 'Risiko Tinggi'
      };
    } else if (isWarning) {
      return {
        level: 'warning',
        label: levels?.waspada?.label || 'Waspada',
        color: '#F59E0B',
        needleDeg: 8,
        pestRisk: cultureProfile === 'sunda' ? 'Waspada' : cultureProfile === 'jawa' ? 'Prayitna' : 'Risiko Sedang'
      };
    }
    return {
      level: 'safe',
      label: levels?.aman?.label || 'Aman & Optimal',
      color: '#B5EA3A',
      needleDeg: -48,
      pestRisk: cultureProfile === 'sunda' ? 'Tengtrem' : cultureProfile === 'jawa' ? 'Rahayu' : 'Risiko Rendah'
    };
  }, [currentTemp, currentHum, currentGas, localeData, cultureProfile]);

  const selectedSilo = silos.find((s) => s.id === selectedSiloId) || silos[0];
  const stokKg = selectedSilo?.stok_kg || 5000;
  const liveRiskScore = Math.min(100, Math.max(0, Number(economics?.risk_score ?? 10)));
  // Arc length for semi-circle radius 80 is pi * 80 = 251.3
  const riskGaugeOffset = 251.3 - (liveRiskScore / 100) * 251.3;
  // Needle angle mapped smoothly from -80 deg (0) to +80 deg (100), falling back to evaluatedStatus when score is minimal
  const liveNeedleDeg = economics?.risk_score !== undefined ? -75 + (liveRiskScore / 100) * 150 : evaluatedStatus.needleDeg;
  // Thermal dot position on header bar (25°C -> 0%, 38°C -> 100%)
  const tempBarPercent = Math.min(100, Math.max(0, ((currentTemp - 25) / 13) * 100));

  const handleToggleFan = async () => {
    const nextState = !fanOn;
    setIsFanManual(true);
    setFanOn(nextState);
    showToast(nextState ? 'Kipas dinyalakan manual (60 mnt)' : 'Kipas dimatikan manual (60 mnt)');

    try {
      const result = await setFanStateWithDuration(selectedSiloId, nextState, 60);
      if (result?.data) {
        if (typeof result.data.fanOn === 'boolean') setFanOn(result.data.fanOn);
        if (typeof result.data.manualOverride === 'boolean') setIsFanManual(result.data.manualOverride);
        if (result.data.manualOverrideExpiresAt !== undefined) {
          setManualOverrideExpiresAt(result.data.manualOverrideExpiresAt);
        }
      }
    } catch (e) {
      console.warn('Gagal sinkron status kipas:', e.message);
    }
  };

  const handleReleaseManual = async () => {
    setIsFanManual(false);
    setManualOverrideExpiresAt(null);
    showToast('Kipas dikembalikan ke mode otomatis');
    try {
      const result = await releaseFanManual(selectedSiloId);
      if (result?.data && typeof result.data.fanOn === 'boolean') {
        setFanOn(result.data.fanOn);
      }
    } catch (e) {
      console.warn('Gagal lepas mode manual:', e.message);
    }
  };

  const sendManualTelemetry = (newTemp, newHum, newGas = currentGas) => {
    if (manualTelemetryTimeoutRef.current) {
      clearTimeout(manualTelemetryTimeoutRef.current);
    }
    manualTelemetryTimeoutRef.current = setTimeout(async () => {
      try {
        await pushManualTelemetry({
          siloId: selectedSiloId,
          temp: newTemp,
          humidity: newHum,
          gas: newGas
        });
      } catch {
        // ignore offline fallback
      }
    }, 350);
  };

  const applyPreset = async (type) => {
    if (isSimulatorLocked) {
      showToast('Wokwi sedang aktif! Aktifkan "Override Manual" untuk menguji preset.');
      return;
    }

    let t = 27.4,
      h = 64,
      g = 180;
    if (type === 'warn') {
      t = 31.8;
      h = 74;
      g = 450;
      showToast('Skenario Waspada Lembap diterapkan');
    } else if (type === 'danger') {
      t = 36.5;
      h = 82;
      g = 850;
      showToast('Skenario Bahaya Jamur diterapkan');
    } else {
      showToast('Skenario Normal Sejuk diterapkan');
    }

    setCurrentTemp(t);
    setCurrentHum(h);
    setCurrentGas(g);

    try {
      await pushManualTelemetry({
        siloId: selectedSiloId,
        temp: t,
        humidity: h,
        gas: g
      });
    } catch {
      // ignore offline fallback
    }
  };

  const manualRemainingMin = manualOverrideExpiresAt
    ? Math.max(0, Math.ceil((manualOverrideExpiresAt - currentTimeMs) / 60000))
    : null;

  return (
    <div className="w-full max-w-[1580px] bg-[#D7DDDE]/95 rounded-[2rem] sm:rounded-[2.5rem] p-3 sm:p-5 lg:p-7 shadow-2xl flex flex-col lg:flex-row gap-4 lg:gap-5 relative border border-white/60 my-auto">
      {/* TOAST POPUP */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 bg-slate-900/92 text-white px-5 py-2.5 rounded-full text-xs font-semibold backdrop-blur-lg shadow-2xl z-50 border border-white/15 whitespace-nowrap">
          {toastMessage}
        </div>
      )}

      {/* ================= DESKTOP LEFT SLIM SIDEBAR ================= */}
      <aside className="hidden lg:flex flex-col justify-between items-center py-3.5 px-2 w-[4.25rem] bg-[#EEF2F3]/80 backdrop-blur-md rounded-3xl border border-white/75 shadow-soft shrink-0 relative z-40">
        <div className="flex flex-col items-center gap-7 w-full">
          {/* App Brand Logo Icon */}
          <button
            onClick={() => setActiveView('farm')}
            className="w-11 h-11 bg-[#1B2428] text-white rounded-2xl flex items-center justify-center shadow-md hover:scale-105 transition-transform cursor-pointer"
            title="My Farm — Central Dashboard"
            aria-label="My Farm Home"
          >
            <svg className="w-6 h-6 fill-current text-white" viewBox="0 0 24 24">
              <path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A9.49 9.49 0 0 0 11.23 21c3.84 0 6.6-1.57 8.35-4.13C21.4 14.2 22 10.9 22 8c0-.6 0-1-.07-1.42A7.32 7.32 0 0 0 17 8zM5.5 12c1.78-2.6 4.38-4.66 7.42-5.74A11.16 11.16 0 0 0 12 3a9 9 0 0 0-9 9c0 .7.1 1.38.28 2.03A12.72 12.72 0 0 1 5.5 12z" />
            </svg>
          </button>

          {/* Navigation Icons with Hover Tooltips */}
          <nav className="flex flex-col gap-3.5 items-center w-full">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <div key={item.id} className="relative group flex items-center justify-center">
                  <button
                    onClick={() => setActiveView(item.id)}
                    className={`w-10 h-10 rounded-xl transition-all duration-200 flex items-center justify-center cursor-pointer relative hover:scale-105 ${isActive
                      ? 'bg-white text-slate-900 shadow-sm ring-1 ring-black/5'
                      : 'text-slate-500 hover:bg-white/80 hover:text-slate-900'
                      }`}
                    aria-label={item.title}
                  >
                    <Icon className="w-5 h-5" />
                    {item.id === 'culture' && alerts.length > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#EEF2F3]" />
                    )}
                    {isActive && (
                      <span className="absolute -left-2 w-1 h-5 rounded-r-full bg-[#1E5336]" />
                    )}
                  </button>
                  <span className="pointer-events-none opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 absolute left-14 px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-[11px] font-semibold whitespace-nowrap shadow-xl border border-white/10 z-50">
                    {item.title}
                  </span>
                </div>
              );
            })}

            <div className="w-7 h-px bg-slate-300/60 my-0.5" />

            {/* Virtual Simulator Toggle */}
            <div className="relative group flex items-center justify-center">
              <button
                onClick={() => setShowSimulator(!showSimulator)}
                className={`w-10 h-10 rounded-xl transition-all duration-200 flex items-center justify-center cursor-pointer hover:scale-105 ${showSimulator
                  ? 'bg-[#B5EA3A] text-slate-900 shadow-sm ring-1 ring-lime-600/20'
                  : 'text-slate-500 hover:bg-white/80 hover:text-slate-900'
                  }`}
                aria-label="Toggle IoT Simulator"
              >
                <SlidersHorizontal className="w-5 h-5" />
              </button>
              <span className="pointer-events-none opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 absolute left-14 px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-[11px] font-semibold whitespace-nowrap shadow-xl border border-white/10 z-50">
                Simulator Sensor IoT
              </span>
            </div>
          </nav>
        </div>

        {/* Bottom Connection Indicator & Avatar */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <div
            className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-[#B5EA3A] ring-4 ring-[#B5EA3A]/35 animate-pulse' : 'bg-rose-500 ring-4 ring-rose-500/25'
              }`}
            title={isOnline ? 'Online Realtime' : 'Offline'}
          />
          <div className="relative group flex items-center justify-center">
            <button
              onClick={() => {
                setOpenDropdown(null);
                setShowProfilePopup((prev) => !prev);
              }}
              className={`w-10 h-10 rounded-full transition flex items-center justify-center cursor-pointer border shadow-sm hover:scale-105 ${showProfilePopup
                ? 'bg-[#1E5336] text-white border-[#1E5336] ring-2 ring-[#B5EA3A]'
                : 'bg-white/85 hover:ring-2 ring-[#1E5336] border-white text-slate-700'
                }`}
              aria-label="Informasi Profil Admin"
              aria-expanded={showProfilePopup}
            >
              <User className="w-5 h-5" />
            </button>
            <span className="pointer-events-none opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 absolute left-14 px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-[11px] font-semibold whitespace-nowrap shadow-xl border border-white/10 z-50">
              Profil Admin
            </span>
          </div>
        </div>
      </aside>

      {/* ================= MOBILE / TABLET FLOATING DOCK NAVIGATION ================= */}
      <nav
        className="lg:hidden fixed bottom-3 left-3 right-3 z-40 glass-card px-2 py-1.5 flex items-center justify-around shadow-2xl border border-white/85"
        aria-label="Mobile Navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-2xl transition cursor-pointer relative ${isActive ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-bold">{item.label}</span>
              {item.id === 'culture' && alerts.length > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </button>
          );
        })}
        <button
          onClick={() => setShowSimulator(!showSimulator)}
          className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-2xl transition cursor-pointer ${showSimulator ? 'bg-[#B5EA3A] text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span className="text-[10px] font-bold">Simulasi</span>
        </button>
      </nav>

      {/* ================= DASHBOARD MAIN CONTENT ================= */}
      <main className="flex-1 flex flex-col gap-4 sm:gap-5 min-w-0 relative z-10">
        {/* SENSOR FAULT BANNER */}
        {!sensorOk && (
          <div className="flex items-center gap-3 bg-rose-50/90 border border-rose-300 text-rose-800 rounded-2xl px-4 py-3 text-xs font-semibold shadow-sm">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>Sensor Bermasalah!</strong> DHT22 gagal membaca — data suhu &amp; kelembapan saat ini adalah nilai fallback. Periksa koneksi perangkat.
            </span>
          </div>
        )}

        {/* HEADER */}
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 relative z-30">
          {/* Brand Title & Status */}
          <div className="flex items-center justify-between gap-3.5 min-w-0">
            <div className="flex items-center gap-3.5 min-w-0">
              {activeView !== 'farm' && (
                <button
                  onClick={() => setActiveView('farm')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full glass-pill hover:bg-white text-xs font-bold text-slate-700 transition cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{cultureProfile === 'sunda' ? 'Mulih' : cultureProfile === 'jawa' ? 'Wangsul' : 'Kembali'}</span>
                </button>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900">
                    My Farm
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border ${isLiveDeviceActive
                      ? 'bg-emerald-500/15 text-[#1E5336] border-emerald-500/30'
                      : isOnline
                        ? 'bg-[#B5EA3A]/45 text-slate-900 border-lime-500/30'
                        : 'bg-rose-500/15 text-rose-700 border-rose-500/30'
                      }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-600 animate-pulse' : 'bg-rose-500'
                        }`}
                    />
                    {isLiveDeviceActive ? 'Live Wokwi' : isOnline ? 'Stream Siaga' : 'Offline'}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-500 truncate mt-0.5">
                  {selectedSilo?.nama || 'Leuit Pangraksa Sri 01'} • {selectedSilo?.komoditas || 'Padi Ciherang (GKP)'}
                </p>
              </div>
            </div>

            {/* Mobile/Tablet Profile Avatar Button */}
            <button
              type="button"
              onClick={() => {
                setOpenDropdown(null);
                setShowProfilePopup((prev) => !prev);
              }}
              className="lg:hidden w-10 h-10 rounded-full glass-pill flex items-center justify-center text-slate-700 shrink-0 cursor-pointer"
              aria-label="Informasi Profil Admin"
            >
              <User className="w-4 h-4" />
            </button>
          </div>

          {/* Right Header Controls + Mini Cards */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap xl:flex-nowrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            {/* Custom Glassmorphic Silo & Language Dropdowns */}
            <div ref={dropdownAreaRef} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              {/* Silo Switcher Dropdown */}
              <div className="relative flex-1 sm:flex-initial">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((prev) => (prev === 'silo' ? null : 'silo'))}
                  className={`w-full sm:w-auto h-10 px-3.5 glass-pill rounded-full text-xs font-bold text-slate-800 flex items-center justify-between gap-2.5 cursor-pointer ${openDropdown === 'silo' ? 'bg-white ring-2 ring-[#1E5336]/20 border-white' : ''
                    }`}
                  aria-haspopup="listbox"
                  aria-expanded={openDropdown === 'silo'}
                  aria-label="Pilih Lumbung"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Warehouse className="w-3.5 h-3.5 text-[#1E5336] shrink-0" />
                    <span className="truncate max-w-[185px]">
                      {selectedSilo?.nama} ({selectedSilo?.id})
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-200 ${openDropdown === 'silo' ? 'rotate-180 text-[#1E5336]' : ''
                      }`}
                  />
                </button>

                {openDropdown === 'silo' && (
                  <div
                    role="listbox"
                    className="absolute left-0 mt-2 w-72 rounded-2xl bg-[#F4F7F8]/95 backdrop-blur-xl border border-white/95 shadow-[0_20px_44px_-12px_rgba(27,36,40,0.22)] p-1.5 z-50"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1.5">
                      Pilih Unit Lumbung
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
                              setSelectedSiloId(s.id);
                              setOpenDropdown(null);
                              showToast(`Lumbung dialihkan ke: ${s.nama}`);
                            }}
                            className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition cursor-pointer ${isSelected
                              ? 'bg-[#1E5336]/10 text-[#1E5336] ring-1 ring-[#1E5336]/15'
                              : 'hover:bg-white text-slate-700'
                              }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">
                                {s.nama} ({s.id})
                              </div>
                              <div className="text-[10px] text-slate-500 font-medium truncate mt-0.5">
                                {s.komoditas} • {(s.stok_kg || 5000).toLocaleString('id-ID')} kg
                              </div>
                            </div>
                            {isSelected && (
                              <span className="w-5 h-5 rounded-full bg-[#B5EA3A] text-slate-900 flex items-center justify-center shrink-0">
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

              {/* Language & Cultural Governance Dropdown */}
              <div className="relative flex-1 sm:flex-initial">
                <button
                  id="header-culture-selector"
                  type="button"
                  onClick={() => setOpenDropdown((prev) => (prev === 'culture' ? null : 'culture'))}
                  className={`w-full sm:w-auto h-10 px-3.5 glass-pill rounded-full text-xs font-bold text-slate-800 flex items-center justify-between gap-2.5 cursor-pointer ${openDropdown === 'culture' ? 'bg-white ring-2 ring-[#1E5336]/20 border-white' : ''
                    }`}
                  title="Pilih Bahasa & Tata Kelola Lumbung"
                  aria-haspopup="listbox"
                  aria-expanded={openDropdown === 'culture'}
                  aria-label="Pilih Bahasa dan Kearifan Lokal"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Globe className="w-3.5 h-3.5 text-[#1E5336] shrink-0" />
                    <span className="truncate max-w-[185px]">
                      {CULTURE_OPTIONS.find((c) => c.id === cultureProfile)?.label || 'Bahasa Indonesia (Standar)'}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-200 ${openDropdown === 'culture' ? 'rotate-180 text-[#1E5336]' : ''
                      }`}
                  />
                </button>

                {openDropdown === 'culture' && (
                  <div
                    role="listbox"
                    className="absolute right-0 sm:left-0 xl:right-0 xl:left-auto mt-2 w-64 rounded-2xl bg-[#F4F7F8]/95 backdrop-blur-xl border border-white/95 shadow-[0_20px_44px_-12px_rgba(27,36,40,0.22)] p-1.5 z-50"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1.5">
                      Bahasa &amp; Tata Kelola
                    </div>
                    <div className="space-y-1">
                      {CULTURE_OPTIONS.map((opt) => {
                        const isSelected = opt.id === cultureProfile;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              handleCultureProfileChange(opt.id);
                              setOpenDropdown(null);
                            }}
                            className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition cursor-pointer ${isSelected
                              ? 'bg-[#1E5336]/10 text-[#1E5336] ring-1 ring-[#1E5336]/15'
                              : 'hover:bg-white text-slate-700'
                              }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{opt.label}</div>
                              <div className="text-[10px] text-slate-500 font-medium truncate mt-0.5">
                                {opt.subtitle}
                              </div>
                            </div>
                            {isSelected && (
                              <span className="w-5 h-5 rounded-full bg-[#B5EA3A] text-slate-900 flex items-center justify-center shrink-0">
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
            </div>

            {/* Compact Status Cards Strip (Uniform Height h-24) */}
            <div className="grid grid-cols-2 sm:flex items-stretch gap-2.5">
              {/* Weather & Microclimate Card */}
              <div className="col-span-2 sm:col-span-1 glass-card glass-card-hover rounded-[1.25rem] px-3.5 py-2.5 flex flex-col justify-between h-24 sm:min-w-[188px]">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    Mikroklimat
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/70 text-slate-600 font-bold">
                    {currentHum > 75 ? 'Lembap' : currentTemp > 32 ? 'Hangat' : 'Optimal'}
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums leading-none">
                    {currentTemp.toFixed(1)}
                    <span className="text-xs font-bold text-slate-500 ml-0.5 align-top">°C</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono font-semibold text-slate-600">
                    <span>RH {Math.round(currentHum)}%</span>
                    <span className="text-slate-300">|</span>
                    <span>{Math.round(currentGas)}ppm</span>
                  </div>
                </div>

                {/* Thermal Gradient Scale with live marker */}
                <div>
                  <div className="relative w-full h-1.5 rounded-full bg-gradient-to-r from-lime-400 via-amber-400 to-rose-500">
                    <span
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-900 shadow-sm transition-all duration-500"
                      style={{ left: `${tempBarPercent}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-slate-400">
                    <span>25°</span>
                    <span>30°</span>
                    <span>34°</span>
                    <span>38°</span>
                  </div>
                </div>
              </div>

              {/* Padi Ciherang Card (Silo 01) */}
              <button
                type="button"
                onClick={() => {
                  setSelectedSiloId('silo-01');
                  showToast('Komoditas Padi Ciherang (Silo 01) dipilih');
                }}
                className={`text-left glass-card glass-card-hover rounded-[1.25rem] p-2.5 flex flex-col justify-between sm:w-28 h-24 relative overflow-hidden group cursor-pointer ${selectedSiloId === 'silo-01' ? 'ring-2 ring-[#1E5336]' : 'opacity-90 hover:opacity-100'
                  }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-900 z-10">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${selectedSiloId === 'silo-01'
                      ? evaluatedStatus.level === 'danger'
                        ? 'bg-rose-500'
                        : evaluatedStatus.level === 'warning'
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                      : 'bg-emerald-500'
                      }`}
                  />
                  <span className="truncate">Padi Ciherang</span>
                </div>
                <div className="absolute inset-0 z-0">
                  <img
                    src="https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=300&q=80"
                    alt="Gabah Padi Ciherang"
                    className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-white/75" />
                </div>
                <div className="z-10 mt-auto">
                  <div
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold flex items-center gap-1 shadow-sm backdrop-blur-sm ${selectedSiloId === 'silo-01'
                      ? evaluatedStatus.level === 'danger'
                        ? 'bg-rose-600/90 text-white'
                        : evaluatedStatus.level === 'warning'
                          ? 'bg-amber-500/90 text-white'
                          : 'bg-emerald-600/90 text-white'
                      : 'bg-emerald-600/90 text-white'
                      }`}
                  >
                    {selectedSiloId === 'silo-01' && evaluatedStatus.level !== 'safe' ? (
                      <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {selectedSiloId === 'silo-01' ? evaluatedStatus.pestRisk : 'Kondisi Aman'}
                    </span>
                  </div>
                </div>
              </button>

              {/* Padi IR-64 Card (Silo 02) */}
              <button
                type="button"
                onClick={() => {
                  setSelectedSiloId('silo-02');
                  showToast('Komoditas Padi IR-64 (Silo 02) dipilih');
                }}
                className={`text-left glass-card glass-card-hover rounded-[1.25rem] p-2.5 flex flex-col justify-between sm:w-28 h-24 relative overflow-hidden group cursor-pointer ${selectedSiloId === 'silo-02' ? 'ring-2 ring-[#1E5336]' : 'opacity-90 hover:opacity-100'
                  }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-900 z-10">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${selectedSiloId === 'silo-02'
                      ? evaluatedStatus.level === 'danger'
                        ? 'bg-rose-500'
                        : evaluatedStatus.level === 'warning'
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                      : 'bg-emerald-500'
                      }`}
                  />
                  <span className="truncate">Padi IR-64</span>
                </div>
                <div className="absolute inset-0 z-0">
                  <img
                    src="https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=300&q=80"
                    alt="Bulir Gabah Padi IR-64"
                    className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-white/75" />
                </div>
                <div className="z-10 mt-auto">
                  <div
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold flex items-center gap-1 shadow-sm backdrop-blur-sm ${selectedSiloId === 'silo-02'
                      ? evaluatedStatus.level === 'danger'
                        ? 'bg-rose-600/90 text-white'
                        : evaluatedStatus.level === 'warning'
                          ? 'bg-amber-500/90 text-white'
                          : 'bg-emerald-600/90 text-white'
                      : 'bg-emerald-600/90 text-white'
                      }`}
                  >
                    <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">
                      {selectedSiloId === 'silo-02'
                        ? evaluatedStatus.level === 'danger'
                          ? 'Perlu Cek'
                          : evaluatedStatus.level === 'warning'
                            ? 'Waspada'
                            : 'Kualitas Baik'
                        : 'Kualitas Baik'}
                    </span>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </header>

        {/* VIRTUAL STIMULATOR TOOLBAR */}
        {showSimulator && (
          <div
            className={`glass-card p-4 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-3 border-2 transition-all ${isSimulatorLocked ? 'border-emerald-500/60 bg-emerald-50/45' : 'border-[#B5EA3A] bg-white/70'
              }`}
          >
            <div className="flex flex-wrap items-center gap-2.5 w-full xl:w-auto">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${isLiveDeviceActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                    }`}
                />
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  {isLiveDeviceActive ? 'ESP32 Wokwi Live:' : 'IoT Simulator:'}
                </span>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${isSimulatorLocked
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}
                >
                  {isSimulatorLocked ? 'Read-Only (Wokwi)' : 'Mode Manual Virtual'}
                </span>
              </div>

              {isLiveDeviceActive && (
                <button
                  onClick={() => {
                    const nextMode = simulationMode === 'auto' ? 'manual' : 'auto';
                    setSimulationMode(nextMode);
                    showToast(
                      nextMode === 'manual'
                        ? 'Mode Manual Aktif (Override Wokwi)'
                        : 'Terkunci kembali ke Stream Wokwi'
                    );
                  }}
                  className={`text-xs px-3 py-1 rounded-full border font-semibold transition cursor-pointer ${simulationMode === 'manual'
                    ? 'bg-amber-500 text-white border-amber-600 hover:bg-amber-600'
                    : 'bg-white/90 text-slate-700 border-slate-300 hover:bg-white'
                    }`}
                >
                  {simulationMode === 'manual' ? 'Kembali ke Stream Wokwi' : 'Override Manual'}
                </button>
              )}

              {/* Presets */}
              <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                <button
                  disabled={isSimulatorLocked}
                  onClick={() => applyPreset('safe')}
                  className={`px-3 py-1 rounded-full transition ${isSimulatorLocked
                    ? 'opacity-40 cursor-not-allowed bg-slate-200 text-slate-500'
                    : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 cursor-pointer'
                    }`}
                >
                  Normal
                </button>
                <button
                  disabled={isSimulatorLocked}
                  onClick={() => applyPreset('warn')}
                  className={`px-3 py-1 rounded-full transition ${isSimulatorLocked
                    ? 'opacity-40 cursor-not-allowed bg-slate-200 text-slate-500'
                    : 'bg-amber-100 text-amber-800 hover:bg-amber-200 cursor-pointer'
                    }`}
                >
                  Lembap
                </button>
                <button
                  disabled={isSimulatorLocked}
                  onClick={() => applyPreset('danger')}
                  className={`px-3 py-1 rounded-full transition ${isSimulatorLocked
                    ? 'opacity-40 cursor-not-allowed bg-slate-200 text-slate-500'
                    : 'bg-rose-100 text-rose-800 hover:bg-rose-200 cursor-pointer'
                    }`}
                >
                  Bahaya Jamur
                </button>
              </div>
            </div>

            {/* Sliders (Suhu, RH, Gas) */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-mono w-full xl:w-auto xl:justify-end">
              <label className={`flex items-center gap-2 glass-tile px-3 py-1.5 ${isSimulatorLocked ? 'opacity-65' : ''}`}>
                <span className="font-sans font-semibold text-slate-600">Suhu:</span>
                <input
                  type="range"
                  min="18"
                  max="45"
                  step="0.5"
                  disabled={isSimulatorLocked}
                  value={currentTemp}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setCurrentTemp(val);
                    sendManualTelemetry(val, currentHum, currentGas);
                  }}
                  className={`w-20 accent-[#1E5336] ${isSimulatorLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                />
                <span className="font-bold text-slate-900 w-12 text-right">{currentTemp.toFixed(1)}°C</span>
              </label>

              <label className={`flex items-center gap-2 glass-tile px-3 py-1.5 ${isSimulatorLocked ? 'opacity-65' : ''}`}>
                <span className="font-sans font-semibold text-slate-600">RH:</span>
                <input
                  type="range"
                  min="30"
                  max="100"
                  step="1"
                  disabled={isSimulatorLocked}
                  value={currentHum}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setCurrentHum(val);
                    sendManualTelemetry(currentTemp, val, currentGas);
                  }}
                  className={`w-20 accent-[#1E5336] ${isSimulatorLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                />
                <span className="font-bold text-slate-900 w-9 text-right">{Math.round(currentHum)}%</span>
              </label>

              <label className={`flex items-center gap-2 glass-tile px-3 py-1.5 ${isSimulatorLocked ? 'opacity-65' : ''}`}>
                <span className="font-sans font-semibold text-slate-600">Gas:</span>
                <input
                  type="range"
                  min="100"
                  max="1000"
                  step="10"
                  disabled={isSimulatorLocked}
                  value={currentGas}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setCurrentGas(val);
                    sendManualTelemetry(currentTemp, currentHum, val);
                  }}
                  className={`w-20 accent-[#1E5336] ${isSimulatorLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                />
                <span className="font-bold text-slate-900 w-14 text-right">{Math.round(currentGas)}ppm</span>
              </label>
            </div>
          </div>
        )}

        {/* MAIN VIEWPORT: MY FARM OVERVIEW */}
        {activeView === 'farm' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
            {/* ================= LEFT BENTO COLUMN ================= */}
            {!isMapExpanded && (
              <div className="xl:col-span-6 flex flex-col gap-4">
                {/* Row 1: Schedule & Active Tasks */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                  {/* Schedule For The Day Card */}
                  <div className="sm:col-span-5 glass-card glass-card-hover p-5 flex flex-col justify-between min-h-[168px]">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 tracking-wider uppercase">
                          <span className="w-2 h-2 rounded-sm bg-[#1E5336]" />
                          Schedule
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${evaluatedStatus.level === 'danger'
                            ? 'bg-rose-100 text-rose-700'
                            : evaluatedStatus.level === 'warning'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-[#B5EA3A]/70 text-slate-900'
                            }`}
                        >
                          {evaluatedStatus.level === 'danger'
                            ? 'Siaga'
                            : evaluatedStatus.level === 'warning'
                              ? 'Pantau'
                              : 'Stabil'}
                        </span>
                      </div>
                      <h2 className="text-xl font-extrabold text-slate-900 leading-snug mt-1.5">
                        For The Day
                      </h2>
                    </div>

                    <div className="flex items-baseline justify-between mt-4">
                      <div className="flex items-baseline gap-2">
                        <span className="text-5xl font-black text-slate-900 tracking-tight font-mono tabular-nums">
                          {new Date().getDate()}
                        </span>
                        <span className="text-sm font-bold text-slate-600">
                          {new Date().toLocaleString('id-ID', { month: 'long' })}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {new Date().toLocaleString('id-ID', { weekday: 'short' })}
                      </span>
                    </div>
                  </div>

                  {/* Tasks Column */}
                  <div className="sm:col-span-7 flex flex-col justify-between gap-3">
                    {/* Task 1: Ventilation Blower Control */}
                    <div className="flex flex-col gap-1.5 flex-1">
                      <button
                        type="button"
                        onClick={handleToggleFan}
                        className="w-full h-full text-left glass-card glass-card-hover p-4 flex items-center justify-between cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all shrink-0 ${fanOn
                              ? 'bg-orange-100 text-orange-600 ring-2 ring-orange-200/70'
                              : 'bg-white/80 text-slate-500 border border-white'
                              }`}
                          >
                            <Fan className={`w-5 h-5 ${fanOn ? 'fan-running' : ''}`} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">
                              {fanOn ? 'Ventilation Blower' : 'Standby Blower'}
                            </h3>
                            <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                              {fanOn
                                ? isFanManual
                                  ? `Manual ON • ${manualRemainingMin !== null ? `${manualRemainingMin} mnt` : 'aktif'}`
                                  : 'Automatic Running'
                                : isFanManual
                                  ? `Manual OFF • ${manualRemainingMin !== null ? `${manualRemainingMin} mnt` : 'aktif'}`
                                  : 'Idle Standby (Klik untuk toggle)'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 text-[11px] font-bold rounded-full transition shrink-0 ${fanOn ? 'bg-[#B5EA3A] text-slate-900' : 'bg-slate-200/80 text-slate-600'
                            }`}
                        >
                          {fanOn ? 'In progress' : 'Idle'}
                        </span>
                      </button>

                      {isFanManual && (
                        <button
                          onClick={handleReleaseManual}
                          className="w-full text-[11px] font-bold text-amber-800 bg-amber-50/90 hover:bg-amber-100 border border-amber-200 rounded-xl py-1.5 px-3 flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Lepas Manual — Kembalikan ke Otomasi</span>
                        </button>
                      )}
                    </div>

                    {/* Task 2: Cultural Inspection & Alerts */}
                    <button
                      type="button"
                      onClick={() => setActiveView('culture')}
                      className="w-full flex-1 text-left glass-card glass-card-hover p-4 flex items-center justify-between cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-100/90 text-[#1E5336] flex items-center justify-center shrink-0">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">
                            {cultureProfile === 'sunda'
                              ? 'Nilik Leuit & Adat'
                              : cultureProfile === 'jawa'
                                ? 'Priksa Lumbung & Adat'
                                : 'Inspeksi & Pengingat Lumbung'}
                          </h3>
                          <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                            {cultureProfile === 'indonesia'
                              ? 'Panduan tata kelola pascapanen'
                              : 'Kearifan lokal lumbung'}
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1 text-[11px] font-bold rounded-full bg-[#B5EA3A] text-slate-900 shrink-0 flex items-center gap-1">
                        <span>{alerts.length > 0 ? `${alerts.length} Log` : 'Aktif'}</span>
                        <ArrowUpRight className="w-3 h-3 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </span>
                    </button>
                  </div>
                </div>

                {/* Row 2: Gauges (Risk Index & Crop Distribution) */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                  {/* Gauge 1: My Farm Risk Index */}
                  <div className="sm:col-span-5 glass-card glass-card-hover p-4 sm:p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <Home className="w-4 h-4 text-[#1E5336]" />
                        My Farm
                      </span>
                      <button
                        onClick={() => setActiveView('sensor')}
                        className="text-[10px] font-bold text-slate-500 hover:text-[#1E5336] flex items-center gap-0.5 transition cursor-pointer"
                        title="Lihat Grafik Tren Sensor"
                      >
                        <span>Tren</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="relative flex flex-col items-center justify-center my-2">
                      <svg viewBox="0 0 200 112" className="w-40 sm:w-44 overflow-visible">
                        <defs>
                          <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#84cc16" />
                            <stop offset="50%" stopColor="#f59e0b" />
                            <stop offset="100%" stopColor="#ef4444" />
                          </linearGradient>
                        </defs>
                        {/* Background Arc */}
                        <path
                          d="M 20 100 A 80 80 0 0 1 180 100"
                          fill="none"
                          stroke="#CBD5E1"
                          strokeOpacity="0.6"
                          strokeWidth="10"
                          strokeLinecap="round"
                        />
                        {/* Active Dynamic Arc */}
                        <path
                          d="M 20 100 A 80 80 0 0 1 180 100"
                          fill="none"
                          stroke="url(#gaugeGrad)"
                          strokeWidth="10"
                          strokeDasharray="251.3"
                          strokeDashoffset={riskGaugeOffset}
                          strokeLinecap="round"
                          className="transition-all duration-700"
                        />
                        {/* Crisp High-Contrast Needle */}
                        <g
                          style={{
                            transform: `rotate(${liveNeedleDeg}deg)`,
                            transformOrigin: '100px 100px',
                            transition: 'transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)'
                          }}
                        >
                          <line x1="100" y1="100" x2="100" y2="30" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
                          <line x1="100" y1="100" x2="100" y2="30" stroke="#1B2428" strokeWidth="3" strokeLinecap="round" />
                        </g>
                        <circle cx="100" cy="100" r="6" fill="#1B2428" stroke="#FFFFFF" strokeWidth="2" />
                      </svg>
                      <div className="text-center -mt-1">
                        <span className="text-[11px] text-slate-500 font-semibold block">Skor Risiko</span>
                        <span className="text-2xl font-black text-slate-900 font-mono tabular-nums">
                          {Math.round(liveRiskScore)}
                          <span className="text-xs font-bold text-slate-400"> / 100</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Gauge 2: Crop Distribution Meter */}
                  <div className="sm:col-span-7 glass-card glass-card-hover p-4 sm:p-5 flex flex-col justify-between">
                    <div className="flex flex-wrap items-start justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                        <Sprout className="w-4 h-4 text-[#1E5336]" />
                        Crop Distribution
                      </div>
                      <div className="flex flex-col gap-1 text-[11px] text-slate-600 font-medium">
                        <div className="flex items-center gap-2 justify-end">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-lime-500" />
                            <span className={selectedSiloId === 'silo-01' ? 'font-bold text-slate-900' : ''}>Ciherang</span>
                          </span>
                          <span className="font-bold font-mono text-slate-800">38.5%</span>
                          <span className="text-slate-400 text-[10px]">14.5 Ha</span>
                        </div>
                        <div className="flex items-center gap-2 justify-end">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-sky-400" />
                            <span className={selectedSiloId === 'silo-02' ? 'font-bold text-slate-900' : ''}>IR-64</span>
                          </span>
                          <span className="font-bold font-mono text-slate-800">32.3%</span>
                          <span className="text-slate-400 text-[10px]">13.5 Ha</span>
                        </div>
                        <div className="flex items-center gap-2 justify-end">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-rose-500" />
                            <span>Pandan W</span>
                          </span>
                          <span className="font-bold font-mono text-slate-800">29.2%</span>
                          <span className="text-slate-400 text-[10px]">17.4 Ha</span>
                        </div>
                      </div>
                    </div>

                    {/* Semi-circle Arch Gauge */}
                    <div className="relative flex flex-col items-center justify-center mt-2">
                      <svg viewBox="0 0 240 128" className="w-52 sm:w-56 overflow-visible">
                        <defs>
                          <linearGradient id="cropDistGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#84cc16" />
                            <stop offset="50%" stopColor="#38bdf8" />
                            <stop offset="92%" stopColor="#f43f5e" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M 20 116 A 100 100 0 0 1 220 116"
                          fill="none"
                          stroke="#CBD5E1"
                          strokeOpacity="0.55"
                          strokeWidth="10"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 20 116 A 100 100 0 0 1 220 116"
                          fill="none"
                          stroke="url(#cropDistGrad)"
                          strokeWidth="10"
                          strokeDasharray="314"
                          strokeDashoffset="68"
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="text-center -mt-9">
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                          Hectares
                        </span>
                        <span className="text-3xl font-black text-slate-900 tracking-tight font-mono tabular-nums">
                          45.4
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 3: Farm Acres & Yield Output */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                  {/* Farm Acres Landscape Card */}
                  <div className="sm:col-span-5 glass-card glass-card-hover relative overflow-hidden p-4 min-h-[188px] flex flex-col justify-between group">
                    <img
                      src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=600&q=80"
                      alt="Aerial Farm Acres"
                      className="absolute inset-0 w-full h-full object-cover rounded-[1.5rem] group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/45 rounded-[1.5rem]" />

                    <div className="relative z-10 flex items-center justify-between text-white">
                      <span className="text-xs font-bold flex items-center gap-1.5 bg-white/20 px-2.5 py-1 rounded-full backdrop-blur-md border border-white/20">
                        <Home className="w-3.5 h-3.5" />
                        Farm Acres
                      </span>
                    </div>

                    <div className="relative z-10 text-white mt-auto">
                      <div className="text-[11px] text-white/75 font-medium">Lahan Terhubung</div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-black tracking-tight font-mono tabular-nums">850</span>
                        <span className="text-xs font-semibold text-white/75">Acres</span>
                      </div>
                    </div>
                  </div>

                  {/* Yield & Output Card */}
                  <div className="sm:col-span-7 glass-card glass-card-hover p-4 sm:p-5 flex flex-col justify-between min-h-[188px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <BarChart3 className="w-4 h-4 text-[#1E5336]" />
                        Yield &amp; Output
                      </div>
                      <div className="flex items-center gap-3 text-[10px]">
                        <span className="flex items-center gap-1 text-slate-600 font-semibold">
                          <span className="w-2 h-2 rounded-full bg-[#B5EA3A]" /> Expected
                        </span>
                        <span className="flex items-center gap-1 text-slate-600 font-semibold">
                          <span className="w-2 h-2 rounded-full bg-rose-500" /> Actual
                        </span>
                        <button
                          onClick={() => setActiveView('finance')}
                          className="text-[10px] font-bold text-[#1E5336] hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Ekonomi</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Yield headline value */}
                    <div className="flex items-baseline justify-between my-1.5 px-1">
                      <div>
                        <span className="text-2xl font-black text-slate-900 leading-none font-mono tabular-nums">
                          {(stokKg / 1000).toFixed(1)}
                        </span>
                        <span className="text-xs font-bold text-slate-500 ml-1">Ton</span>
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-slate-500">
                        Stok: {stokKg.toLocaleString('id-ID')} kg
                      </span>
                    </div>

                    {/* Bar chart visualization */}
                    <div className="h-24 w-full flex items-end justify-between px-2 pt-3 border-b border-slate-300/60">
                      {YIELD_BARS.map((bar, idx) => (
                        <div
                          key={bar.label}
                          onMouseEnter={() => setHoveredYieldIdx(idx)}
                          onMouseLeave={() => setHoveredYieldIdx(null)}
                          className="flex flex-col items-center gap-1 group relative cursor-pointer"
                        >
                          {hoveredYieldIdx === idx && (
                            <div className="absolute -top-7 px-2 py-0.5 rounded-md bg-slate-900 text-white text-[9px] font-mono whitespace-nowrap shadow-md z-20">
                              {bar.expectedVal} / {bar.actualVal}
                            </div>
                          )}
                          <div className="flex items-end gap-1 h-16">
                            <div
                              className="w-2.5 bg-[#B5EA3A] rounded-t-full transition-all duration-300 group-hover:brightness-95"
                              style={{ height: `${bar.expectedRem}rem` }}
                            />
                            <div
                              className={`w-2.5 bg-rose-500 rounded-t-full transition-all duration-300 group-hover:brightness-110 ${bar.peak ? 'ring-2 ring-rose-300/80' : ''
                                }`}
                              style={{ height: `${bar.actualRem}rem` }}
                            />
                          </div>
                          <span
                            className={`text-[9px] font-semibold ${bar.peak ? 'text-slate-900 font-bold' : 'text-slate-500'
                              }`}
                          >
                            {bar.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= RIGHT SATELLITE FIELD MONITORING & NDVI ZONE ================= */}
            <div
              ref={mapContainerRef}
              className={`${isMapExpanded ? 'xl:col-span-12 min-h-[560px]' : 'xl:col-span-6 min-h-[460px] xl:min-h-full'
                } relative rounded-[1.75rem] sm:rounded-[2rem] overflow-hidden border border-white/75 hover:border-white shadow-xl hover:shadow-2xl hover:-translate-y-0.5 group transition-all duration-300`}
            >
              {/* Satellite Base Map Image */}
              <img
                src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=85"
                alt="Satellite Aerial Farmland"
                style={{ transform: `scale(${mapZoom})` }}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out"
              />

              {/* Secondary Aerial Tint */}
              <div className="absolute inset-0 bg-emerald-950/20 mix-blend-multiply pointer-events-none" />

              {/* SVG Multispectral NDVI Polygon Overlay */}
              {showNdviLayer && (
                <svg
                  style={{ transform: `scale(${mapZoom})` }}
                  className="absolute inset-0 w-full h-full pointer-events-none transition-transform duration-500 ease-out"
                  viewBox="0 0 800 700"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id="ndviGradient" x1="20%" y1="90%" x2="80%" y2="20%">
                      <stop offset="0%" stopColor="#15803d" stopOpacity="0.90" />
                      <stop offset="35%" stopColor="#22c55e" stopOpacity="0.88" />
                      <stop offset="55%" stopColor="#eab308" stopOpacity="0.86" />
                      <stop offset="75%" stopColor="#f97316" stopOpacity="0.90" />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity="0.94" />
                    </linearGradient>

                    <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="6" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>

                  <polygon
                    points="230,550 490,440 680,240 540,160 450,290 310,380"
                    fill="url(#ndviGradient)"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeDasharray="6,4"
                    className="ndvi-polygon"
                    filter="url(#softGlow)"
                  />

                  <polyline
                    points="330,480 370,440 370,410 400,390 420,340 440,320 480,290"
                    fill="none"
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              )}

              {/* Top-Left Live HUD & Fullscreen Toggle (Non-overlapping!) */}
              <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
                <button
                  onClick={() => setIsMapExpanded(!isMapExpanded)}
                  className="w-9 h-9 rounded-xl bg-black/45 hover:bg-black/65 text-white backdrop-blur-md flex items-center justify-center transition border border-white/25 cursor-pointer shadow-lg"
                  title={isMapExpanded ? 'Kecilkan Peta' : 'Perluas Peta NDVI'}
                  aria-label="Toggle Fullscreen Map"
                >
                  {isMapExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>

                <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-black/45 text-white backdrop-blur-md border border-white/20 text-[11px] font-mono shadow-lg">
                  <span className="flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                    {currentTemp.toFixed(1)}°C
                  </span>
                  <span className="text-white/30">|</span>
                  <span className="flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5 text-lime-400" />
                    {Math.round(currentGas)}ppm
                  </span>
                </div>
              </div>

              {/* Floating Draggable Moisture / Water Card */}
              <div
                onMouseDown={handleCardMouseDown}
                onTouchStart={handleCardTouchStart}
                style={{
                  transform: `translate3d(${dragPos.x}px, ${dragPos.y}px, 0)`,
                  touchAction: 'none'
                }}
                className="absolute top-4 right-4 z-30 glass-card-dark p-4 w-56 sm:w-60 text-white select-none cursor-grab active:cursor-grabbing transition-shadow hover:shadow-cyan-500/20"
                title="Tahan & geser untuk memindahkan kartu. Dobel-klik untuk reset posisi."
                onDoubleClick={() => setDragPos({ x: 0, y: 0 })}
              >
                <div className="w-10 h-1 bg-white/30 rounded-full mx-auto mb-2.5 opacity-75 hover:opacity-100 transition" />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white/95">
                    <Droplets className="w-4 h-4 text-cyan-400" />
                    Water &amp; RH
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-mono text-white/45 tracking-wider">⠿ DRAG</span>
                    <span
                      className={`w-2 h-2 rounded-full ${evaluatedStatus.level === 'danger' ? 'bg-rose-500 animate-pulse' : 'bg-cyan-400'
                        }`}
                    />
                  </div>
                </div>

                <p className="text-[11px] text-white/70 font-medium mt-0.5 truncate">
                  {evaluatedStatus.label}
                </p>

                {/* Sparkline & Humidity Value */}
                <div className="flex items-center justify-between my-3">
                  <div className="flex items-end gap-1.5 h-5">
                    <span className="w-1.5 h-3 bg-lime-400 rounded-sm" />
                    <span className="w-1.5 h-4 bg-lime-400 rounded-sm" />
                    <span className="w-1.5 h-2.5 bg-emerald-400 rounded-sm" />
                    <span className="w-1.5 h-3.5 bg-amber-400 rounded-sm" />
                    <span
                      className={`w-1.5 h-5 rounded-sm ${evaluatedStatus.level === 'danger' ? 'bg-rose-500' : 'bg-cyan-400'
                        }`}
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cyan-400" />
                    <span className="text-xl sm:text-2xl font-black tracking-tight text-white font-mono tabular-nums">
                      {currentHum.toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2 mt-3 text-[11px] font-bold">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleFan();
                    }}
                    className={`py-2 px-2.5 rounded-xl text-white shadow-md flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer ${fanOn
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700'
                      : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700'
                      }`}
                  >
                    <Fan className={`w-3.5 h-3.5 ${fanOn ? 'fan-running' : ''}`} />
                    <span>{fanOn ? 'Blower ON' : 'Start Fan'}</span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      showToast('Notifikasi kelembapan ditunda 60 menit');
                    }}
                    className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 border border-white/15 flex items-center justify-center gap-1 transition active:scale-95 cursor-pointer"
                  >
                    <span>✕</span> Snooze
                  </button>
                </div>
              </div>

              {/* Bottom-Left Map Zoom & Layer Controls */}
              <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2">
                <div className="flex flex-col bg-white/85 backdrop-blur-md rounded-2xl p-1 shadow-lg border border-white/75">
                  <button
                    onClick={() => {
                      const next = Math.min(1.45, Number((mapZoom + 0.15).toFixed(2)));
                      setMapZoom(next);
                      showToast(`Zoom Peta: ${Math.round(next * 100)}%`);
                    }}
                    className="w-8 h-8 flex items-center justify-center hover:bg-slate-200/75 rounded-xl text-slate-800 transition cursor-pointer"
                    aria-label="Zoom In"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <div className="w-full h-px bg-slate-200/80" />
                  <button
                    onClick={() => {
                      const next = Math.max(1.0, Number((mapZoom - 0.15).toFixed(2)));
                      setMapZoom(next);
                      showToast(`Zoom Peta: ${Math.round(next * 100)}%`);
                    }}
                    className="w-8 h-8 flex items-center justify-center hover:bg-slate-200/75 rounded-xl text-slate-800 transition cursor-pointer"
                    aria-label="Zoom Out"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={() => {
                    const nextLayer = !showNdviLayer;
                    setShowNdviLayer(nextLayer);
                    showToast(nextLayer ? 'Layer NDVI Thermal Aktif' : 'Layer NDVI Disembunyikan');
                  }}
                  className={`w-10 h-10 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg border transition cursor-pointer ${showNdviLayer
                    ? 'bg-[#B5EA3A] text-slate-900 border-lime-500/40'
                    : 'bg-white/85 text-slate-700 border-white/75 hover:bg-white'
                    }`}
                  title="Toggle Layer NDVI Thermal"
                  aria-label="Toggle NDVI Layer"
                >
                  <Layers className="w-4 h-4" />
                </button>
              </div>

              {/* Bottom-Right Mini-Map Inset (Click to reset zoom & card position) */}
              <button
                type="button"
                onClick={() => {
                  setMapZoom(1);
                  setDragPos({ x: 0, y: 0 });
                  showToast('Posisi peta & kartu direset');
                }}
                className="hidden sm:block absolute bottom-4 right-4 z-20 w-24 h-24 rounded-2xl overflow-hidden border-2 border-white/85 shadow-2xl backdrop-blur-md group/mini cursor-pointer"
                title="Klik untuk reset zoom & posisi kartu"
              >
                <img
                  src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=300&q=70"
                  className="w-full h-full object-cover group-hover/mini:scale-105 transition-transform"
                  alt="Mini map viewport"
                />
                <div className="absolute inset-0 m-auto w-10 h-10 border-2 border-white/90 rounded-lg bg-white/10 backdrop-brightness-125" />
              </button>
            </div>
          </div>
        )}

        {/* VIEW: SENSOR IOT DETAIL */}
        {activeView === 'sensor' && (
          <div className="space-y-4">
            <TrendsChart
              telemetryHistory={telemetryHistory}
              onRangeChange={setTimeRange}
              currentRange={timeRange}
            />
          </div>
        )}

        {/* VIEW: CULTURAL REMINDERS & ALERTS */}
        {activeView === 'culture' && (
          <div className="space-y-5">
            <div className="glass-card p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#1E5336] flex items-center justify-center text-white shadow-sm shrink-0">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                      Pilihan Bahasa &amp; Tata Kelola Lumbung
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Pilih bahasa tampilan dan rujukan kearifan lokal Nusantara untuk peringatan mikroklimat
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold px-3.5 py-1 rounded-full bg-[#B5EA3A]/65 text-slate-900 self-start sm:self-auto border border-[#B5EA3A]">
                  Aktif: {localeData?.profiles?.[cultureProfile]?.name || 'Bahasa Indonesia (Standar)'}
                </span>
              </div>

              {/* 4 Pilihan Profil Bahasa */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    id: 'indonesia',
                    code: 'ID',
                    title: 'Bahasa Indonesia',
                    subtitle: 'Standar & Modern',
                    granary: 'Lumbung Pangan',
                    desc: 'Manajemen pascapanen formal dengan terminologi baku nasional.'
                  },
                  {
                    id: 'indonesia_desa',
                    code: 'DESA',
                    title: 'Indonesia Desa',
                    subtitle: 'Lugas & Praktis',
                    granary: 'Lumbung Pangan',
                    desc: 'Instruksi langsung dan sederhana tanpa istilah teknis berbelit.'
                  },
                  {
                    id: 'sunda',
                    code: 'SUNDA',
                    title: 'Kearifan Pasundan',
                    subtitle: 'Tradisi Sunda',
                    granary: 'Leuit Adat',
                    desc: 'Disarikan dari filosofi Leuit Adat Kasepuhan Banten Kidul & Ciptagelar.'
                  },
                  {
                    id: 'jawa',
                    code: 'JAWA',
                    title: 'Kearifan Kejawen',
                    subtitle: 'Tradisi Jawa',
                    granary: 'Gedhong Pantun',
                    desc: 'Disarikan saking tradisi lumbung ageng lan pranata mangsa Jawa.'
                  }
                ].map((item) => {
                  const isSelected = cultureProfile === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleCultureProfileChange(item.id)}
                      className={`p-4 rounded-2xl text-left transition-all duration-200 border flex flex-col justify-between cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${isSelected
                        ? 'bg-emerald-50/90 border-[#1E5336] ring-2 ring-[#1E5336]/15 shadow-md'
                        : 'glass-tile glass-tile-hover'
                        }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-2">
                          <span className="text-[10px] font-bold font-mono tracking-wider px-2 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200/80">
                            {item.code}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#1E5336] text-white">
                              Terpilih
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                          {item.title}
                        </h4>
                        <span className="text-[11px] font-bold text-[#1E5336] block">
                          {item.subtitle}
                        </span>
                        <p className="text-[11px] text-slate-500 font-medium mt-1.5 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[10px] text-slate-600 font-mono">
                        <span>Sebutan:</span>
                        <strong className="text-slate-900">{item.granary}</strong>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <AlertsList alerts={alerts} />
              <TraditionReminders profileData={localeData?.profiles?.[cultureProfile]} />
            </div>
          </div>
        )}

        {/* VIEW: FINANCIAL ECONOMICS */}
        {activeView === 'finance' && (
          <div className="space-y-4">
            <EconomicsPanel economics={economics} siloInfo={selectedSilo} />
          </div>
        )}
      </main>

      {/* ================= ADMIN PROFILE INFO POPUP ================= */}
      {showProfilePopup && (
        <div
          onClick={() => setShowProfilePopup(false)}
          className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-md flex items-end sm:items-center lg:items-end justify-center lg:justify-start p-4 pb-20 sm:pb-4 lg:pl-24 lg:pb-7 transition-all"
          role="dialog"
          aria-modal="true"
          aria-label="Informasi Admin Silo-Guard"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-gradient-to-br from-white/95 via-[#F4F7F8]/95 to-[#E3EBED]/95 backdrop-blur-xl border border-white/95 shadow-[0_24px_50px_-12px_rgba(27,36,40,0.32)] p-5 text-slate-800"
          >
            {/* Popup Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200/70">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#1E5336] text-white flex items-center justify-center shadow-md shrink-0">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-extrabold text-slate-900">Pengelola Lumbung</h3>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#B5EA3A] text-slate-900">
                      <ShieldCheck className="w-3 h-3" />
                      Aktif
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    Admin Silo-Guard • Operator Utama
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowProfilePopup(false)}
                className="w-8 h-8 rounded-full hover:bg-white text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
                aria-label="Tutup popup admin"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Admin Session Details */}
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="glass-tile p-3 flex items-center justify-between gap-2">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <Warehouse className="w-3.5 h-3.5 text-[#1E5336]" />
                  Unit Aktif
                </span>
                <span className="font-bold text-slate-900 text-right truncate max-w-[190px]">
                  {selectedSilo?.nama || 'Leuit Pangraksa Sri 01'}
                </span>
              </div>

              <div className="glass-tile p-3 flex items-center justify-between gap-2">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#1E5336]" />
                  Lokasi Lumbung
                </span>
                <span className="font-semibold text-slate-800 text-right truncate max-w-[190px]">
                  {selectedSilo?.lokasi || 'Kasepuhan Ciptagelar, Sukabumi'}
                </span>
              </div>

              <div className="glass-tile p-3 flex items-center justify-between gap-2">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-[#1E5336]" />
                  Status Koneksi
                </span>
                <span
                  className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${isLiveDeviceActive
                    ? 'bg-emerald-100 text-[#1E5336]'
                    : isOnline
                      ? 'bg-[#B5EA3A]/50 text-slate-900'
                      : 'bg-rose-100 text-rose-700'
                    }`}
                >
                  {isLiveDeviceActive ? 'ESP32 Wokwi Live' : isOnline ? 'Stream Siaga' : 'Offline'}
                </span>
              </div>

              <div className="glass-tile p-3 flex items-center justify-between gap-2">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#1E5336]" />
                  Tata Kelola Bahasa
                </span>
                <span className="font-semibold text-slate-800 text-right truncate max-w-[175px]">
                  {CULTURE_OPTIONS.find((c) => c.id === cultureProfile)?.label}
                </span>
              </div>

              <div className="glass-tile p-3 flex items-center justify-between gap-2">
                <span className="text-slate-500 font-medium">Hak Akses</span>
                <span className="font-mono text-[11px] font-bold text-[#1E5336]">
                  Monitoring • Kipas • Simulasi
                </span>
              </div>
            </div>

            {/* Footer Quick Actions */}
            <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowProfilePopup(false);
                  setActiveView('culture');
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-[#1E5336] hover:bg-[#163f28] text-white text-xs font-bold transition cursor-pointer"
              >
                Atur Bahasa &amp; Adat
              </button>
              <button
                type="button"
                onClick={() => setShowProfilePopup(false)}
                className="py-2 px-4 rounded-xl glass-pill text-xs font-bold text-slate-700 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
