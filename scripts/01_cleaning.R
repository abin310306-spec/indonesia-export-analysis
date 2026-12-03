# 01_cleaning.R
# Membersihkan data mentah UN Comtrade (ekspor Indonesia 2019-2023).
# Jalankan dari folder project (buka file .Rproj dulu).
# Input : data/TradeData_10_29_2026_12_17_55.csv  (komoditas, HS 2-digit)
#         data/TradeData_10_29_2026_12_18_36.csv  (negara tujuan)
# Output: data/clean/komoditas_clean.csv, data/clean/negara_clean.csv

library(tidyverse)

komoditas <- read_csv("data/TradeData_10_29_2026_12_17_55.csv")
negara    <- read_csv("data/TradeData_10_29_2026_12_18_36.csv")

# Pilih dan ganti nama kolom
komoditas_clean <- komoditas %>%
  transmute(
    tahun     = refYear,
    kode_hs   = cmdCode,
    komoditas = cmdDesc,
    nilai_usd = primaryValue
  )

# Baris total "World" dibuang supaya tidak terhitung dua kali
negara_clean <- negara %>%
  filter(partnerDesc != "World") %>%
  transmute(
    tahun     = refYear,
    negara    = partnerDesc,
    kode_iso  = partnerISO,
    nilai_usd = primaryValue
  ) %>%
  mutate(negara = case_when(
    negara == "Other Asia, nes" ~ "Taiwan (Other Asia, nes)",
    negara == "Areas, nes"      ~ "Tidak teridentifikasi",
    TRUE ~ negara
  ))

# Revisi HS 2022 mengganti nama beberapa bab (kode 15, 16, 24, 84, 88).
# Pakai satu nama per kode: nama terbaru (2023).
nama_hs <- komoditas_clean %>%
  filter(tahun == 2023) %>%
  select(kode_hs, komoditas)

komoditas_clean <- komoditas_clean %>%
  select(-komoditas) %>%
  left_join(nama_hs, by = "kode_hs")

# Pengecekan dasar
stopifnot(
  sum(is.na(komoditas_clean$nilai_usd)) == 0,
  sum(is.na(negara_clean$nilai_usd)) == 0,
  sum(is.na(komoditas_clean$komoditas)) == 0
)
komoditas_clean %>% group_by(tahun) %>% summarise(total = sum(nilai_usd)) %>% print()
negara_clean    %>% group_by(tahun) %>% summarise(total = sum(nilai_usd)) %>% print()

dir.create("data/clean", showWarnings = FALSE, recursive = TRUE)
write_csv(komoditas_clean, "data/clean/komoditas_clean.csv")
write_csv(negara_clean,    "data/clean/negara_clean.csv")
