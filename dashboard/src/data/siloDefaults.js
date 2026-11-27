/**
 * Konfigurasi default & metadata metrik Silo-Guard.
 * Seluruh nilai kesehatan lumbung di bawah ini berlabel estimasi/telemetri sistem.
 */

export const DEFAULT_SILOS = [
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
];

export const CULTURE_PROFILES = [
  {
    id: 'indonesia',
    code: 'ID',
    label: 'Bahasa Indonesia (Standar)',
    subtitle: 'Standar & Modern',
    granary: 'Lumbung Pangan',
    desc: 'Manajemen pascapanen formal dengan terminologi baku nasional.'
  },
  {
    id: 'indonesia_desa',
    code: 'DESA',
    label: 'Indonesia Desa (Lugas)',
    subtitle: 'Lugas & Praktis',
    granary: 'Lumbung Pangan',
    desc: 'Instruksi langsung dan sederhana tanpa istilah teknis berbelit.'
  },
  {
    id: 'sunda',
    code: 'SUNDA',
    label: 'Kearifan Pasundan (Sunda)',
    subtitle: 'Tradisi Sunda',
    granary: 'Leuit Adat',
    desc: 'Disarikan dari filosofi Leuit Adat Kasepuhan Banten Kidul & Ciptagelar.'
  },
  {
    id: 'jawa',
    code: 'JAWA',
    label: 'Kearifan Kejawen (Jawa)',
    subtitle: 'Tradisi Jawa',
    granary: 'Gedhong Pantun',
    desc: 'Disarikan saking tradisi lumbung ageng lan pranata mangsa Jawa.'
  }
];

export const METRIC_DESCRIPTIONS = {
  risk: {
    title: 'Skor Risiko Kerusakan Lumbung',
    unit: '/ 100',
    description:
      'Indeks komposit terbobot yang menghitung potensi kerusakan gabah berdasarkan Kelembapan (45%), Gas Pembusukan (30%), Suhu (25%), serta penalti lonjakan tren cepat (+12).'
  },
  humidity: {
    title: 'Kelembapan Relatif Ruang (RH)',
    unit: '%',
    description:
      'Mengukur kadar uap air udara di dalam lumbung melalui sensor DHT22. Kelembapan di atas 70% RH memicu penyerapan air oleh gabah dan pertumbuhan spora kapang.'
  },
  shrinkage: {
    title: 'Estimasi Susut Bobot Pascapanen',
    unit: '%',
    description:
      'Simulasi empiris kehilangan bobot komoditas akibat respirasi berlebih, penguapan, atau aktivitas mikroba. Nilai ditekan hingga 70% ketika kipas ventilasi aktif.'
  },
  gas: {
    title: 'Konsentrasi Gas Volatil Pembusukan',
    unit: 'ppm',
    description:
      'Deteksi gas organik volatil (CO₂, metana, etilen) melalui sensor MQ-2/MQ-135. Nilai ≥ 400 ppm menandakan bau apek awal dan ≥ 700 ppm menandakan pembusukan aktif.'
  },
  economics: {
    title: 'Nilai Ekonomi & Pencegahan Kerugian',
    unit: 'IDR',
    description:
      'Proyeksi simulasi kerugian finansial (Susut kg × Harga/kg) dibandingkan nilai kerugian yang berhasil dicegah berkat kerja otomatis kipas sirkulasi.'
  }
};

export const SYSTEM_DISCLAIMER =
  'Seluruh angka risiko, susut bobot, dan proyeksi finansial merupakan data telemetri prototipe dan estimasi simulasi matematis, bukan hasil uji laboratorium pangan atau timbangan gravimetri riil.';
