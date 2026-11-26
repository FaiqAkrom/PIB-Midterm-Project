import { useState } from 'react';
import { Bell, AlertTriangle, ShieldCheck, Flame, ChevronDown, ChevronUp, Terminal } from 'lucide-react';

export default function AlertsList({ alerts = [] }) {
  const [expandedId, setExpandedId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const formatTimestamp = (ts) => {
    if (!ts) return '';
    const date = new Date(ts);
    return (
      date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }) + ' WIB'
    );
  };

  return (
    <div className="glass-card p-5 sm:p-6 flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/70">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#1E5336]/10 text-[#1E5336] border border-[#1E5336]/15 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
              Catatan Peringatan &amp; Kondisi Lumbung
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Histori alarm dan respon tata kelola lumbung
            </p>
          </div>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full glass-pill text-slate-700 shrink-0">
          {alerts.length} Riwayat
        </span>
      </div>

      <div className="mt-4 space-y-3 max-h-[26rem] overflow-y-auto pr-1 flex-1">
        {alerts.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs glass-tile">
            <ShieldCheck className="w-9 h-9 mx-auto text-emerald-500 mb-2.5 opacity-80" />
            <p className="font-semibold text-slate-700">Lumbung dalam keadaan aman dan optimal</p>
            <p className="mt-0.5 text-slate-500">Belum ada peringatan anomali tercatat.</p>
          </div>
        ) : (
          alerts.map((alert) => {
            const isBahaya = alert.level === 'bahaya';
            const isWaspada = alert.level === 'waspada';
            const itemKey = alert.id || alert.created_at;
            const isExpanded = expandedId === itemKey;

            return (
              <div
                key={itemKey}
                className={`p-3.5 rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md bg-gradient-to-br from-white/85 ${isBahaya
                  ? 'to-rose-50/90 border-rose-200/80 hover:to-rose-100/80 hover:border-rose-300'
                  : isWaspada
                    ? 'to-amber-50/90 border-amber-200/80 hover:to-amber-100/80 hover:border-amber-300'
                    : 'to-emerald-50/90 border-emerald-200/80 hover:to-emerald-100/80 hover:border-emerald-300'
                  }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-xl shrink-0 mt-0.5 ${isBahaya
                        ? 'bg-rose-100 text-rose-600'
                        : isWaspada
                          ? 'bg-amber-100 text-amber-600'
                          : 'bg-emerald-100 text-emerald-600'
                        }`}
                    >
                      {isBahaya ? (
                        <Flame className="w-4 h-4" />
                      ) : isWaspada ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : (
                        <ShieldCheck className="w-4 h-4" />
                      )}
                    </div>

                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug">
                        {alert.pesan_lokal || alert.pesan_teknis || 'Kondisi stabil'}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-500">
                        <span
                          className={`font-bold uppercase text-[10px] px-2 py-0.5 rounded-full ${isBahaya
                            ? 'bg-rose-100 text-rose-700'
                            : isWaspada
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-700'
                            }`}
                        >
                          {alert.level || 'Info'}
                        </span>
                        <span>•</span>
                        <span className="font-mono">{formatTimestamp(alert.created_at)}</span>
                        {alert.jenis && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-slate-600">{alert.jenis}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {alert.pesan_teknis && (
                    <button
                      onClick={() => toggleExpand(itemKey)}
                      className="p-1.5 rounded-full hover:bg-white/70 text-slate-500 hover:text-slate-900 transition cursor-pointer shrink-0"
                      title="Lihat pesan teknis instrumen"
                      aria-label="Toggle detail telemetri"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  )}
                </div>

                {isExpanded && alert.pesan_teknis && (
                  <div className="mt-3 pt-2.5 flex items-start gap-2 text-xs font-mono text-slate-600 bg-white/80 p-3 rounded-xl border border-white select-text">
                    <Terminal className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-slate-900 block font-sans text-[11px] mb-0.5">
                        Telemetri Sensor:
                      </strong>
                      <span>{alert.pesan_teknis}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
