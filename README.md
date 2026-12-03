# Analisis Ekspor Indonesia 2019–2023

Dashboard interaktif dan analisis data ekspor Indonesia dari UN Comtrade, dengan R (tidyverse) untuk cleaning dan analisis, serta HTML/CSS/JavaScript untuk visualisasi.

**Demo:** https://abin310306-spec.github.io/indonesia-export-analysis/

![Dashboard](dashboard.png)

## Pertanyaan
1. Komoditas dan negara tujuan mana yang berubah paling besar sepanjang 2019–2023?
2. Seberapa terkonsentrasi ekspor Indonesia?
3. Di mana peluang diversifikasinya?

## Data
- Sumber: UN Comtrade, reporter Indonesia, arus ekspor, tahunan 2019–2023
- Komoditas: HS 2-digit. Mitra: negara tujuan. Nilai dalam USD nominal.

## Metode
- **Cleaning (R):** mitra "World" dibuang agar tidak terhitung dua kali. Lima nama bab HS berubah pada revisi 2022 (kode 15, 16, 24, 84, 88), jadi data digabung per kode dengan nama terbaru. "Areas, nes" diberi label "Tidak teridentifikasi".
- **CAGR** = ((nilai 2023 / nilai 2019)^(1/4) − 1) × 100
- **HHI** = jumlah kuadrat porsi (persen); di bawah 1.500 dianggap tidak terkonsentrasi
- **Kandidat diversifikasi:** nilai 2019 ≥ 100 juta USD dan porsi 2023 < 3%, diurutkan dari CAGR tertinggi

## Temuan
- Total ekspor naik dari $167,7 miliar (2019) ke $259,5 miliar (2023), **+54,8%**, tapi tidak lurus: turun 2,7% pada 2020, puncak $292,2 miliar pada 2022, turun 11,2% pada 2023.
- Porsi China naik dari **16,7% ke 25,1%**. HHI negara tujuan naik dari 704 ke 955, masih di bawah ambang 1.500.
- Tiga komoditas teratas menyumbang 44,2% ekspor 2023 (naik dari 36,2%).
- Besi-baja (HS 72) dan nikel (HS 75) menyumbang **27,6%** dari seluruh kenaikan nilai ekspor ($25,3 miliar dari $91,8 miliar).

## Limitasi
- Nilai nominal: lonjakan harga komoditas 2021–2022 belum dipisah dari volume.
- Belum diuji apakah naiknya porsi China berasal dari nikel dan baja; itu perlu data komoditas per negara tujuan.
- Kandidat "terkait nikel" (HS 75, 28) masih dugaan, belum dicek di level HS 4-digit.
- Belum dibandingkan dengan angka BPS.

## Struktur
```
data/        data mentah dan bersih (CSV)
scripts/     script R (cleaning dan analisis)
outputs/     CSV hasil analisis
index.html, style.css, app.js, data.js   dashboard (website)
```

## Cara jalankan
- Dashboard: buka `index.html`.
- Analisis: jalankan script di `scripts/` berurutan dari folder project R.
