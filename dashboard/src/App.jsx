import { useState, useEffect, useMemo, useRef } from 'react';
import { AlertTriangle, Globe, ArrowLeft } from 'lucide-react';
import Header from './components/Header';
import HumanHealthOverview from './components/HumanHealthOverview';
import HealthTimeline from './components/HealthTimeline';
import HeartAgeCard from './components/metrics/HeartAgeCard';
import BloodOxygenCard from './components/metrics/BloodOxygenCard';
import InflammationCard from './components/metrics/InflammationCard';
import MeasurementsCard from './components/metrics/MeasurementsCard';
import BloodworkCard from './components/metrics/BloodworkCard';
import InsightsCard from './components/metrics/InsightsCard';
import MetricDetailModal from './components/MetricDetailModal';
import ProfileModal from './components/ProfileModal';
import SettingsModal from './components/SettingsModal';
import TrendsChart from './components/TrendsChart';
import EconomicsPanel from './components/EconomicsPanel';
import AlertsList from './components/AlertsList';
import TraditionReminders from './components/TraditionReminders';
import { DEFAULT_SILOS, CULTURE_PROFILES, SYSTEM_DISCLAIMER } from './data/siloDefaults';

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

export default function App() {
  // Navigation View: 'farm' | 'sensor' | 'culture' | 'finance'
  const [activeView, setActiveView] = useState('farm');

  // Silo & Locale States
  const [silos, setSilos] = useState(DEFAULT_SILOS);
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

  // Modals & UI States
  const [isOnline, setIsOnline] = useState(true);
  const [timeRange, setTimeRange] = useState('1h');
  const [toastMessage, setToastMessage] = useState(null);
  const [activeDetailMetric, setActiveDetailMetric] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(Date.now());
  const [lastLiveTelemetryAt, setLastLiveTelemetryAt] = useState(null);
  const [simulationMode, setSimulationMode] = useState('auto');

  const manualTelemetryTimeoutRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const simulationModeRef = useRef(simulationMode);
  simulationModeRef.current = simulationMode;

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

  // Escape key closes open modals
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setActiveDetailMetric(null);
        setShowProfileModal(false);
        setShowSettingsModal(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const handleCultureProfileChange = async (newProfile) => {
    setCultureProfile(newProfile);
    try {
      localStorage.setItem('silo_culture_profile', newProfile);
    } catch {
      // ignore storage errors
    }

    const label = CULTURE_PROFILES.find((p) => p.id === newProfile)?.label || newProfile;
    showToast(`Bahasa dialihkan ke: ${label}`);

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
          if (
            latest.source !== 'simulator' &&
            latest.created_at &&
            Date.now() - new Date(latest.created_at).getTime() < 15000
          ) {
            setLastLiveTelemetryAt(new Date(latest.created_at).getTime());
          }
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

  const activeProfileObj = localeData?.profiles?.[cultureProfile];

  // Dynamic status evaluation aligned with Silo-Guard thresholds
  const evaluatedStatus = useMemo(() => {
    const levels = activeProfileObj?.levels;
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
        label: levels?.bahaya?.label || 'Bahaya (Kritis)'
      };
    } else if (isWarning) {
      return {
        level: 'warning',
        label: levels?.waspada?.label || 'Waspada'
      };
    }
    return {
      level: 'safe',
      label: levels?.aman?.label || 'Aman & Optimal'
    };
  }, [currentTemp, currentHum, currentGas, activeProfileObj]);

  const selectedSilo = silos.find((s) => s.id === selectedSiloId) || silos[0];
  const liveRiskScore = Math.min(100, Math.max(0, Number(economics?.risk_score ?? 10)));
  const manualRemainingMin = manualOverrideExpiresAt
    ? Math.max(0, Math.ceil((manualOverrideExpiresAt - currentTimeMs) / 60000))
    : null;

  const granaryTerm = activeProfileObj?.granary_term || 'Lumbung Pangan';
  const commodityTerm = activeProfileObj?.commodity_term || 'Gabah';
  const fanTerm = activeProfileObj?.fan_term || 'Kipas Ventilasi';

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
    }, 320);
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F1] text-[#1A211D]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-[#1A211D] text-white px-4 py-2 rounded-full text-xs font-medium shadow-lg z-50 whitespace-nowrap animate-fade-up">
          {toastMessage}
        </div>
      )}

      {/* Minimalist Top Bar */}
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        silos={silos}
        selectedSiloId={selectedSiloId}
        onSelectSilo={(id) => {
          setSelectedSiloId(id);
          showToast(`Lumbung dialihkan ke: ${id}`);
        }}
        alerts={alerts}
        onOpenProfile={() => setShowProfileModal(true)}
        onOpenSettings={() => setShowSettingsModal(true)}
      />

      {/* Main Page Container */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-7 py-5 sm:py-6 flex flex-col gap-5">
        {/* Sensor Fault Banner */}
        {!sensorOk && (
          <div className="flex items-center gap-3 bg-[#FDF1EF] border border-[#EBC7C0] text-[#943B2E] rounded-xl px-4 py-3 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Sensor Bermasalah!</strong> DHT22 gagal membaca — data suhu &amp; kelembapan saat ini adalah nilai fallback. Periksa perangkat.
            </span>
          </div>
        )}

        {/* ================= OVERVIEW VIEW (NEKA EDITORIAL ASYMMETRIC LAYOUT) ================= */}
        {activeView === 'farm' && (
          <div className="flex-1 flex flex-col justify-between gap-4 animate-fade-up">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-stretch flex-1">
              {/* Left Column: Granary Silhouette Overview + Horizontal Timeline */}
              <section className="lg:col-span-5 flex flex-col justify-between gap-4">
                <HumanHealthOverview
                  granaryTerm={granaryTerm}
                  fanTerm={fanTerm}
                  selectedSilo={selectedSilo}
                  temp={currentTemp}
                  humidity={currentHum}
                  gas={currentGas}
                  fanOn={fanOn}
                  isFanManual={isFanManual}
                  manualRemainingMin={manualRemainingMin}
                  onToggleFan={handleToggleFan}
                  onReleaseManual={handleReleaseManual}
                  onNavigateSensor={() => setActiveView('sensor')}
                  onToggleSimulator={() => setShowSettingsModal(true)}
                />

                <HealthTimeline
                  telemetryHistory={telemetryHistory}
                  onOpenTrends={() => setActiveView('sensor')}
                />
              </section>

              {/* Right Column: Framed Asymmetric Pastel Gradient Metric Grid */}
              <section className="lg:col-span-7 bg-white p-1.5 rounded-2xl border border-black/[0.06] shadow-editorial flex flex-col gap-1.5">
                {/* Top Asymmetric Grid: 1 Tall Left Card + 2 Stacked Right Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 flex-1">
                  <div className="sm:row-span-2">
                    <HeartAgeCard
                      riskScore={liveRiskScore}
                      riskLevelLabel={evaluatedStatus.label}
                      timeRange={timeRange}
                      onToggleRange={() => setTimeRange((prev) => (prev === '1h' ? '24h' : '1h'))}
                      onClick={() => setActiveDetailMetric('risk')}
                    />
                  </div>

                  <BloodOxygenCard
                    humidity={currentHum}
                    onClick={() => setActiveDetailMetric('humidity')}
                  />

                  <InflammationCard
                    susutPersen={economics?.est_susut_persen ?? 0.05}
                    susutKg={economics?.est_susut_kg ?? 2.5}
                    onClick={() => setActiveDetailMetric('shrinkage')}
                  />
                </div>

                {/* Bottom 3-Column Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  <MeasurementsCard
                    gas={currentGas}
                    onClick={() => setActiveDetailMetric('gas')}
                  />

                  <BloodworkCard
                    dicegahRp={economics?.est_dicegah_rp ?? 120000}
                    kerugianRp={economics?.est_kerugian_rp ?? 33750}
                    onClick={() => setActiveDetailMetric('economics')}
                  />

                  <InsightsCard
                    granaryTerm={granaryTerm}
                    commodityTerm={commodityTerm}
                    alertCount={alerts.length}
                    onClick={() => setActiveView('culture')}
                  />
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ================= SUB-VIEW: SENSOR IOT TRENDS ================= */}
        {activeView === 'sensor' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setActiveView('farm')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-black/[0.06] text-xs font-semibold text-[#4A554E] hover:text-[#1A211D] transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Overview
            </button>
            <TrendsChart
              telemetryHistory={telemetryHistory}
              onRangeChange={setTimeRange}
              currentRange={timeRange}
            />
          </div>
        )}

        {/* ================= SUB-VIEW: CULTURAL GOVERNANCE & ALERTS ================= */}
        {activeView === 'culture' && (
          <div className="space-y-5 animate-fade-up">
            <button
              type="button"
              onClick={() => setActiveView('farm')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-black/[0.06] text-xs font-semibold text-[#4A554E] hover:text-[#1A211D] transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Overview
            </button>

            <div className="editorial-panel p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#234232] flex items-center justify-center text-white shrink-0">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-medium text-[#1A211D]">
                      Pilihan Bahasa &amp; Tata Kelola Lumbung
                    </h2>
                    <p className="text-xs text-[#7B847E]">
                      Pilih bahasa tampilan dan rujukan kearifan lokal Nusantara untuk peringatan mikroklimat
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EDF3EE] text-[#234232] self-start sm:self-auto">
                  Aktif: {activeProfileObj?.name || 'Bahasa Indonesia (Standar)'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {CULTURE_PROFILES.map((item) => {
                  const isSelected = cultureProfile === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleCultureProfileChange(item.id)}
                      className={`p-4 rounded-xl text-left transition-all border flex flex-col justify-between cursor-pointer ${isSelected
                        ? 'bg-[#EDF3EE] border-[#234232] shadow-sm'
                        : 'bg-[#FAF9F5] hover:bg-white border-black/[0.06]'
                        }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-2">
                          <span className="text-[10px] font-bold font-mono tracking-wider px-2 py-0.5 rounded bg-white text-[#4A554E] border border-black/[0.06]">
                            {item.code}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#D4F322] text-[#1A211D]">
                              Terpilih
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-semibold text-[#1A211D] leading-snug">
                          {item.label}
                        </h4>
                        <span className="text-[11px] font-medium text-[#234232] block mt-0.5">
                          {item.subtitle}
                        </span>
                        <p className="text-[11px] text-[#7B847E] mt-1.5 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-black/[0.06] flex items-center justify-between text-[10px] text-[#7B847E] font-mono">
                        <span>Sebutan:</span>
                        <strong className="text-[#1A211D]">{item.granary}</strong>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <AlertsList alerts={alerts} />
              <TraditionReminders profileData={activeProfileObj} />
            </div>
          </div>
        )}

        {/* ================= SUB-VIEW: FINANCIAL ECONOMICS ================= */}
        {activeView === 'finance' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setActiveView('farm')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-black/[0.06] text-xs font-semibold text-[#4A554E] hover:text-[#1A211D] transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Overview
            </button>
            <EconomicsPanel economics={economics} siloInfo={selectedSilo} />
          </div>
        )}
      </main>

      {/* Full-Width Footer with Ambient Bottom IoT Connection Glow */}
      <footer
        className="relative w-full overflow-hidden border-t border-black/[0.05] mt-auto"
        title={
          isOnline && isLiveDeviceActive
            ? 'Backend terhubung dan menerima data real-time dari perangkat IoT'
            : 'Backend belum menerima sinyal real-time dari perangkat IoT'
        }
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-0 transition-all duration-700 ${
            isOnline && isLiveDeviceActive
              ? 'footer-ambient-glow-connected'
              : 'footer-ambient-glow-disconnected'
          }`}
        />
        <div className="relative z-10 max-w-[1600px] mx-auto px-4 sm:px-7 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#5C6660]">
          <p className="leading-relaxed">{SYSTEM_DISCLAIMER}</p>
          <div className="flex items-center gap-3 shrink-0 font-medium">
            <span className="text-[#4A554E]">
              {selectedSilo?.nama} ({selectedSilo?.id})
            </span>
            <span className="text-black/20">•</span>
            <span
              className={`inline-flex items-center gap-1.5 ${
                isOnline && isLiveDeviceActive ? 'text-[#14532d] font-semibold' : 'text-[#5C6660]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full transition-all duration-500 ${
                  isOnline && isLiveDeviceActive
                    ? 'iot-dot-glow-connected animate-pulse'
                    : 'iot-dot-glow-disconnected'
                }`}
              />
              {isOnline && isLiveDeviceActive ? 'IoT Terhubung' : 'IoT Belum Terhubung'}
            </span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <MetricDetailModal
        metricKey={activeDetailMetric}
        onClose={() => setActiveDetailMetric(null)}
        telemetryHistory={telemetryHistory}
        currentTemp={currentTemp}
        currentHum={currentHum}
        currentGas={currentGas}
        economics={economics}
        evaluatedStatus={evaluatedStatus}
        timeRange={timeRange}
        onRangeChange={setTimeRange}
        onNavigateView={setActiveView}
      />

      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        selectedSilo={selectedSilo}
        isOnline={isOnline}
        isLiveDeviceActive={isLiveDeviceActive}
        cultureProfile={cultureProfile}
        onOpenCultureView={() => setActiveView('culture')}
      />

      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        silos={silos}
        selectedSiloId={selectedSiloId}
        onSelectSilo={(id) => {
          setSelectedSiloId(id);
          showToast(`Lumbung dialihkan ke: ${id}`);
        }}
        cultureProfile={cultureProfile}
        onChangeCultureProfile={handleCultureProfileChange}
        fanOn={fanOn}
        isFanManual={isFanManual}
        manualRemainingMin={manualRemainingMin}
        onToggleFan={handleToggleFan}
        onReleaseManual={handleReleaseManual}
        isLiveDeviceActive={isLiveDeviceActive}
        simulationMode={simulationMode}
        onToggleSimulationMode={() => {
          const nextMode = simulationMode === 'auto' ? 'manual' : 'auto';
          setSimulationMode(nextMode);
          showToast(
            nextMode === 'manual'
              ? 'Mode Manual Aktif (Override Wokwi)'
              : 'Terkunci kembali ke Stream Wokwi'
          );
        }}
        isSimulatorLocked={isSimulatorLocked}
        currentTemp={currentTemp}
        currentHum={currentHum}
        currentGas={currentGas}
        onChangeTemp={(val) => {
          setCurrentTemp(val);
          sendManualTelemetry(val, currentHum, currentGas);
        }}
        onChangeHum={(val) => {
          setCurrentHum(val);
          sendManualTelemetry(currentTemp, val, currentGas);
        }}
        onChangeGas={(val) => {
          setCurrentGas(val);
          sendManualTelemetry(currentTemp, currentHum, val);
        }}
        onApplyPreset={applyPreset}
      />
    </div>
  );
}
