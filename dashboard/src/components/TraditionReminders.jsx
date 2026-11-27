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
    <div className="editorial-panel p-5 sm:p-6 flex flex-col h-full animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-black/[0.06]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#EDF3EE] text-[#234232] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-medium text-[#1A211D]">
              Tata Kelola &amp; Pengingat Lumbung
            </h3>
            <p className="text-xs text-[#7B847E]">Pedoman agronomi &amp; kearifan penyimpanan gabah</p>
          </div>
        </div>
        <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#EDF3EE] text-[#234232] self-start sm:self-auto shrink-0">
          {profileName}
        </span>
      </div>

      <div className="my-4 p-3.5 rounded-xl bg-[#FBF4E6] border border-[#EBD8B2] flex items-start gap-2.5 text-xs text-[#6B4E1B]">
        <AlertCircle className="w-4 h-4 text-[#C58E2B] shrink-0 mt-0.5" />
        <div>
          <strong className="font-semibold">Pemberitahuan Status Budaya: </strong>
          <span>{disclaimer}</span>
        </div>
      </div>

      <div className="space-y-2.5 flex-1">
        {reminders.map((reminder, idx) => (
          <div
            key={idx}
            className="p-3.5 rounded-xl bg-[#FAF9F5] hover:bg-white border border-black/[0.05] flex items-start gap-3 transition"
          >
            <div className="p-2 rounded-lg bg-[#EDF3EE] text-[#234232] shrink-0 mt-0.5">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#1A211D] leading-relaxed">
                {reminder}
              </p>
              <span className="text-[11px] text-[#7B847E] block mt-1">
                Kearifan agronomi lumbung pangan tradisi
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
