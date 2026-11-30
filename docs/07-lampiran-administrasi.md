# Lampiran Administrasi

<!-- ringkasan-angka:start -->
> **Angka acuan proyek (build setelah perbaikan, 2026-12-01):** 35 unit test Jest, coverage 100% · Newman 44 request dan 129 assertion, 0 gagal · 40 test case black-box, pass rate 100% (baseline sebelum perbaikan 80%) · 7 defect, seluruhnya Closed · Cyclomatic Complexity: `validateRegistration` V(G)=8, `validateProduct` V(G)=12 (11 feasible path), `calculateOrderTotal` V(G)=10
<!-- ringkasan-angka:end -->

## A. Lampiran Penggunaan Alat Bantu AI

Seluruh keluaran alat bantu AI telah ditinjau, dijalankan, dan diverifikasi oleh anggota tim sebelum dikumpulkan.

| No | Nama Alat | Bagian yang Dibantu | Tujuan Penggunaan |
|----|-----------|---------------------|-------------------|
| 1 | Claude Code (Anthropic) | Kode aplikasi RetailFlow API, unit test Jest, koleksi Postman, workflow CI, skrip k6 | Mempercepat pembuatan kerangka kode dan skrip uji; hasil dijalankan dan diverifikasi oleh tim |
| 2 | Claude Code (Anthropic) | Dokumen QA (`docs/01` s.d. `docs/07`, `whitebox-analysis.md`) | Menyusun draf dokumen, tabel test case, dan rumus metrik; angka dicocokkan dengan hasil eksekusi nyata |

Pernyataan: Kami menyatakan bahwa alat bantu AI digunakan sebagai pendukung. Pemahaman, keputusan pengujian, eksekusi, dan analisis hasil menjadi tanggung jawab anggota tim.

Tanda tangan perwakilan tim: ____________________  Tanggal: ______________

## B. Lembar Kontribusi Anggota Tim

Persentase kontribusi dijumlahkan menjadi **100%**.

| No | Nama Anggota | NIM / ID | Peran | Rincian Tugas | Kontribusi (%) | Tanda Tangan |
|----|--------------|----------|-------|---------------|----------------|--------------|
| 1 | | | Test Lead | Test plan (`01`), manajemen risiko dan jadwal, manajemen defect (`03`), koordinasi UAT/SUS (`04`), slide demo (`06`) | 20% | |
| 2 | | | Test Engineer 1 | Test case black-box modul Auth dan Products, RTM (`02`), eksekusi manual, pelaporan defect | 20% | |
| 3 | | | Test Engineer 2 | Test case black-box modul Orders, decision table, retest, bahan UAT dan Berita Acara (`04`) | 20% | |
| 4 | | | Automation Engineer 1 | Unit test Jest, coverage, analisis white-box CFG dan V(G) (`whitebox-analysis.md`) | 20% | |
| 5 | | | Automation Engineer 2 | Koleksi Postman/Newman, data-driven CSV, pipeline CI (`ci-qa.yml`), skrip k6 (`05`) | 20% | |
| | **Total** | | | | **100%** | |

Pernyataan: Kami yang bertanda tangan di bawah ini menyatakan bahwa data kontribusi di atas benar dan disepakati bersama.

| Disetujui oleh | |
|----------------|--|
| Dosen / Pembimbing / Product Owner | Nama: ____________  Tanda tangan: ____________  Tanggal: ________ |
