import { useState } from 'react';
import { DollarSign, ShieldAlert, Sparkles, TrendingDown, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

export default function EconomicsPanel({ economics = {}, siloInfo = {} }) {
  const [showFormula, setShowFormula] = useState(false);

  const riskScore = economics.risk_score ?? 10;
  const susutPersen = economics.est_susut_persen ?? 0.05;
  const susutKg = economics.est_susut_kg ?? 2.5;
  const kerugianRp = economics.est_kerugian_rp ?? 33750;
  const dicegahRp = economics.est_dicegah_rp ?? 120000;
  const stokKg = siloInfo.stok_kg || economics.stok_kg || 5000;
  const hargaPerKg = siloInfo.harga_per_kg || economics.harga_per_kg || 13500;

  const formatRp = (num) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(num);
  };

  return (
    <div className="glass-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/70">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#1E5336]/10 text-[#1E5336] border border-[#1E5336]/15 flex items-center justify-center shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                Analisis Risiko Ekonomi Komoditas
              </h3>
              <span className="text-[10px] uppercase font-extrabold px-2.5 py-0.5 rounded-full bg-[#B5EA3A] text-slate-900">
                Estimasi Simulasi
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Komoditas: <strong className="text-slate-800">{siloInfo.komoditas || 'Padi Ciherang'}</strong>
              <span className="mx-1.5 text-slate-300">•</span>
              Total Stok: <strong className="text-slate-800 font-mono">{stokKg.toLocaleString('id-ID')} kg</strong>
              <span className="mx-1.5 text-slate-300">•</span>
              Acuan GKP: <strong className="text-slate-800 font-mono">{formatRp(hargaPerKg)}/kg</strong>
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowFormula(!showFormula)}
          className="text-xs font-semibold text-slate-700 hover:text-slate-950 flex items-center gap-1.5 self-start sm:self-auto py-2 px-3.5 rounded-full glass-pill hover:bg-white transition cursor-pointer shrink-0"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#1E5336]" />
          <span>{showFormula ? 'Tutup Rumus' : 'Lihat Rumus Matematis'}</span>
          {showFormula ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Rincian Rumus Transparan (Collapsible) */}
      {showFormula && (
        <div className="my-4 p-4 rounded-2xl glass-tile text-xs text-slate-600 space-y-2">
          <p className="font-bold text-[#1E5336]">
            Model Matematis Susut Pascapanen (Empirical Degradation Model):
          </p>
          <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
            <li>
              <strong className="text-slate-800">Laju Susut Dasar:</strong> 0.002%/jam (Aman, Risk ≤ 30), 0.04%/jam (Waspada, 31–60), 0.20%/jam (Bahaya, &gt; 60).
            </li>
            <li>
              <strong className="text-slate-800">Akselerasi Non-Linier:</strong> Laju bruto meningkat dengan faktor keparahan <span className="font-mono text-slate-800">((Risk / 100)^1.5 × 2.5 × 0.15)</span>.
            </li>
            <li>
              <strong className="text-slate-800">Efektivitas Mitigasi Kipas:</strong> Menekan laju susut sebesar <span className="font-mono font-bold text-[#1E5336]">70%</span> saat kipas aktif pada kondisi Risk &gt; 30.
            </li>
            <li>
              <strong className="text-slate-800">Akumulasi Harian:</strong> Δ Susut Bobot (kg) × Harga Komoditas per kg, otomatis direset setiap pergantian hari kalender.
            </li>
          </ul>
        </div>
      )}

      {/* 4 Kolom Metrik Ekonomi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
        {/* 1. Skor Risiko Gabah */}
        <div className="p-4 glass-tile glass-tile-hover flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Skor Risiko Kerusakan</span>
            <span className="w-7 h-7 rounded-xl bg-amber-100/80 text-amber-600 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3">
            <span
              className={`text-2xl sm:text-3xl font-extrabold font-mono tabular-nums ${riskScore > 60
                ? 'text-rose-600'
                : riskScore > 30
                  ? 'text-amber-600'
                  : 'text-emerald-600'
                }`}
            >
              {riskScore.toFixed(0)}
              <span className="text-sm font-semibold text-slate-400"> / 100</span>
            </span>
          </div>
          <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${riskScore > 60 ? 'bg-rose-500' : riskScore > 30 ? 'bg-amber-500' : 'bg-[#B5EA3A]'
                }`}
              style={{ width: `${Math.min(100, Math.max(4, riskScore))}%` }}
            />
          </div>
        </div>

        {/* 2. Estimasi Susut Bobot (%) */}
        <div className="p-4 glass-tile glass-tile-hover flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Estimasi Susut Bobot</span>
            <span className="w-7 h-7 rounded-xl bg-orange-100/80 text-orange-600 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
              {susutPersen.toFixed(2)}
              <span className="text-sm font-semibold text-slate-400"> %</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-mono">
            Setara: <strong className="text-slate-800">{susutKg.toFixed(2)} kg</strong> gabah
          </p>
        </div>

        {/* 3. Estimasi Kerugian Finansial (Rp) */}
        <div className="p-4 rounded-[1.125rem] bg-gradient-to-br from-white/85 to-rose-50/95 border border-rose-200/80 shadow-sm flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:to-rose-100/80 hover:border-rose-300">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
            <span>Potensi Kerugian Berjalan</span>
            <span className="w-7 h-7 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3">
            <span className="text-xl sm:text-2xl font-extrabold text-rose-600 font-mono tabular-nums">
              {formatRp(kerugianRp)}
            </span>
          </div>
          <p className="text-[11px] font-medium text-rose-700">
            {kerugianRp > 100000 ? 'Kerugian perlu mitigasi cepat!' : 'Dalam toleransi alami harian'}
          </p>
        </div>

        {/* 4. Nilai Finansial Yang Berhasil Dicegah (Rp) */}
        <div className="p-4 rounded-[1.125rem] bg-gradient-to-br from-white/85 to-emerald-50/95 border border-emerald-200/80 shadow-sm flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:to-emerald-100/80 hover:border-emerald-300">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1E5336]">
            <span>Nilai Berhasil Dicegah</span>
            <span className="w-7 h-7 rounded-xl bg-[#B5EA3A]/50 text-[#1E5336] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3">
            <span className="text-xl sm:text-2xl font-extrabold text-emerald-700 font-mono tabular-nums">
              {formatRp(dicegahRp)}
            </span>
          </div>
          <p className="text-[11px] font-medium text-emerald-800">
            Hasil otomatisasi sirkulasi kipas
          </p>
        </div>
      </div>

      <p className="mt-4 pt-3 border-t border-white/70 text-[11px] text-slate-500">
        * {economics.disclaimer || 'Angka merupakan estimasi simulasi berbasis model susut pascapanen, bukan timbangan riil laboratorium.'}
      </p>
    </div>
  );
}
