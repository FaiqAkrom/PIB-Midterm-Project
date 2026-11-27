import { useState } from 'react';
import { Bell, AlertTriangle, ShieldCheck, Flame, ChevronDown, ChevronUp, Terminal } from 'lucide-react';

export default function AlertsList({ alerts = [] }) {
  const [expandedId, setExpandedId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const formatTimestamp = (ts) => {
    if (!ts) return '';
    return (
      new Date(ts).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }) + ' WIB'
    );
  };

  return (
    <div className="editorial-panel p-5 sm:p-6 flex flex-col h-full animate-fade-up">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-black/[0.06]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#EDF3EE] text-[#234232] flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-medium text-[#1A211D]">
              Catatan Peringatan &amp; Kondisi Lumbung
            </h3>
            <p className="text-xs text-[#7B847E]">Histori alarm dan respon tata kelola</p>
          </div>
        </div>
        <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-[#F1F0EC] text-[#4A554E]">
          {alerts.length}
        </span>
      </div>

      <div className="mt-4 space-y-2.5 max-h-[26rem] overflow-y-auto pr-1 flex-1">
        {alerts.length === 0 ? (
          <div className="py-12 text-center text-[#7B847E] text-xs bg-[#F6F5F1] rounded-xl border border-black/[0.04]">
            <ShieldCheck className="w-8 h-8 mx-auto text-[#3C7A57] mb-2 opacity-75" />
            <p className="font-semibold text-[#1A211D]">Lumbung dalam keadaan aman dan optimal</p>
            <p className="mt-0.5">Belum ada peringatan anomali tercatat.</p>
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
                className="p-3.5 rounded-xl bg-[#FAF9F5] hover:bg-white border border-black/[0.06] transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                        isBahaya
                          ? 'bg-rose-100 text-[#C95D4B]'
                          : isWaspada
                          ? 'bg-amber-100 text-[#B68523]'
                          : 'bg-[#EDF3EE] text-[#234232]'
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
                      <p className="text-xs sm:text-sm font-medium text-[#1A211D] leading-snug">
                        {alert.pesan_lokal || alert.pesan_teknis || 'Kondisi stabil'}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-[#7B847E]">
                        <span
                          className={`font-semibold uppercase text-[10px] px-2 py-0.5 rounded-full ${
                            isBahaya
                              ? 'bg-rose-100 text-[#C95D4B]'
                              : isWaspada
                              ? 'bg-amber-100 text-[#B68523]'
                              : 'bg-[#EDF3EE] text-[#234232]'
                          }`}
                        >
                          {alert.level || 'Info'}
                        </span>
                        <span>•</span>
                        <span className="font-mono">{formatTimestamp(alert.created_at)}</span>
                        {alert.jenis && (
                          <>
                            <span>•</span>
                            <span className="font-mono">{alert.jenis}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {alert.pesan_teknis && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(itemKey)}
                      className="p-1.5 rounded-lg hover:bg-[#ECEBE6] text-[#7B847E] hover:text-[#1A211D] transition cursor-pointer shrink-0"
                      title="Lihat pesan teknis instrumen"
                      aria-label="Toggle detail telemetri"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  )}
                </div>

                {isExpanded && alert.pesan_teknis && (
                  <div className="mt-3 flex items-start gap-2 text-xs font-mono text-[#4A554E] bg-white p-3 rounded-lg border border-black/[0.06]">
                    <Terminal className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#7B847E]" />
                    <div>
                      <strong className="text-[#1A211D] block font-sans text-[11px] mb-0.5">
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
