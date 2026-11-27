import { useState } from 'react';
import { DollarSign, ShieldAlert, Sparkles, TrendingDown, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { SYSTEM_DISCLAIMER } from '../data/siloDefaults';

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
    <div className="editorial-panel p-5 sm:p-7 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-black/[0.06]">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EDF3EE] text-[#234232] flex items-center justify-center shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-medium tracking-tight text-[#1A211D]">
                Analisis Risiko Ekonomi Komoditas
              </h2>
              <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#D4F322] text-[#1A211D]">
                Estimasi Simulasi
              </span>
            </div>
            <p className="text-xs text-[#7B847E] mt-1">
              Komoditas: <strong className="text-[#1A211D]">{siloInfo.komoditas || 'Padi Ciherang'}</strong>
              <span className="mx-1.5">•</span>
              Stok: <strong className="text-[#1A211D] font-mono">{stokKg.toLocaleString('id-ID')} kg</strong>
              <span className="mx-1.5">•</span>
              Acuan GKP: <strong className="text-[#1A211D] font-mono">{formatRp(hargaPerKg)}/kg</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowFormula(!showFormula)}
          className="text-xs font-semibold text-[#1A211D] hover:bg-[#ECEBE6] flex items-center gap-1.5 self-start sm:self-auto py-2 px-3.5 rounded-full bg-[#F1F0EC] border border-black/[0.06] transition cursor-pointer shrink-0"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#234232]" />
          <span>{showFormula ? 'Tutup Rumus' : 'Lihat Rumus Matematis'}</span>
          {showFormula ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {showFormula && (
        <div className="my-4 p-4 rounded-xl bg-[#F6F5F1] border border-black/[0.06] text-xs text-[#4A554E] space-y-2">
          <p className="font-bold text-[#234232]">
            Model Matematis Susut Pascapanen (Empirical Degradation Model):
          </p>
          <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
            <li>
              <strong className="text-[#1A211D]">Laju Susut Dasar:</strong> 0.002%/jam (Aman, Risk ≤ 30), 0.04%/jam (Waspada, 31–60), 0.20%/jam (Bahaya, &gt; 60).
            </li>
            <li>
              <strong className="text-[#1A211D]">Akselerasi Non-Linier:</strong> Laju bruto meningkat dengan faktor keparahan <span className="font-mono text-[#1A211D]">((Risk / 100)^1.5 × 2.5 × 0.15)</span>.
            </li>
            <li>
              <strong className="text-[#1A211D]">Efektivitas Mitigasi Kipas:</strong> Menekan laju susut sebesar <span className="font-mono font-bold text-[#234232]">70%</span> saat kipas aktif pada kondisi Risk &gt; 30.
            </li>
            <li>
              <strong className="text-[#1A211D]">Akumulasi Harian:</strong> Δ Susut Bobot (kg) × Harga Komoditas per kg, otomatis direset setiap pergantian hari kalender.
            </li>
          </ul>
        </div>
      )}

      {/* 4 Kolom Metrik Ekonomi dalam gaya Editorial Gradient */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
        <div className="metric-art-card grad-heart-age p-5 text-white flex flex-col justify-between min-h-[145px]">
          <div className="flex items-center justify-between text-xs text-white/85">
            <span>Skor Risiko Kerusakan</span>
            <ShieldAlert className="w-4 h-4 text-[#D4F322]" />
          </div>
          <div className="my-3 text-3xl font-light font-mono tabular-nums">
            {riskScore.toFixed(0)}
            <span className="text-sm text-white/75 ml-1">/ 100</span>
          </div>
          <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#D4F322] rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(4, riskScore))}%` }}
            />
          </div>
        </div>

        <div className="metric-art-card grad-blood-oxygen p-5 text-white flex flex-col justify-between min-h-[145px]">
          <div className="flex items-center justify-between text-xs text-white/90">
            <span>Estimasi Susut Bobot</span>
            <TrendingDown className="w-4 h-4 text-white" />
          </div>
          <div className="my-3 text-3xl font-light font-mono tabular-nums">
            {susutPersen.toFixed(2)}
            <span className="text-sm text-white/80 ml-1">%</span>
          </div>
          <p className="text-[11px] font-mono text-white/90">
            Setara: <strong>{susutKg.toFixed(2)} kg</strong> gabah
          </p>
        </div>

        <div className="metric-art-card grad-inflammation p-5 text-white flex flex-col justify-between min-h-[145px]">
          <div className="flex items-center justify-between text-xs text-white/90">
            <span>Potensi Kerugian Berjalan</span>
            <DollarSign className="w-4 h-4 text-white" />
          </div>
          <div className="my-3 text-2xl font-light font-mono tabular-nums">
            {formatRp(kerugianRp)}
          </div>
          <p className="text-[11px] text-white/85">
            {kerugianRp > 100000 ? 'Perlu mitigasi sirkulasi cepat' : 'Dalam toleransi alami harian'}
          </p>
        </div>

        <div className="metric-art-card grad-bloodwork p-5 text-white flex flex-col justify-between min-h-[145px]">
          <div className="flex items-center justify-between text-xs text-white/90">
            <span>Nilai Berhasil Dicegah</span>
            <Sparkles className="w-4 h-4 text-[#D4F322]" />
          </div>
          <div className="my-3 text-2xl font-light font-mono tabular-nums">
            {formatRp(dicegahRp)}
          </div>
          <p className="text-[11px] text-white/85">Hasil otomatisasi kipas ventilasi</p>
        </div>
      </div>

      <p className="mt-4 pt-3 border-t border-black/[0.06] text-[11px] text-[#7B847E]">
        * {economics.disclaimer || SYSTEM_DISCLAIMER}
      </p>
    </div>
  );
}
