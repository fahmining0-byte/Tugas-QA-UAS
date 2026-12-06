# Kerangka Presentasi Demo (12 Slide, 10 Menit)

Presentasi berdurasi 10 menit. Angka di slide berasal dari eksekusi 1 Desember 2026 dan perlu diperbarui kalau build berubah. UAT dan SUS berlangsung 1 - 2 Desember 2026 dengan 10 responden lewat Google Form.

| # | Slide | Durasi |
|---|-------|--------|
| 1 | Judul | 0:30 |
| 2 | Konteks dan tujuan | 0:45 |
| 3 | Arsitektur pengujian (STLC) | 1:00 |
| 4 | Aplikasi dan 7 bug yang ditanam | 0:45 |
| 5 | White-box: CFG dan V(G) | 0:45 |
| 6 | Hasil coverage Jest | 0:45 |
| 7 | Black-box: 40 TC dan RTM | 0:45 |
| 8 | API automation Postman/Newman | 1:00 |
| 9 | Demo CI/CD GitHub Actions | 1:30 |
| 10 | Temuan bug utama dan metrik | 1:15 |
| 11 | UAT dan skor SUS | 0:45 |
| 12 | Kesimpulan, rekomendasi, tanya jawab | 0:15 + Q&A |

---

## Slide 1 - Judul
- RetailFlow API: Siklus STLC Terintegrasi dari Test Plan sampai CI/CD
- Nama dan NPM penyaji, tanggal presentasi
- *Visual*: judul besar dan identitas penyaji

## Slide 2 - Konteks dan Tujuan
- Masalah: bug logika bisnis (stok, harga, otorisasi) baru terlihat saat produksi
- Tujuan: menunjukkan alur uji dari awal sampai akhir beserta bukti temuan defect
- Ruang lingkup: 8 endpoint, 3 modul (Auth, Products, Orders)

## Slide 3 - Arsitektur Pengujian
- Diagram alur: Requirement → Test Plan → Desain (EP/BVA/DT) → Eksekusi (Jest, Newman, k6) → Defect → Retest → UAT/SUS
- Piramida uji: unit (35 test) → API (129 assertion) → UAT (10 skenario)
- *Visual*: diagram STLC dengan artefak tiap fase (`docs/01`-`docs/04`)

## Slide 4 - Aplikasi dan 7 Bug
- Tabel 8 endpoint (README)
- 7 bug sengaja: email tanpa domain, stok negatif, order saat stok 0, diskon di luar 0-100%, update harga negatif, stok tidak kembali saat cancel, DELETE tanpa token
- Pesan utama: bug-nya realistis, dan ketujuhnya sudah ditemukan, dilaporkan, diperbaiki, lalu di-retest

## Slide 5 - White-Box: CFG dan Cyclomatic Complexity
- Contoh CFG `calculateOrderTotal` (Mermaid, `docs/whitebox-analysis.md`)
- V(G) setelah perbaikan: `validateRegistration` 8, `validateProduct` 12, `calculateOrderTotal` 10, diverifikasi dengan E-N+2 dan P+1
- Perbaikan bug menaikkan kompleksitas: `validateProduct` masuk kategori sedang (11-20)

## Slide 6 - Hasil Coverage
- 35 unit test lulus; 100% statement, branch, function, line (target >= 70%)
- Screenshot laporan `coverage/index.html`
- Catatan: tiap bug yang diperbaiki punya regression test ("BUG-00x fixed")

## Slide 7 - Black-Box dan RTM
- 40 TC: EP 10, BVA 13, DT 17
- Baseline: 32 lulus, 8 gagal, pass rate 80%; setelah perbaikan: 40/40 = 100%
- RTM: 15/15 requirement tertaut (100%); lulus 7/15 di baseline, 15/15 setelah perbaikan

## Slide 8 - API Automation
- 8 endpoint, skenario positive/negative, 44 request, 111 pernyataan `pm.test`, 129 assertion tereksekusi
- Request chaining (JWT login → environment), JSON Schema, response time < 500 ms
- Data-driven: 7 baris `testdata.csv`
- Baseline: 118 lulus, 11 gagal (semuanya dari 7 defect); setelah perbaikan 129/129 lulus; rata-rata respons 4,1 ms

## Slide 9 - Demo CI/CD (live)
- Langkah demo: `git push` → tab Actions → tunjukkan step: start server background, Jest + coverage, Newman + CSV (pipeline hijau)
- Run #1 gagal pada pengujian regresi validasi stok (BUG-002), yang kemudian diperbaiki dan diverifikasi ulang pada Run #2.
- Tunjukkan Artifacts: `jest-coverage-report`, `newman-html-report`
- Kalau internet bermasalah, pakai screenshot run sebelumnya
- *Visual*: screenshot workflow hijau dan daftar artifacts

## Slide 10 - Temuan Bug Utama dan Metrik
- Top 2 Critical: BUG-003 order saat stok 0 (stok jadi -1), BUG-007 DELETE tanpa autentikasi
- Distribusi: Critical 2 (28,6%), Major 4 (57,1%), Minor 1 (14,3%)
- Defect Density baseline 16,9 defect/KLOC; Products dan Orders memuat 6 dari 7 defect
- Life cycle: ketujuhnya Open → Fixed → Retest → Closed (2026-12-01); defect removal 7/7 = 100%

## Slide 11 - UAT dan SUS
- UAT jarak jauh: 10/10 responden (Admin Toko, Kasir / Operasional, Pelanggan) lulus seluruh 10 skenario tanpa kendala; Berita Acara disahkan lewat konfirmasi digital Google Form
- Skor SUS akhir: 68,4 (Grade C, *Good*) dari 8 responden valid, target >= 68 terpenuhi
- Skor mentah 10 responden 64,75. Dua responden menjawab 5 untuk semua butir (*straight-lining*), yang selalu menghasilkan skor 50,0, jadi saya keluarkan dari skor akhir
- Perbaikan untuk kuesioner berikutnya: tambah pengecekan perhatian dan pertanyaan per skenario

## Slide 12 - Kesimpulan dan Rekomendasi
- Exit criteria terpenuhi: coverage 100%, pass rate 100% (>= 95%), tidak ada defect Critical Open; UAT 10/10 responden lulus; SUS 68,4 (>= 68)
- Rekomendasi: jalankan k6, tambah k6 ke pipeline, tambah integration test dengan supertest, perbaiki kuesioner SUS (pengecekan perhatian, pertanyaan per skenario)
- Tanya jawab

---

## Catatan Presentasi
- Siapkan 3 tab: terminal (`npm test`), laporan Newman HTML, halaman GitHub Actions.
- Latih perpindahan dari slide 8 ke 9 supaya demo CI selesai dalam 1,5 menit.
- Tabel tidak perlu dibacakan. Satu angka per slide sudah cukup (100%, 129/129, 7 bug Closed, SUS).
