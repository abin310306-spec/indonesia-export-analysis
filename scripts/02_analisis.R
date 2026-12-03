# 02_analisis.R
# Menghitung pertumbuhan (CAGR), konsentrasi (top 3 dan HHI), porsi China,
# kandidat diversifikasi, dan kontribusi besi-baja + nikel.
# Input : data/clean/*.csv  (hasil 01_cleaning.R)
# Output: outputs/*.csv

library(tidyverse)

komoditas_clean <- read_csv("data/clean/komoditas_clean.csv",
                            col_types = cols(kode_hs = col_character()))
negara_clean    <- read_csv("data/clean/negara_clean.csv")

# 1. Pertumbuhan per komoditas 2019 -> 2023
#    CAGR = ((nilai 2023 / nilai 2019)^(1/4) - 1) * 100
nama_hs <- komoditas_clean %>%
  filter(tahun == 2023) %>%
  distinct(kode_hs, komoditas)

kom_growth <- komoditas_clean %>%
  filter(tahun %in% c(2019, 2023)) %>%
  select(kode_hs, tahun, nilai_usd) %>%
  pivot_wider(names_from = tahun, values_from = nilai_usd, names_prefix = "y") %>%
  left_join(nama_hs, by = "kode_hs") %>%
  mutate(
    komoditas  = str_trunc(komoditas, 40),
    share_2023 = y2023 / sum(y2023) * 100,
    cagr       = ((y2023 / y2019)^(1/4) - 1) * 100
  ) %>%
  arrange(desc(y2023))

stopifnot(sum(is.na(kom_growth$cagr)) == 0)
print(kom_growth, n = 15)

# 2. Konsentrasi: porsi tiga teratas dan HHI (jumlah kuadrat porsi, skala 0-10.000)
hitung_konsentrasi <- function(df) {
  df %>%
    group_by(tahun) %>%
    mutate(share = nilai_usd / sum(nilai_usd)) %>%
    summarise(
      top3_persen = sum(sort(share, decreasing = TRUE)[1:3]) * 100,
      hhi         = sum((share * 100)^2)
    )
}
print(hitung_konsentrasi(negara_clean))
print(hitung_konsentrasi(komoditas_clean))

# 3. Negara tujuan terbesar 2023
negara_clean %>%
  filter(tahun == 2023) %>%
  mutate(share = nilai_usd / sum(nilai_usd) * 100) %>%
  arrange(desc(nilai_usd)) %>%
  slice_head(n = 10) %>%
  print()

# 4. Kandidat diversifikasi: basis 2019 >= 100 juta USD, porsi 2023 < 3%
kandidat <- kom_growth %>%
  mutate(tambahan_usd = y2023 - y2019) %>%
  filter(y2019 >= 100e6, share_2023 < 3) %>%
  arrange(desc(cagr)) %>%
  slice_head(n = 10) %>%
  mutate(across(c(y2019, y2023, tambahan_usd), ~ round(.x / 1e6)))  # juta USD
print(kandidat, n = 10)

# 5. Porsi China per tahun
negara_clean %>%
  group_by(tahun) %>%
  mutate(share = nilai_usd / sum(nilai_usd) * 100) %>%
  filter(negara == "China") %>%
  select(tahun, share) %>%
  print()

# 6. Sumbangan besi-baja (72) + nikel (75) pada kenaikan total ekspor
kom_growth %>%
  summarise(
    total_naik = sum(y2023) - sum(y2019),
    nikel_baja = sum(y2023[kode_hs %in% c("72", "75")]) - sum(y2019[kode_hs %in% c("72", "75")]),
    persen     = nikel_baja / total_naik * 100
  ) %>%
  print()

# 7. File untuk dashboard
negara_dash <- negara_clean %>%
  group_by(tahun) %>%
  mutate(share = nilai_usd / sum(nilai_usd) * 100) %>%
  ungroup()

dir.create("outputs", showWarnings = FALSE)
write_csv(negara_dash,      "outputs/negara_dashboard.csv")
write_csv(komoditas_clean,  "outputs/komoditas_dashboard.csv")
write_csv(kom_growth,       "outputs/komoditas_growth.csv")
