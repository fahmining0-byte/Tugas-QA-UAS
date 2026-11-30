# Performance Testing (Bonus) dengan k6

<!-- ringkasan-angka:start -->
> **Angka acuan proyek (build setelah perbaikan, 2026-12-01):** 35 unit test Jest, coverage 100% · Newman 44 request dan 129 assertion, 0 gagal · 40 test case black-box, pass rate 100% (baseline sebelum perbaikan 80%) · 7 defect, seluruhnya Closed · Cyclomatic Complexity: `validateRegistration` V(G)=8, `validateProduct` V(G)=12 (11 feasible path), `calculateOrderTotal` V(G)=10
<!-- ringkasan-angka:end -->

Skrip: `performance/load-test.js`. Target: `POST /auth/login` dan `GET /products`.

## 1. Instalasi k6

| OS | Perintah |
|----|----------|
| macOS | `brew install k6` |
| Windows | `winget install k6 --source winget` atau `choco install k6` |
| Linux (Debian/Ubuntu) | Ikuti panduan resmi: https://grafana.com/docs/k6/latest/set-up/install-k6/ |
| Docker | `docker run --rm -i --network host grafana/k6 run - < performance/load-test.js` |

Verifikasi: `k6 version`.

## 2. Eksekusi

```bash
# terminal 1
npm start

# terminal 2
npm run perf
# atau dengan target lain
k6 run -e BASE_URL=http://localhost:3000 performance/load-test.js
# simpan ringkasan JSON
k6 run --summary-export=reports/k6-summary.json performance/load-test.js
```

Catatan: `setup()` mendaftarkan satu user uji (`k6.<timestamp>@retailflow.test`) sehingga skrip dapat dijalankan berulang tanpa konflik email.

## 3. Skenario Beban

| Tahap | Durasi | Virtual Users (VU) |
|-------|--------|--------------------|
| Ramp-up | 15 detik | 0 → 10 |
| Beban stabil | 30 detik | 20 |
| Ramp-down | 10 detik | 20 → 0 |

Setiap iterasi VU: login → GET products → `sleep(1)` (think time). Total sekitar 55 detik.

## 4. Threshold (kriteria lulus)

| Threshold | Arti |
|-----------|------|
| `http_req_failed: rate<0.01` | Error rate HTTP < 1% |
| `http_req_duration: p(95)<500` | 95% request selesai < 500 ms |
| `http_req_duration{endpoint:login}: p(95)<500` | Login p95 < 500 ms |
| `http_req_duration{endpoint:products}: p(95)<300` | Daftar produk p95 < 300 ms |
| `checks: rate>0.99` | > 99% check lulus |
| `business_errors: rate<0.01` | Error fungsional (status/body salah) < 1% |

Jika ada threshold terlampaui, k6 selesai dengan exit code 99 (cocok untuk gerbang CI).

## 5. Membaca Metrik

| Metrik | Makna | Cara membaca |
|--------|-------|--------------|
| `http_reqs` | Jumlah dan laju request (req/s) | Throughput; naik sebanding VU bila server sehat |
| `http_req_duration` | Waktu total request (kirim + tunggu + terima) | Lihat `avg`, `med`, `p(90)`, `p(95)`, `max`; fokus pada **p(95)** karena rata-rata menyembunyikan outlier |
| `http_req_waiting` | TTFB, waktu server memproses | Tinggi = bottleneck di server (mis. hashing scrypt pada login) |
| `http_req_failed` | Rasio request gagal | Harus mendekati 0 |
| `checks` | Persentase assertion `check()` lulus | Harus > 99% |
| `vus` / `vus_max` | VU aktif / maksimum | Memastikan profil beban terpenuhi |
| `iteration_duration` | Waktu satu siklus skenario | Termasuk `sleep(1)`, jadi >= 1 detik |
| `login_duration`, `products_duration` | Trend kustom per endpoint | Bandingkan beban relatif antar endpoint |

Contoh keluaran ringkas yang dibaca:

```
OK http_req_duration..............: avg=12ms  med=8ms  p(90)=25ms  p(95)=31ms
OK http_req_failed................: 0.00%  OK 0   FAIL 1100
OK checks.........................: 100.00%
```
Tanda OK berarti threshold lulus, FAIL berarti terlampaui. (Angka contoh bersifat ilustrasi; jalankan sendiri untuk hasil pada mesin Anda.)

## 6. Interpretasi dan Tindak Lanjut

| Gejala | Kemungkinan penyebab | Tindakan |
|--------|----------------------|----------|
| p(95) login tinggi, products rendah | Hashing `scrypt` sinkron memblokir event loop | Gunakan `crypto.scrypt` async atau worker, naikkan VU bertahap |
| Error rate naik seiring VU | Server jenuh / crash | Cek `server.log`, batasi VU, profiling |
| `checks` < 99% tetapi tanpa error HTTP | Respons tidak sesuai kontrak | Bandingkan dengan Newman |

Pengembangan lanjutan: scenario stress (`target: 200`), spike test, dan integrasi k6 ke `ci-qa.yml` (`grafana/setup-k6-action`).

> Catatan: k6 tidak terpasang pada mesin penyusun dokumen ini, sehingga skrip belum dieksekusi di sini. Jalankan `npm run perf` untuk menghasilkan angka sebenarnya.
