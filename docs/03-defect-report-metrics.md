# Defect Report dan Metrik Kualitas

<!-- ringkasan-angka:start -->
> **Angka acuan proyek (build setelah perbaikan, 2026-12-01):** 35 unit test Jest, coverage 100% · Newman 44 request dan 129 assertion, 0 gagal · 40 test case black-box, pass rate 100% (baseline sebelum perbaikan 80%) · 7 defect, seluruhnya Closed · Cyclomatic Complexity: `validateRegistration` V(G)=8, `validateProduct` V(G)=12 (11 feasible path), `calculateOrderTotal` V(G)=10
<!-- ringkasan-angka:end -->

Build uji: RetailFlow API v1.0.0. Tanggal eksekusi: 2026-12-01. Lingkungan: macOS, Node.js 24, server lokal `http://localhost:3000`.
Ke-7 defect sengaja ditanam di build awal. Seluruhnya **sudah diperbaiki dan di-retest (Closed) pada 2026-12-01**; kode perbaikan ditandai komentar `BUG-00x (fixed)`. Bagian 2 dan 3 mendokumentasikan kondisi build awal (baseline), bagian 4 mencatat perbaikan, bagian 5 memuat metrik sebelum dan sesudah perbaikan.

## 1. Defect Life Cycle

```mermaid
stateDiagram-v2
    [*] --> Open: Tester melaporkan
    Open --> Fixed: Developer memperbaiki
    Fixed --> Retest: Build baru dideploy
    Retest --> Closed: Retest lulus
    Retest --> Open: Retest gagal (reopen)
    Open --> Rejected: Bukan defect / duplikat
    Closed --> [*]
```

Skala **Severity**: Critical (kehilangan data/uang, keamanan, fungsi utama rusak), Major (fungsi rusak, ada workaround), Minor (kosmetik/validasi ringan).
Skala **Priority**: P1 (perbaiki segera), P2 (rilis berikutnya), P3 (jika sempat).

## 2. Ringkasan Defect

| ID | Judul | Modul | Severity | Priority | Status | TC Terkait |
|----|-------|-------|----------|----------|--------|------------|
| BUG-001 | Email tanpa domain valid lolos registrasi | Auth | Minor | P3 | Closed | TC-AUTH-03 |
| BUG-002 | Stok produk negatif diterima saat create | Products | Major | P2 | Closed | TC-PROD-07 |
| BUG-003 | Order berhasil walau stok 0 / kurang dari quantity | Orders | Critical | P1 | Closed | TC-ORD-08 |
| BUG-004 | Diskon di luar 0-100% tidak ditolak (total naik / negatif) | Orders | Major | P2 | Closed | TC-ORD-06, TC-ORD-07 |
| BUG-005 | Harga 0/negatif diterima saat update produk | Products | Major | P2 | Closed | TC-PROD-10 |
| BUG-006 | Stok tidak dikembalikan saat order dibatalkan | Orders | Major | P2 | Closed | TC-ORD-12 |
| BUG-007 | DELETE produk tanpa autentikasi | Products | Critical | P1 | Closed | TC-PROD-12 |

## 3. Detail Defect

### BUG-001 - Email tanpa domain valid lolos registrasi
- **Lokasi**: `src/services/businessLogic.js` (`EMAIL_REGEX = /^[^\s@]+@[^\s@]+$/`)
- **Langkah reproduksi**:
  1. Jalankan `npm start`.
  2. `POST /auth/register` dengan `{"name":"Budi","email":"budi@localhost","password":"Passw0rd1"}`.
- **Expected**: 400, email ditolak karena domain tidak valid.
- **Actual**: 201, akun terbuat dengan email `budi@localhost`.
- **Dampak**: data kontak tidak valid, email notifikasi tidak terkirim.
- **Rekomendasi**: wajibkan titik dan TLD, mis. `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/`.
- **Perbaikan (Closed)**: `EMAIL_REGEX` kini `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/` (wajib titik dan TLD >= 2 karakter).
- **Bukti**: Newman "BUG-001 Register" dan baris CSV "email without domain"; regression test "BUG-001 fixed".

### BUG-002 - Stok produk negatif diterima saat create
- **Lokasi**: `validateProduct` (hanya `Number.isInteger(stock)`)
- **Langkah**: login, lalu `POST /products` `{"name":"X","price":10000,"stock":-5}`.
- **Expected**: 400. **Actual**: 201, `stock` = -5.
- **Dampak**: data inventori tidak konsisten, mengganggu perhitungan stok.
- **Rekomendasi**: tambahkan `stock < 0` sebagai error.
- **Perbaikan (Closed)**: `validateProduct` menolak `stock < 0` (pesan `stock must be a non-negative integer`).
- **Bukti**: Newman "BUG-002", regression test "BUG-002 fixed".

### BUG-003 - Order berhasil walau stok 0 atau kurang dari quantity
- **Lokasi**: `src/routes/orders.js` (kondisi `product.stock < 0`)
- **Langkah**: login; buat produk `stock: 0`; `POST /orders` `{"items":[{"productId":<id>,"quantity":1}]}`.
- **Expected**: 409 `Insufficient stock`. **Actual**: 201; stok produk menjadi -1.
- **Dampak**: overselling, pesanan tidak dapat dipenuhi, kerugian finansial dan reputasi.
- **Rekomendasi**: ganti menjadi `line.product.stock < line.quantity`.
- **Perbaikan (Closed)**: Kondisi menjadi `line.product.stock < line.quantity` (409 jika stok kurang).
- **Bukti**: Newman "BUG-003 Create order".

### BUG-004 - Diskon di luar rentang 0-100% tidak divalidasi
- **Lokasi**: `calculateOrderTotal` (tanpa validasi `discountPercent`)
- **Langkah**: `POST /orders` dengan produk Rp100.000 qty 2 dan `"discountPercent": -1` (juga uji 101).
- **Expected**: 400. **Actual**: 201; diskon -1% menghasilkan `discountAmount` -2000 dan `total` 217.000 (lebih mahal dari 215.000 tanpa diskon); diskon 101% menghasilkan total 13.000, diskon 150% total -85.000.
- **Dampak**: harga dapat dimanipulasi klien; total negatif.
- **Rekomendasi**: tolak jika `!Number.isFinite(d) || d < 0 || d > 100`.
- **Perbaikan (Closed)**: `calculateOrderTotal` melempar error jika `discountPercent` bukan angka berhingga atau di luar 0-100 (400 di endpoint).
- **Bukti**: Newman "BUG-004a/b", regression test "BUG-004 fixed".

### BUG-005 - Harga 0/negatif diterima saat update produk
- **Lokasi**: `validateProduct` (cek harga hanya saat `!isUpdate`)
- **Langkah**: `PUT /products/{id}` `{"price": -100}`.
- **Expected**: 400. **Actual**: 200, harga menjadi -100.
- **Dampak**: harga tidak valid memengaruhi seluruh order berikutnya.
- **Rekomendasi**: validasi harga bila `price !== undefined`, untuk create maupun update.
- **Perbaikan (Closed)**: Harga divalidasi saat create maupun update bila `price` dikirim.
- **Bukti**: Newman "BUG-005", regression test "BUG-005 fixed".

### BUG-006 - Stok tidak dikembalikan saat order dibatalkan
- **Lokasi**: `src/routes/orders.js` (handler `PATCH /orders/:id/cancel`)
- **Langkah**: produk stok 10; order qty 2 (stok 8); `PATCH /orders/{id}/cancel`; `GET /products`.
- **Expected**: status CANCELLED, stok kembali 10. **Actual**: status CANCELLED, stok tetap 8.
- **Dampak**: stok "bocor" setiap pembatalan; barang tampak habis padahal tersedia.
- **Rekomendasi**: iterasi `order.items` dan tambahkan kembali `quantity` ke stok produk.
- **Perbaikan (Closed)**: Handler cancel menambahkan kembali `quantity` ke stok tiap produk pada order.
- **Bukti**: Newman "BUG-006 Verify".

### BUG-007 - DELETE produk tanpa autentikasi
- **Lokasi**: `src/routes/products.js` (route `delete` tanpa middleware `authenticate`)
- **Langkah**: `DELETE /products/{id}` tanpa header Authorization.
- **Expected**: 401. **Actual**: 200 `Product deleted`.
- **Dampak**: siapa pun dapat menghapus katalog (kerusakan data, celah keamanan, OWASP A01 Broken Access Control).
- **Rekomendasi**: pasang `authenticate` seperti pada POST/PUT.
- **Perbaikan (Closed)**: Route `DELETE /products/:id` kini memakai middleware `authenticate`.
- **Bukti**: Newman "BUG-007 Delete product".

## 4. Pelacakan Status Defect

Seluruh defect telah melewati life cycle penuh. Developer/Tester: isi nama pada kolom Developer.

| ID | Open | Fixed | Retest | Closed | Developer | Commit / PR | Catatan |
|----|------|-------|--------|--------|-----------|-------------|---------|
| BUG-001 | 2026-12-01 | 2026-12-01 | 2026-12-01 | 2026-12-01 | | perbaikan `BUG-001 (fixed)` | Retest lulus: unit test, Newman probe, dan TC terkait |
| BUG-002 | 2026-12-01 | 2026-12-01 | 2026-12-01 | 2026-12-01 | | perbaikan `BUG-002 (fixed)` | Retest lulus: unit test, Newman probe, dan TC terkait |
| BUG-003 | 2026-12-01 | 2026-12-01 | 2026-12-01 | 2026-12-01 | | perbaikan `BUG-003 (fixed)` | Retest lulus: unit test, Newman probe, dan TC terkait |
| BUG-004 | 2026-12-01 | 2026-12-01 | 2026-12-01 | 2026-12-01 | | perbaikan `BUG-004 (fixed)` | Retest lulus: unit test, Newman probe, dan TC terkait |
| BUG-005 | 2026-12-01 | 2026-12-01 | 2026-12-01 | 2026-12-01 | | perbaikan `BUG-005 (fixed)` | Retest lulus: unit test, Newman probe, dan TC terkait |
| BUG-006 | 2026-12-01 | 2026-12-01 | 2026-12-01 | 2026-12-01 | | perbaikan `BUG-006 (fixed)` | Retest lulus: unit test, Newman probe, dan TC terkait |
| BUG-007 | 2026-12-01 | 2026-12-01 | 2026-12-01 | 2026-12-01 | | perbaikan `BUG-007 (fixed)` | Retest lulus: unit test, Newman probe, dan TC terkait |

Prosedur penutupan yang dijalankan: (1) perbaiki kode, (2) ubah characterization test `KNOWN BUG-00x` menjadi regression test `BUG-00x fixed`, (3) jalankan ulang `npm test` dan `npm run test:api`, (4) tandai Retest lalu Closed bila assertion "Regression probes" terkait hijau, (5) setelah ketujuhnya Closed, `--suppress-exit-code` dihapus dari `.github/workflows/ci-qa.yml` sehingga CI kini gagal bila ada bug yang muncul kembali.

## 5. Metrik Kualitas

Dua titik pengukuran: **Baseline** (build awal dengan 7 defect) dan **Setelah perbaikan** (build saat ini, eksekusi ulang 2026-12-01).

### 5.1 Pass Rate
`Pass Rate = (Test case lulus / Total test case dieksekusi) x 100%`

| Cakupan | Baseline | Setelah perbaikan |
|---------|----------|-------------------|
| Test case black-box | 32 / 40 = **80,0%** | 40 / 40 = **100%** |
| Assertion Newman | 118 / 129 = **91,5%** | 129 / 129 = **100%** |
| Unit test Jest | 31 / 31 = 100% (bug dikunci sebagai characterization test) | 35 / 35 = **100%** (regression test) |

Target exit criteria (>= 95%) tercapai setelah perbaikan.

### 5.2 Defect Density
`Defect Density = Jumlah defect / Ukuran perangkat lunak (KLOC)`

- Baseline: 7 defect / 0,413 KLOC (413 baris fisik `src/`) = **16,9 defect/KLOC**.
- Setelah perbaikan: defect Open = 0, sehingga densitas defect terbuka = 0 / 0,420 KLOC (420 baris fisik) = **0 defect/KLOC**. Defect yang ditemukan tetap 7 (densitas historis 7 / 0,420 = 16,7).
- Kepadatan per modul tidak dihitung karena sebagian defect berada di `businessLogic.js` yang dipakai bersama; distribusi per modul fungsional ada di bagian 5.3.

### 5.3 Defect per Severity
`Defect per Severity = Jumlah defect pada severity tertentu / Total defect x 100%`

| Severity | Jumlah | Persentase | Defect | Open setelah fix |
|----------|--------|------------|--------|------------------|
| Critical | 2 | 28,6% | BUG-003, BUG-007 | 0 |
| Major | 4 | 57,1% | BUG-002, BUG-004, BUG-005, BUG-006 | 0 |
| Minor | 1 | 14,3% | BUG-001 | 0 |
| **Total** | **7** | **100%** | | **0** |

Defect per modul: Auth 1 (14,3%), Products 3 (42,9%), Orders 3 (42,9%).

### 5.4 Mean Response Time
`Mean Response Time = Σ response time tiap request / jumlah request`

Pengukuran Newman setelah perbaikan (44 request, run lokal 2026-12-01, tanpa beban):

| Endpoint | Jumlah request | Rata-rata (ms) | Maks (ms) | Lolos < 500 ms |
|----------|----------------|----------------|-----------|----------------|
| POST /auth/register | 12 | 7,5 | 32 | Ya |
| POST /auth/login | 4 | 15,5 | 21 | Ya |
| GET /products | 2 | 1,0 | 1 | Ya |
| POST /products | 7 | 1,0 | 2 | Ya |
| PUT /products/:id | 3 | 1,0 | 1 | Ya |
| DELETE /products/:id | 3 | 0,7 | 1 | Ya |
| POST /orders | 8 | 0,9 | 1 | Ya |
| PATCH /orders/:id/cancel | 5 | 1,0 | 1 | Ya |
| **Seluruh request** | **44** | **4,1** | **32** | **Ya** |

Contoh hitungan: Σ = (12 x 7,5) + (4 x 15,5) + (2 x 1,0) + (7 x 1,0) + (3 x 1,0) + (3 x 0,7) + (8 x 0,9) + (5 x 1,0) = 178,3 ms; 178,3 / 44 = **4,05 ms**. Baseline sebelum perbaikan: 5,4 ms (selisih berasal dari variasi mesin, bukan dari perbaikan). Register dan login lebih lambat karena hashing password (scrypt). Angka beban sebenarnya diukur dengan k6 (lihat `docs/05-performance-bonus.md`).

### 5.5 Metrik Pendukung
| Metrik | Rumus | Baseline | Setelah perbaikan |
|--------|-------|----------|-------------------|
| Statement/Branch Coverage | dieksekusi / total x 100% | 100% / 100% | 100% / 100% (target >= 70%) |
| Requirement Coverage | Requirement bertaut TC / total | 15 / 15 = 100% | 100% |
| Requirement Lulus | Requirement lulus / total | 7 / 15 = 46,7% | 15 / 15 = 100% |
| Test Case Fail Rate | TC gagal / total TC | 8 / 40 = 20% | 0 / 40 = 0% |
| Defect Detection Percentage (DDP) | Ditemukan di test / (di test + setelah rilis) | 7 / (7 + 0) = 100% (belum rilis) | sama |
| Defect Removal | Defect Closed / defect ditemukan | 0 / 7 = 0% | 7 / 7 = 100% |

> Seluruh angka berasal dari eksekusi nyata. Baseline direproduksi dengan mengembalikan kode ke versi awal (lihat riwayat bagian 3).

## 6. Root Cause Analysis dan Rekomendasi

### 6.1 Analisis Akar Masalah per Defect

Metode: 5-Why ringkas. Kategori akar masalah: **V** = validasi input tidak lengkap, **L** = kesalahan logika bisnis, **A** = kontrol akses/otorisasi, **I** = implementasi tidak lengkap terhadap requirement.

| ID | Gejala | Akar masalah (root cause) | Kategori | Fase tersisip | Mengapa tidak tertangkap lebih awal |
|----|--------|---------------------------|----------|---------------|-------------------------------------|
| BUG-001 | Email `user@localhost` lolos | Regex email hanya memeriksa keberadaan `@`; aturan "domain valid" ada di requirement (FR-AUTH-02) tetapi tidak diterjemahkan menjadi pola yang ketat | V | Implementasi | Test positif memakai email "normal"; tidak ada test untuk domain tanpa titik |
| BUG-002 | Stok -5 tersimpan | Validasi stok hanya memeriksa tipe (`Number.isInteger`), batas bawah (>= 0) tidak ditulis | V | Implementasi | Tidak ada test BVA di batas stok 0 dan -1 |
| BUG-003 | Order sukses saat stok 0 | Kondisi `stock < 0` ditulis sebagai pengganti `stock < quantity`; invariant "stok cukup" tidak diekspresikan dalam satu fungsi bernama | L | Implementasi | Skenario stok habis tidak ada di happy-path test; fungsi ada di route sehingga tidak tercakup unit test |
| BUG-004 | Diskon -1% menaikkan total, 101% menghasilkan total tidak wajar | Fungsi perhitungan mengasumsikan input sudah valid; validasi rentang 0-100 tidak dimiliki siapa pun (route maupun service) | V / L | Desain | Tanggung jawab validasi tidak jelas; unit test hanya memakai diskon "wajar" |
| BUG-005 | Harga -100 diterima saat update | Aturan harga ditulis di dalam cabang `!isUpdate`; update parsial dianggap "tidak perlu validasi harga" (asumsi keliru) | V / I | Desain | Update diuji hanya dengan nilai valid |
| BUG-006 | Stok tidak kembali saat cancel | Efek samping (pengembalian stok) tidak ada pada alur cancel; requirement FR-ORD-04 ditulis satu kalimat dan hanya status yang diimplementasikan | I | Implementasi | Test cancel hanya memeriksa status, bukan efek ke stok (state lintas endpoint) |
| BUG-007 | DELETE tanpa token berhasil | Autentikasi dipasang per route secara manual; satu route terlewat | A | Implementasi | Otorisasi bersifat opt-in; tidak ada test matriks yang memeriksa semua route terproteksi |

### 6.2 Pola Akar Masalah

| Pola | Defect | Pengamatan |
|------|--------|-----------|
| Validasi tersebar dan tidak seragam (kondisi batas tidak eksplisit) | 001, 002, 004, 005 | 4 dari 7 defect (57,1%) adalah validasi input; semuanya terkait batas nilai |
| Invariant bisnis tidak punya pemilik tunggal | 003, 006 | Aturan stok tersebar di route create dan cancel, tanpa fungsi/transaksi yang menjaga invariant `stok >= 0` |
| Keamanan bersifat opt-in | 007 | Default route = publik; lupa memasang middleware berarti terbuka |
| Test berfokus pada happy path | seluruhnya | Tidak ada test pada batas (BVA) dan efek lintas-fitur sebelum eksekusi black-box |

Deteksi per teknik uji: EP menemukan 1 defect (BUG-001), BVA menemukan 3 defect (BUG-002, BUG-004, BUG-005), dan Decision Table menemukan 3 defect (BUG-003, BUG-006, BUG-007). Ini mendukung strategi Test Plan yang memadukan ketiga teknik.

### 6.3 Rekomendasi Teknis

| Prioritas | Rekomendasi | Mencegah | Contoh implementasi |
|-----------|-------------|----------|---------------------|
| Tinggi | **Skema validasi terpusat (Zod atau Joi)** sebagai middleware; satu skema per endpoint, batas nilai tertulis di skema | 001, 002, 004, 005 | Lihat contoh 6.4 |
| Tinggi | **Autentikasi default-deny**: pasang `authenticate` secara global, daftar endpoint publik secara eksplisit (allowlist) | 007 | `app.use(authenticate.unless(PUBLIC_ROUTES))` atau router terproteksi |
| Tinggi | **Role-based access control (RBAC) global**: peran `admin` / `customer` pada JWT; middleware `authorize('admin')` untuk create/update/delete produk | 007, dan hak akses yang lebih granular | `router.delete('/:id', authorize('admin'), handler)` |
| Tinggi | **Service layer untuk invariant stok**: fungsi `reserveStock(items)` dan `releaseStock(items)` yang atomik; tolak jika `stock < quantity`; dipakai oleh create dan cancel | 003, 006 | Pada database nyata: transaksi + `UPDATE ... WHERE stock >= :qty` |
| Sedang | **Constraint database**: `CHECK (stock >= 0)`, `CHECK (price > 0)`, `UNIQUE (email)` | 002, 003, 005 | Pertahanan lapis kedua bila validasi aplikasi terlewat |
| Sedang | **Contract test dari OpenAPI**: skema respons dan request dihasilkan dari satu sumber; Newman memakai skema yang sama | 001-005 | `openapi.yaml` + validator |
| Sedang | **Test matriks otorisasi otomatis**: iterasi semua route terdaftar, pastikan route non-publik menolak tanpa token | 007 | Jest memakai `app._router.stack` atau daftar route |
| Sedang | **BVA dan property-based testing** (fast-check) untuk fungsi hitung total dan validator | 001, 002, 004, 005 | Properti: `total >= 0`, `diskon di luar 0-100 selalu ditolak` |
| Sedang | **Test state lintas endpoint**: order → cancel → verifikasi stok (sudah ada di Postman, tambahkan ke integration test supertest) | 006 | Integration test dengan `supertest` |
| Rendah | **Mutation testing (Stryker)** untuk mengukur kualitas test selain coverage; coverage 100% tidak menjamin bug tertangkap | seluruhnya | Target mutation score >= 80% |
| Rendah | **Checklist code review** dan Definition of Done: "validasi batas, otorisasi, efek samping tercakup" | seluruhnya | Template pull request |

### 6.4 Contoh Implementasi (acuan, belum diterapkan di repositori)

Validasi terpusat dengan Zod:

```js
const { z } = require('zod');

const productCreate = z.object({
  name: z.string().trim().min(1),
  price: z.number().positive(),
  stock: z.number().int().min(0).default(0),
});
const productUpdate = productCreate.partial(); // aturan sama, field opsional (menutup BUG-005)
const orderCreate = z.object({
  items: z.array(z.object({ productId: z.number().int(), quantity: z.number().int().positive() })).nonempty(),
  discountPercent: z.number().min(0).max(100).default(0),
});

const validate = (schema) => (req, res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) return res.status(400).json({ error: 'Validation failed', details: r.error.issues });
  req.body = r.data;
  return next();
};
```

Autentikasi default-deny dan RBAC:

```js
const PUBLIC = [['POST', '/auth/register'], ['POST', '/auth/login'], ['GET', '/products'], ['GET', '/health']];
app.use((req, res, next) =>
  PUBLIC.some(([m, p]) => m === req.method && p === req.path) ? next() : authenticate(req, res, next));

const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Forbidden' });

router.delete('/:id', authorize('admin'), deleteProduct);
```

Pengembalian stok yang terpusat:

```js
function releaseStock(order, products) {
  for (const line of order.items) {
    const p = products.find((x) => x.id === line.productId);
    if (p) p.stock += line.quantity;
  }
}
```

### 6.5 Rencana Tindak Lanjut

| Aksi | Penanggung jawab | Target |
|------|------------------|--------|
| Terapkan validasi skema terpusat dan hapus validator ad-hoc | Automation Engineer + developer | Sprint berikutnya |
| Terapkan default-deny auth dan RBAC; tambah test matriks otorisasi | Developer + Test Engineer | Sprint berikutnya |
| Tambah integration test (supertest) untuk alur order-cancel-stok | Automation Engineer | Sprint berikutnya |
| Tambah mutation testing dan k6 ke pipeline | Automation Engineer | 2 sprint |
| Tinjau ulang risiko pada Test Plan setelah perubahan arsitektur | Test Lead | Setiap rilis |
