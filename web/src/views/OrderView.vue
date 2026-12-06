<script setup>
import { computed, reactive, ref } from 'vue';
import {
  FREE_SHIPPING_THRESHOLD, SHIPPING_FEE, api, fail, loadProducts, loggedIn, needLogin, rp, saveOrders, state, toast,
} from '../store';

const lines = ref([{ productId: '', qty: 1 }]);
const discount = ref('');

const preview = computed(() => {
  let subtotal = 0;
  for (const l of lines.value) {
    const p = state.products.find((x) => String(x.id) === String(l.productId));
    const q = Number(l.qty);
    if (p && isFinite(q)) subtotal += p.price * q;
  }
  const d = discount.value === '' ? 0 : Number(discount.value);
  const invalid = !isFinite(d) || d < 0 || d > 100;
  const disc = invalid ? 0 : Math.round((subtotal * d) / 100);
  const shipping = subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  let note;
  if (invalid) note = 'Diskon harus angka 0 sampai 100. Server akan menolak nilai ini.';
  else if (subtotal <= 0) note = 'Pilih produk dan jumlah untuk melihat perhitungan.';
  else if (subtotal >= FREE_SHIPPING_THRESHOLD) note = 'Gratis ongkir (subtotal Rp500.000 atau lebih).';
  else note = 'Ongkir Rp15.000. Tambah belanja ' + rp(FREE_SHIPPING_THRESHOLD - subtotal) + ' lagi untuk gratis ongkir.';
  return { subtotal, disc, shipping, total: subtotal - disc + shipping, invalid, note };
});

function tambahBaris() {
  if (needLogin()) return;
  lines.value.push({ productId: '', qty: 1 });
}

function hapusBaris(i) {
  lines.value.splice(i, 1);
  if (!lines.value.length) lines.value.push({ productId: '', qty: 1 });
}

async function buat() {
  if (needLogin()) return;
  const items = lines.value
    .filter((l) => l.productId !== '')
    .map((l) => ({ productId: Number(l.productId), quantity: l.qty === '' ? 0 : Number(l.qty) }));
  const body = { items };
  if (discount.value !== '') body.discountPercent = Number(discount.value);
  const r = await api('POST', '/orders', body);
  if (r.ok) {
    state.orders.push(r.data.data);
    saveOrders();
    toast('Order #' + r.data.data.id + ' dibuat. Total ' + rp(r.data.data.total) + '.', 'ok');
    lines.value = [{ productId: '', qty: 1 }];
    discount.value = '';
    loadProducts();
  } else fail(r);
}

async function batalkan(o) {
  if (needLogin()) return;
  const r = await api('PATCH', '/orders/' + encodeURIComponent(o.id) + '/cancel');
  if (r.ok) {
    state.orders = state.orders.map((x) => (x.id === o.id ? r.data.data : x));
    saveOrders();
    toast('Order #' + o.id + ' dibatalkan.', 'ok');
    loadProducts();
  } else fail(r);
}

const riwayat = computed(() => state.orders.slice().reverse());
</script>

<template>
  <section class="page">
    <h1>Order</h1>
    <p class="hint">Perhitungan di kanan hanya pratinjau. Angka resmi dihitung server saat order dibuat (U-06, U-07).</p>

    <p v-if="!loggedIn()" class="notice">
      Terkunci: <RouterLink to="/masuk">login atau daftar</RouterLink> dulu untuk membuat dan membatalkan order.
    </p>

    <fieldset :disabled="!loggedIn()" class="bare">
      <div class="two">
        <form class="panel form" novalidate @submit.prevent="buat">
          <h2>Buat order</h2>
          <div v-for="(l, i) in lines" :key="i" class="line">
            <select v-model="l.productId" aria-label="Produk">
              <option value="">Pilih produk...</option>
              <option v-for="p in state.products" :key="p.id" :value="String(p.id)">{{ p.name }} - {{ rp(p.price) }} (stok {{ p.stock }})</option>
            </select>
            <label class="inline">Jumlah <input v-model="l.qty" type="number" step="any" /></label>
            <button type="button" class="btn btn-sm" @click="hapusBaris(i)">Hapus baris</button>
          </div>
          <button type="button" class="link" @click="tambahBaris">+ Tambah baris produk</button>
          <label>Diskon (%) <input v-model="discount" type="number" step="any" placeholder="0" /></label>
          <button class="btn btn-primary">Buat order</button>
        </form>

        <div class="panel preview" aria-live="polite">
          <h2>Pratinjau perhitungan</h2>
          <dl class="sum">
            <div><dt>Subtotal</dt><dd>{{ rp(preview.subtotal) }}</dd></div>
            <div><dt>Diskon</dt><dd>-{{ rp(preview.disc).replace('-', '') }}</dd></div>
            <div><dt>Ongkir</dt><dd>{{ preview.shipping === 0 && preview.subtotal > 0 ? 'Gratis' : rp(preview.shipping) }}</dd></div>
            <div class="total"><dt>Total</dt><dd>{{ rp(preview.total) }}</dd></div>
          </dl>
          <p class="hint" :class="{ warn: preview.invalid }">{{ preview.note }}</p>
        </div>
      </div>

      <h2>Order yang dibuat di browser ini</h2>
      <p v-if="!riwayat.length" class="hint">Belum ada order. Order yang dibuat di sini tampil di daftar ini.</p>
      <ul class="orders">
        <li v-for="o in riwayat" :key="o.id" class="panel">
          <div class="row between">
            <div>
              <b>Order #{{ o.id }}</b>
              <span class="tag" :class="{ off: o.status === 'CANCELLED' }">{{ o.status }}</span>
              <span class="muted small">pemilik id {{ o.userId }}</span>
            </div>
            <button class="btn btn-sm btn-danger" @click="batalkan(o)">Cancel Order</button>
          </div>
          <p class="small">{{ (o.items || []).map((i) => i.name + ' x' + i.quantity).join(', ') }}</p>
          <dl class="sum cols">
            <div><dt>Subtotal</dt><dd>{{ rp(o.subtotal) }}</dd></div>
            <div><dt>Diskon</dt><dd>-{{ rp(o.discountAmount).replace('-', '') }}</dd></div>
            <div><dt>Ongkir</dt><dd>{{ o.shipping === 0 ? 'Gratis' : rp(o.shipping) }}</dd></div>
            <div><dt>Total</dt><dd><b>{{ rp(o.total) }}</b></dd></div>
          </dl>
        </li>
      </ul>
    </fieldset>
  </section>
</template>
