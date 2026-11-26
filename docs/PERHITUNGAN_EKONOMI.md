# Panduan & Spesifikasi Cara Kerja Perhitungan Ekonomi — Silo-Guard

Dokumen ini menjelaskan secara menyeluruh arsitektur, landasan agronomi, formula matematis, serta implementasi teknis dari modul kalkulasi ekonomi pascapanen pada sistem **Silo-Guard**.

---

## 1. Latar Belakang & Filosofi Desain

Pada penyimpanan komoditas pascapanen—khususnya padi dan gabah (*Oryza sativa*) seperti varietas Ciherang atau IR-64—kerusakan mikroklimat di dalam lumbung (*silo/leuit*) terjadi akibat interaksi tiga parameter kritis:
1. **Suhu Tinggi ($T$):** Mempercepat laju respirasi butir gabah dan mempercepat siklus hidup hama kumbang bubuk (*Sitophilus oryzae*).
2. **Kelembapan Relatif Tinggi ($RH$):** Memicu pertumbuhan jamur dan kapang penghasil mikotoksin (*Aspergillus flavus*, *Penicillium* sp.), serta memicu perkecambahan dini.
3. **Akumulasi Gas Volatil ($Gas$):** Gas etilen, $CO_2$, dan amonia merupakan indikator respirasi masif mikroba dan dekomposisi organik anaerobik ("panas lumbung" / *hot spots*).

Dampak fisik langsung dari kondisi di atas adalah **susut bobot (weight loss / shrinkage)** dan degradasi mutu (penurunan rendemen beras kepala).

> [!IMPORTANT]
> **Label Status: ESTIMASI SIMULASI**
> Semua kalkulasi finansial dan persentase susut dalam Silo-Guard adalah **estimasi indikatif berbasis model empiris degradasi**, bukan hasil timbangan gravimetri riil laboratorium pangan. Sistem ini dirancang untuk memberikan *early financial awareness* bagi petani atau pengelola lumbung agar segera mengambil tindakan mitigasi.

---

## 2. Parameter & Konfigurasi Dasar

Konfigurasi ekonomi didefinisikan pada file [`backend/src/economics.js`](file:///c:/Users/user/repos/silo-guard/backend/src/economics.js):

| Parameter | Simbol / Variabel | Nilai Default | Keterangan |
| :--- | :--- | :--- | :--- |
| **Kapasitas Stok** | $M_{\text{stok}}$ | `5.000 kg` (5 Ton) | Total gabah yang disimpan per unit lumbung |
| **Harga Acuan** | $P_{\text{harga}}$ | `Rp 13.500 / kg` | Acuan harga Gabah Kering Panen (GKP) / beras medium |
| **Susut Aman** | $R_{\text{safe}}$ | `0.002% / jam` | Laju susut fisiologis alami pada kondisi optimal |
| **Susut Waspada** | $R_{\text{warn}}$ | `0.04% / jam` | Laju susut saat kelembapan/suhu mulai tidak ideal |
| **Susut Bahaya** | $R_{\text{danger}}$ | `0.20% / jam` | Laju susut saat respirasi kapang & pembusukan aktif |
| **Efisiensi Kipas** | $\eta_{\text{fan}}$ | `0.70` (70%) | Efektivitas ventilasi dalam menekan laju susut |
| **Eksponen Risiko** | $k_{\text{exp}}$ | `1.5` | Non-linearitas percepatan kerusakan gabah |

---

## 3. Diagram Alur Perhitungan

```mermaid
flowchart TD
    A["Telemetri Masuk (Suhu, Lembap, Gas)"] --> B["Hitung Risk Score (0 - 100)"]
    B --> C["Tentukan Laju Susut Dasar (R_base)"]
    B --> D["Hitung Non-Linear Severity Multiplier"]
    C & D --> E["Laju Susut Bruto (R_gross %/jam)"]
    E --> F{"Status Kipas (fanOn) & Risk > 30?"}
    F -- "Ya" --> G["R_net = R_gross × (1 - 0.70)<br/>R_prevented = R_gross × 0.70"]
    F -- "Tidak" --> H["R_net = R_gross<br/>R_prevented = 0"]
    G & H --> I["Kalkulasi Delta Siklus (Δt menit)"]
    I --> J["Akumulasi Kerugian Hari Ini (Rp & kg)"]
    I --> K["Akumulasi Nilai Dicegah Hari Ini (Rp)"]
    J & K --> L["Simpan ke DB (loss_estimates) & Kirim ke Dashboard"]
```

---

## 4. Rumus Matematis Rinci

### Tahap 1: Skor Risiko Gabah ($Risk$)
Skor risiko komprehensif (0–100) dihitung secara terbobot dari ketiga sensor utama dengan mempertimbangkan deteksi anomali tren:

$$\text{Risk} = \min\left(100, \left(0.45 \times \text{Risk}_{\text{humidity}} + 0.30 \times \text{Risk}_{\text{gas}} + 0.25 \times \text{Risk}_{\text{temp}}\right) + \text{Penalti}_{\text{tren}}\right)$$

*Jika terdeteksi lonjakan cepat ($\Delta Gas > 50\text{ ppm/menit}$ atau $\Delta RH > 5\%$), penalti $+12$ poin ditambahkan ke skor risiko.*

---

### Tahap 2: Koefisien Laju Susut Dasar ($R_{\text{base}}$)
Tingkat keparahan mikroklimat mengaktifkan *base degradation rate* per jam:

$$R_{\text{base}} = \begin{cases} 
0.002\% / \text{jam}, & \text{jika } Risk \le 30 \text{ (Aman)} \\
0.040\% / \text{jam}, & \text{jika } 30 < Risk \le 60 \text{ (Waspada)} \\
0.200\% / \text{jam}, & \text{jika } Risk > 60 \text{ (Bahaya)}
\end{cases}$$

---

### Tahap 3: Model Percepatan Non-Linier ($Severity$)
Kerusakan pascapanen tidak bersifat linier; ketika pembusukan mikrobial dimulai, respirasi mikroba menghasilkan panas dan uap air tambahan (*self-heating effect*), yang mempercepat kerusakan secara eksponensial. Silo-Guard memodelkannya dengan:

$$\text{Severity} = \left(\frac{Risk}{100}\right)^{1.5} \times 2.5$$

Laju susut kotor/bruto per jam ($R_{\text{gross}}$) menjadi:

$$R_{\text{gross}} = R_{\text{base}} + (\text{Severity} \times 0.15) \quad [\% / \text{jam}]$$

---

### Tahap 4: Mitigasi Aktif Ventilasi Kipas ($R_{\text{net}}$ & $R_{\text{prevented}}$)
Ketika sistem otomasi mengaktifkan kipas sirkulasi/exhaust (`fanOn = true`) pada kondisi non-aman ($Risk > 30$):
- Aliran udara paksa membuang kantong udara lembap dan gas fermentasi keluar lumbung.
- Efisiensi mitigasi kipas adalah $\eta_{\text{fan}} = 70\%$.

$$\begin{aligned}
R_{\text{net}} &= \begin{cases} 
R_{\text{gross}} \times (1.0 - 0.70) = 0.30 \times R_{\text{gross}}, & \text{jika fanOn = true dan } Risk > 30 \\
R_{\text{gross}}, & \text{lainnya}
\end{cases} \\
R_{\text{prevented}} &= \max(0, R_{\text{gross}} - R_{\text{net}})
\end{aligned}$$

---

### Tahap 5: Perhitungan Inkremental Siklus ($\Delta$)
Setiap telemetri diterima dari sensor (interval $\Delta t$ menit, dikonversi ke jam $h = \frac{\Delta t}{60}$):

1. **Delta Susut Persentase:**
   $$\Delta \%_{\text{susut}} = R_{\text{net}} \times h$$

2. **Delta Susut Fisik (Kilogram):**
   $$\Delta Kg_{\text{susut}} = \frac{M_{\text{stok}} \times \Delta \%_{\text{susut}}}{100}$$

3. **Delta Kerugian Finansial (Rupiah):**
   $$\Delta Rp_{\text{rugi}} = \Delta Kg_{\text{susut}} \times P_{\text{harga}}$$

4. **Delta Nilai Kerugian Tercegah (Rupiah):**
   $$\Delta \%_{\text{dicegah}} = R_{\text{prevented}} \times h$$
   $$\Delta Kg_{\text{dicegah}} = \frac{M_{\text{stok}} \times \Delta \%_{\text{dicegah}}}{100}$$
   $$\Delta Rp_{\text{dicegah}} = \Delta Kg_{\text{dicegah}} \times P_{\text{harga}}$$

---

## 5. Akumulasi Harian & Mekanisme Fail-Safe

Kalkulasi ekonomi diimplementasikan secara kontinu di [`backend/src/server.js`](file:///c:/Users/user/repos/silo-guard/backend/src/server.js) dan [`backend/src/fanController.js`](file:///c:/Users/user/repos/silo-guard/backend/src/fanController.js):

### 1. Akumulasi Harian (Daily Cumulative Tracking)
Sepanjang hari kalender yang sama, nilai delta terus dijumlahkan:
```javascript
siloState.cumulativeLossRp += delta.deltaKerugianRp;
siloState.cumulativeSusutKg += delta.deltaSusutKg;
siloState.cumulativeDicegahRp += delta.deltaDicegahRp;
```

### 2. Reset Harian Tengah Malam (Midnight Auto-Reset)
Untuk mencegah akumulasi tak terbatas yang mendistorsi gambaran operasional harian, sistem melacak tanggal `YYYY-MM-DD`. Saat pergantian hari terjadi:
```javascript
if (state.cumulativeLossDate !== today) {
  state.cumulativeExposureMinutes = 0;
  state.cumulativeLossRp = 0;
  state.cumulativeSusutKg = 0;
  state.cumulativeDicegahRp = 0;
  state.cumulativeLossDate = today;
}
```

### 3. Pemulihan Pasca-Restart (Crash-Resilient State Recovery)
Jika server backend mati atau direstart di tengah hari, memori in-memory tidak hilang. Melalui method `initFromDbEstimate()`, sistem memeriksa tabel `loss_estimates` di database Supabase/SQLite:
- Jika ada entri tanggal hari ini, akumulasi `cumulativeLossRp`, `cumulativeSusutKg`, dan `cumulativeDicegahRp` dipulihkan kembali ke memori kerja sebelum telemetri berikutnya diproses.

---

## 6. Contoh Simulasi Numerik

Misalkan lumbung dengan kapasitas **5.000 kg** gabah kering panen berharga acuan **Rp 13.500/kg**:

### Skenario A: Kondisi Bahaya Tanpa Kipas
- **Kondisi:** Suhu 34°C, Kelembapan 82%, Gas 800 ppm $\rightarrow$ $Risk = 85$ (Bahaya).
- **Status Kipas:** Kipas MATI (`fanOn = false`).
- **Durasi Paparan:** 1 Jam ($h = 1.0$).

1. $R_{\text{base}} = 0.20\% / \text{jam}$.
2. $\text{Severity} = (85 / 100)^{1.5} \times 2.5 = (0.85)^{1.5} \times 2.5 \approx 0.783 \times 2.5 \approx 1.958$.
3. $R_{\text{gross}} = 0.20 + (1.958 \times 0.15) = 0.20 + 0.294 = 0.494\% / \text{jam}$.
4. Karena kipas mati: $R_{\text{net}} = 0.494\% / \text{jam}$, $R_{\text{prevented}} = 0$.
5. **Susut Bobot:**
   $$\Delta Kg = \frac{5.000 \times 0.494}{100} = 24.70\text{ kg}$$
6. **Kerugian Finansial:**
   $$\Delta Rp = 24.70\text{ kg} \times \text{Rp } 13.500 = \mathbf{\text{Rp } 333.450 / \text{jam}}$$
7. **Nilai Dicegah:** $\mathbf{\text{Rp } 0}$.

---

### Skenario B: Kondisi Bahaya Dengan Kipas Aktif
Menggunakan kondisi yang sama ($Risk = 85$, $R_{\text{gross}} = 0.494\% / \text{jam}$), namun **Kipas Otomatis MENYALA** (`fanOn = true`):

1. $R_{\text{net}} = 0.494\% \times (1 - 0.70) = 0.494\% \times 0.30 = 0.148\% / \text{jam}$.
2. $R_{\text{prevented}} = 0.494\% - 0.148\% = 0.346\% / \text{jam}$.
3. **Susut Bobot Bersih:**
   $$\Delta Kg_{\text{net}} = \frac{5.000 \times 0.148}{100} = 7.40\text{ kg}$$
4. **Kerugian Finansial Aktual:**
   $$\Delta Rp_{\text{rugi}} = 7.40\text{ kg} \times \text{Rp } 13.500 = \mathbf{\text{Rp } 99.900 / \text{jam}}$$
5. **Nilai Finansial Yang Berhasil Dicegah (Saved Value):**
   $$\Delta Kg_{\text{dicegah}} = \frac{5.000 \times 0.346}{100} = 17.30\text{ kg}$$
   $$\Delta Rp_{\text{dicegah}} = 17.30\text{ kg} \times \text{Rp } 13.500 = \mathbf{\text{Rp } 233.550 / \text{jam}}$$

> [!TIP]
> Dengan menyalanya ventilasi selama 1 jam pada kondisi kritis, petani berhasil menyelamatkan sekitar **17,3 kg gabah** atau senilai **Rp 233.550**, membuktikan *Return on Investment (ROI)* dari otomasi aktuator sistem Silo-Guard.

---

## 7. Penyajian pada Antarmuka Dashboard

Di sisi front-end ([`dashboard/src/components/EconomicsPanel.jsx`](file:///c:/Users/user/repos/silo-guard/dashboard/src/components/EconomicsPanel.jsx)), hasil kalkulasi disajikan secara intuitif melalui 4 indikator metrik:

1. **Skor Risiko Kerusakan (0–100):** Menampilkan indeks bahaya gabah dengan bar gradasi warna (*Aman: Hijau*, *Waspada: Kuning/Oranye*, *Bahaya: Merah*).
2. **Estimasi Susut Bobot (% & kg):** Menampilkan persentase susut akumulatif beserta ekuivalen berat susut dalam kilogram.
3. **Potensi Kerugian Berjalan (Rp):** Ditampilkan dalam format mata uang Rupiah (`id-ID`) dengan penanda visual jika kerugian melampaui batas toleransi normal.
4. **Nilai Berhasil Dicegah (Rp):** Menunjukkan nilai rupiah yang berhasil diselamatkan berkat intervensi kipas ventilasi.
5. **Fitur Transparansi Rumus (Collapsible):** Menyediakan tombol *"Lihat Rumus Matematis"* agar pengawas lumbung dan pemangku kepentingan dapat memahami model tanpa kebingungan *black-box*.

---

## 8. Ringkasan File & Modul Terkait

- **Kalkulator Inti:** [`backend/src/economics.js`](file:///c:/Users/user/repos/silo-guard/backend/src/economics.js)
- **Logika Scoring & Deteksi Anomali:** [`backend/src/anomaly.js`](file:///c:/Users/user/repos/silo-guard/backend/src/anomaly.js)
- **Pelacak Siklus & Histeresis:** [`backend/src/fanController.js`](file:///c:/Users/user/repos/silo-guard/backend/src/fanController.js)
- **Alur Ingest & DB Persistence:** [`backend/src/server.js`](file:///c:/Users/user/repos/silo-guard/backend/src/server.js)
- **Komponen Tampilan UI:** [`dashboard/src/components/EconomicsPanel.jsx`](file:///c:/Users/user/repos/silo-guard/dashboard/src/components/EconomicsPanel.jsx)
- **Skema Database:** [`supabase/migrations/001_init.sql`](file:///c:/Users/user/repos/silo-guard/supabase/migrations/001_init.sql) (tabel `loss_estimates`)

