# RetailFlow API

<!-- ringkasan-angka:start -->
> Angka acuan proyek (build setelah perbaikan, 2026-12-01): 35 unit test Jest, coverage 100% · Newman 44 request dan 129 assertion, 0 gagal · 40 test case black-box, pass rate 100% (baseline sebelum perbaikan 80%) · 7 defect, seluruhnya Closed · Cyclomatic Complexity: `validateRegistration` V(G)=8, `validateProduct` V(G)=12 (11 feasible path), `calculateOrderTotal` V(G)=10
<!-- ringkasan-angka:end -->

Proyek UAS Pengujian dan Validasi Perangkat Lunak, saya kerjakan sendiri (M. Fachmi Putra Taufani, NPM 4523215003). Aplikasinya REST API (Node.js + Express, database in-memory) yang awalnya memuat 7 bug sengaja. Ketujuhnya sudah diperbaiki dan berstatus Closed (lihat `docs/03`). Di sekitar aplikasi ada unit test (Jest), API automation (Postman/Newman), CI/CD (GitHub Actions), performance test (k6), dan dokumen QA.

## Menjalankan

```bash
npm install
npm test                 # Jest + coverage -> coverage/index.html
npm start                # API di http://localhost:3000 (UI web UAT di alamat yang sama)
npm run test:api         # Newman (server harus hidup) -> reports/newman-report.html
npm run test:api:auto    # start server + Newman sekaligus
npm run perf             # k6 (perlu k6 terpasang, lihat docs/05-performance-bonus.md)
npm run build:collection # generate ulang postman/collection.json dari scripts/
```

> Folder "04 Regression probes" di Postman memeriksa bahwa ke-7 bug tidak muncul kembali; `npm run test:api` dan CI gagal bila ada yang kambuh.

## Pengemasan Deliverable

Paket final dibuat dengan salah satu perintah di bawah. Hasilnya ada di `output/UAS-PDV-4523215003/`, folder yang tidak ikut di-commit. Nama folder memakai NPM dari `identitas.json`.

| Perintah | Fungsi |
|----------|--------|
| `npm run package:docs` | Membangun dokumen dari `docs/`: laporan PDF dan DOCX, spreadsheet XLSX, dan slide PPTX. Lebih cepat karena tidak menjalankan test. `coverage/` dan `reports/newman-report.html` ikut disalin kalau sudah ada. |
| `npm run package:all` | Menjalankan `npm test` (Jest + coverage) dan `npm run test:api:auto` (server + Newman), lalu membangun semua dokumen. Berhenti kalau ada test yang gagal. |

Isi `output/UAS-PDV-4523215003/`:

- `01-Test-Report-Lengkap.pdf` dan `.docx`: sampul, daftar isi, Bab I-VII, Lampiran A-B
- `02-TestCases-RTM-Defects.xlsx`: Summary Dashboard, 40 test case, RTM, Defect Log
- `03-Slide-Demo-Presentasi.pptx`: 12 slide demo
- `coverage/` dan `reports/newman-report.html`: salinan laporan test

PDF dan diagram Mermaid dirender lokal, jadi perlu Google Chrome atau Chromium. Kalau lokasinya tidak standar, set `CHROME_PATH`, misalnya `CHROME_PATH="/path/ke/chrome" npm run package:docs`.

Tangkapan layar bukti (`docs/screenshots/*.png`, lihat `docs/screenshots/README.md`) masuk ke Lampiran B kalau file-nya ada. Nama dan NPM di sampul dan properti dokumen dibaca dari `identitas.json`.

## Endpoint

| # | Method | Path | Auth |
|---|--------|------|------|
| 1 | POST | `/auth/register` | - |
| 2 | POST | `/auth/login` | - |
| 3 | GET | `/products` | - |
| 4 | POST | `/products` | JWT |
| 5 | PUT | `/products/:id` | JWT |
| 6 | DELETE | `/products/:id` | JWT |
| 7 | POST | `/orders` | JWT |
| 8 | PATCH | `/orders/:id/cancel` | JWT |

Tambahan infrastruktur: `GET /health`.

## Dokumen

| File | Isi |
|------|-----|
| `docs/01-test-plan.md` | Test Plan (ISO/IEC/IEEE 29119-3) |
| `docs/02-blackbox-testcases-rtm.md` | 40 test case black-box + RTM |
| `docs/03-defect-report-metrics.md` | 7 defect + metrik kualitas |
| `docs/04-uat-sus-templates.md` | UAT, Berita Acara, SUS |
| `docs/05-performance-bonus.md` | Panduan k6 |
| `docs/06-demo-slides.md` | Kerangka slide demo 10 menit |
| `docs/07-lampiran-administrasi.md` | Identitas dan pernyataan |
| `docs/whitebox-analysis.md` | CFG Mermaid + Cyclomatic Complexity |
