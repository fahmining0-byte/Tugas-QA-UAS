# White-Box Analysis: Control Flow Graph & Cyclomatic Complexity

<!-- ringkasan-angka:start -->
> **Angka acuan proyek (build setelah perbaikan, 2026-12-01):** 35 unit test Jest, coverage 100% · Newman 44 request dan 129 assertion, 0 gagal · 40 test case black-box, pass rate 100% (baseline sebelum perbaikan 80%) · 7 defect, seluruhnya Closed · Cyclomatic Complexity: `validateRegistration` V(G)=8, `validateProduct` V(G)=12 (11 feasible path), `calculateOrderTotal` V(G)=10
<!-- ringkasan-angka:end -->

Objek: `src/services/businessLogic.js`. Pengujian: `tests/businessLogic.test.js` (35 unit test).

## Metode

- Setiap kondisi atomik (`||` dan `&&` dipisah) menjadi satu node keputusan (predicate, P), sehingga graf mencerminkan short-circuit evaluation.
- **V(G) = E - N + 2** (E = edge, N = node) dan **V(G) = P + 1**. Keduanya harus sama (cross-check).
- Default parameter (`= {}`, `= false`, `= 0`) tidak dihitung sebagai predicate pada CFG, tetapi tetap dihitung sebagai branch oleh Istanbul dan sudah ditutup oleh test.
- Edge berlabel `T` / `F` = hasil predicate benar / salah. `throw` dianggap menuju node exit.

---

## Fungsi 1: `validateRegistration`

```js
function validateRegistration({ name, email, password } = {}) {
  const errors = [];                                                   // N1
  if (typeof name !== 'string' || name.trim().length < 2) {            // N2 (P1), N3 (P2)
    errors.push('name ...');                                           // N4
  }
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) {         // N5 (P3), N6 (P4)
    errors.push('email ...');                                          // N7
  }
  if (typeof password !== 'string' || password.length < 8) {           // N8 (P5), N9 (P6)
    errors.push('password length ...');                                // N10
  } else if (!/\d/.test(password)) {                                   // N11 (P7)
    errors.push('password digit ...');                                 // N12
  }
  return { valid: errors.length === 0, errors };                       // N13
}
```

```mermaid
flowchart TD
    N1["N1: errors = []"] --> N2{"N2: typeof name !== 'string'"}
    N2 -- T --> N4["N4: push name error"]
    N2 -- F --> N3{"N3: name.trim().length < 2"}
    N3 -- T --> N4
    N3 -- F --> N5{"N5: typeof email !== 'string'"}
    N4 --> N5
    N5 -- T --> N7["N7: push email error"]
    N5 -- F --> N6{"N6: !EMAIL_REGEX.test(email)"}
    N6 -- T --> N7
    N6 -- F --> N8{"N8: typeof password !== 'string'"}
    N7 --> N8
    N8 -- T --> N10["N10: push length error"]
    N8 -- F --> N9{"N9: password.length < 8"}
    N9 -- T --> N10
    N9 -- F --> N11{"N11: !/\\d/.test(password)"}
    N10 --> N13(["N13: return result"])
    N11 -- T --> N12["N12: push digit error"]
    N11 -- F --> N13
    N12 --> N13
```

**Perhitungan manual**

- N = 13, E = 19 (N1:1, N2:2, N3:2, N4:1, N5:2, N6:2, N7:1, N8:2, N9:2, N10:1, N11:2, N12:1)
- V(G) = E - N + 2 = 19 - 13 + 2 = **8**
- Cross-check: P = 7 (P1..P7), V(G) = 7 + 1 = **8** (terverifikasi)
- Jumlah region tertutup pada graf = 7, ditambah region luar = **8** (terverifikasi)

**Basis path (8 jalur independen)**

| # | Jalur | Predicate yang di-flip | Contoh test (tests/businessLogic.test.js) |
|---|-------|------------------------|------------------------------------------|
| 1 | 1-2-3-5-6-8-9-11-13 | baseline (semua F) | "menerima data registrasi valid" |
| 2 | 1-2-4-5-6-8-9-11-13 | P1 = T | "menolak nama non-string" |
| 3 | 1-2-3-4-5-6-8-9-11-13 | P2 = T | "menolak nama 1 karakter..." |
| 4 | 1-2-3-5-7-8-9-11-13 | P3 = T | "menolak email ... non-string" |
| 5 | 1-2-3-5-6-7-8-9-11-13 | P4 = T | "menolak email tanpa @" |
| 6 | 1-2-3-5-6-8-10-13 | P5 = T | "menolak password non-string" |
| 7 | 1-2-3-5-6-8-9-10-13 | P6 = T | "BVA password: 7 karakter ditolak" |
| 8 | 1-2-3-5-6-8-9-11-12-13 | P7 = T | "menolak password tanpa angka" |

---

## Fungsi 2: `validateProduct`

Versi setelah perbaikan BUG-002 dan BUG-005 (V(G) sebelumnya 10, kini 12).

```js
function validateProduct(product = {}, isUpdate = false) {
  const errors = [];                                                   // N1
  const { name, price, stock } = product;
  if (!isUpdate || name !== undefined) {                               // N2 (P1), N3 (P2)
    if (typeof name !== 'string' || name.trim() === '') {              // N4 (P3), N5 (P4)
      errors.push('name is required');                                 // N6
    }
  }
  if (!isUpdate || price !== undefined) {                              // N7 (P5), N8 (P6)
    if (typeof price !== 'number' || price <= 0) {                     // N9 (P7), N10 (P8)
      errors.push('price ...');                                        // N11
    }
  }
  if (stock !== undefined) {                                           // N12 (P9)
    if (!Number.isInteger(stock) || stock < 0) {                       // N13 (P10), N14 (P11)
      errors.push('stock must be a non-negative integer');             // N15
    }
  }
  return { valid: errors.length === 0, errors };                       // N16
}
```

```mermaid
flowchart TD
    N1["N1: errors = []; destructure"] --> N2{"N2: !isUpdate"}
    N2 -- T --> N4{"N4: typeof name !== 'string'"}
    N2 -- F --> N3{"N3: name !== undefined"}
    N3 -- T --> N4
    N3 -- F --> N7{"N7: !isUpdate"}
    N4 -- T --> N6["N6: push name error"]
    N4 -- F --> N5{"N5: name.trim() === ''"}
    N5 -- T --> N6
    N5 -- F --> N7
    N6 --> N7
    N7 -- T --> N9{"N9: typeof price !== 'number'"}
    N7 -- F --> N8{"N8: price !== undefined"}
    N8 -- T --> N9
    N8 -- F --> N12{"N12: stock !== undefined"}
    N9 -- T --> N11["N11: push price error"]
    N9 -- F --> N10{"N10: price <= 0"}
    N10 -- T --> N11
    N10 -- F --> N12
    N11 --> N12
    N12 -- T --> N13{"N13: !Number.isInteger(stock)"}
    N12 -- F --> N16(["N16: return result"])
    N13 -- T --> N15["N15: push stock error"]
    N13 -- F --> N14{"N14: stock < 0"}
    N14 -- T --> N15
    N14 -- F --> N16
    N15 --> N16
```

**Perhitungan manual**

- N = 16, E = 26 (N1:1, N2:2, N3:2, N4:2, N5:2, N6:1, N7:2, N8:2, N9:2, N10:2, N11:1, N12:2, N13:2, N14:2, N15:1)
- V(G) = 26 - 16 + 2 = **12**
- Cross-check: P = 11, V(G) = 11 + 1 = **12** (terverifikasi)

**Basis path**

V(G) = 12 secara struktural, tetapi P1 dan P5 sama-sama bergantung pada `isUpdate` (predicate berkorelasi), sehingga satu jalur struktural tidak feasible. Jalur independen yang **dapat dieksekusi = 11**.

| # | Jalur | Predicate yang di-flip | Test |
|---|-------|------------------------|------|
| 1 | 1-2-4-5-7-9-10-12-16 | baseline: create valid tanpa stock | "stok tidak dikirim = valid; stok 0 = valid" |
| 2 | 1-2-4-6-7-9-10-12-16 | P3 = T | "menolak nama kosong atau non-string" (name 5) |
| 3 | 1-2-4-5-6-7-9-10-12-16 | P4 = T | "menolak nama kosong atau non-string" (name '') |
| 4 | 1-2-4-5-7-9-11-12-16 | P7 = T | "menolak price bertipe string" |
| 5 | 1-2-4-5-7-9-10-11-12-16 | P8 = T | "BVA price: 0 ditolak" |
| 6 | 1-2-4-5-7-9-10-12-13-14-16 | P9 = T (stock valid) | "stok ... 0 = valid" |
| 7 | 1-2-4-5-7-9-10-12-13-15-16 | P10 = T | "menolak stok desimal" |
| 8 | 1-2-4-5-7-9-10-12-13-14-15-16 | P11 = T | "BUG-002 fixed: stok negatif ditolak" |
| 9 | 1-2-3-7-8-12-16 | P1 = F, P2 = F, P5 = F, P6 = F (update tanpa field) | "update tanpa field apa pun = valid" |
| 10 | 1-2-3-4-5-7-8-12-16 | P2 = T (update dengan name) | "update dengan name valid diterima" |
| 11 | 1-2-3-7-8-9-10-12-16 | P6 = T (update dengan price) | "update dengan harga valid diterima" |
| - | (struktural ke-12) | P5 = F saat P1 = T | **infeasible**: P5 dan P1 sama-sama `!isUpdate` |

Seluruh edge graf tercakup (branch coverage 100%).

---

## Fungsi 3: `calculateOrderTotal`

Versi setelah perbaikan BUG-004 (V(G) sebelumnya 7, kini 10).

```js
function calculateOrderTotal(items, discountPercent = 0) {
  if (!Array.isArray(items) || items.length === 0) {                   // N2 (P1), N3 (P2)
    throw new Error('items ...');                                      // N4
  }
  if (!Number.isFinite(discountPercent) ||                             // N5 (P3)
      discountPercent < 0 || discountPercent > 100) {                  // N6 (P4), N7 (P5)
    throw new Error('discountPercent ...');                            // N8
  }
  let subtotal = 0;                                                    // N9
  for (const item of items) {                                          // N10 (P6)
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {      // N11 (P7), N12 (P8)
      throw new Error('quantity ...');                                 // N13
    }
    subtotal += item.price * item.quantity;                            // N14
  }
  const discountAmount = Math.round((subtotal * discountPercent) / 100); // N15
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE; // N16 (P9), N17, N18
  const total = Math.round(subtotal - discountAmount + shipping);      // N19
  return { subtotal, discountAmount, shipping, total };
}
```

N1 = entry. N20 = exit tunggal (return maupun throw).

```mermaid
flowchart TD
    N1(["N1: entry"]) --> N2{"N2: !Array.isArray(items)"}
    N2 -- T --> N4["N4: throw items error"]
    N2 -- F --> N3{"N3: items.length === 0"}
    N3 -- T --> N4
    N3 -- F --> N5{"N5: !Number.isFinite(discount)"}
    N5 -- T --> N8["N8: throw discount error"]
    N5 -- F --> N6{"N6: discount < 0"}
    N6 -- T --> N8
    N6 -- F --> N7{"N7: discount > 100"}
    N7 -- T --> N8
    N7 -- F --> N9["N9: subtotal = 0; init loop"]
    N9 --> N10{"N10: ada item berikutnya?"}
    N10 -- T --> N11{"N11: !Number.isInteger(quantity)"}
    N10 -- F --> N15["N15: discountAmount = round(...)"]
    N11 -- T --> N13["N13: throw quantity error"]
    N11 -- F --> N12{"N12: quantity <= 0"}
    N12 -- T --> N13
    N12 -- F --> N14["N14: subtotal += price * quantity"]
    N14 --> N10
    N15 --> N16{"N16: subtotal >= 500000"}
    N16 -- T --> N17["N17: shipping = 0"]
    N16 -- F --> N18["N18: shipping = 15000"]
    N17 --> N19["N19: total = round(...); return"]
    N18 --> N19
    N4 --> N20(["N20: exit"])
    N8 --> N20
    N13 --> N20
    N19 --> N20
```

**Perhitungan manual**

- N = 20, E = 28 (N1:1, N2:2, N3:2, N4:1, N5:2, N6:2, N7:2, N8:1, N9:1, N10:2, N11:2, N12:2, N13:1, N14:1, N15:1, N16:2, N17:1, N18:1, N19:1)
- V(G) = 28 - 20 + 2 = **10**
- Cross-check: P = 9 (P1..P9), V(G) = 9 + 1 = **10** (terverifikasi)

**Basis path (10 jalur independen)**

| # | Jalur | Skenario | Test |
|---|-------|----------|------|
| 1 | 1-2-3-5-6-7-9-10-11-12-14-10-15-16-18-19-20 | baseline: 1 item valid, diskon valid, subtotal < 500.000 | "hitung total tanpa diskon" |
| 2 | 1-2-4-20 | P1 = T (bukan array) | "melempar error jika items bukan array atau kosong" |
| 3 | 1-2-3-4-20 | P2 = T (array kosong) | idem |
| 4 | 1-2-3-5-8-20 | P3 = T (diskon NaN/string/null) | "diskon non-angka ditolak" |
| 5 | 1-2-3-5-6-8-20 | P4 = T (diskon negatif) | "BUG-004 fixed: diskon negatif ditolak" |
| 6 | 1-2-3-5-6-7-8-20 | P5 = T (diskon > 100) | "BUG-004 fixed: diskon > 100 ditolak" |
| 7 | 1-2-3-5-6-7-9-10-11-13-20 | P7 = T (quantity desimal) | "quantity 1.5" |
| 8 | 1-2-3-5-6-7-9-10-11-12-13-20 | P8 = T (quantity 0/negatif) | "quantity 0, negatif" |
| 9 | 1-2-3-5-6-7-9-10-11-12-14-10-15-16-17-19-20 | P9 = T (ongkir gratis) | "BVA ongkir: 500.000 gratis" |
| 10 | 1-2-3-5-6-7-9-(10-11-12-14)x2-10-15-16-18-19-20 | P6 loop 2 iterasi | "menjumlahkan banyak item" |

> Jalur dengan loop nol iterasi tidak feasible karena P2 menjamin `items` tidak kosong; jalur 10 (dua iterasi) menggantikannya untuk P6.

---

## Ringkasan

| Fungsi | N | E | P | V(G) | Risiko (SEI) | Basis path | Test yang mencakup |
|--------|---|---|---|------|--------------|------------|--------------------|
| `validateRegistration` | 13 | 19 | 7 | **8** | Sederhana | 8 | 10 |
| `validateProduct` | 16 | 26 | 11 | **12** | Sedang | 12 struktural / 11 feasible | 14 |
| `calculateOrderTotal` | 20 | 28 | 9 | **10** | Sederhana (batas atas) | 10 | 11 |
| **Total** | | | | | | **30 struktural / 29 feasible** | **35** |

Interpretasi V(G): 1-10 sederhana, 11-20 sedang, 21-50 kompleks, >50 tidak dapat diuji. Perbaikan bug menambah validasi sehingga `validateProduct` naik ke kategori sedang (V(G) 10 → 12) dan `calculateOrderTotal` dari 7 → 10; minimum jumlah test per fungsi = V(G) tetap terpenuhi oleh 35 test.

## Hasil coverage (jalankan `npm test`)

| Metrik | Hasil | Threshold |
|--------|-------|-----------|
| Statements | 100% | ≥ 70% |
| Branches | 100% | ≥ 70% |
| Functions | 100% | ≥ 70% |
| Lines | 100% | ≥ 70% |

Laporan HTML: `coverage/index.html`.
