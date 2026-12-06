import { reactive } from 'vue';

export const FREE_SHIPPING_THRESHOLD = 500000;
export const SHIPPING_FEE = 15000;

export function rp(n) {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? '-' : '') + 'Rp' + Math.abs(v).toLocaleString('id-ID');
}

function load(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : JSON.parse(v);
  } catch (e) {
    return fallback;
  }
}

function save(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* penyimpanan penuh atau diblokir: abaikan */
  }
}

export const state = reactive({
  token: load('rf_token', null),
  user: load('rf_user', null),
  products: [],
  productsLoaded: false,
  orders: load('rf_orders', []),
  uat: load('rf_uat', {}),
  logs: [],
  toasts: [],
});

export const loggedIn = () => !!(state.token && state.user);

// ---------- toast ----------
let toastSeq = 0;
export function toast(message, kind = 'info') {
  const id = ++toastSeq;
  state.toasts.push({ id, message, kind });
  setTimeout(() => {
    state.toasts = state.toasts.filter((t) => t.id !== id);
  }, 4500);
}

// ---------- sesi ----------
export function setSession(token, user) {
  state.token = token;
  state.user = user;
  save('rf_token', token);
  save('rf_user', user);
}

export function logout(message = 'Anda sudah logout.') {
  setSession(null, null);
  toast(message, 'info');
}

// ---------- log ----------
function maskTokens(data) {
  return JSON.parse(
    JSON.stringify(data, (k, v) => (k === 'token' && typeof v === 'string' ? v.slice(0, 12) + '...' : v))
  );
}

function addLog(method, path, status, ms, data) {
  state.logs.unshift({
    id: Date.now() + Math.random(),
    time: new Date().toLocaleTimeString('id-ID'),
    method,
    path,
    status,
    ms,
    body: JSON.stringify(maskTokens(data), null, 2),
  });
  if (state.logs.length > 50) state.logs.length = 50;
}

export function clearLogs() {
  state.logs = [];
}

// ---------- klien API ----------
// Token yang ditolak server (401) membersihkan sesi, sehingga UI terkunci lagi.
export async function api(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers.Authorization = 'Bearer ' + state.token;
  const t0 = performance.now();
  try {
    const res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    addLog(method, path, res.status, Math.round(performance.now() - t0), data);
    let expired = false;
    if (res.status === 401 && state.token && path !== '/auth/login') {
      expired = true;
      setSession(null, null);
      toast('Sesi berakhir atau token tidak valid. Silakan login lagi.', 'err');
    }
    return { status: res.status, ok: res.ok, data, expired };
  } catch (e) {
    addLog(method, path, 0, 0, { error: 'Tidak dapat terhubung ke server' });
    toast('Tidak dapat terhubung ke server. Pastikan "npm start" berjalan.', 'err');
    return { status: 0, ok: false, data: {}, expired: false };
  }
}

export function errorText(r) {
  const d = r.data || {};
  let msg = d.error || 'Terjadi kesalahan';
  if (Array.isArray(d.details) && d.details.length) msg += ': ' + d.details.join('; ');
  return '[' + r.status + '] ' + msg;
}

export function fail(r) {
  if (!r.expired && r.status !== 0) toast(errorText(r), 'err');
}

export function needLogin() {
  if (loggedIn()) return false;
  toast('Login atau daftar dulu untuk memakai fitur ini.', 'err');
  return true;
}

// ---------- produk ----------
export async function loadProducts() {
  const r = await api('GET', '/products');
  if (r.ok) {
    state.products = r.data.data || [];
    state.productsLoaded = true;
  } else {
    fail(r);
  }
  return r;
}

// ---------- order ----------
export function saveOrders() {
  save('rf_orders', state.orders);
}

// ---------- UAT ----------
export const UAT = [
  ['U-01', 'Daftar akun baru dengan data valid', '/masuk'],
  ['U-02', 'Daftar dengan data tidak valid (mis. password 5 karakter) ditolak', '/masuk'],
  ['U-03', 'Login dan memperoleh token', '/masuk'],
  ['U-04', 'Tambah produk baru (setelah login)', '/produk'],
  ['U-05', 'Lihat katalog tanpa login (logout dulu): daftar tampil, tombol dan isian terkunci', '/produk'],
  ['U-06', 'Buat order satu produk, cek total dan stok berkurang', '/order'],
  ['U-07', 'Order dengan diskon; ongkir 15.000 untuk < 500.000, gratis untuk >= 500.000', '/order'],
  ['U-08', 'Batalkan order sendiri, stok kembali', '/order'],
  ['U-09', 'Ubah harga dan stok produk', '/produk'],
  ['U-10', 'Hapus produk saat login; saat logout tombol Hapus nonaktif (terkunci)', '/produk'],
];

export function setUat(id, done) {
  state.uat = { ...state.uat, [id]: done };
  save('rf_uat', state.uat);
}

export const uatCount = () => UAT.filter((u) => state.uat[u[0]]).length;
