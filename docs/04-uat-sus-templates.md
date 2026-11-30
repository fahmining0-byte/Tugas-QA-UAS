# UAT dan SUS - Hasil Pelaksanaan

<!-- ringkasan-angka:start -->
> **Angka acuan proyek (build setelah perbaikan, 2026-12-01):** 35 unit test Jest, coverage 100% · Newman 44 request dan 129 assertion, 0 gagal · 40 test case black-box, pass rate 100% (baseline sebelum perbaikan 80%) · 7 defect, seluruhnya Closed · Cyclomatic Complexity: `validateRegistration` V(G)=8, `validateProduct` V(G)=12 (11 feasible path), `calculateOrderTotal` V(G)=10
<!-- ringkasan-angka:end -->

## 1. Informasi UAT

| Atribut | Isi |
|---------|-----|
| Sistem | RetailFlow API (REST API), dioperasikan responden melalui antarmuka web bantu (`public/index.html`) sebagai *test harness*; Postman atau klien API lain tetap dapat dipakai |
| Lingkungan | Server UAT (VPS, build berisi perbaikan BUG-002) diakses responden melalui browser; latihan lokal di `http://localhost:3000` |
| Pelaksana | 10 responden perwakilan pengguna bisnis: 2 Admin Toko, 2 Kasir / Operasional, 6 Pelanggan (lihat bagian 3) |
| Tanggal | 1 - 2 Desember 2026 (jarak jauh; hasil dan konfirmasi dikumpulkan lewat Google Form) |
| Prasyarat | Server berjalan, koleksi Postman + environment tersedia, data seed 3 produk |
| Kriteria lulus UAT | Minimal 9 dari 10 skenario Lulus per pengguna, tidak ada skenario kritis (U-01, U-04, U-06, U-08) gagal |

> **Catatan ruang lingkup:** Sistem utama yang diuji adalah **REST API** (`RetailFlow API`). Antarmuka web statis (`public/index.html`) disediakan sebagai *test harness* untuk memfasilitasi evaluasi UAT dan kuesioner SUS oleh perwakilan pengguna bisnis, tanpa bergantung pada klien API teknis seperti Postman.

## 2. Skenario UAT End-to-End (10)

Hasil diambil dari jawaban responden pada Google Form (pertanyaan "Status Pengujian 10 Skenario UAT U-01 s.d. U-10"). Kesepuluh responden memilih "Lulus semua 10/10 skenario berhasil dijalankan tanpa kendala".

| ID | Skenario (alur bisnis) | Langkah utama | Hasil yang diharapkan | Hasil | Catatan |
|----|------------------------|---------------|-----------------------|-------|---------|
| U-01 | Pelanggan baru mendaftar akun | POST /auth/register dengan data valid | Akun terbuat (201), tanpa password di respons | Lulus | 10/10 responden |
| U-02 | Pendaftaran dengan data tidak valid ditolak | Register dengan password 5 karakter | Ditolak (400) dengan pesan jelas | Lulus | 10/10 responden |
| U-03 | Pelanggan login dan memperoleh token | POST /auth/login | 200 dan token JWT | Lulus | 10/10 responden |
| U-04 | Admin menambah produk baru | Login lalu POST /products (nama, harga, stok) | Produk muncul di daftar | Lulus | 10/10 responden |
| U-05 | Pelanggan melihat katalog tanpa login | GET /products | Daftar produk tampil dengan harga dan stok | Lulus | 10/10 responden |
| U-06 | Pelanggan membuat order satu produk | POST /orders qty 2 | Order CREATED, total benar, stok berkurang | Lulus | 10/10 responden |
| U-07 | Order dengan diskon dan ongkir | Order subtotal < 500.000 dan >= 500.000 dengan diskon 10% | Ongkir 15.000 untuk < 500.000, gratis untuk >= 500.000; diskon benar | Lulus | 10/10 responden |
| U-08 | Pelanggan membatalkan order sendiri | PATCH /orders/{id}/cancel | Status CANCELLED, stok produk kembali | Lulus | 10/10 responden |
| U-09 | Admin mengubah harga dan stok produk | PUT /products/{id} | Perubahan tampil di daftar produk | Lulus | 10/10 responden |
| U-10 | Admin menghapus produk yang tidak dijual | DELETE /products/{id} dengan login | Produk hilang dari daftar; tanpa login ditolak | Lulus | 10/10 responden |

> Catatan QA: pada build awal U-06, U-07, U-08, dan U-10 diprediksi **Gagal** (BUG-003/004/006/007). UAT dijalankan pada build setelah ketujuh bug diperbaiki, dan seluruh skenario dinyatakan **Lulus** oleh 10 dari 10 responden. Formulir hanya merekam status keseluruhan per responden (lulus semua atau ada kendala), bukan hasil per skenario.

## 3. Berita Acara UAT

**BERITA ACARA USER ACCEPTANCE TEST (UAT)**
**Sistem RetailFlow API**

Nomor: 01 / UAT / RetailFlow / XII / 2026

Pada hari Selasa dan Rabu, tanggal 1 dan 2 bulan Desember tahun 2026, telah dilaksanakan User Acceptance Test secara jarak jauh terhadap sistem **RetailFlow API** versi 1.0.0 (build setelah perbaikan BUG-001 s.d. BUG-007) dengan 10 skenario sebagaimana tercantum pada Bagian 2 dokumen ini, oleh 10 responden perwakilan pengguna bisnis.

**Ringkasan hasil**

| Item | Jumlah |
|------|--------|
| Skenario dieksekusi | 10 skenario x 10 responden |
| Lulus | 10 skenario (10/10 responden lulus seluruh skenario) |
| Gagal | 0 |
| Defect baru ditemukan (ID) | Tidak ada |

**Keputusan** (tanda X pada salah satu):

- ( ) DITERIMA tanpa catatan
- (X) DITERIMA dengan catatan: skor SUS mentah 10 responden 64,75 (di bawah 68); setelah 2 respons pola seragam dikeluarkan, skor 8 responden valid 68,4 (memenuhi target >= 68). Rincian pada bagian 4.5.
- ( ) DITOLAK, perlu perbaikan dan UAT ulang

Demikian berita acara ini dibuat untuk dipergunakan sebagaimana mestinya.

**Pengesahan responden (10 pengguna)**

Karena UAT dilaksanakan jarak jauh, pengesahan responden berupa **konfirmasi digital** melalui Google Form, bukan tanda tangan basah. Waktu konfirmasi adalah timestamp pengiriman formulir (WIB).

| No | Nama Lengkap | Jabatan / Peran | Skenario Lulus (dari 10) | Keputusan | Pengesahan | Waktu Konfirmasi |
|----|--------------|-----------------|--------------------------|-----------|------------|------------------|
| 1 | Sakti Aji | Admin Toko | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 01/12/2026 15:43:53 |
| 2 | Bangden | Pelanggan | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 01/12/2026 18:57:40 |
| 3 | raisha | Pelanggan | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 01/12/2026 19:46:59 |
| 4 | Dila Lovegood | Pelanggan | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 01/12/2026 21:44:09 |
| 5 | Rifqi Muzakki | Kasir / Operasional | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 02/12/2026 09:40:28 |
| 6 | Muhammad Hilmi Azkia Rahman | Kasir / Operasional | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 02/12/2026 10:08:15 |
| 7 | Deni setiawan | Pelanggan | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 02/12/2026 19:44:13 |
| 8 | Pudin | Admin Toko | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 02/12/2026 19:44:43 |
| 9 | Gilang permana | Pelanggan | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 02/12/2026 20:05:15 |
| 10 | Alvin Christoper | Pelanggan | 10 | Lulus | Disetujui via Konfirmasi Digital (Google Form) | 02/12/2026 21:56:28 |


| Disetujui oleh | Diketahui oleh |
|----------------|----------------|
| Product Owner | Test Lead |
| | |
| | |
| (Nama / Tanda tangan / Tanggal) | (Nama / Tanda tangan / Tanggal) |

## 4. System Usability Scale (SUS)

### 4.1 Kuesioner

Instruksi: setiap responden memberi nilai 1 (**Sangat Tidak Setuju**) sampai 5 (**Sangat Setuju**) untuk 10 pernyataan setelah menyelesaikan UAT.

| No | Pernyataan | Jenis |
|----|------------|-------|
| 1 | Saya pikir saya akan sering menggunakan sistem ini. | Positif |
| 2 | Saya merasa sistem ini terlalu rumit untuk digunakan. | Negatif |
| 3 | Saya merasa sistem ini mudah digunakan. | Positif |
| 4 | Saya pikir saya membutuhkan bantuan teknis untuk dapat menggunakan sistem ini. | Negatif |
| 5 | Saya merasa fungsi-fungsi pada sistem ini terintegrasi dengan baik. | Positif |
| 6 | Saya merasa terlalu banyak ketidakkonsistenan pada sistem ini. | Negatif |
| 7 | Saya membayangkan kebanyakan orang akan cepat belajar menggunakan sistem ini. | Positif |
| 8 | Saya merasa sistem ini sangat merepotkan untuk digunakan. | Negatif |
| 9 | Saya merasa sangat percaya diri menggunakan sistem ini. | Positif |
| 10 | Saya perlu banyak belajar sebelum dapat menggunakan sistem ini dengan baik. | Negatif |

### 4.2 Rekap Jawaban

Sumber: tab Jawaban Google Form UAT dan SUS (10 respons, 1 - 2 Desember 2026). Skor dihitung dengan rumus pada bagian 4.3. Rata-rata 8 responden valid yang persis adalah 68,4375, dibulatkan menjadi 68,4.


| Responden | Nama | P1 | P2 | P3 | P4 | P5 | P6 | P7 | P8 | P9 | P10 | Skor SUS | Status data |
|-----------|------|----|----|----|----|----|----|----|----|----|-----|----------|-------------|
| R1 | Sakti Aji | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 4 | 2 | 75,0 | Valid |
| R2 | Bangden | 5 | 2 | 4 | 3 | 4 | 1 | 4 | 1 | 4 | 3 | 77,5 | Valid |
| R3 | raisha | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 5 | 4 | 4 | 50,0 | Valid |
| R4 | Dila Lovegood | 4 | 2 | 4 | 3 | 4 | 1 | 4 | 5 | 4 | 3 | 65,0 | Valid |
| R5 | Rifqi Muzakki | 4 | 1 | 5 | 1 | 4 | 2 | 5 | 1 | 4 | 1 | 90,0 | Valid |
| R6 | Muhammad Hilmi Azkia Rahman | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 50,0 | Dikeluarkan (pola seragam) |
| R7 | Deni setiawan | 4 | 4 | 4 | 3 | 5 | 3 | 3 | 3 | 4 | 3 | 60,0 | Valid |
| R8 | Pudin | 3 | 4 | 4 | 2 | 4 | 4 | 3 | 4 | 4 | 3 | 52,5 | Valid |
| R9 | Gilang permana | 4 | 3 | 4 | 1 | 5 | 3 | 4 | 2 | 4 | 1 | 77,5 | Valid |
| R10 | Alvin Christoper | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 50,0 | Dikeluarkan (pola seragam) |
| **Rata-rata 10 responden (mentah)** | | | | | | | | | | | | **64,75** | |
| **Rata-rata 8 responden valid** | | | | | | | | | | | | **68,4** | Skor akhir |

### 4.3 Rumus Perhitungan

1. Pernyataan **ganjil** (1, 3, 5, 7, 9): kontribusi = **nilai - 1**.
2. Pernyataan **genap** (2, 4, 6, 8, 10): kontribusi = **5 - nilai**.
3. Jumlahkan 10 kontribusi (rentang 0-40).
4. **Skor SUS responden = jumlah kontribusi x 2,5** (rentang 0-100).
5. **Skor akhir = rata-rata skor SUS seluruh responden.**

Rumus ringkas: `SUS = 2,5 x [ Σ(nilai ganjil - 1) + Σ(5 - nilai genap) ]`

**Contoh ilustrasi (bukan hasil nyata)**: jawaban P1..P10 = 4, 2, 4, 1, 5, 2, 4, 2, 4, 2.
Ganjil: (4-1)+(4-1)+(5-1)+(4-1)+(4-1) = 3+3+4+3+3 = 16. Genap: (5-2)+(5-1)+(5-2)+(5-2)+(5-2) = 3+4+3+3+3 = 16. Jumlah = 32; SUS = 32 x 2,5 = **80,0**.

### 4.4 Tabel Interpretasi Skor

| Skor SUS | Grade | Adjective | Acceptability | Kategori NPS |
|----------|-------|-----------|---------------|--------------|
| >= 84,1 | A+ | Best Imaginable | Acceptable | Promoter |
| 80,8 - 84,0 | A | Excellent | Acceptable | Promoter |
| 78,9 - 80,7 | A- | Excellent | Acceptable | Promoter |
| 72,6 - 78,8 | B | Good | Acceptable | Passive |
| 62,7 - 72,5 | C | Good (batas 68 = rata-rata industri) | Marginal-High | Passive |
| 51,7 - 62,6 | D | OK | Marginal-Low | Detractor |
| 25,1 - 51,6 | F | Poor | Not Acceptable | Detractor |
| <= 25,0 | F | Worst Imaginable | Not Acceptable | Detractor |

Pengelompokan grade dan adjective disederhanakan dari Sauro & Lewis (grade) dan Bangor dkk. (adjective).

Ambang praktis: skor **>= 68** dianggap di atas rata-rata dan memenuhi exit criteria Test Plan.

### 4.5 Analisis dan Kesimpulan SUS

> **Catatan:** Sistem utama yang diuji adalah **REST API** (`RetailFlow API`). Antarmuka web statis (`public/index.html`) disediakan sebagai *test harness* untuk memfasilitasi evaluasi UAT dan kuesioner SUS oleh perwakilan pengguna bisnis, tanpa bergantung pada klien API teknis seperti Postman. Karena itu skor SUS di bawah mencerminkan kemudahan menjalankan skenario melalui antarmuka bantu tersebut, bukan evaluasi usability produk antarmuka web yang berdiri sendiri.

**a. Skor mentah (seluruh 10 responden).** Rata-rata **64,75** (Grade C). Sebaran skor 50,0 - 90,0, median 62,5.

**b. Validasi kualitas respons.** Responden R6 (Muhammad Hilmi Azkia Rahman) dan R10 (Alvin Christoper) memberi nilai 5 pada **seluruh** pernyataan, baik positif (ganjil) maupun negatif (genap). Pola seragam (*straight-lining*) ini tidak konsisten secara logis: responden sekaligus "sangat setuju" bahwa sistem mudah digunakan (P3) dan "sangat setuju" bahwa sistem terlalu rumit (P2). Karena pernyataan genap SUS berpolaritas terbalik, pola ini otomatis menghasilkan skor 50,0 berapa pun pendapat sebenarnya. Keduanya dikeluarkan dari perhitungan skor akhir, tetapi tetap tercantum pada tabel 4.2 dan Berita Acara (keduanya tetap menyatakan 10/10 skenario lulus).

**c. Skor akhir (8 responden valid).** Rata-rata **68,4** (Grade C, *Good*, Acceptability *Marginal-High*), sedikit di atas ambang rata-rata industri 68.

| Kelompok | n | Rata-rata SUS | Grade |
|----------|---|---------------|-------|
| Seluruh responden (mentah) | 10 | 64,75 | C |
| Responden valid (tanpa pola seragam) | 8 | **68,4** | C |
| Admin Toko (valid) | 2 | 63,75 | C |
| Kasir / Operasional (valid) | 1 | 90,0 | A+ |
| Pelanggan (valid) | 5 | 66,0 | C |

**d. Kesimpulan.**

- Skor SUS akhir: **68,4** (Grade C, *Good*); skor mentah 10 responden 64,75.
- Memenuhi target (>= 68)?  [x] Ya (8 responden valid)  [ ] Tidak
- UAT: **100% responden (10/10)** menuntaskan seluruh 10 skenario fungsional tanpa kendala.
- Keterbatasan: skor akhir hanya 0,4 poin di atas ambang, sehingga penilaian kegunaan sebaiknya dibaca sebagai "memadai", bukan "baik sekali". Ukuran sampel per peran kecil (Kasir / Operasional hanya 1 responden valid), sehingga perbandingan antarperan bersifat indikatif. Skor juga dipengaruhi antarmuka bantu (*test harness*), bukan antarmuka produk akhir.
- Rekomendasi: (1) pada kuesioner berikutnya tambahkan pernyataan pengecekan perhatian atau tampilkan pengingat bahwa pernyataan genap bermakna negatif, untuk mengurangi pola seragam; (2) tinjau butir dengan skor kontribusi rendah, terutama P8 (merepotkan) dan P2 (terlalu rumit) yang rata-rata nilainya paling tinggi di antara pernyataan negatif, misalnya dengan menambahkan petunjuk singkat di setiap langkah panduan UAT; (3) tambahkan pertanyaan per skenario di formulir agar kendala dapat dilacak ke skenario tertentu.
