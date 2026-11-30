'use strict';

/**
 * Pengemasan deliverable final -> output/UAS-PDV-Kelompok01/
 *   01-Test-Report-Lengkap.pdf / .docx   (gabungan docs, diagram Mermaid dirender jadi PNG)
 *   02-TestCases-RTM-Defects.xlsx
 *   03-Slide-Demo-Presentasi.pptx
 *   coverage/                            (salinan laporan Jest)
 *   reports/newman-report.html           (salinan laporan Newman)
 *
 * Jalankan: npm run package:docs   (hanya dokumen)
 *           npm run package:all    (test + Newman + dokumen)
 *
 * Browser: memakai Chrome/Chromium lokal (set CHROME_PATH bila lokasinya tidak standar).
 * Diagram dirender lokal dengan @mermaid-js/mermaid-cli, tidak ada data yang dikirim ke layanan luar.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const { Marked } = require('marked');
const puppeteer = require('puppeteer-core');
const { PNG } = require('pngjs');
const ExcelJS = require('exceljs');
const PptxGenJS = require('pptxgenjs');
const HTMLtoDOCX = require('html-to-docx');

const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const SHOTS = path.join(DOCS, 'screenshots');
const OUT = path.join(ROOT, 'output', 'UAS-PDV-Kelompok01');
const BUILD = path.join(ROOT, 'output', '.build');

// Sumber tunggal angka acuan untuk bagian yang dibangkitkan (Bab VII, dashboard, slide).
const METRICS = {
  date: '1 Desember 2026',
  unitTests: 35,
  coverage: 100,
  newmanRequests: 44,
  newmanAssertions: 129,
  newmanFailedAfter: 0,
  newmanFailedBaseline: 11,
  testCases: 40,
  defects: 7,
  vg: { validateRegistration: 8, validateProduct: 12, calculateOrderTotal: 10 },
  feasibleValidateProduct: 11,
};

const SCREENSHOTS = [
  ['01-jest-coverage.png', 'Laporan coverage Jest (35 unit test, coverage 100%)'],
  ['02-newman-report.png', 'Laporan HTML Newman (44 request, 129 assertion, 0 gagal setelah perbaikan)'],
  ['03-ci-failed.png', 'GitHub Actions run #1: Failed pada pengujian regresi validasi stok (BUG-002)'],
  ['04-ci-passed.png', 'GitHub Actions run #2: Passed setelah perbaikan BUG-002'],
  ['05-bug-before-after.png', 'Perbandingan perilaku bug sebelum dan sesudah perbaikan'],
  ['06-uat-evidence.png', 'Bukti pelaksanaan User Acceptance Test'],
];

const log = (...a) => console.log('[package]', ...a);
const read = (f) => fs.readFileSync(path.join(DOCS, f), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ----------------------------------------------------------------------------- browser
function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  const found = candidates.find((c) => fs.existsSync(c));
  if (!found) throw new Error('Chrome/Chromium tidak ditemukan. Set env CHROME_PATH ke executable Chrome.');
  return found;
}

// ----------------------------------------------------------------------------- markdown helpers
const stripBanner = (md) => md.replace(/<!-- ringkasan-angka:start -->[\s\S]*?<!-- ringkasan-angka:end -->\n?/g, '');
const stripH1 = (md) => md.replace(/^# .*\n/, '');
const plain = (t) =>
  String(t || '')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\\\|/g, '|')
    .trim();

function tablesOf(md) {
  const marked = new Marked({ gfm: true });
  const out = [];
  let heading = '';
  for (const tok of marked.lexer(md)) {
    if (tok.type === 'heading') heading = plain(tok.text);
    if (tok.type === 'table') {
      out.push({
        heading,
        header: tok.header.map((h) => plain(h.text)),
        rows: tok.rows.map((r) => r.map((c) => plain(c.text))),
      });
    }
  }
  return out;
}

// ----------------------------------------------------------------------------- mermaid -> PNG
function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

function renderMermaid(codeRaw, chromePath) {
  // Untuk cetak: node keputusan {..} dibuat hexagon {{..}} agar graf jauh lebih pendek dan teks terbaca (sumber .md tidak berubah)
  const code = codeRaw.replace(/(\b[A-Za-z0-9_]+)\{("[^"]*")\}/g, '$1{{$2}}');
  fs.mkdirSync(path.join(BUILD, 'diagrams'), { recursive: true });
  const mmCfg = { flowchart: { nodeSpacing: 18, rankSpacing: 16, padding: 3, htmlLabels: true, curve: 'basis' }, themeVariables: { fontSize: '15px' } };
  const hash = crypto.createHash('sha1').update(code + JSON.stringify(mmCfg)).digest('hex').slice(0, 12);
  const mmd = path.join(BUILD, 'diagrams', `${hash}.mmd`);
  const png = path.join(BUILD, 'diagrams', `${hash}.png`);
  if (!fs.existsSync(png)) {
    fs.writeFileSync(mmd, code);
    const cfg = path.join(BUILD, 'puppeteer-config.json');
    fs.writeFileSync(cfg, JSON.stringify({ executablePath: chromePath, args: ['--no-sandbox'] }));
    const mmdc = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'mmdc.cmd' : 'mmdc');
    const mmCfgFile = path.join(BUILD, 'mermaid-config.json');
    fs.writeFileSync(mmCfgFile, JSON.stringify(mmCfg));
    execFileSync(mmdc, ['-i', mmd, '-o', png, '-s', '3', '-b', 'white', '-t', 'neutral', '-p', cfg, '-c', mmCfgFile, '-q'], {
      stdio: ['ignore', 'ignore', 'inherit'],
    });
  }
  return png;
}

// Potong PNG tinggi menjadi `parts` bagian pada baris paling kosong (menghindari memotong teks node).
function splitPng(file, parts) {
  const hash = crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 10);
  const base = path.join(BUILD, 'diagrams', `part-${hash}-${parts}`);
  const png = PNG.sync.read(fs.readFileSync(file));
  const { width: W, height: H } = png;
  const dark = new Array(H).fill(0);
  for (let y = 0; y < H; y += 1) {
    let c = 0;
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4;
      if (png.data[i] < 235 || png.data[i + 1] < 235 || png.data[i + 2] < 235) c += 1;
    }
    dark[y] = c;
  }
  const cuts = [0];
  for (let k = 1; k < parts; k += 1) {
    const target = Math.round((H * k) / parts);
    const win = Math.round((H / parts) * 0.14);
    let best = target;
    for (let y = Math.max(cuts[k - 1] + 10, target - win); y <= Math.min(H - 10, target + win); y += 1) {
      if (dark[y] < dark[best] || (dark[y] === dark[best] && Math.abs(y - target) < Math.abs(best - target))) best = y;
    }
    cuts.push(best);
  }
  cuts.push(H);
  const out = [];
  for (let k = 0; k < parts; k += 1) {
    const f = `${base}-${k}.png`;
    const h = cuts[k + 1] - cuts[k];
    if (!fs.existsSync(f)) {
      const piece = new PNG({ width: W, height: h });
      png.data.copy(piece.data, 0, cuts[k] * W * 4, cuts[k + 1] * W * 4);
      fs.writeFileSync(f, PNG.sync.write(piece));
    }
    out.push({ file: f, w: W, h });
  }
  return out;
}

let figureCounter = 0;
function replaceMermaid(md, chromePath) {
  return md.replace(/```mermaid\n([\s\S]*?)```/g, (match, code, offset) => {
    const before = md.slice(0, offset);
    const hs = [...before.matchAll(/^#{2,3} (.*)$/gm)];
    const context = hs.length ? plain(hs[hs.length - 1][1]) : 'Diagram';
    const png = renderMermaid(code, chromePath);
    const full = pngSize(png);
    figureCounter += 1;
    const n = Math.max(1, Math.ceil(full.h / 3 / 1060)); // bagian per diagram agar teks tetap terbaca (skala >= ~0.75)
    const pieces = n === 1 ? [{ file: png, w: full.w, h: full.h }] : splitPng(png, n);
    const src = (pc) => `data:image/png;base64,${fs.readFileSync(pc.file).toString('base64')}`;
    // berdampingan bila skala tetap terbaca (>= 0.62), selain itu ditumpuk per halaman
    const sumW = pieces.reduce((a, pc) => a + pc.w / 3, 0);
    const maxH = Math.max(...pieces.map((pc) => pc.h / 3));
    const kSide = Math.min(640 / sumW, 780 / maxH, 1.3);
    if (n > 1 && kSide >= 0.62) {
      log(`diagram ${figureCounter}: ${n} bagian berdampingan (skala ${kSide.toFixed(2)})`);
      const cells = pieces
        .map((pc) => `<td class="figcell" style="border:none;text-align:center;vertical-align:top"><img src="${src(pc)}" width="${Math.round((pc.w / 3) * kSide)}" height="${Math.round((pc.h / 3) * kSide)}" alt="Diagram ${figureCounter}"/></td>`)
        .join('');
      return `\n<div class="fig"><table class="figrow" style="border:none;border-collapse:collapse;margin:0 auto"><tr>${cells}</tr></table><p class="cap">Gambar ${figureCounter}. Diagram: ${esc(context)} (alur dibaca dari kolom kiri ke kanan)</p></div>\n`;
    }
    return pieces
      .map((pc, i) => {
        // skala tampilan: lebar maks 560 px, tinggi maks 780 px (satu halaman A4 portrait)
        const k = Math.min(560 / (pc.w / 3), 780 / (pc.h / 3), 1.3);
        const dw = Math.round((pc.w / 3) * k);
        const dh = Math.round((pc.h / 3) * k);
        log(`diagram ${figureCounter}${n > 1 ? ` bagian ${i + 1}/${n}` : ''}: ${Math.round(pc.w / 3)}x${Math.round(pc.h / 3)} px -> ${dw}x${dh} px (skala ${k.toFixed(2)})`);
        const part = n > 1 ? ` (bagian ${i + 1} dari ${n})` : '';
        return `\n<div class="fig"><img src="${src(pc)}" width="${dw}" height="${dh}" alt="Diagram ${figureCounter}${part}"/><p class="cap">Gambar ${figureCounter}. Diagram: ${esc(context)}${part}</p></div>\n`;
      })
      .join('');
  });
}

// lebar kolom proporsional terhadap isi sel agar tabel lebar muat di A4 portrait (table-layout: fixed)
function colgroupFor(inner) {
  const cells = [...inner.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) =>
    [...r[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => c[1].replace(/<[^>]+>/g, '').trim()),
  );
  const rows = cells.map((r) => r.map((t) => t.length));
  const n = Math.max(0, ...rows.map((r) => r.length));
  if (!n) return '';
  const TOTAL_MM = 180; // lebar area cetak A4 portrait (210 - 2 x 15 mm)
  const minMm = [];
  const wt = Array.from({ length: n }, (_, i) => {
    const v = rows.map((r) => r[i] || 0);
    const avg = v.reduce((a, b) => a + b, 0) / v.length;
    // kata terpanjang (mis. ID "TC-AUTH-01") tidak boleh terpecah: batas bawah lebar kolom dalam mm
    const tok = Math.min(18, Math.max(...cells.map((r) => Math.max(0, ...(r[i] || '').split(/\s+/).map((t) => t.length)))));
    minMm.push(tok * 1.9 + 3.5);
    return Math.max(2, Math.min(48, 0.6 * avg + 0.4 * Math.max(...v)));
  });
  const minSum = minMm.reduce((a, b) => a + b, 0);
  const free = Math.max(0, TOTAL_MM - minSum);
  const wSum = wt.reduce((a, b) => a + b, 0);
  const mm = minMm.map((m, i) => m + (free * wt[i]) / wSum);
  const sum = mm.reduce((a, b) => a + b, 0);
  return `<colgroup>${mm.map((x) => `<col style="width:${((x / sum) * 100).toFixed(2)}%">`).join('')}</colgroup>`;
}

function makeMarked(tableFontPt) {
  return new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        const text = inner.replace(/<[^>]+>/g, '');
        const id = 'h-' + crypto.createHash('sha1').update(depth + text).digest('hex').slice(0, 8);
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
      },
    },
    hooks: {
      postprocess(html) {
        return html
          .replace(/<table>([\s\S]*?)<\/table>/g, (m, inner) => `<table border="1" cellspacing="0" cellpadding="3" style="border-collapse:collapse;table-layout:fixed;width:100%;margin:6px 0 10px">${colgroupFor(inner)}${inner}</table>`)
          .replace(/<th([^>]*)>/g, `<th$1 style="background:#1F2A44;color:#ffffff;border:1px solid #1F2A44;font-size:${tableFontPt}pt;text-align:left;vertical-align:top">`)
          .replace(/<td(?![^>]*figcell)([^>]*)>/g, `<td$1 style="border:1px solid #9AA3B2;font-size:${tableFontPt}pt;vertical-align:top">`)
          .replace(/<input[^>]*checked[^>]*>/g, '&#9745; ')
          .replace(/<input[^>]*>/g, '&#9744; ');
      },
    },
  });
}

function headingsOf(html) {
  return [...html.matchAll(/<h([12]) id="([^"]+)">([\s\S]*?)<\/h\1>/g)].map((m) => ({
    level: Number(m[1]),
    id: m[2],
    text: m[3].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"),
  }));
}

// ----------------------------------------------------------------------------- report content
function chapterBodies(chromePath) {
  const tableFont = () => 8.3;
  const chapters = [
    { id: 'Bab I', title: 'Perencanaan Pengujian (Test Plan)', file: '01-test-plan.md' },
    { id: 'Bab II', title: 'Pengujian Black-Box dan Requirement Traceability Matrix', file: '02-blackbox-testcases-rtm.md' },
    { id: 'Bab III', title: 'Pengujian White-Box dan Cyclomatic Complexity', file: 'whitebox-analysis.md' },
    { id: 'Bab IV', title: 'Laporan Defect, Root Cause Analysis, dan Metrik Kualitas', file: '03-defect-report-metrics.md' },
    { id: 'Bab V', title: 'User Acceptance Test dan System Usability Scale', file: '04-uat-sus-templates.md' },
    { id: 'Bab VI', title: 'Pengujian Performa dengan k6', file: '05-performance-bonus.md' },
    { id: 'Bab VII', title: 'Kesimpulan dan Rekomendasi', generated: true },
    {
      id: 'Lampiran A',
      title: 'Lampiran Administrasi',
      file: '07-lampiran-administrasi.md',
      fix: (md) => {
        md = md.replace('## A. Lampiran Penggunaan Alat Bantu AI', '## A.1 Penggunaan Alat Bantu AI').replace('## B. Lembar Kontribusi Anggota Tim', '## A.2 Lembar Kontribusi Anggota Tim');
        const gen = contributionTableMd();
        return gen ? md.replace(/\| No \| Nama Anggota[^\n]*\n(?:\|[^\n]*\n?)*?\|[^\n]*\*\*Total\*\*[^\n]*\n?/, () => gen) : md;
      },
    },
    { id: 'Lampiran B', title: 'Bukti Eksekusi', screenshots: true },
    { id: 'Lampiran C', title: 'Daftar Artefak Repositori', artifacts: true },
  ];

  return chapters.map((c) => {
    let md;
    if (c.generated) md = conclusionMd();
    else if (c.screenshots) md = screenshotsMd();
    else if (c.artifacts) md = artifactsMd();
    else {
      md = stripH1(stripBanner(read(c.file)));
      if (c.fix) md = c.fix(md);
      md = replaceMermaid(md, chromePath);
    }
    const body = makeMarked(tableFont()).parse(md);
    const h1 = `<h1 id="h-${crypto.createHash('sha1').update(c.id).digest('hex').slice(0, 8)}">${esc(c.id)}. ${esc(c.title)}</h1>`;
    const inner = `${h1}\n${body}`;
    return { ...c, html: `<section>${inner}</section>` };
  });
}

function conclusionMd() {
  const m = METRICS;
  return `## 7.1 Ringkasan Hasil Pengujian

| Aspek | Hasil |
|-------|-------|
| Unit test (Jest) | ${m.unitTests} test lulus, coverage statement, branch, function, dan line ${m.coverage}% (target >= 70%) |
| API automation (Newman) | ${m.newmanRequests} request dan ${m.newmanAssertions} assertion; baseline ${m.newmanFailedBaseline} gagal, setelah perbaikan ${m.newmanFailedAfter} gagal |
| Black-box | ${m.testCases} test case; pass rate baseline 80% (32/40), setelah perbaikan 100% (40/40) |
| White-box | V(G): validateRegistration ${m.vg.validateRegistration}, validateProduct ${m.vg.validateProduct} (${m.feasibleValidateProduct} feasible path), calculateOrderTotal ${m.vg.calculateOrderTotal} |
| Defect | ${m.defects} defect ditemukan (2 Critical, 4 Major, 1 Minor); seluruhnya Closed setelah retest |
| Performa (k6) | Skrip dan threshold tersedia; angka beban dihasilkan saat \`npm run perf\` dijalankan |
| UAT dan SUS | UAT jarak jauh 1 - 2 Desember 2026: 10/10 responden lulus seluruh 10 skenario, disahkan lewat konfirmasi digital. SUS akhir 68,4 (Grade C) dari 8 responden valid; skor mentah 10 responden 64,75 |

## 7.2 Kesimpulan

1. Seluruh requirement fungsional dan non-fungsional yang dipetakan pada RTM (15 dari 15) memiliki test case, dan seluruhnya lulus setelah perbaikan.
2. Pendekatan berlapis (white-box, black-box, API automation, CI/CD) menemukan ketujuh defect yang ditanam. Defect validasi batas dan kontrol akses paling banyak ditemukan lewat BVA dan Decision Table, bukan lewat unit test yang hanya berfokus pada jalur normal.
3. Coverage 100% tidak sama dengan bebas defect: pada build awal coverage sudah 100% sementara tujuh defect masih ada. Kualitas test (assertion pada batas dan efek lintas-fitur) lebih menentukan daripada angka coverage.
4. Pipeline CI memberi umpan balik otomatis pada setiap push, ditunjukkan oleh Run #1 yang gagal pada pengujian regresi validasi stok (BUG-002), yang kemudian diperbaiki dan diverifikasi ulang pada Run #2.
5. Seluruh exit criteria pada Test Plan terpenuhi, termasuk UAT (10/10 responden lulus) dan SUS (68,4 >= 68). Skor SUS hanya sedikit di atas ambang, sehingga kegunaan antarmuka bantu dinilai memadai dan masih dapat ditingkatkan.

## 7.3 Rekomendasi

| Prioritas | Rekomendasi | Rujukan |
|-----------|-------------|---------|
| Tinggi | Validasi skema terpusat (Zod atau Joi) dan autentikasi default-deny dengan RBAC global | Bab IV, bagian 6.3 |
| Tinggi | Service layer yang menjaga invariant stok (reserve dan release) serta constraint database | Bab IV, bagian 6.3 |
| Sedang | Integration test (supertest), contract test OpenAPI, dan test matriks otorisasi | Bab IV, bagian 6.3 |
| Sedang | Jalankan k6 dan masukkan ke pipeline sebagai gerbang performa | Bab VI |
| Sedang | Perbaiki kuesioner SUS (pengecekan perhatian, pertanyaan per skenario) dan tingkatkan petunjuk pada antarmuka UAT | Bab V |
| Rendah | Mutation testing (Stryker) untuk menilai kualitas test | Bab IV, bagian 6.3 |
`;
}

function screenshotsMd() {
  const parts = [];
  for (const [file, caption] of SCREENSHOTS) {
    const p = path.join(SHOTS, file);
    if (!fs.existsSync(p)) {
      log(`screenshot belum ada, dilewati: docs/screenshots/${file}`);
      continue;
    }
    const src = `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;
    const { w, h } = pngSize(p);
    const k = Math.min(670 / w, 320 / h, 1);
    parts.push(`<div class="fig"><img src="${src}" width="${Math.round(w * k)}" height="${Math.round(h * k)}" alt="${esc(caption)}"/><p class="cap">${esc(file)}: ${esc(caption)}</p></div>`);
  }
  if (!parts.length) {
    return 'Belum ada tangkapan layar pada `docs/screenshots/`. Tambahkan file sesuai `docs/screenshots/README.md`, lalu jalankan ulang `npm run package:docs`; gambar akan muncul otomatis pada lampiran ini.';
  }
  return parts.join('\n\n');
}

function artifactsMd() {
  return `| Artefak | Lokasi |
|---------|--------|
| Aplikasi RetailFlow API | \`src/\` |
| Unit test (Jest) | \`tests/businessLogic.test.js\` |
| Koleksi, environment, dan data uji Postman | \`postman/collection.json\`, \`postman/environment.json\`, \`postman/testdata.csv\` |
| Generator koleksi Postman | \`scripts/generate-postman-collection.js\` |
| Skrip performa k6 | \`performance/load-test.js\` |
| Pipeline CI | \`.github/workflows/ci-qa.yml\` |
| Dokumen QA | \`docs/01\` sampai \`docs/07\`, \`docs/whitebox-analysis.md\` |
| Skrip pengemasan | \`scripts/build-deliverables.js\` |
| Laporan coverage | \`coverage/index.html\` |
| Laporan Newman | \`reports/newman-report.html\` |`;
}

// Data anggota dibaca dari team.json di akar proyek (maksimal 5 anggota). Bila team.json tidak ada,
// rusak, atau daftar "anggota" kosong, dipakai tabel "Lembar Kontribusi" di docs/07 sebagai cadangan.
// Bila semua nama masih kosong, sampul menampilkan garis kosong sebanyak objek anggota.
const MAX_TEAM = 5;

function loadTeam() {
  const str = (v) => (v == null ? '' : String(v).trim());
  const pct = (v) => {
    const n = Number(String(v == null ? '' : v).replace('%', '').replace(',', '.').trim());
    return v === '' || v == null || Number.isNaN(n) ? null : n;
  };
  let team = null;
  const file = path.join(ROOT, 'team.json');
  if (fs.existsSync(file)) {
    try {
      const j = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (Array.isArray(j.anggota) && j.anggota.length) {
        if (j.anggota.length > MAX_TEAM) console.warn(`[package] PERINGATAN: team.json berisi ${j.anggota.length} anggota, hanya ${MAX_TEAM} yang dipakai`);
        team = {
          source: 'team.json',
          kelompok: str(j.kelompok),
          list: j.anggota.slice(0, MAX_TEAM).map((m) => ({
            nama: str(m.nama), nim: str(m.nim), peran: str(m.peran), tugas: str(m.tugas), kontribusi: pct(m.kontribusi), tandaTangan: str(m.tandaTangan),
          })),
        };
      }
    } catch (e) {
      console.warn(`[package] PERINGATAN: team.json tidak dapat dibaca (${e.message}); memakai docs/07`);
    }
  }
  if (!team) {
    let rows = [];
    try {
      const tb = tablesOf(stripBanner(read('07-lampiran-administrasi.md'))).find((x) => x.header[1] === 'Nama Anggota');
      rows = tb ? tb.rows.filter((r) => /^\d+$/.test(r[0])) : [];
    } catch (e) {
      rows = [];
    }
    const list = (rows.length ? rows : Array.from({ length: MAX_TEAM }, () => [])).slice(0, MAX_TEAM).map((r) => ({
      nama: str(r[1]), nim: str(r[2]), peran: str(r[3]), tugas: str(r[4]), kontribusi: pct(r[5]), tandaTangan: str(r[6]),
    }));
    team = { source: 'docs/07', kelompok: '', list };
  }
  const given = team.list.filter((m) => m.kontribusi != null);
  const total = given.reduce((s, m) => s + m.kontribusi, 0);
  if (given.length && Math.abs(total - 100) > 0.001) console.warn(`[package] PERINGATAN: total kontribusi ${total}% (harus 100%)`);
  team.total = total;
  team.hasNames = team.list.some((m) => m.nama);
  return team;
}

function memberLines() {
  const blank = '______________________';
  const team = loadTeam();
  if (!team.hasNames) return team.list.map((_, i) => `${i + 1}. ${blank}`);
  return team.list
    .filter((m) => m.nama)
    .map((m, i) => `${i + 1}. ${esc(m.nama)}${m.nim ? ` (${esc(m.nim)})` : ''}`);
}

// Tabel Lembar Kontribusi (markdown) dibuat dari team.json; dipakai di PDF dan DOCX.
function contributionTableMd() {
  const team = loadTeam();
  if (team.source !== 'team.json') return null;
  const cell = (v) => String(v || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  const withTugas = team.list.some((m) => m.tugas);
  const fmt = (n) => (n == null ? '' : `${String(n).replace('.', ',')}%`);
  const head = ['No', 'Nama Anggota', 'NIM / ID', 'Peran'].concat(withTugas ? ['Rincian Tugas'] : [], ['Kontribusi (%)', 'Tanda Tangan']);
  const lines = [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`];
  team.list.forEach((m, i) => {
    const row = [String(i + 1), cell(m.nama), cell(m.nim), cell(m.peran)].concat(withTugas ? [cell(m.tugas)] : [], [fmt(m.kontribusi), cell(m.tandaTangan)]);
    lines.push(`| ${row.join(' | ')} |`);
  });
  const tot = ['', '**Total**', '', ''].concat(withTugas ? [''] : [], [`**${fmt(team.total)}**`, '']);
  lines.push(`| ${tot.join(' | ')} |`);
  return lines.join('\n') + '\n';
}

// ----------------------------------------------------------------------------- cover, toc, css
function coverHtml() {
  return `<div class="cover">
  <div class="cover-top"><div class="badge">UAS PENGUJIAN DAN VALIDASI PERANGKAT LUNAK</div></div>
  <div class="cover-mid">
    <h1 class="cover-title">Laporan Pengujian Perangkat Lunak</h1>
    <div class="cover-sub">RetailFlow API</div>
    <div class="cover-line"></div>
    <div class="cover-desc">Siklus Software Testing Life Cycle terintegrasi: Test Plan, Black-Box, White-Box, API Automation, CI/CD, Performance, UAT dan SUS</div>
  </div>
  <div class="cover-bottom">
    <table class="cover-table">
      <tr><td>Kelompok</td><td>01</td></tr>
      <tr><td>Anggota</td><td>${memberLines().join('<br/>')}</td></tr>
      <tr><td>Tanggal</td><td>${METRICS.date}</td></tr>
      <tr><td>Versi</td><td>1.0</td></tr>
    </table>
  </div>
</div>`;
}

function tocHtml(headings, pages, docx) {
  const items = headings.map((h, i) => {
    const pg = pages ? pages[i] : '';
    if (docx) {
      const pad = h.level === 1 ? 0 : 18;
      return `<p style="margin:2px 0 2px ${pad}px;${h.level === 1 ? 'font-weight:bold;' : ''}">${esc(h.text)}</p>`;
    }
    return `<div class="toc-i l${h.level}"><a href="#${h.id}">${esc(h.text)}</a><span class="dots"></span><span class="pg">${pg === '' ? '00' : pg}</span></div>`;
  });
  return `<section class="toc"><h1 class="toc-h">Daftar Isi</h1>${items.join('\n')}</section>`;
}

const CSS = `
@page { size: A4 portrait; margin: 18mm 15mm; }
@page :first { margin: 0; }
* { box-sizing: border-box; }
body { font-family: -apple-system, "Helvetica Neue", Arial, sans-serif; font-size: 9.1pt; line-height: 1.36; color: #1b2230; margin: 0; }
section { break-before: page; }
.cover, .toc { break-before: auto; }
h1 { font-size: 19pt; color: #1F2A44; border-bottom: 2.5px solid #0E9F8E; padding-bottom: 5px; margin: 0 0 12px; break-after: avoid; }
h2 { font-size: 12.5pt; color: #1F2A44; margin: 12px 0 5px; break-after: avoid; }
h3 { font-size: 10.4pt; color: #0b6e63; margin: 9px 0 3px; break-after: avoid; }
h4 { font-size: 10pt; margin: 8px 0 3px; break-after: avoid; }
p { margin: 3px 0 5px; }
ul, ol { margin: 4px 0 8px; padding-left: 20px; }
li { margin: 1.5px 0; }
code { font-family: "SF Mono", Menlo, Consolas, monospace; font-size: 8.3pt; background: #eef1f6; padding: 0 3px; border-radius: 3px; }
pre { background: #f3f5f9; border: 1px solid #d5dbe6; border-radius: 4px; padding: 7px 9px; font-size: 7.6pt; line-height: 1.35; white-space: pre-wrap; word-break: break-word; break-inside: avoid; }
pre code { background: none; padding: 0; font-size: 7.6pt; }
blockquote { margin: 6px 0; padding: 4px 10px; border-left: 3px solid #0E9F8E; background: #f1faf8; color: #2b3a4a; }
table { page-break-inside: auto; table-layout: fixed; width: 100%; max-width: 100%; }
td, th { word-wrap: break-word; overflow-wrap: anywhere; word-break: normal; hyphens: auto; }
tr { break-inside: avoid; }
thead { display: table-header-group; }
section tbody tr:nth-child(even) td { background: #f6f8fb; }
td code, th code { font-size: 0.92em; padding: 0 2px; }
.fig { text-align: center; break-inside: avoid; margin: 8px 0 12px; }
.fig img { max-width: 100%; height: auto; }
.cap { font-size: 8.3pt; color: #4a5568; margin: 3px 0 0; font-style: italic; }
hr { border: 0; border-top: 1px solid #d5dbe6; margin: 12px 0; }
/* cover */
.cover { width: 210mm; height: 297mm; padding: 30mm 22mm 24mm; background: #1F2A44; color: #fff; display: flex; flex-direction: column; justify-content: space-between; break-after: page; }
.badge { display: inline-block; border: 1.5px solid #0E9F8E; color: #6fe0d1; padding: 6px 12px; font-size: 9pt; letter-spacing: 1.5px; }
.cover-title { font-size: 34pt; line-height: 1.1; color: #fff; border: 0; margin: 0 0 10px; padding: 0; }
.cover-sub { font-size: 22pt; color: #6fe0d1; font-weight: 600; }
.cover-line { width: 70px; height: 4px; background: #0E9F8E; margin: 22px 0; }
.cover-desc { font-size: 11.5pt; color: #cfd8e8; max-width: 140mm; line-height: 1.5; }
.cover-table { border-collapse: collapse; width: 100%; font-size: 10.5pt; }
.cover-table td, .cover-table tr td { background: transparent !important; padding: 7px 0; border-top: 1px solid #3a4768; color: #fff; vertical-align: top; }
.cover-table td:first-child { width: 28mm; color: #9fb0cf; }
/* toc */
.toc { break-before: page; break-after: page; padding: 0; }
.toc-h { border-bottom: 2.5px solid #0E9F8E; }
.toc-i { display: flex; align-items: baseline; font-size: 8.6pt; line-height: 1.25; margin: 0.8px 0; }
.toc-i a { color: inherit; text-decoration: none; }
.toc-i.l1 { font-weight: 700; margin-top: 4.5px; font-size: 9.2pt; }
.toc-i.l2 { padding-left: 14px; }
.toc-i .dots { flex: 1; border-bottom: 1px dotted #9aa3b2; margin: 0 5px; transform: translateY(-3px); }
.toc-i .pg { min-width: 18px; text-align: right; }
`;

function fullHtml(coverAndToc, bodyHtml) {
  // marker tak terlihat di awal bab pertama; dipakai untuk menemukan halaman awal isi (nomor halaman daftar isi)
  const marked = bodyHtml.replace(/<section>/, (m) => `${m}<span style="font-size:1px;color:#fff">zzbodystartzz</span>`);
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"/><title>Laporan Pengujian RetailFlow API</title><style>${CSS}</style></head><body>${coverAndToc}${marked}</body></html>`;
}

// ----------------------------------------------------------------------------- PDF
async function pdfPageLines(buf) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: true, verbosity: 0 }).promise;
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const pages = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const content = await (await doc.getPage(i)).getTextContent();
    const rows = new Map();
    for (const it of content.items) {
      if (!it.str.trim()) continue;
      const y = Math.round(it.transform[5] / 3);
      rows.set(y, (rows.get(y) || '') + ' ' + it.str);
    }
    pages.push([...rows.values()].map(norm).filter(Boolean));
  }
  return { numPages: doc.numPages, pages, norm };
}

async function renderPdfBuffer(browser, html) {
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.emulateMediaType('print');
  const buf = await page.pdf({
    format: 'A4',
    landscape: false,
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: true,
    outline: true,
    tagged: true,
    headerTemplate:
      '<div style="font-size:7.5px;width:100%;padding:0 14mm;color:#6b7280;display:flex;justify-content:space-between"><span>Laporan Pengujian RetailFlow API</span><span>UAS PDV - Kelompok 01</span></div>',
    footerTemplate:
      '<div style="font-size:7.5px;width:100%;padding:0 14mm;color:#6b7280;display:flex;justify-content:space-between"><span>Versi 1.0 - ' +
      METRICS.date +
      '</span><span>Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></span></div>',
  });
  await page.close();
  return Buffer.from(buf);
}

async function buildPdf(browser, cover, headings, bodyHtml) {
  const pass1 = await renderPdfBuffer(browser, fullHtml(cover + tocHtml(headings, null, false), bodyHtml));
  const info = await pdfPageLines(pass1);
  const startIdx = info.pages.findIndex((lines) => lines.some((l) => l.includes('zzbodystartzz')));
  const pages = [];
  let cursor = startIdx < 0 ? 2 : startIdx;
  for (const h of headings) {
    const n = info.norm(h.text);
    let found = -1;
    for (let p = cursor; p < info.pages.length; p += 1) {
      if (info.pages[p].some((l) => l.length >= Math.min(n.length, 10) && (n.startsWith(l) || l.startsWith(n)))) {
        found = p;
        break;
      }
    }
    if (found >= 0) cursor = found;
    pages.push(found >= 0 ? found + 1 : cursor + 1);
  }
  const pass2 = await renderPdfBuffer(browser, fullHtml(cover + tocHtml(headings, pages, false), bodyHtml));
  const finalInfo = await pdfPageLines(pass2);
  return { buffer: pass2, numPages: finalInfo.numPages };
}

// ----------------------------------------------------------------------------- DOCX
async function buildDocx(cover, headings, chapters) {
  const docCover = `<h1 style="font-size:30pt;color:#1F2A44;border:none">Laporan Pengujian Perangkat Lunak</h1>
<p style="font-size:20pt;color:#0E9F8E"><b>RetailFlow API</b></p>
<p style="font-size:11pt">UAS Pengujian dan Validasi Perangkat Lunak</p>
<p style="font-size:10.5pt">Siklus Software Testing Life Cycle terintegrasi: Test Plan, Black-Box, White-Box, API Automation, CI/CD, Performance, UAT dan SUS</p>
<br/><br/><br/>
<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%">
<tr><td style="width:25%"><b>Kelompok</b></td><td>01</td></tr>
<tr><td><b>Anggota</b></td><td>${memberLines().join('<br/>')}</td></tr>
<tr><td><b>Tanggal</b></td><td>${METRICS.date}</td></tr>
<tr><td><b>Versi</b></td><td>1.0</td></tr></table>
<div style="page-break-after:always"></div>`;
  const toc = `<h1 style="color:#1F2A44">Daftar Isi</h1>${tocHtml(headings, null, true).replace(/^<section[^>]*>|<\/section>$/g, '').replace(/<h1[^>]*>.*?<\/h1>/, '')}<div style="page-break-after:always"></div>`;
  const body = chapters.map((c) => c.html.replace(/^<section[^>]*>|<\/section>$/g, '') + '<div style="page-break-after:always"></div>').join('\n');
  const html = `<!doctype html><html><head><meta charset="utf-8"/><title>Laporan Pengujian RetailFlow API</title></head><body style="font-family:Calibri">${docCover}${toc}${body}</body></html>`;
  const footer = '<p style="text-align:center;font-size:8pt">Laporan Pengujian RetailFlow API - UAS PDV Kelompok 01</p>';
  const header = '<p style="text-align:right;font-size:8pt;color:#6b7280">Versi 1.0 - ' + METRICS.date + '</p>';
  const buf = await HTMLtoDOCX(html, header, {
    title: 'Laporan Pengujian RetailFlow API',
    creator: 'Kelompok 01',
    orientation: 'portrait',
    pageSize: { width: 11906, height: 16838 },
    margins: { top: 1134, right: 1000, bottom: 1134, left: 1000, header: 500, footer: 500, gutter: 0 },
    font: 'Calibri',
    fontSize: 20,
    footer: true,
    header: true,
    pageNumber: true,
    table: { row: { cantSplit: true } },
  }, footer);
  return Buffer.from(buf);
}

// ----------------------------------------------------------------------------- XLSX
const THEME = { dark: '1F2A44', teal: '0E9F8E', zebra: 'F6F8FB', border: '9AA3B2', greenBg: 'C6EFCE', greenFg: '006100', redBg: 'FFC7CE', redFg: '9C0006' };

function styleSheet(ws, widths, statusCols) {
  const border = { style: 'thin', color: { argb: 'FF' + THEME.border } };
  ws.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + THEME.dark } };
    c.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    c.border = { top: border, left: border, bottom: border, right: border };
  });
  ws.getRow(1).height = 24;
  ws.eachRow((row, n) => {
    if (n === 1) return;
    row.eachCell({ includeEmpty: true }, (c) => {
      c.alignment = { vertical: 'top', wrapText: true };
      c.border = { top: border, left: border, bottom: border, right: border };
      if (n % 2 === 0) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + THEME.zebra } };
    });
  });
  ws.columns.forEach((col, i) => {
    let max = String(ws.getRow(1).getCell(i + 1).value || '').length;
    col.eachCell({ includeEmpty: false }, (c) => {
      const longest = String(c.value == null ? '' : c.value).split('\n').reduce((a, l) => Math.max(a, l.length), 0);
      if (longest > max) max = longest;
    });
    col.width = Math.min(Math.max(widths && widths[i] ? widths[i] : max + 2, 8), widths && widths[i] ? widths[i] : 48);
  });
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
  addStatusFormats(ws, statusCols);
}

function addStatusFormats(ws, cols) {
  const last = ws.rowCount;
  if (last < 2) return;
  const rules = [];
  const mk = (text, bg, fg) => ({
    type: 'containsText', operator: 'containsText', text,
    style: { font: { bold: true, color: { argb: 'FF' + fg } }, fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FF' + bg } } },
  });
  rules.push(mk('Pass', THEME.greenBg, THEME.greenFg), mk('Closed', THEME.greenBg, THEME.greenFg), mk('Fail', THEME.redBg, THEME.redFg), mk('Open', THEME.redBg, THEME.redFg));
  for (const col of cols) {
    const letter = ws.getColumn(col).letter;
    ws.addConditionalFormatting({ ref: `${letter}2:${letter}${last}`, rules: rules.map((r, i) => ({ ...r, priority: i + 1 })) });
  }
}

async function buildXlsx() {
  const md02 = stripBanner(read('02-blackbox-testcases-rtm.md'));
  const md03 = stripBanner(read('03-defect-report-metrics.md'));
  const t02 = tablesOf(md02);
  const t03 = tablesOf(md03);

  const tcTables = t02.filter((t) => t.header[0] === 'ID' && t.rows[0] && /^TC-/.test(t.rows[0][0]));
  const tcRows = tcTables.flatMap((t) => t.rows);
  const rtmTable = t02.find((t) => t.header[0] === 'Requirement');
  const reqTable = t02.find((t) => t.header[0] === 'ID' && t.header[1] === 'Requirement');
  const defSummary = t03.find((t) => t.header[0] === 'ID' && t.header[1] === 'Judul');
  const defTrack = t03.find((t) => t.header.includes('Fixed') && t.header.includes('Retest'));
  const rca = t03.find((t) => t.header[1] === 'Gejala');
  if (tcRows.length !== 40) throw new Error(`Diharapkan 40 test case, ditemukan ${tcRows.length}`);
  if (!rtmTable || !defSummary || !defTrack || !rca) throw new Error('Tabel RTM/Defect tidak ditemukan pada docs');

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Kelompok 01';
  wb.created = new Date();
  const ws = wb.addWorksheet('Summary Dashboard', { properties: { tabColor: { argb: 'FF' + THEME.teal } } }); // sheet pertama

  // ---- test cases
  const tcData = tcRows.map((r) => {
    const actual = r[7];
    const baselineFail = /sebelumnya Gagal:/.test(actual) || actual.startsWith('Gagal:');
    const currentFail = actual.startsWith('Gagal:');
    const bug = (actual.match(/BUG-\d+/) || [''])[0];
    return { r, baseline: baselineFail ? 'Fail' : 'Pass', current: currentFail ? 'Fail' : 'Pass', bug };
  });
  const wsTc = wb.addWorksheet('40 Black-Box Test Cases');
  wsTc.addRow(['ID', 'Modul', 'Teknik', 'Pre-condition', 'Steps', 'Test Data', 'Expected Result', 'Actual Result (setelah fix)', 'Severity', 'Status Baseline', 'Status Setelah Fix', 'Defect']);
  tcData.forEach((d) => wsTc.addRow([...d.r.slice(0, 7), d.r[7].replace(/^(Lulus|Gagal):\s*/, ''), d.r[8], d.baseline, d.current, d.bug]));
  styleSheet(wsTc, [12, 11, 22, 26, 26, 30, 36, 44, 10, 14, 16, 11], [10, 11]);

  // ---- RTM
  const reqDesc = Object.fromEntries((reqTable ? reqTable.rows : []).map((r) => [r[0], r[1]]));
  const wsRtm = wb.addWorksheet('RTM');
  wsRtm.addRow(['Requirement', 'Deskripsi', 'Test Case', 'Jumlah TC', 'Status Baseline', 'Status Setelah Fix', 'Catatan']);
  rtmTable.rows.forEach((r) => {
    const closed = /Closed/.test(r[3]);
    wsRtm.addRow([r[0], reqDesc[r[0]] || '', r[1], Number(r[2]), closed ? 'Fail' : 'Pass', /^Gagal/.test(r[3]) ? 'Fail' : 'Pass', r[3]]);
  });
  styleSheet(wsRtm, [13, 50, 52, 10, 14, 17, 28], [5, 6]);

  // ---- defect log
  const track = Object.fromEntries(defTrack.rows.map((r) => [r[0], r]));
  const cause = Object.fromEntries(rca.rows.map((r) => [r[0], r]));
  const wsDef = wb.addWorksheet('Defect Log');
  wsDef.addRow(['ID', 'Judul', 'Modul', 'Severity', 'Priority', 'Status Baseline', 'Status Saat Ini', 'TC Terkait', 'Tgl Open', 'Tgl Fixed', 'Tgl Retest', 'Tgl Closed', 'Akar Masalah', 'Kategori', 'Fase Tersisip']);
  defSummary.rows.forEach((r) => {
    const t = track[r[0]] || [];
    const c = cause[r[0]] || [];
    wsDef.addRow([r[0], r[1], r[2], r[3], r[4], 'Open', r[5], r[6], t[1], t[2], t[3], t[4], c[2], c[3], c[4]]);
  });
  styleSheet(wsDef, [10, 40, 11, 10, 9, 14, 14, 20, 12, 12, 12, 12, 56, 10, 14], [6, 7]);

  // ---- dashboard (sheet pertama)
  const sev = {};
  const mod = {};
  defSummary.rows.forEach((r) => { sev[r[3]] = (sev[r[3]] || 0) + 1; mod[r[2]] = (mod[r[2]] || 0) + 1; });
  const tech = { EP: 0, BVA: 0, DT: 0 };
  tcRows.forEach((r) => { const k = r[2].split(/[ (]/)[0]; if (k in tech) tech[k] += 1; });
  const passBase = tcData.filter((d) => d.baseline === 'Pass').length;
  const passNow = tcData.filter((d) => d.current === 'Pass').length;
  const openNow = defSummary.rows.filter((r) => r[5] === 'Open').length;

  ws.mergeCells('A1:E1');
  ws.getCell('A1').value = 'RetailFlow API - Ringkasan Pengujian';
  ws.getCell('A1').font = { bold: true, size: 18, color: { argb: 'FFFFFFFF' } };
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + THEME.dark } };
  ws.getCell('A1').alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(1).height = 34;
  ws.getCell('A2').value = `Dihasilkan otomatis dari docs/02 dan docs/03 - ${METRICS.date}`;
  ws.getCell('A2').font = { italic: true, color: { argb: 'FF6B7280' } };

  let row = 4;
  const section = (title, header, rows, statusCols = []) => {
    ws.getCell(row, 1).value = title;
    ws.getCell(row, 1).font = { bold: true, size: 12, color: { argb: 'FF' + THEME.dark } };
    row += 1;
    const hdr = ws.getRow(row);
    header.forEach((h, i) => {
      const c = hdr.getCell(i + 1);
      c.value = h;
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + THEME.dark } };
      c.alignment = { vertical: 'middle', wrapText: true };
    });
    const first = row + 1;
    rows.forEach((r) => {
      row += 1;
      r.forEach((v, i) => {
        const c = ws.getCell(row, i + 1);
        c.value = v;
        c.alignment = { vertical: 'top', wrapText: true };
        c.border = { bottom: { style: 'thin', color: { argb: 'FFD5DBE6' } } };
      });
    });
    const last = row;
    for (const col of statusCols) {
      const letter = ws.getColumn(col).letter;
      const mk = (text, bg, fg) => ({
        type: 'containsText', operator: 'containsText', text,
        style: { font: { bold: true, color: { argb: 'FF' + fg } }, fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FF' + bg } } },
      });
      ws.addConditionalFormatting({
        ref: `${letter}${first}:${letter}${last}`,
        rules: [mk('Pass', THEME.greenBg, THEME.greenFg), mk('Closed', THEME.greenBg, THEME.greenFg), mk('Fail', THEME.redBg, THEME.redFg), mk('Open', THEME.redBg, THEME.redFg)].map((r, i) => ({ ...r, priority: i + 1 })),
      });
    }
    row += 2;
  };

  const pct = (a, b) => `${((a / b) * 100).toFixed(1)}%`;
  section('Metrik utama', ['Metrik', 'Baseline (sebelum fix)', 'Setelah fix', 'Status'], [
    ['Test case black-box lulus', `${passBase} / ${tcData.length} (${pct(passBase, tcData.length)})`, `${passNow} / ${tcData.length} (${pct(passNow, tcData.length)})`, passNow === tcData.length ? 'Pass' : 'Fail'],
    ['Defect Open', `${defSummary.rows.length}`, `${openNow}`, openNow === 0 ? 'Closed' : 'Open'],
    ['Assertion Newman gagal', `${METRICS.newmanFailedBaseline} dari ${METRICS.newmanAssertions}`, `${METRICS.newmanFailedAfter} dari ${METRICS.newmanAssertions}`, METRICS.newmanFailedAfter === 0 ? 'Pass' : 'Fail'],
    ['Request Newman', `${METRICS.newmanRequests}`, `${METRICS.newmanRequests}`, 'Pass'],
    ['Unit test Jest', '31 test', `${METRICS.unitTests} test`, 'Pass'],
    ['Coverage (statement/branch)', '100% / 100%', `${METRICS.coverage}% / ${METRICS.coverage}%`, 'Pass'],
    ['Defect Density (defect/KLOC)', '16,9', '0 terbuka', 'Closed'],
  ], [4]);
  section('Defect per severity', ['Severity', 'Jumlah', 'Persentase'], ['Critical', 'Major', 'Minor'].map((s) => [s, sev[s] || 0, pct(sev[s] || 0, defSummary.rows.length)]));
  section('Defect per modul', ['Modul', 'Jumlah', 'Persentase'], Object.keys(mod).map((m) => [m, mod[m], pct(mod[m], defSummary.rows.length)]));
  section('Test case per teknik', ['Teknik', 'Jumlah', 'Persentase'], Object.keys(tech).map((t) => [t, tech[t], pct(tech[t], tcData.length)]));
  section('Cyclomatic Complexity', ['Fungsi', 'V(G)', 'Keterangan'], [
    ['validateRegistration', METRICS.vg.validateRegistration, '8 jalur independen'],
    ['validateProduct', METRICS.vg.validateProduct, `12 struktural, ${METRICS.feasibleValidateProduct} feasible`],
    ['calculateOrderTotal', METRICS.vg.calculateOrderTotal, '10 jalur independen'],
  ]);
  [36, 26, 26, 14, 14].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  ws.views = [{ showGridLines: false }];

  const file = path.join(OUT, '02-TestCases-RTM-Defects.xlsx');
  await wb.xlsx.writeFile(file);
  return file;
}

// ----------------------------------------------------------------------------- PPTX
// Slide demo 16:9 (10 x 5,625 in). Isi dan angka dibaca dari docs/06 (teks slide dan durasi),
// docs/04 (skor SUS) dan docs/07 (anggota); semua poin asli docs/06 juga disalin ke catatan pembicara.
const P = {
  bg: 'F8FAFC', navy: '0F172A', navy2: '1E293B', navy3: '334155', blue: '2563EB', blueSoft: 'DBEAFE', blueHero: '60A5FA',
  green: '10B981', greenSoft: 'D1FAE5', red: 'EF4444', redSoft: 'FEE2E2', amber: 'F59E0B', amberSoft: 'FEF3C7',
  text: '1E293B', muted: '64748B', faint: '94A3B8', border: 'E2E8F0', white: 'FFFFFF', track: 'E2E8F0',
};
const FONT = 'Arial';
const SLIDE_W = 10;
const MX = 0.55; // margin kiri/kanan
const CW = SLIDE_W - 2 * MX; // lebar area isi
const TOP = 1.22; // awal area isi di bawah judul
const BOTTOM = 4.98; // batas bawah area isi (di atas footer)

function inlineRuns(text, base = {}) {
  const runs = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index), options: { ...base } });
    const tok = m[0];
    if (tok.startsWith('**')) runs.push({ text: tok.slice(2, -2), options: { ...base, bold: true } });
    else if (tok.startsWith('`')) runs.push({ text: tok.slice(1, -1), options: { ...base, fontFace: 'Courier New' } });
    else runs.push({ text: tok.slice(1, -1), options: { ...base, italic: true } });
    last = m.index + tok.length;
  }
  if (last < text.length) runs.push({ text: text.slice(last), options: { ...base } });
  return runs.length ? runs : [{ text: '', options: base }];
}

const SHADOW = () => ({ type: 'outer', blur: 4, offset: 1.5, angle: 90, color: '0F172A', opacity: 0.07 });
const pct = (n) => String(n).replace('.', ',');
const stripMd = (t) => String(t).replace(/\*\*|`|\*/g, '');

// Kartu putih ber-border tipis, sudut membulat, dengan aksen warna di kiri atau atas.
function card(pptx, slide, o) {
  const { x, y, w, h, accent, side = 'left', fill = P.white, line = P.border, shadow = true } = o;
  slide.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: line, width: 0.75 }, ...(shadow ? { shadow: SHADOW() } : {}),
  });
  if (accent && side === 'left') slide.addShape(pptx.ShapeType.rect, { x: x + 0.0, y: y + 0.14, w: 0.06, h: h - 0.28, fill: { color: accent }, line: { color: accent, width: 0 } });
  if (accent && side === 'top') slide.addShape(pptx.ShapeType.rect, { x: x + 0.2, y, w: 0.55, h: 0.055, fill: { color: accent }, line: { color: accent, width: 0 } });
}

// Kartu berjudul kecil + isi teks (markdown ringan: **tebal**, `kode`).
function textCard(pptx, slide, o) {
  card(pptx, slide, o);
  const pad = 0.22;
  let y = o.y + (o.side === 'top' ? 0.2 : 0.16);
  if (o.label) {
    slide.addText(o.label.toUpperCase(), { x: o.x + pad, y, w: o.w - 2 * pad, h: 0.24, fontFace: FONT, fontSize: 9, bold: true, color: o.accent || P.blue, charSpacing: 1, margin: 0 });
    y += 0.3;
  }
  const items = Array.isArray(o.body) ? o.body : [o.body];
  const runs = [];
  items.forEach((b, i) => {
    const r = inlineRuns(b, { fontFace: FONT, fontSize: o.size || 12, color: P.text });
    if (items.length > 1) r[0].options.bullet = { indent: 12 };
    if (i < items.length - 1) {
      r[r.length - 1].options.breakLine = true;
    }
    r.forEach((x) => { x.options.paraSpaceAfter = items.length > 1 ? 5 : 0; });
    runs.push(...r);
  });
  slide.addText(runs, { x: o.x + pad, y, w: o.w - 2 * pad, h: o.y + o.h - y - 0.12, valign: 'top', margin: 0, lineSpacingMultiple: 1.12 });
}

// Kartu angka besar (KPI).
function kpi(pptx, slide, o) {
  const { x, y, w, h, value, label, sub, color = P.blue, dark = false } = o;
  card(pptx, slide, { x, y, w, h, accent: color, side: 'top', fill: dark ? P.navy2 : P.white, line: dark ? P.navy3 : P.border, shadow: !dark });
  const foot = sub ? 0.6 : 0.36;
  slide.addText(value, { x: x + 0.2, y: y + 0.12, w: w - 0.4, h: h - 0.12 - foot, fontFace: FONT, fontSize: o.size || 32, bold: true, color, valign: 'bottom', margin: 0 });
  slide.addText(label, { x: x + 0.2, y: y + h - foot, w: w - 0.4, h: 0.26, fontFace: FONT, fontSize: 11, bold: true, color: dark ? P.white : P.text, margin: 0, valign: 'middle' });
  if (sub) slide.addText(sub, { x: x + 0.2, y: y + h - foot + 0.26, w: w - 0.4, h: 0.24, fontFace: FONT, fontSize: 9, color: dark ? P.faint : P.muted, margin: 0, valign: 'top' });
}

function kpiRow(pptx, slide, items, y, h, dark = false) {
  const gap = 0.22;
  const w = (CW - gap * (items.length - 1)) / items.length;
  items.forEach((it, i) => kpi(pptx, slide, { x: MX + i * (w + gap), y, w, h, dark, ...it }));
}

// Diagram alur horizontal bernomor 01..0n dengan panah penghubung.
function flow(pptx, slide, steps, y, h, color = P.blue) {
  const arrow = 0.32;
  const w = (CW - arrow * (steps.length - 1)) / steps.length;
  steps.forEach((s, i) => {
    const x = MX + i * (w + arrow);
    card(pptx, slide, { x, y, w, h, accent: s.color || color, side: 'top' });
    slide.addText(String(i + 1).padStart(2, '0'), { x: x + 0.18, y: y + 0.16, w: w - 0.36, h: 0.26, fontFace: FONT, fontSize: 11, bold: true, color: s.color || color, margin: 0 });
    const lines = Math.ceil((s.title.length * 0.075) / (w - 0.36));
    const th = lines > 1 ? 0.42 : 0.22;
    slide.addText(s.title, { x: x + 0.18, y: y + 0.44, w: w - 0.36, h: th, fontFace: FONT, fontSize: 11.5, bold: true, color: P.navy, valign: 'top', margin: 0 });
    if (s.sub) slide.addText(s.sub, { x: x + 0.18, y: y + 0.5 + th, w: w - 0.36, h: Math.max(0.2, h - 0.6 - th), fontFace: FONT, fontSize: 9.5, color: P.muted, valign: 'top', margin: 0, lineSpacingMultiple: 1.05 });
    if (i < steps.length - 1) {
      slide.addShape(pptx.ShapeType.line, { x: x + w + 0.05, y: y + h / 2, w: arrow - 0.1, h: 0, line: { color: P.faint, width: 1.5, endArrowType: 'triangle' } });
    }
  });
}

// Screenshot di dalam bingkai kartu putih dengan judul di atasnya; rasio aspek dijaga.
function shotFrame(pptx, slide, file, o) {
  const { x, y, w, h, title, accent = P.blue } = o;
  card(pptx, slide, { x, y, w, h, accent, side: 'left' });
  slide.addText(title, { x: x + 0.22, y: y + 0.12, w: w - 0.4, h: 0.26, fontFace: FONT, fontSize: 10.5, bold: true, color: P.navy, margin: 0 });
  const bx = x + 0.2;
  const by = y + 0.46;
  const bw = w - 0.36;
  const bh = h - 0.6;
  if (!fs.existsSync(file)) {
    slide.addShape(pptx.ShapeType.roundRect, { x: bx, y: by, w: bw, h: bh, rectRadius: 0.05, fill: { color: P.bg }, line: { color: P.border, width: 0.75, dashType: 'dash' } });
    slide.addText(`Screenshot belum tersedia:\n${path.basename(file)}`, { x: bx, y: by, w: bw, h: bh, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 10, color: P.faint, margin: 0 });
    return;
  }
  const { w: pw, h: ph } = pngSize(file);
  const s = Math.min(bw / pw, bh / ph);
  const iw = pw * s;
  const ih = ph * s;
  slide.addImage({ path: file, x: bx + (bw - iw) / 2, y: by + (bh - ih) / 2, w: iw, h: ih });
}

// Donat lulus/gagal dengan angka di tengah.
function passDonut(pptx, slide, o) {
  const { x, y, s, pass, total, label } = o;
  nativeChart(pptx, slide, pptx.ChartType.doughnut, [{ name: label, labels: ['Lulus', 'Gagal'], values: [pass, total - pass] }], {
    x, y, w: s, h: s, holeSize: 72, chartColors: [P.green, P.red], showLegend: false, showValue: false, showPercent: false, showLabel: false, dataBorder: { pt: 0, color: P.white },
  }, donutSvg(s, s, pass, total));
  slide.addText([
    { text: `${pass}/${total}`, options: { fontSize: 20, bold: true, color: P.navy, breakLine: true } },
    { text: 'lulus', options: { fontSize: 9, color: P.muted } },
  ], { x, y: y + s / 2 - 0.36, w: s, h: 0.72, align: 'center', valign: 'middle', fontFace: FONT, margin: 0 });
}

function chip(pptx, slide, o) {
  const { x, y, w, h = 0.36, text, color = P.blue, fill = P.blueSoft, size = 10 } = o;
  slide.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: h / 2, fill: { color: fill }, line: { color: fill, width: 0 } });
  slide.addText(text, { x, y, w, h, align: 'center', valign: 'middle', fontFace: FONT, fontSize: size, bold: true, color, margin: 0 });
}


// Grafik bawaan PowerPoint + gambar cadangan identik di belakangnya. PowerPoint menampilkan grafik
// (bisa diedit); Keynote tidak mengimpor grafik pptxgenjs sehingga gambar cadangan yang terlihat.
const DPI = 192;
const CHART_JOBS = [];
const svgText = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-family="Arial" font-size="${o.size || 11}" fill="#${o.color || P.text}" text-anchor="${o.anchor || 'middle'}" font-weight="${o.bold ? 700 : 400}">${esc(String(t))}</text>`;
const idNum = (v, d = 1) => (Number.isInteger(v) ? String(v) : v.toFixed(d).replace('.', ','));

function donutSvg(w, h, pass, total) {
  const W = w * 96, H = h * 96, cx = W / 2, cy = H / 2, r = Math.min(W, H) / 2 - 4, rin = r * 0.72;
  const f = pass / total;
  const arc = (a0, a1, color) => {
    if (a1 - a0 <= 0) return '';
    const big = a1 - a0 > Math.PI ? 1 : 0;
    const p = (a, rr) => [cx + rr * Math.sin(a), cy - rr * Math.cos(a)];
    if (a1 - a0 >= 2 * Math.PI - 1e-6) return `<circle cx="${cx}" cy="${cy}" r="${(r + rin) / 2}" fill="none" stroke="#${color}" stroke-width="${r - rin}"/>`;
    const [x0, y0] = p(a0, r), [x1, y1] = p(a1, r), [x2, y2] = p(a1, rin), [x3, y3] = p(a0, rin);
    return `<path d="M${x0},${y0} A${r},${r} 0 ${big} 1 ${x1},${y1} L${x2},${y2} A${rin},${rin} 0 ${big} 0 ${x3},${y3} Z" fill="#${color}"/>`;
  };
  return { W, H, body: arc(0, 2 * Math.PI * f, P.green) + arc(2 * Math.PI * f, 2 * Math.PI, P.red) };
}

function barSvg(w, h, cats, series, o = {}) {
  const W = w * 96, H = h * 96;
  const top = o.legend ? 30 : 10, bottom = 26, left = o.axis ? 30 : 8, right = 8;
  const ph = H - top - bottom, pw = W - left - right;
  const max = o.max || Math.max(...cats.map((_, i) => (o.stacked ? series.reduce((a, s) => a + s.values[i], 0) : Math.max(...series.map((s) => s.values[i]))))) * 1.18;
  let out = '';
  if (o.axis) for (let v = 0; v <= max; v += o.step) {
    const y = top + ph - (v / max) * ph;
    out += `<line x1="${left}" x2="${W - right}" y1="${y}" y2="${y}" stroke="#${P.border}" stroke-width="1"/>` + svgText(left - 5, y + 3.5, v, { size: 8, color: P.muted, anchor: 'end' });
  }
  const gw = pw / cats.length;
  const nb = o.stacked ? 1 : series.length;
  const bw = (gw * (1 - (o.gap || 0.45))) / nb;
  cats.forEach((c, i) => {
    const gx = left + i * gw + (gw - bw * nb) / 2;
    let acc = 0;
    series.forEach((s, k) => {
      const v = s.values[i];
      if (!v) return;
      const bh = (v / max) * ph;
      const x = o.stacked ? gx : gx + k * bw;
      const y = top + ph - (o.stacked ? acc : 0) - bh;
      out += `<rect x="${x}" y="${y}" width="${bw - (o.stacked ? 0 : 3)}" height="${bh}" fill="#${s.color}"/>`;
      out += o.inside ? svgText(x + bw / 2, y + 12, idNum(v), { size: 8, color: 'FFFFFF', bold: true }) : svgText(x + (bw - 3) / 2, y - 5, idNum(v), { size: 10, color: P.navy, bold: true });
      if (o.stacked) acc += bh;
    });
    out += svgText(left + i * gw + gw / 2, H - 9, c, { size: o.catSize || 10, color: P.text });
  });
  if (o.legend) {
    let lx = W / 2 - series.reduce((a, s) => a + 22 + s.name.length * 5.6, 0) / 2;
    series.forEach((s) => { out += `<rect x="${lx}" y="9" width="10" height="10" fill="#${s.color}"/>` + svgText(lx + 14, 18, s.name, { size: 9.5, anchor: 'start' }); lx += 22 + s.name.length * 5.6; });
  }
  return { W, H, body: out };
}

function nativeChart(pptx, slide, type, data, opts, svg) {
  const file = path.join(BUILD, `pptx-chart-${CHART_JOBS.length + 1}.png`);
  CHART_JOBS.push({ file, svg });
  slide.addImage({ path: file, x: opts.x, y: opts.y, w: opts.w, h: opts.h });
  slide.addChart(type, data, { ...opts, chartArea: { fill: { color: P.white } }, plotArea: { fill: { color: P.white } } });
}

async function renderChartPngs(jobs) {
  // Gambar cadangan harus ada sebelum pptx.writeFile membaca path-nya.
  const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    for (const j of jobs) {
      await page.setViewport({ width: Math.ceil(j.svg.W), height: Math.ceil(j.svg.H), deviceScaleFactor: DPI / 96 });
      await page.setContent(`<html><body style="margin:0;background:#fff"><svg xmlns="http://www.w3.org/2000/svg" width="${j.svg.W}" height="${j.svg.H}">${j.svg.body}</svg></body></html>`);
      await page.screenshot({ path: j.file, clip: { x: 0, y: 0, width: j.svg.W, height: j.svg.H } });
    }
  } finally {
    await browser.close();
  }
}

function header(pptx, slide, no, kicker, title, timing) {
  slide.addText(`${String(no).padStart(2, '0')} · ${kicker}`.toUpperCase(), { x: MX, y: 0.32, w: 6.8, h: 0.24, fontFace: FONT, fontSize: 10, bold: true, color: P.blue, charSpacing: 1.5, margin: 0 });
  slide.addText(title, { x: MX, y: 0.56, w: 7.4, h: 0.5, fontFace: FONT, fontSize: 25, bold: true, color: P.navy, margin: 0, valign: 'middle' });
  if (timing && timing.dur) chip(pptx, slide, { x: SLIDE_W - MX - 2.0, y: 0.36, w: 2.0, h: 0.3, text: `${timing.dur}  ·  ${timing.who}`, color: P.muted, fill: 'EEF2F7', size: 8.5 });
}

// Mengambil angka dari teks docs; gagal keras bila pola tidak ditemukan agar slide tidak menampilkan angka usang.
function grab(text, re, what) {
  const m = String(text).match(re);
  if (!m) throw new Error(`PPTX: angka "${what}" tidak ditemukan di docs/06-demo-slides.md`);
  return m;
}
// Memecah daftar dengan koma/titik koma, kecuali yang berada di dalam kurung.
function splitList(t) {
  const out = [];
  let depth = 0;
  let cur = '';
  [...t].forEach((ch, i) => {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    const decimal = ch === ',' && /\d/.test(t[i - 1] || '') && /\d/.test(t[i + 1] || '');
    if ((ch === ',' || ch === ';') && depth === 0 && !decimal) { out.push(cur.trim()); cur = ''; } else cur += ch;
  });
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function teamMembers() {
  const team = loadTeam();
  return {
    filled: team.hasNames,
    list: team.list.map((m) => ({ name: m.nama, nim: m.nim, role: m.peran, pct: m.kontribusi })),
  };
}

function susData() {
  const md = stripBanner(read('04-uat-sus-templates.md'));
  const tabs = tablesOf(md);
  const rek = tabs.find((t) => t.header[0] === 'Responden' && t.header.includes('Skor SUS'));
  const grp = tabs.find((t) => t.header[0] === 'Kelompok' && t.header.includes('Rata-rata SUS'));
  if (!rek || !grp) throw new Error('PPTX: tabel rekap SUS atau tabel per kelompok tidak ditemukan di docs/04');
  const si = rek.header.indexOf('Skor SUS');
  const st = rek.header.indexOf('Status data');
  const num = (s) => Number(String(s).replace(',', '.'));
  const resp = rek.rows.filter((r) => /^R\d+$/.test(r[0])).map((r) => ({ id: r[0], score: num(r[si]), valid: /^Valid/i.test(r[st]) }));
  const row = (re) => grp.rows.find((r) => re.test(r[0]));
  const raw = row(/mentah/i);
  const valid = row(/^Responden valid/i);
  const roles = grp.rows.filter((r) => /\(valid\)$/i.test(r[0]) && !/^Responden/i.test(r[0])).map((r) => ({ role: r[0].replace(/\s*\(valid\)$/i, ''), n: r[1], avg: r[2], grade: r[3] }));
  return { resp, raw: { avg: raw[2], n: raw[1], grade: raw[3] }, valid: { avg: valid[2], n: valid[1], grade: valid[3] }, roles };
}

async function buildPptx() {
  const md = stripBanner(read('06-demo-slides.md'));
  const timing = tablesOf(md)[0];
  const timeByNo = Object.fromEntries(timing.rows.map((r) => [r[0], { dur: r[2], who: r[3] }]));
  const parts = md.split(/^## Slide /m).slice(1);
  const slides = parts.map((p) => {
    const lines = p.split('\n');
    const head = lines[0].match(/^(\d+) - (.*)$/);
    const bullets = [];
    const notes = [];
    for (const l of lines.slice(1)) {
      if (/^---\s*$/.test(l)) break;
      const mm = l.match(/^- (.*)$/);
      if (!mm) continue;
      if (/^\*Visual\*:/.test(mm[1])) notes.push('Saran visual: ' + mm[1].replace(/^\*Visual\*:\s*/, ''));
      else bullets.push(mm[1]);
    }
    return { no: Number(head[1]), title: head[2].trim(), bullets, notes };
  });
  if (slides.length !== 12) throw new Error(`Diharapkan 12 slide, ditemukan ${slides.length}`);
  const S = Object.fromEntries(slides.map((s) => [s.no, s]));
  const B = (n, i) => S[n].bullets[i] || '';
  const all = (n) => S[n].bullets.join(' ');
  const shot = (f) => path.join(SHOTS, f);
  const sus = susData();
  const team = teamMembers();

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = 'Demo Pengujian RetailFlow API';
  pptx.author = 'Kelompok 01';
  pptx.theme = { headFontFace: FONT, bodyFontFace: FONT };
  pptx.defineSlideMaster({
    title: 'CONTENT',
    background: { color: P.bg },
    objects: [
      { line: { x: MX, y: 5.17, w: CW, h: 0, line: { color: P.border, width: 0.75 } } },
      { text: { text: 'RetailFlow API  ·  UAS PDV Kelompok 01', options: { x: MX, y: 5.22, w: 6, h: 0.22, fontSize: 8, color: P.faint, fontFace: FONT, margin: 0 } } },
    ],
    slideNumber: { x: SLIDE_W - MX - 0.6, y: 5.22, w: 0.6, h: 0.22, fontSize: 8, color: P.faint, fontFace: FONT, align: 'right', margin: 0 },
  });
  pptx.defineSlideMaster({ title: 'HERO', background: { color: P.navy }, objects: [] });

  const add = (s, hero = false) => {
    const slide = pptx.addSlide({ masterName: hero ? 'HERO' : 'CONTENT' });
    const t = timeByNo[String(s.no)] || {};
    slide.addNotes([`Slide ${s.no}. Durasi ${t.dur || '-'}; pembicara ${t.who || '-'}.`, 'Poin slide:', ...s.bullets.map((b) => '- ' + stripMd(b)), ...s.notes].join('\n'));
    return { slide, t };
  };
  const titleOf = (n) => stripMd(S[n].title);

  // ---------- 1. Judul dan tim (hero gelap)
  {
    const { slide } = add(S[1], true);
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.12, h: 5.625, fill: { color: P.blue }, line: { color: P.blue, width: 0 } });
    slide.addText('UAS PENGUJIAN DAN VALIDASI PERANGKAT LUNAK', { x: 0.75, y: 0.62, w: 8, h: 0.26, fontFace: FONT, fontSize: 10, bold: true, color: P.blueHero, charSpacing: 2, margin: 0 });
    const full = stripMd(B(1, 0));
    const [main, subt] = full.includes(':') ? [full.slice(0, full.indexOf(':')), full.slice(full.indexOf(':') + 1).trim()] : [full, ''];
    slide.addText(main, { x: 0.75, y: 1.0, w: 8.5, h: 0.8, fontFace: FONT, fontSize: 40, bold: true, color: P.white, margin: 0 });
    if (subt) slide.addText(subt, { x: 0.75, y: 1.82, w: 8.5, h: 0.45, fontFace: FONT, fontSize: 17, color: 'CBD5E1', margin: 0 });
    slide.addShape(pptx.ShapeType.rect, { x: 0.75, y: 2.45, w: 0.8, h: 0.05, fill: { color: P.green }, line: { color: P.green, width: 0 } });
    slide.addText(`Kelompok 01  ·  ${METRICS.date}`, { x: 0.75, y: 2.62, w: 6, h: 0.3, fontFace: FONT, fontSize: 12, color: P.faint, margin: 0 });

    slide.addText(team.filled ? 'TIM PENGUJI DAN KONTRIBUSI' : 'TIM PENGUJI (ISI NAMA DI team.json)', { x: 0.75, y: 3.32, w: 8, h: 0.22, fontFace: FONT, fontSize: 9, bold: true, color: P.faint, charSpacing: 1.5, margin: 0 });
    const n = team.list.length;
    const gap = 0.18;
    const x0 = 0.75;
    const w = (SLIDE_W - x0 - 0.55 - gap * (n - 1)) / n;
    team.list.forEach((m, i) => {
      const x = x0 + i * (w + gap);
      const y = 3.62;
      const h = 1.3;
      slide.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: P.navy2 }, line: { color: m.name ? P.navy3 : '475569', width: 0.75, ...(m.name ? {} : { dashType: 'dash' }) } });
      slide.addShape(pptx.ShapeType.rect, { x: x + 0.18, y, w: 0.45, h: 0.05, fill: { color: P.blue }, line: { color: P.blue, width: 0 } });
      slide.addText(m.name || `Anggota ${i + 1}`, { x: x + 0.18, y: y + 0.18, w: w - 0.3, h: 0.5, fontFace: FONT, fontSize: n > 4 ? 11.5 : 13, bold: true, color: m.name ? P.white : '64748B', valign: 'top', margin: 0 });
      slide.addText(m.nim || (m.name ? '' : 'Nama · NIM'), { x: x + 0.18, y: y + 0.66, w: w - 0.3, h: 0.22, fontFace: FONT, fontSize: 9, color: P.faint, margin: 0 });
      slide.addText((m.role || '-') + (m.pct != null ? `  ·  ${String(m.pct).replace('.', ',')}%` : ''), { x: x + 0.18, y: y + 0.88, w: w - 0.3, h: 0.36, fontFace: FONT, fontSize: 8.5, color: P.blueHero, valign: 'top', margin: 0 });
    });
  }

  // ---------- 2. Konteks dan tujuan
  {
    const { slide, t } = add(S[2]);
    header(pptx, slide, 2, 'Konteks', titleOf(2), t);
    const items = S[2].bullets.map((b) => {
      const i = b.indexOf(':');
      return { label: b.slice(0, i).trim(), body: b.slice(i + 1).trim() };
    });
    const colors = [P.amber, P.blue, P.green];
    const gap = 0.3;
    const w = (CW - gap * 2) / 3;
    items.forEach((it, i) => textCard(pptx, slide, { x: MX + i * (w + gap), y: TOP + 0.25, w, h: 1.75, side: 'top', accent: colors[i], label: it.label, body: it.body[0].toUpperCase() + it.body.slice(1), size: 13 }));
    slide.addText([
      { text: `${METRICS.testCases} test case  ·  ${METRICS.unitTests} unit test  ·  ${METRICS.newmanAssertions} assertion API  ·  ${METRICS.defects} defect ditelusuri sampai Closed`, options: { color: P.muted } },
    ], { x: MX, y: 3.75, w: CW, h: 0.4, fontFace: FONT, fontSize: 11, align: 'center', margin: 0 });
  }

  // ---------- 3. Arsitektur pengujian (STLC)
  {
    const { slide, t } = add(S[3]);
    header(pptx, slide, 3, 'Arsitektur pengujian', titleOf(3), t);
    flow(pptx, slide, [
      { title: 'Requirement & Test Plan', sub: 'Ruang lingkup, risiko, kriteria (docs/01)' },
      { title: 'Desain Uji', sub: 'EP · BVA · Decision Table (docs/02)' },
      { title: 'Eksekusi', sub: 'Jest · Newman · k6' },
      { title: 'Defect & Retest', sub: 'Laporan, perbaikan, regresi (docs/03)' },
      { title: 'UAT / SUS', sub: 'Penerimaan pengguna (docs/04)', color: P.green },
    ], TOP + 0.05, 1.45);
    slide.addText('PIRAMIDA UJI', { x: MX, y: 3.0, w: 3, h: 0.22, fontFace: FONT, fontSize: 9, bold: true, color: P.muted, charSpacing: 1.5, margin: 0 });
    const pyr = [
      { w: 2.6, label: 'UAT', val: '10 skenario', color: P.green },
      { w: 3.7, label: 'API', val: `${METRICS.newmanAssertions} assertion`, color: P.blue },
      { w: 4.8, label: 'Unit', val: `${METRICS.unitTests} test`, color: P.navy },
    ];
    const cx = MX + 2.4;
    pyr.forEach((p, i) => {
      const y = 3.3 + i * 0.56;
      slide.addShape(pptx.ShapeType.roundRect, { x: cx - p.w / 2, y, w: p.w, h: 0.46, rectRadius: 0.06, fill: { color: p.color }, line: { color: p.color, width: 0 } });
      slide.addText([{ text: p.label + '  ', options: { bold: true } }, { text: p.val }], { x: cx - p.w / 2, y, w: p.w, h: 0.46, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 12, color: P.white, margin: 0 });
    });
    textCard(pptx, slide, { x: MX + 5.2, y: 3.3, w: CW - 5.2, h: 1.58, accent: P.blue, label: 'Alur lengkap', body: stripMd(B(3, 0)).replace(/^Diagram alur:\s*/, ''), size: 11 });
  }

  // ---------- 4. Aplikasi dan 7 bug
  {
    const { slide, t } = add(S[4]);
    header(pptx, slide, 4, 'Aplikasi & defect', titleOf(4), t);
    const scope = grab(B(2, 2), /(\d+) endpoint, (\d+) modul \(([^)]+)\)/, 'ruang lingkup');
    kpi(pptx, slide, { x: MX, y: TOP + 0.05, w: 2.45, h: 1.45, value: scope[1], label: 'endpoint REST', sub: `${scope[2]} modul: ${scope[3]}`, color: P.blue });
    kpi(pptx, slide, { x: MX, y: TOP + 1.7, w: 2.45, h: 1.45, value: String(METRICS.defects), label: 'bug ditanam', sub: 'semuanya Closed', color: P.red });
    const bugs = splitList(B(4, 1).replace(/^\d+ bug sengaja:\s*/, ''));
    if (bugs.length !== METRICS.defects) throw new Error(`PPTX: diharapkan ${METRICS.defects} bug di slide 4, ditemukan ${bugs.length}`);
    const gx = MX + 2.75;
    const gw = CW - 2.75;
    const cw = (gw - 0.2) / 2;
    bugs.forEach((b, i) => {
      const x = gx + (i % 2) * (cw + 0.2);
      const y = TOP + 0.05 + Math.floor(i / 2) * 0.62;
      card(pptx, slide, { x, y, w: cw, h: 0.5, shadow: false });
      chip(pptx, slide, { x: x + 0.12, y: y + 0.1, w: 0.95, h: 0.3, text: `BUG-00${i + 1}`, color: P.red, fill: P.redSoft, size: 9 });
      slide.addText(b[0].toUpperCase() + b.slice(1), { x: x + 1.18, y, w: cw - 1.28, h: 0.5, fontFace: FONT, fontSize: 10.5, color: P.text, valign: 'middle', margin: 0 });
    });
    const key = B(4, 2).replace(/^Kunci pesan:\s*/, '');
    textCard(pptx, slide, { x: gx + cw + 0.2, y: TOP + 0.05 + 3 * 0.62, w: cw, h: 1.18, accent: P.green, label: 'Kunci pesan', body: key[0].toUpperCase() + key.slice(1), size: 10 });
  }

  // ---------- 5. White-box
  {
    const { slide, t } = add(S[5]);
    header(pptx, slide, 5, 'White-box', titleOf(5), t);
    const v = METRICS.vg;
    kpiRow(pptx, slide, [
      { value: `V(G) ${v.validateRegistration}`, label: 'validateRegistration', sub: 'kompleksitas rendah (1-10)', color: P.blue, size: 28 },
      { value: `V(G) ${v.validateProduct}`, label: 'validateProduct', sub: `kategori sedang (11-20) · ${METRICS.feasibleValidateProduct} feasible path`, color: P.amber, size: 28 },
      { value: `V(G) ${v.calculateOrderTotal}`, label: 'calculateOrderTotal', sub: 'kompleksitas rendah (1-10)', color: P.blue, size: 28 },
    ], TOP + 0.05, 1.5);
    const w = (CW - 0.3) / 2;
    textCard(pptx, slide, { x: MX, y: 3.0, w, h: 1.85, accent: P.blue, label: 'Control Flow Graph', body: [B(5, 0), 'V(G) diverifikasi dengan rumus E - N + 2 dan P + 1'], size: 11.5 });
    textCard(pptx, slide, { x: MX + w + 0.3, y: 3.0, w, h: 1.85, accent: P.amber, label: 'Temuan', body: B(5, 2), size: 12 });
  }

  // ---------- 6. Coverage Jest
  {
    const { slide, t } = add(S[6]);
    header(pptx, slide, 6, 'Unit test', titleOf(6), t);
    const lw = 3.7;
    card(pptx, slide, { x: MX, y: TOP + 0.05, w: lw, h: 3.68, accent: P.green, side: 'top' });
    slide.addText('JEST · UNIT TEST', { x: MX + 0.22, y: TOP + 0.22, w: 3, h: 0.22, fontFace: FONT, fontSize: 9, bold: true, color: P.green, charSpacing: 1, margin: 0 });
    passDonut(pptx, slide, { x: MX + 0.2, y: TOP + 0.5, s: 1.55, pass: METRICS.unitTests, total: METRICS.unitTests, label: 'Jest' });
    slide.addText([{ text: `${METRICS.coverage}%`, options: { fontSize: 30, bold: true, color: P.green, breakLine: true } }, { text: 'coverage seluruh metrik', options: { fontSize: 10, color: P.muted, breakLine: true } }, { text: 'target ≥ 70%', options: { fontSize: 9, color: P.faint } }], { x: MX + 1.9, y: TOP + 0.65, w: 1.7, h: 1.3, fontFace: FONT, valign: 'middle', margin: 0 });
    ['Statement', 'Branch', 'Function', 'Line'].forEach((m, i) => {
      const x = MX + 0.22 + (i % 2) * 1.66;
      const y = TOP + 2.25 + Math.floor(i / 2) * 0.46;
      chip(pptx, slide, { x, y, w: 1.56, h: 0.36, text: `${m}  ${METRICS.coverage}%`, color: '047857', fill: P.greenSoft, size: 9.5 });
    });
    slide.addText(stripMd(B(6, 2)).replace(/^Catatan:\s*/, ''), { x: MX + 0.22, y: TOP + 3.22, w: lw - 0.44, h: 0.45, fontFace: FONT, fontSize: 9, color: P.muted, valign: 'top', margin: 0 });
    shotFrame(pptx, slide, shot('01-jest-coverage.png'), { x: MX + lw + 0.3, y: TOP + 0.05, w: CW - lw - 0.3, h: 3.68, title: 'Bukti 01 · Laporan coverage/index.html', accent: P.green });
  }

  // ---------- 7. Black-box dan RTM
  {
    const { slide, t } = add(S[7]);
    header(pptx, slide, 7, 'Black-box', titleOf(7), t);
    const tech = grab(B(7, 0), /EP (\d+), BVA (\d+), DT (\d+)/, 'teknik EP/BVA/DT');
    const base = grab(B(7, 1), /(\d+) lulus, (\d+) gagal.*?pass rate (\d+)%.*?(\d+)\/(\d+) = (\d+)%/, 'pass rate');
    const rtm = grab(B(7, 2), /(\d+)\/(\d+) requirement tertaut \((\d+)%\); lulus (\d+)\/(\d+) di baseline, (\d+)\/(\d+)/, 'RTM');
    const lw = 2.6;
    [['EP', tech[1], 'Equivalence Partitioning'], ['BVA', tech[2], 'Boundary Value Analysis'], ['DT', tech[3], 'Decision Table']].forEach(([k, n, d], i) => {
      kpi(pptx, slide, { x: MX, y: TOP + 0.05 + i * 1.26, w: lw, h: 1.12, value: n, label: `${k} test case`, sub: d, color: P.blue, size: 26 });
    });
    const cx = MX + lw + 0.3;
    const cw = CW - lw - 0.3;
    card(pptx, slide, { x: cx, y: TOP + 0.05, w: cw, h: 3.66, accent: P.blue, side: 'top' });
    slide.addText('BASELINE VS SETELAH PERBAIKAN', { x: cx + 0.22, y: TOP + 0.22, w: cw - 0.4, h: 0.22, fontFace: FONT, fontSize: 9, bold: true, color: P.blue, charSpacing: 1, margin: 0 });
    const cats7 = [`Test case lulus (dari ${base[5]})`, `Requirement lulus (dari ${rtm[5]})`];
    const ser7 = [{ name: 'Baseline', color: P.faint, values: [Number(base[1]), Number(rtm[4])] }, { name: 'Setelah perbaikan', color: P.green, values: [Number(base[4]), Number(rtm[6])] }];
    const box7 = { x: cx + 0.15, y: TOP + 0.5, w: cw - 0.3, h: 2.45 };
    nativeChart(pptx, slide, pptx.ChartType.bar, ser7.map((x) => ({ name: x.name, labels: cats7, values: x.values })), {
      ...box7, barDir: 'col', barGrouping: 'clustered', barGapWidthPct: 60, chartColors: ser7.map((x) => x.color),
      showValue: true, dataLabelFontSize: 10, dataLabelColor: P.navy, dataLabelPosition: 'outEnd', catAxisLabelFontSize: 10, catAxisLabelColor: P.text, catAxisLabelFontFace: FONT,
      valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: true, legendPos: 't', legendFontSize: 10, legendFontFace: FONT, legendColor: P.text,
    }, barSvg(box7.w, box7.h, cats7, ser7, { legend: true, gap: 0.45 }));
    slide.addText([
      { text: `Pass rate ${base[3]}% → ${base[6]}%`, options: { bold: true, color: P.green } },
      { text: `   ·   RTM: ${rtm[1]}/${rtm[2]} requirement tertaut (${rtm[3]}%)`, options: { color: P.muted } },
    ], { x: cx + 0.22, y: TOP + 3.08, w: cw - 0.44, h: 0.4, fontFace: FONT, fontSize: 11, margin: 0 });
  }

  // ---------- 8. API automation
  {
    const { slide, t } = add(S[8]);
    header(pptx, slide, 8, 'API automation', titleOf(8), t);
    const b0 = grab(B(8, 0), /(\d+) endpoint.*?(\d+) request, (\d+) pernyataan/, 'request Newman');
    const csv = grab(B(8, 2), /(\d+) baris/, 'baris CSV');
    const bl = grab(B(8, 3), /(\d+) lulus, (\d+) gagal.*?rata-rata respons ([\d,]+) ms/, 'baseline Newman');
    const lw = 2.55;
    card(pptx, slide, { x: MX, y: TOP + 0.05, w: lw, h: 3.68, accent: P.green, side: 'top' });
    slide.addText('NEWMAN · ASSERTION', { x: MX + 0.22, y: TOP + 0.22, w: 2.2, h: 0.22, fontFace: FONT, fontSize: 9, bold: true, color: P.green, charSpacing: 1, margin: 0 });
    passDonut(pptx, slide, { x: MX + 0.42, y: TOP + 0.52, s: 1.7, pass: METRICS.newmanAssertions - METRICS.newmanFailedAfter, total: METRICS.newmanAssertions, label: 'Newman' });
    [[`${b0[2]} request`, `${b0[1]} endpoint`], [`${b0[3]} pm.test`, `${csv[1]} baris CSV`], [`${bl[3]} ms`, 'rata-rata respons']].forEach((pair, i) => {
      slide.addText([{ text: pair[0], options: { bold: true, color: P.navy } }, { text: '  ' + pair[1], options: { color: P.muted } }], { x: MX + 0.22, y: TOP + 2.38 + i * 0.4, w: lw - 0.44, h: 0.32, fontFace: FONT, fontSize: 10.5, margin: 0 });
    });
    const mx = MX + lw + 0.25;
    const mw = 3.05;
    textCard(pptx, slide, { x: mx, y: TOP + 0.05, w: mw, h: 1.95, accent: P.blue, label: 'Teknik', body: [B(8, 1), `Data-driven: ${csv[1]} baris testdata.csv`], size: 10.5 });
    textCard(pptx, slide, { x: mx, y: TOP + 2.18, w: mw, h: 1.55, accent: P.amber, label: 'Baseline → perbaikan', body: `Baseline ${bl[1]} lulus, ${bl[2]} gagal (semuanya dari ${METRICS.defects} defect); setelah perbaikan **${METRICS.newmanAssertions}/${METRICS.newmanAssertions} lulus**`, size: 10.5 });
    shotFrame(pptx, slide, shot('02-newman-report.png'), { x: mx + mw + 0.25, y: TOP + 0.05, w: CW - lw - mw - 0.5, h: 3.68, title: 'Bukti 02 · Newman HTML', accent: P.green });
  }

  // ---------- 9. CI/CD
  {
    const { slide, t } = add(S[9]);
    header(pptx, slide, 9, 'CI/CD', titleOf(9), t);
    flow(pptx, slide, [
      { title: 'git push', sub: 'memicu workflow' },
      { title: 'Start server', sub: 'API di background' },
      { title: 'Jest + coverage', sub: 'unit test' },
      { title: 'Newman + CSV', sub: 'API test data-driven' },
      { title: 'Artifacts', sub: 'coverage & Newman HTML', color: P.green },
    ], TOP - 0.02, 1.12);
    const w = (CW - 0.3) / 2;
    shotFrame(pptx, slide, shot('03-ci-failed.png'), { x: MX, y: 2.42, w, h: 2.56, title: 'Bukti 03 · Run #1 gagal pada regresi validasi stok (BUG-002)', accent: P.red });
    shotFrame(pptx, slide, shot('04-ci-passed.png'), { x: MX + w + 0.3, y: 2.42, w, h: 2.56, title: 'Bukti 04 · Run #2 hijau setelah perbaikan BUG-002', accent: P.green });
  }

  // ---------- 10. Temuan bug dan metrik
  {
    const { slide, t } = add(S[10]);
    header(pptx, slide, 10, 'Defect metrics', titleOf(10), t);
    const dist = grab(B(10, 1), /Critical (\d+) \(([\d,]+)%\), Major (\d+) \(([\d,]+)%\), Minor (\d+) \(([\d,]+)%\)/, 'distribusi severity');
    const removal = grab(B(10, 3), /defect removal (\d+)\/(\d+) = (\d+)%/, 'defect removal');
    kpiRow(pptx, slide, [
      { value: dist[1], label: 'Critical', sub: `${dist[2]}% dari total`, color: P.red },
      { value: dist[3], label: 'Major', sub: `${dist[4]}% dari total`, color: P.amber },
      { value: dist[5], label: 'Minor', sub: `${dist[6]}% dari total`, color: P.blue },
      { value: `${removal[1]}/${removal[2]}`, label: 'Closed', sub: `defect removal ${removal[3]}%`, color: P.green },
    ], TOP + 0.02, 1.2);
    const sw = 5.45;
    shotFrame(pptx, slide, shot('05-bug-before-after.png'), { x: MX, y: 2.6, w: sw, h: 2.4, title: 'Bukti 05 · BUG-002 sebelum (201) vs sesudah (400)', accent: P.red });
    textCard(pptx, slide, { x: MX + sw + 0.25, y: 2.6, w: CW - sw - 0.25, h: 2.4, accent: P.red, label: 'Sorotan', body: [B(10, 0).replace(/^Top 2 Critical:\s*/, 'Critical: '), B(10, 2)], size: 10 });
  }

  // ---------- 11. UAT dan SUS
  {
    const { slide, t } = add(S[11]);
    header(pptx, slide, 11, 'UAT & usability', titleOf(11), t);
    kpiRow(pptx, slide, [
      { value: '10/10', label: 'Responden lulus UAT', sub: 'seluruh 10 skenario', color: P.green },
      { value: sus.valid.avg, label: `SUS valid (n=${sus.valid.n})`, sub: `Grade ${sus.valid.grade} · target ≥ 68 terpenuhi`, color: P.blue },
      { value: sus.raw.avg, label: `SUS mentah (n=${sus.raw.n})`, sub: 'termasuk 2 pola seragam', color: P.muted },
      { value: 'Digital', label: 'Berita Acara', sub: 'konfirmasi via Google Form', color: P.navy, size: 24 },
    ], TOP + 0.02, 1.2);
    const lw = 4.75;
    card(pptx, slide, { x: MX, y: 2.6, w: lw, h: 2.4, accent: P.blue, side: 'top' });
    slide.addText('SKOR SUS PER RESPONDEN', { x: MX + 0.22, y: 2.76, w: 3, h: 0.22, fontFace: FONT, fontSize: 9, bold: true, color: P.blue, charSpacing: 1, margin: 0 });
    const labels = sus.resp.map((r) => r.id);
    const ser11 = [
      { name: 'Valid', color: P.blue, values: sus.resp.map((r) => (r.valid ? r.score : 0)) },
      { name: 'Dikeluarkan (pola seragam)', color: P.faint, values: sus.resp.map((r) => (r.valid ? 0 : r.score)) },
    ];
    const box11 = { x: MX + 0.1, y: 2.95, w: lw - 0.2, h: 2.0 };
    nativeChart(pptx, slide, pptx.ChartType.bar, ser11.map((x) => ({ name: x.name, labels, values: x.values })), {
      ...box11, barDir: 'col', barGrouping: 'stacked', barGapWidthPct: 45, chartColors: ser11.map((x) => x.color),
      valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 25, valAxisLabelFontSize: 8, valAxisLabelColor: P.muted, valGridLine: { color: P.border, size: 0.5 }, catGridLine: { style: 'none' },
      catAxisLabelFontSize: 8.5, catAxisLabelColor: P.text, showLegend: true, legendPos: 't', legendFontSize: 8.5, legendColor: P.text, legendFontFace: FONT,
      showValue: true, dataLabelFontSize: 7.5, dataLabelColor: P.white, dataLabelFormatCode: '0.0;;;', dataLabelPosition: 'inEnd',
    }, barSvg(box11.w, box11.h, labels, ser11, { stacked: true, legend: true, axis: true, max: 100, step: 25, gap: 0.4, inside: true, catSize: 9 }));
    const rx = MX + lw + 0.25;
    const rw = CW - lw - 0.25;
    shotFrame(pptx, slide, shot('06-uat-evidence.png'), { x: rx, y: 2.6, w: rw, h: 1.55, title: 'Bukti 06 · Sesi UAT dan jawaban Form', accent: P.green });
    card(pptx, slide, { x: rx, y: 4.28, w: rw, h: 0.72, accent: P.blue });
    slide.addText('Rata-rata per peran (valid)', { x: rx + 0.22, y: 4.34, w: rw - 0.4, h: 0.2, fontFace: FONT, fontSize: 8.5, bold: true, color: P.blue, margin: 0 });
    slide.addText(sus.roles.map((r) => `${r.role} ${r.avg} (n=${r.n})`).join('   ·   '), { x: rx + 0.22, y: 4.56, w: rw - 0.4, h: 0.38, fontFace: FONT, fontSize: 9, color: P.text, valign: 'top', margin: 0 });
  }

  // ---------- 12. Kesimpulan (hero gelap)
  {
    const { slide } = add(S[12], true);
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.12, h: 5.625, fill: { color: P.green }, line: { color: P.green, width: 0 } });
    slide.addText('12 · KESIMPULAN', { x: MX, y: 0.32, w: 6, h: 0.24, fontFace: FONT, fontSize: 10, bold: true, color: P.blueHero, charSpacing: 1.5, margin: 0 });
    slide.addText(titleOf(12), { x: MX, y: 0.56, w: 8, h: 0.5, fontFace: FONT, fontSize: 25, bold: true, color: P.white, margin: 0 });
    kpiRow(pptx, slide, [
      { value: `${METRICS.coverage}%`, label: 'Code coverage', sub: `${METRICS.unitTests}/${METRICS.unitTests} unit test`, color: P.green },
      { value: `${METRICS.newmanAssertions}/${METRICS.newmanAssertions}`, label: 'Assertion API', sub: `${METRICS.newmanRequests} request Newman`, color: P.blueHero },
      { value: '10/10', label: 'UAT lulus', sub: 'responden, 10 skenario', color: P.green },
      { value: sus.valid.avg, label: 'SUS valid', sub: `Grade ${sus.valid.grade} (mentah ${sus.raw.avg})`, color: P.amber },
    ], TOP + 0.02, 1.2, true);
    const exitItems = splitList(B(12, 0).replace(/^Exit criteria terpenuhi:\s*/, ''));
    const recItems = splitList(B(12, 1).replace(/^Rekomendasi:\s*/, ''));
    const w = (CW - 0.3) / 2;
    const box = (x, label, items, color, mark) => {
      slide.addShape(pptx.ShapeType.roundRect, { x, y: 2.62, w, h: 1.95, rectRadius: 0.08, fill: { color: P.navy2 }, line: { color: P.navy3, width: 0.75 } });
      slide.addText(label, { x: x + 0.22, y: 2.76, w: w - 0.4, h: 0.22, fontFace: FONT, fontSize: 9, bold: true, color, charSpacing: 1, margin: 0 });
      const runs = [];
      items.forEach((it, i) => {
        runs.push({ text: mark + '  ', options: { color, bold: true } });
        runs.push({ text: it[0].toUpperCase() + it.slice(1), options: { color: 'E2E8F0', breakLine: i < items.length - 1 } });
      });
      slide.addText(runs, { x: x + 0.22, y: 3.05, w: w - 0.4, h: 1.45, fontFace: FONT, fontSize: 10.5, valign: 'top', margin: 0, lineSpacingMultiple: 1.3 });
    };
    box(MX, 'EXIT CRITERIA TERPENUHI', exitItems, P.green, '+');
    box(MX + w + 0.3, 'REKOMENDASI', recItems, P.blueHero, '→');
    chip(pptx, slide, { x: SLIDE_W / 2 - 1.1, y: 4.78, w: 2.2, h: 0.4, text: stripMd(B(12, 2)) || 'Tanya jawab', color: P.navy, fill: P.white, size: 11 });
  }

  await renderChartPngs(CHART_JOBS.splice(0));
  const file = path.join(OUT, '03-Slide-Demo-Presentasi.pptx');
  await pptx.writeFile({ fileName: file });
  return file;
}

// ----------------------------------------------------------------------------- copy
function copyArtifacts() {
  const copied = [];
  const cov = path.join(ROOT, 'coverage');
  if (fs.existsSync(cov)) {
    fs.cpSync(cov, path.join(OUT, 'coverage'), { recursive: true });
    copied.push('coverage/');
  } else log('PERINGATAN: coverage/ belum ada (jalankan npm test)');
  const rep = path.join(ROOT, 'reports', 'newman-report.html');
  if (fs.existsSync(rep)) {
    fs.mkdirSync(path.join(OUT, 'reports'), { recursive: true });
    fs.copyFileSync(rep, path.join(OUT, 'reports', 'newman-report.html'));
    copied.push('reports/newman-report.html');
  } else log('PERINGATAN: reports/newman-report.html belum ada (jalankan npm run test:api:auto)');
  return copied;
}

// ----------------------------------------------------------------------------- main
async function main() {
  const chrome = findChrome();
  fs.mkdirSync(BUILD, { recursive: true });
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  log('merender diagram Mermaid dan menyusun bab...');
  const chapters = chapterBodies(chrome);
  const bodyHtml = chapters.map((c) => c.html).join('\n');
  const headings = headingsOf(bodyHtml);

  log('membuat PDF...');
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });
  let pdf;
  try {
    pdf = await buildPdf(browser, coverHtml(), headings, bodyHtml);
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(OUT, '01-Test-Report-Lengkap.pdf'), pdf.buffer);
  log(`PDF: ${pdf.numPages} halaman`);
  if (pdf.numPages < 20 || pdf.numPages > 40) log(`PERINGATAN: jumlah halaman ${pdf.numPages} di luar rentang 20-40`);

  log('membuat DOCX...');
  fs.writeFileSync(path.join(OUT, '01-Test-Report-Lengkap.docx'), await buildDocx(coverHtml(), headings, chapters));

  log('membuat XLSX...');
  await buildXlsx();

  log('membuat PPTX...');
  await buildPptx();

  const copied = copyArtifacts();

  const files = fs.readdirSync(OUT).map((f) => {
    const p = path.join(OUT, f);
    const st = fs.statSync(p);
    return `${f}${st.isDirectory() ? '/' : ` (${(st.size / 1024).toFixed(0)} KB)`}`;
  });
  log('selesai ->', path.relative(ROOT, OUT));
  files.forEach((f) => log('  -', f));
  if (copied.length) log('disalin:', copied.join(', '));
}

main().catch((e) => {
  console.error('[package] GAGAL:', e);
  process.exit(1);
});
