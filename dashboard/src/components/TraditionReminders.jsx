import { BookOpen, AlertCircle, CalendarCheck } from 'lucide-react';

export default function TraditionReminders({ profileData }) {
  const reminders = profileData?.cultural_reminders || [
    'Lakukan pemeriksaan fisik lumbung setiap pagi untuk memastikan pertukaran udara segar.',
    'Hindari menutup rapat ventilasi jika gabah baru saja dimasukkan dari panen.',
    'Jika tercium aroma apek atau asam, segera jemur ulang gabah pada cuaca cerah.'
  ];
  const disclaimer = profileData?.disclaimer || 'Konten kearifan lokal berstatus panduan awal.';
  const profileName = profileData?.name || 'Bahasa Indonesia';

  return (
    <div className="glass-card p-5 sm:p-6 flex flex-col h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/70">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#1E5336]/10 text-[#1E5336] border border-[#1E5336]/15 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
              Tata Kelola &amp; Pengingat Lumbung
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Pedoman agronomi &amp; kearifan penyimpanan gabah
            </p>
          </div>
        </div>
        <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#B5EA3A]/60 text-slate-900 border border-[#B5EA3A] self-start sm:self-auto shrink-0">
          {profileName}
        </span>
      </div>

      {/* Banner Disclaimer Validasi Adat */}
      <div className="my-4 p-3.5 rounded-2xl bg-amber-50/85 border border-amber-200/80 flex items-start gap-2.5 text-xs text-amber-900">
        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong className="font-bold text-amber-950">Pemberitahuan Status Budaya: </strong>
          <span>{disclaimer}</span>
        </div>
      </div>

      {/* Daftar Pengingat Tradisi */}
      <div className="space-y-3 flex-1">
        {reminders.map((reminder, idx) => (
          <div
            key={idx}
            className="p-3.5 glass-tile glass-tile-hover flex items-start gap-3"
          >
            <div className="p-2 rounded-xl bg-[#1E5336]/10 text-[#1E5336] shrink-0 mt-0.5">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed">
                {reminder}
              </p>
              <span className="text-[11px] text-slate-500 font-medium block mt-1">
                Kearifan agronomi lumbung pangan tradisi
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
