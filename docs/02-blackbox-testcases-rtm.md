# Black-Box Test Case dan Requirement Traceability Matrix

<!-- ringkasan-angka:start -->
> **Angka acuan proyek (build setelah perbaikan, 2026-12-01):** 35 unit test Jest, coverage 100% · Newman 44 request dan 129 assertion, 0 gagal · 40 test case black-box, pass rate 100% (baseline sebelum perbaikan 80%) · 7 defect, seluruhnya Closed · Cyclomatic Complexity: `validateRegistration` V(G)=8, `validateProduct` V(G)=12 (11 feasible path), `calculateOrderTotal` V(G)=10
<!-- ringkasan-angka:end -->

Teknik: **EP** (Equivalence Partitioning), **BVA** (Boundary Value Analysis), **DT** (Decision Table).
Actual Result diisi sesuai kondisi kode saat ini, yaitu **setelah** ke-7 bug diperbaiki (eksekusi ulang 2026-12-01 terhadap `npm start`, diverifikasi dengan Newman dan unit test). Hasil sebelum perbaikan dicatat dalam tanda kurung sebagai riwayat. Status ditulis di awal kolom: Lulus atau Gagal.
Kolom Severity = dampak jika test gagal / jika perilaku tidak sesuai (Critical, Major, Minor).

## 1. Daftar Requirement

| ID | Requirement |
|----|-------------|
| FR-AUTH-01 | Pengguna dapat registrasi dengan nama (>= 2 karakter), email, dan password valid |
| FR-AUTH-02 | Email harus berformat valid, termasuk domain |
| FR-AUTH-03 | Password minimal 8 karakter dan memuat minimal 1 angka |
| FR-AUTH-04 | Email harus unik; duplikat ditolak (409) |
| FR-AUTH-05 | Login dengan kredensial benar menghasilkan JWT; kredensial salah/kurang ditolak |
| FR-PROD-01 | Daftar produk dapat dilihat publik |
| FR-PROD-02 | Pembuat produk wajib login; nama wajib, harga > 0, stok bilangan bulat >= 0 |
| FR-PROD-03 | Update produk wajib login; aturan validasi sama; produk harus ada |
| FR-PROD-04 | Hapus produk wajib login; produk harus ada |
| FR-ORD-01 | Order wajib login; produk harus ada; quantity bilangan bulat > 0 |
| FR-ORD-02 | Order ditolak jika stok tidak mencukupi; stok berkurang saat order sukses |
| FR-ORD-03 | Total = subtotal - diskon (0-100%) + ongkir (gratis jika subtotal >= 500.000, selain itu 15.000) |
| FR-ORD-04 | Pembatalan order: hanya pemilik, hanya sekali, stok dikembalikan |
| NFR-01 | Response time API < 500 ms |
| NFR-02 | Endpoint terproteksi menolak permintaan tanpa token valid (401) |

## 2. Decision Table

**DT-1 Login** (kondisi: email terdaftar, password benar, field lengkap)

| Aturan | R1 | R2 | R3 | R4 |
|--------|----|----|----|----|
| Field lengkap | Y | Y | Y | N |
| Email terdaftar | Y | Y | N | - |
| Password benar | Y | N | - | - |
| **Aksi** | 200 + JWT | 401 | 401 | 400 |
| Test case | TC-AUTH-09 | TC-AUTH-10 | TC-AUTH-11 | TC-AUTH-12 |

**DT-2 Create Order** (kondisi: token valid, produk ada, quantity valid, stok cukup)

| Aturan | R1 | R2 | R3 | R4 | R5 |
|--------|----|----|----|----|----|
| Token valid | Y | N | Y | Y | Y |
| Produk ada | Y | - | N | Y | Y |
| Quantity valid | Y | - | - | N | Y |
| Stok cukup | Y | - | - | - | N |
| **Aksi** | 201 | 401 | 404 | 400 | 409 |
| Test case | TC-ORD-01 | TC-ORD-10 | TC-ORD-11 | TC-ORD-09 | TC-ORD-08 |

**DT-3 Cancel Order** (kondisi: order ada, pemilik, status CREATED)

| Aturan | R1 | R2 | R3 | R4 |
|--------|----|----|----|----|
| Order ada | Y | Y | Y | N |
| Pemilik | Y | Y | N | - |
| Status CREATED | Y | N | - | - |
| **Aksi** | 200 + stok kembali | 409 | 403 | 404 |
| Test case | TC-ORD-12 | TC-ORD-13 | TC-ORD-14 | (di Postman) |

**DT-4 Delete Product** (kondisi: token valid, produk ada)

| Aturan | R1 | R2 | R3 |
|--------|----|----|----|
| Token valid | Y | Y | N |
| Produk ada | Y | N | Y |
| **Aksi** | 200 | 404 | 401 |
| Test case | TC-PROD-13 | TC-PROD-14 | TC-PROD-12 |

## 3. Test Case (40)

Data umum: pengguna terdaftar `qa@retailflow.test` / `Passw0rd123` dan JWT valid (`{{token}}`) untuk kasus yang memerlukan login. Produk seed: id 1 Kaos Polos (50.000, stok 100).

### 3.1 Modul Auth (12)

| ID | Modul | Teknik | Pre-condition | Steps | Test Data | Expected Result | Actual Result | Severity |
|----|-------|--------|---------------|-------|-----------|-----------------|---------------|----------|
| TC-AUTH-01 | Auth | EP (valid) | Email belum terdaftar | POST /auth/register | name `Budi Santoso`, email `budi@retailflow.test`, password `Passw0rd1` | 201, body `data` berisi id, name, email tanpa password | Lulus: 201, sesuai | Critical |
| TC-AUTH-02 | Auth | EP (email invalid: tanpa @) | - | POST /auth/register | email `budi.retailflow.test` | 400, details memuat error email | Lulus: 400 `email format is invalid` | Major |
| TC-AUTH-03 | Auth | EP (email invalid: tanpa domain) | - | POST /auth/register | email `budi@localhost` | 400 (domain tidak valid) | Lulus: 400 (sebelumnya Gagal: 201, BUG-001 Closed) | Minor |
| TC-AUTH-04 | Auth | BVA (password 7 = batas bawah - 1) | - | POST /auth/register | password `Passwo1` (7 char) | 400, error panjang password | Lulus: 400 `password must be at least 8 characters` | Major |
| TC-AUTH-05 | Auth | BVA (password 8 = batas bawah) | Email belum terdaftar | POST /auth/register | password `Passwor1` (8 char) | 201 | Lulus: 201 | Major |
| TC-AUTH-06 | Auth | EP (password tanpa angka) | - | POST /auth/register | password `PasswordOnly` | 400, error digit | Lulus: 400 `password must contain at least one digit` | Major |
| TC-AUTH-07 | Auth | BVA (name 1 = batas bawah - 1) | - | POST /auth/register | name `A` | 400, error name | Lulus: 400 `name must be at least 2 characters` | Minor |
| TC-AUTH-08 | Auth | DT (email duplikat) | Email `budi@retailflow.test` sudah terdaftar | POST /auth/register ulang | Data sama dengan TC-AUTH-01 | 409 `Email already registered` | Lulus: 409 | Major |
| TC-AUTH-09 | Auth | DT-1 R1 | User terdaftar | POST /auth/login | email dan password benar | 200, `token` JWT (3 segmen), `expiresIn` 3600 | Lulus: 200, sesuai | Critical |
| TC-AUTH-10 | Auth | DT-1 R2 | User terdaftar | POST /auth/login | password salah `WrongPass999` | 401 | Lulus: 401 `Invalid email or password` | Critical |
| TC-AUTH-11 | Auth | DT-1 R3 | - | POST /auth/login | email `ghost@retailflow.test` | 401 (pesan sama, tidak membocorkan keberadaan akun) | Lulus: 401 | Major |
| TC-AUTH-12 | Auth | DT-1 R4 / EP | User terdaftar | POST /auth/login | body hanya `email` | 400 `email and password are required` | Lulus: 400 | Minor |

### 3.2 Modul Products (14)

| ID | Modul | Teknik | Pre-condition | Steps | Test Data | Expected Result | Actual Result | Severity |
|----|-------|--------|---------------|-------|-----------|-----------------|---------------|----------|
| TC-PROD-01 | Products | EP (valid, publik) | Server baru start | GET /products tanpa token | - | 200, `data` array produk, `total` = jumlah data | Lulus: 200, 3 produk seed | Major |
| TC-PROD-02 | Products | EP (valid) | Token valid | POST /products | name `Sepatu`, price 250000, stock 10 | 201, produk dengan id baru | Lulus: 201 | Critical |
| TC-PROD-03 | Products | DT (tanpa token) | - | POST /products tanpa Authorization | body valid | 401 | Lulus: 401 `Authentication required` | Major |
| TC-PROD-04 | Products | BVA (price 0, batas) | Token valid | POST /products | price 0 | 400 | Lulus: 400 `price must be a number greater than 0` | Major |
| TC-PROD-05 | Products | BVA (price 1, batas atas valid) | Token valid | POST /products | price 1 | 201 | Lulus: 201 | Minor |
| TC-PROD-06 | Products | BVA (stock 0, batas valid) | Token valid | POST /products | stock 0 | 201, stock 0 | Lulus: 201 | Minor |
| TC-PROD-07 | Products | BVA (stock -1, di bawah batas) | Token valid | POST /products | stock -1 | 400 | Lulus: 400 `stock must be a non-negative integer` (sebelumnya Gagal: 201, BUG-002 Closed) | Major |
| TC-PROD-08 | Products | EP (stock desimal) | Token valid | POST /products | stock 1.5 | 400 `stock must be an integer` | Lulus: 400 | Minor |
| TC-PROD-09 | Products | EP (update valid) | Produk ada, token valid | PUT /products/{id} | price 275000, stock 12 | 200, nilai terbarui | Lulus: 200 | Major |
| TC-PROD-10 | Products | BVA (price negatif saat update) | Produk ada, token valid | PUT /products/{id} | price -100 | 400 | Lulus: 400 (sebelumnya Gagal: 200, harga jadi -100, BUG-005 Closed) | Major |
| TC-PROD-11 | Products | EP (id tidak ada) | Token valid | PUT /products/999999 | price 1000 | 404 | Lulus: 404 `Product not found` | Minor |
| TC-PROD-12 | Products | DT-4 R3 (tanpa token) | Produk ada | DELETE /products/{id} tanpa Authorization | - | 401 | Lulus: 401 (sebelumnya Gagal: 200, produk terhapus, BUG-007 Closed) | Critical |
| TC-PROD-13 | Products | DT-4 R1 | Produk ada, token valid | DELETE /products/{id} | - | 200 `Product deleted` | Lulus: 200 | Major |
| TC-PROD-14 | Products | DT-4 R2 | Token valid | DELETE /products/999999 | - | 404 | Lulus: 404 | Minor |

### 3.3 Modul Orders (14)

Pre-condition umum: pengguna login. Contoh produk P-A harga 100.000 stok 10 (kecuali dinyatakan lain). Ongkir 15.000 jika subtotal < 500.000.

| ID | Modul | Teknik | Pre-condition | Steps | Test Data | Expected Result | Actual Result | Severity |
|----|-------|--------|---------------|-------|-----------|-----------------|---------------|----------|
| TC-ORD-01 | Orders | DT-2 R1 | P-A stok 10 | POST /orders | items `[{P-A, qty 2}]`, tanpa diskon | 201; subtotal 200000, shipping 15000, total 215000, status CREATED, stok P-A menjadi 8 | Lulus: Sesuai | Critical |
| TC-ORD-02 | Orders | BVA (subtotal 499.999) | Produk harga 499999 stok 5 | POST /orders | qty 1 | 201; shipping 15000; total 514999 | Lulus: Sesuai | Major |
| TC-ORD-03 | Orders | BVA (subtotal 500.000) | Produk harga 500000 stok 5 | POST /orders | qty 1 | 201; shipping 0; total 500000 | Lulus: Sesuai | Major |
| TC-ORD-04 | Orders | EP (diskon valid 10%) | P-A stok 10 | POST /orders | qty 2, discountPercent 10 | 201; discountAmount 20000; total 195000 | Lulus: Sesuai | Major |
| TC-ORD-05 | Orders | BVA (diskon 100, batas atas) | P-A stok 10 | POST /orders | qty 2, discountPercent 100 | 201; discountAmount 200000; total 15000 (ongkir saja) | Lulus: Sesuai | Minor |
| TC-ORD-06 | Orders | BVA (diskon -1, di bawah batas) | P-A stok 10 | POST /orders | qty 2, discountPercent -1 | 400 | Lulus: 400 `discountPercent must be a number between 0 and 100` (sebelumnya Gagal: 201, total 217000, BUG-004 Closed) | Major |
| TC-ORD-07 | Orders | BVA (diskon 101, di atas batas) | P-A stok 10 | POST /orders | qty 2, discountPercent 101 | 400 | Lulus: 400 `discountPercent must be a number between 0 and 100` (sebelumnya Gagal: 201, total 13000, BUG-004 Closed) | Major |
| TC-ORD-08 | Orders | DT-2 R5 (stok tidak cukup) | P-A stok 0 | POST /orders | qty 1 | 409 `Insufficient stock` | Lulus: 409 `Insufficient stock`, stok tetap 0 (sebelumnya Gagal: 201, stok -1, BUG-003 Closed) | Critical |
| TC-ORD-09 | Orders | DT-2 R4 / BVA (qty 0) | P-A ada | POST /orders | qty 0 | 400 `quantity must be a positive integer` | Lulus: 400 | Major |
| TC-ORD-10 | Orders | DT-2 R2 (tanpa token) | - | POST /orders tanpa Authorization | items valid | 401 | Lulus: 401 | Major |
| TC-ORD-11 | Orders | DT-2 R3 (produk tidak ada) | Token valid | POST /orders | productId 999999 | 404 `Product 999999 not found` | Lulus: 404 | Minor |
| TC-ORD-12 | Orders | DT-3 R1 | Order CREATED qty 2 untuk P-A (stok 8) | PATCH /orders/{id}/cancel oleh pemilik | - | 200, status CANCELLED, stok P-A kembali 10 | Lulus: 200 CANCELLED, stok P-A kembali 10 (sebelumnya Gagal: stok tetap 8, BUG-006 Closed) | Major |
| TC-ORD-13 | Orders | DT-3 R2 | Order sudah CANCELLED | PATCH /orders/{id}/cancel lagi | - | 409 `Order already cancelled` | Lulus: 409 | Minor |
| TC-ORD-14 | Orders | DT-3 R3 | Order milik user A; login sebagai user B | PATCH /orders/{id}/cancel oleh B | token user B | 403 | Lulus: 403 | Major |

### 3.4 Ringkasan Eksekusi

| Modul | Jumlah | Lulus sebelum fix | Lulus setelah fix | Defect (Closed) |
|-------|--------|-------------------|-------------------|-----------------|
| Auth | 12 | 11 | 12 | BUG-001 |
| Products | 14 | 11 | 14 | BUG-002, BUG-005, BUG-007 |
| Orders | 14 | 10 | 14 | BUG-003, BUG-004 (2 TC), BUG-006 |
| **Total** | **40** | **32** | **40** | 7 defect unik |

Komposisi teknik (TC berteknik ganda dihitung pada teknik pertama di kolom Teknik): EP 10, BVA 13, DT 17 (total 40).

Catatan otomasi: sebagian besar skenario di atas diotomasi pada `postman/collection.json` (termasuk skenario register data-driven di `postman/testdata.csv`); skenario BVA lain dan verifikasi stok dieksekusi manual/unit test sesuai Test Plan.

## 4. Requirement Traceability Matrix (RTM)

| Requirement | Test Case | Jumlah TC | Status Akhir |
|-------------|-----------|-----------|--------------|
| FR-AUTH-01 | TC-AUTH-01, TC-AUTH-05, TC-AUTH-07 | 3 | Lulus |
| FR-AUTH-02 | TC-AUTH-02, TC-AUTH-03 | 2 | Lulus (BUG-001 Closed) |
| FR-AUTH-03 | TC-AUTH-04, TC-AUTH-05, TC-AUTH-06 | 3 | Lulus |
| FR-AUTH-04 | TC-AUTH-08 | 1 | Lulus |
| FR-AUTH-05 | TC-AUTH-09, TC-AUTH-10, TC-AUTH-11, TC-AUTH-12 | 4 | Lulus |
| FR-PROD-01 | TC-PROD-01 | 1 | Lulus |
| FR-PROD-02 | TC-PROD-02, TC-PROD-04, TC-PROD-05, TC-PROD-06, TC-PROD-07, TC-PROD-08 | 6 | Lulus (BUG-002 Closed) |
| FR-PROD-03 | TC-PROD-09, TC-PROD-10, TC-PROD-11 | 3 | Lulus (BUG-005 Closed) |
| FR-PROD-04 | TC-PROD-12, TC-PROD-13, TC-PROD-14 | 3 | Lulus (BUG-007 Closed) |
| FR-ORD-01 | TC-ORD-01, TC-ORD-09, TC-ORD-11 | 3 | Lulus |
| FR-ORD-02 | TC-ORD-01, TC-ORD-08 | 2 | Lulus (BUG-003 Closed) |
| FR-ORD-03 | TC-ORD-02, TC-ORD-03, TC-ORD-04, TC-ORD-05, TC-ORD-06, TC-ORD-07 | 6 | Lulus (BUG-004 Closed) |
| FR-ORD-04 | TC-ORD-12, TC-ORD-13, TC-ORD-14 | 3 | Lulus (BUG-006 Closed) |
| NFR-01 | Seluruh TC (diukur lewat assertion response time < 500 ms pada setiap request Newman) | 40 | Lulus (rata-rata 4,1 ms, maks 32 ms) |
| NFR-02 | TC-PROD-03, TC-PROD-12, TC-ORD-10 | 3 | Lulus (BUG-007 Closed) |

**Cakupan requirement**: 15 dari 15 requirement (100%) memiliki minimal 1 test case. Requirement berstatus Lulus setelah perbaikan: 15 dari 15 (100%); sebelum perbaikan 7 dari 15 (46,7%).

**Cakupan balik**: setiap TC pada bagian 3 muncul minimal sekali di RTM (40 dari 40 TC tertaut).
