# Test Plan - RetailFlow API

<!-- ringkasan-angka:start -->
> **Angka acuan proyek (build setelah perbaikan, 2026-12-01):** 35 unit test Jest, coverage 100% · Newman 44 request dan 129 assertion, 0 gagal · 40 test case black-box, pass rate 100% (baseline sebelum perbaikan 80%) · 7 defect, seluruhnya Closed · Cyclomatic Complexity: `validateRegistration` V(G)=8, `validateProduct` V(G)=12 (11 feasible path), `calculateOrderTotal` V(G)=10
<!-- ringkasan-angka:end -->

Mengacu pada ISO/IEC/IEEE 29119-3 (Test Documentation): Test Plan tingkat proyek yang mencakup konteks, strategi, risiko, kriteria, sumber daya, dan jadwal.

| Atribut | Isi |
|---------|-----|
| ID Dokumen | RF-TP-001 |
| Versi / Tanggal | 1.0 / 2026-12-01 |
| Proyek | RetailFlow API (modul Auth, Products, Orders) |
| Disusun oleh | Test Lead |
| Status | Draft untuk persetujuan |

## 1. Pendahuluan

### 1.1 Tujuan
Memverifikasi bahwa RetailFlow API memenuhi requirement fungsional dan non-fungsional, serta mendokumentasikan defect yang ditemukan sepanjang siklus STLC (analisis requirement, perencanaan, desain test, eksekusi, pelaporan, penutupan).

### 1.2 Referensi
- ISO/IEC/IEEE 29119-2 (proses) dan 29119-3 (dokumentasi)
- Kode sumber: `src/`; dokumen terkait: `docs/02` s.d. `docs/07`, `docs/whitebox-analysis.md`

### 1.3 Item yang Diuji (Test Items)
RetailFlow API v1.0.0, Node.js >= 18, Express 4, penyimpanan in-memory.

## 2. Ruang Lingkup

### 2.1 In Scope
| Area | Cakupan |
|------|---------|
| Fungsional API | 8 endpoint: register, login, get products, create/update/delete product, create order, cancel order |
| Validasi input | Format email, panjang password, harga, stok, kuantitas, diskon |
| Keamanan dasar | Autentikasi JWT pada endpoint terproteksi, otorisasi kepemilikan order |
| Logika bisnis | Perhitungan total (subtotal, diskon, ongkir), pengurangan/pengembalian stok |
| Non-fungsional | Response time < 500 ms (API test), load test dasar (k6) |
| Struktural | Unit test + coverage `businessLogic.js` |
| Penerimaan | UAT 10 skenario dan kuesioner SUS |

### 2.2 Out of Scope
| Area | Alasan |
|------|--------|
| Antarmuka pengguna (frontend) | Proyek hanya berisi API |
| Persistensi database sungguhan, migrasi data | Memakai in-memory store |
| Pembayaran dan integrasi pihak ketiga | Tidak ada di aplikasi |
| Penetration testing mendalam, OWASP ZAP | Di luar kapasitas tim dan jadwal |
| Stress/soak test skala besar, multi-region | Hanya load test dasar |
| Pengujian lintas browser dan perangkat mobile | Tidak relevan untuk API |

## 3. Analisis Risiko

Skala: Likelihood (L) dan Impact (I) masing-masing 1-3 (Rendah-Tinggi). Skor = L x I. Level: 1-2 Rendah, 3-4 Sedang, 6-9 Tinggi.

### 3.1 Risk Matrix per Fitur

| ID | Fitur | Risiko | L | I | Skor | Level | Mitigasi / Intensitas Uji |
|----|-------|--------|---|---|------|-------|---------------------------|
| R1 | Auth - Register | Data akun tidak valid (email/password lemah) masuk sistem | 3 | 2 | 6 | Tinggi | EP + BVA, data-driven CSV, unit test |
| R2 | Auth - Login/JWT | Akses tidak sah atau token bocor | 2 | 3 | 6 | Tinggi | Negative test kredensial, validasi token |
| R3 | Products - Create/Update | Harga/stok tidak valid merusak katalog | 3 | 2 | 6 | Tinggi | BVA harga dan stok, unit test |
| R4 | Products - Delete | Penghapusan produk tanpa otorisasi | 2 | 3 | 6 | Tinggi | Negative test tanpa token |
| R5 | Products - List | Daftar tidak tampil / lambat | 1 | 2 | 2 | Rendah | Smoke + k6 |
| R6 | Orders - Create | Order sukses walau stok tidak cukup (oversell) | 3 | 3 | 9 | Tinggi | Decision table stok, BVA |
| R7 | Orders - Total | Perhitungan total/diskon salah (kerugian finansial) | 3 | 3 | 9 | Tinggi | BVA diskon dan ongkir, white-box |
| R8 | Orders - Cancel | Stok tidak kembali, cancel oleh pihak lain | 2 | 2 | 4 | Sedang | Decision table status/kepemilikan |
| R9 | Non-fungsional | Response time melebihi 500 ms saat beban | 2 | 2 | 4 | Sedang | Assertion response time, k6 threshold |

### 3.2 Risiko Proyek
| Risiko | L | I | Mitigasi |
|--------|---|---|----------|
| Anggota tim tidak tersedia | 2 | 2 | Pairing, dokumentasi di repo |
| Lingkungan CI tidak stabil | 1 | 2 | Cache npm, health check sebelum test |
| Perubahan requirement di tengah jadwal | 2 | 2 | Freeze requirement di akhir minggu 1 |

## 4. Strategi Pengujian

| Level / Tipe | Teknik | Alat | Penanggung Jawab | Sumber |
|--------------|--------|------|------------------|--------|
| Unit (white-box) | Statement, branch, basis path (CFG, V(G)) | Jest | Automation Engineer | `tests/`, `docs/whitebox-analysis.md` |
| Fungsional (black-box) | EP, BVA, Decision Table | Manual + Postman | Test Engineer | `docs/02` |
| API automation | Positive/negative, JSON Schema, request chaining, data-driven | Postman, Newman | Automation Engineer | `postman/` |
| Regresi otomatis | Pipeline setiap push | GitHub Actions | Automation Engineer | `.github/workflows/ci-qa.yml` |
| Performance | Load test (VU ramp-up, threshold) | k6 | Automation Engineer | `performance/` |
| Penerimaan | UAT 10 skenario, SUS | Formulir manual | Test Lead + pengguna | `docs/04` |
| Defect management | Life cycle Open-Fixed-Retest-Closed | Tabel defect | Test Lead | `docs/03` |

Prinsip: pengujian berbasis risiko (risiko Tinggi diuji lebih awal dan lebih dalam), setiap test case ditautkan ke requirement melalui RTM.

### 4.1 Lingkungan Uji
| Komponen | Spesifikasi |
|----------|-------------|
| Runtime | Node.js 20 (CI), Node.js >= 18 (lokal) |
| Server uji | `http://localhost:3000` (`npm start`) |
| Data | In-memory, di-reset setiap server restart; 3 produk seed |
| Alat | Jest 29, Newman 6 + htmlextra, k6 |

## 5. Kriteria

### 5.1 Entry Criteria
1. Requirement dan test plan disetujui.
2. Build RetailFlow API dapat dijalankan (`npm install && npm start` tanpa error).
3. Lingkungan uji dan alat siap (Node, Newman, k6).
4. Test case black-box selesai ditinjau (peer review).

### 5.2 Exit Criteria
1. 100% test case terjadwal sudah dieksekusi.
2. Pass rate test case >= 95% dan tidak ada defect Critical berstatus Open.
3. Coverage unit test >= 70% (statement dan branch) pada modul yang diuji.
4. Seluruh defect Major/Critical sudah Closed atau punya keputusan risiko tertulis.
5. UAT disahkan (tanda tangan atau konfirmasi digital) minimal 80% responden dan skor SUS >= 68.

### 5.3 Suspension / Resumption
- Tangguhkan jika server tidak dapat start atau > 30% test gagal karena masalah lingkungan.
- Lanjutkan setelah lingkungan stabil dan smoke test (`/health`, login) lulus.

## 6. Peran dan Tanggung Jawab

| Peran | Jumlah | Tanggung Jawab |
|-------|--------|----------------|
| Test Lead | 1 | Menyusun test plan, memantau jadwal dan risiko, mengelola defect, menyusun laporan akhir, memimpin UAT |
| Test Engineer | 2 | Mendesain dan mengeksekusi test case black-box, menyusun RTM, melaporkan defect, retest |
| Automation Engineer | 2 | Unit test Jest, koleksi Postman/Newman, pipeline CI, skrip k6 |

Pembagian nama anggota ada di `docs/07-lampiran-administrasi.md`.

## 7. Jadwal (4 Minggu)

| Minggu | Fase STLC | Kegiatan | Deliverable | PIC |
|--------|-----------|----------|-------------|-----|
| 1 | Analisis requirement dan perencanaan | Review requirement, analisis risiko, test plan, setup repo dan CI kosong | `01-test-plan.md`, daftar requirement | Test Lead |
| 2 | Desain test | 40 test case black-box, RTM, unit test + CFG, koleksi Postman | `02-...`, `whitebox-analysis.md`, `postman/` | Test Engineer, Automation Engineer |
| 3 | Eksekusi | Eksekusi manual, Newman, Jest, k6; pelaporan defect | `03-defect-report-metrics.md`, laporan Newman/coverage | Seluruh tim |
| 4 | Penutupan | Retest, UAT dan SUS, metrik, slide demo, lampiran | `04-...`, `06-...`, `07-...` | Test Lead |

Milestone: M1 akhir minggu 1 (plan disetujui), M2 akhir minggu 2 (test siap), M3 akhir minggu 3 (eksekusi selesai), M4 akhir minggu 4 (sign-off).

## 8. Deliverable Pengujian

Test plan, test case dan RTM, skrip otomasi, laporan coverage dan Newman, defect report, metrik kualitas, berita acara UAT, hasil SUS, slide demo.

## 9. Metrik

Pass Rate, Defect Density, Defect per Severity, Mean Response Time, coverage (rumus dan hasil di `docs/03-defect-report-metrics.md`).

## 10. Persetujuan

| Peran | Nama | Tanda Tangan | Tanggal |
|-------|------|--------------|---------|
| Test Lead | | | |
| Product Owner | | | |

## 11. Status terhadap Exit Criteria (per 2026-12-01)

| Exit criteria | Target | Hasil | Status |
|---------------|--------|-------|--------|
| Test case terjadwal dieksekusi | 100% | 40 / 40 test case black-box, 44 request dan 129 assertion Newman, 35 unit test Jest | Terpenuhi |
| Pass rate test case | >= 95% | 100% setelah perbaikan (baseline sebelum perbaikan 80%) | Terpenuhi |
| Defect Critical Open | 0 | 0 (BUG-003 dan BUG-007 Closed) | Terpenuhi |
| Coverage statement dan branch | >= 70% | 100% dan 100% | Terpenuhi |
| Defect Major/Critical Closed | 100% | 6 / 6 Closed (7 / 7 seluruh defect) | Terpenuhi |
| UAT disahkan >= 80% responden, SUS >= 68 | >= 80%, >= 68 | 10/10 responden lulus seluruh skenario dan konfirmasi digital; SUS 68,4 (8 responden valid; mentah 10 responden 64,75) | Terpenuhi |
