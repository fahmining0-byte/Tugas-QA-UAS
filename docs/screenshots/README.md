# Tangkapan Layar Bukti Eksekusi

Taruh file PNG berikut di folder ini. Skrip `npm run package:all` (`scripts/build-deliverables.js`) otomatis menyisipkan setiap gambar yang **ada** ke **Lampiran B - Bukti Eksekusi** pada laporan PDF/DOCX, lengkap dengan keterangan gambar. Gambar yang belum ada dilewati (tidak error).

| Nama file | Apa yang ditangkap | Cara mengambil |
|-----------|--------------------|----------------|
| `01-jest-coverage.png` | Laporan coverage Jest (tabel 100% statement/branch/function/line) | Jalankan `npm test`, buka `coverage/index.html`, tangkap halaman ringkasan |
| `02-newman-report.png` | Laporan HTML Newman (ringkasan 44 request, 129 assertion, 0 gagal) | Jalankan `npm run test:api:auto`, buka `reports/newman-report.html` |
| `03-ci-failed.png` | GitHub Actions run #1 berstatus **Failed**. Run #1 gagal pada pengujian regresi validasi stok (BUG-002), yang kemudian diperbaiki dan diverifikasi ulang pada Run #2. | Tab Actions pada repositori, buka run pertama, tampilkan step Jest atau Newman yang merah |
| `04-ci-passed.png` | GitHub Actions run #2 berstatus **Passed** setelah commit `fix: enforce non-negative stock validation (BUG-002)` | Tab Actions, buka run kedua, tampilkan semua step hijau dan daftar Artifacts |
| `05-bug-before-after.png` | Perbandingan sebelum dan sesudah perbaikan bug (mis. respons `POST /products` stok -5: 201 sebelum, 400 sesudah) | Dua tangkapan Postman atau terminal digabung berdampingan |
| `06-uat-evidence.png` | Bukti pelaksanaan UAT: kiri sesi UAT di antarmuka web (Panduan UAT 10/10 dan log API), kanan tabel jawaban Google Form 10 responden | Gabungan dua tangkapan layar setelah UAT jarak jauh (`docs/04`) |

Ketentuan: format PNG, lebar minimal 1200 px, tanpa data pribadi/kredensial. Nama file harus persis seperti tabel di atas.
