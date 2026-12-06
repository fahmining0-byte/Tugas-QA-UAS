<script setup>
import { reactive, ref } from 'vue';
import { api, fail, loadProducts, loggedIn, needLogin, rp, state, toast } from '../store';

const num = (v) => (v === '' || v == null ? undefined : Number(v));

const form = reactive({ name: '', price: '', stock: '' });
const editing = ref(null);
const edit = reactive({ price: '', stock: '' });
const deleting = ref(null);
const editDlg = ref(null);
const delDlg = ref(null);

async function tambah() {
  if (needLogin()) return;
  const r = await api('POST', '/products', { name: form.name, price: num(form.price), stock: num(form.stock) });
  if (r.ok) {
    toast('Produk ditambahkan.', 'ok');
    form.name = form.price = form.stock = '';
    loadProducts();
  } else fail(r);
}

function bukaUbah(p) {
  if (needLogin()) return;
  editing.value = p;
  edit.price = p.price;
  edit.stock = p.stock;
  editDlg.value.showModal();
}

async function simpanUbah() {
  if (needLogin()) return;
  const r = await api('PUT', '/products/' + encodeURIComponent(editing.value.id), { price: num(edit.price), stock: num(edit.stock) });
  if (r.ok) {
    editDlg.value.close();
    toast('Produk diperbarui.', 'ok');
    loadProducts();
  } else fail(r);
}

function bukaHapus(p) {
  if (needLogin()) return;
  deleting.value = p;
  delDlg.value.showModal();
}

async function hapus() {
  const r = await api('DELETE', '/products/' + encodeURIComponent(deleting.value.id));
  delDlg.value.close();
  if (r.ok) {
    toast('Produk dihapus.', 'ok');
    loadProducts();
  } else fail(r);
}

function muatUlang() {
  if (needLogin()) return;
  loadProducts();
}
</script>

<template>
  <section class="page">
    <div class="page-head">
      <div>
        <h1>Produk</h1>
        <p class="hint">Daftar bisa dilihat tanpa login (U-05). Tambah, ubah, dan hapus terkunci sampai login (U-04, U-09, U-10).</p>
      </div>
      <button class="btn" @click="muatUlang">Muat ulang</button>
    </div>

    <p v-if="!loggedIn()" class="notice">
      Terkunci: <RouterLink to="/masuk">login atau daftar</RouterLink> dulu untuk menambah, mengubah, atau menghapus produk.
    </p>

    <div class="panel flush">
      <div class="table-wrap">
        <table class="products">
          <thead>
            <tr><th>ID</th><th>Nama</th><th class="num">Harga</th><th class="num">Stok</th><th class="num">Aksi</th></tr>
          </thead>
          <tbody>
            <tr v-for="p in state.products" :key="p.id">
              <td class="muted">{{ p.id }}</td>
              <td>{{ p.name }}</td>
              <td class="num">{{ rp(p.price) }}</td>
              <td class="num" :class="{ warn: p.stock <= 0 }">{{ p.stock }}</td>
              <td class="num nowrap">
                <button class="btn btn-sm" :disabled="!loggedIn()" @click="bukaUbah(p)">Ubah</button>
                <button class="btn btn-sm btn-danger" :disabled="!loggedIn()" @click="bukaHapus(p)">Hapus</button>
              </td>
            </tr>
            <tr v-if="!state.products.length">
              <td colspan="5" class="empty">{{ state.productsLoaded ? 'Belum ada produk.' : 'Memuat produk...' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <h2>Tambah produk</h2>
    <form class="panel grid-form" novalidate @submit.prevent="tambah">
      <fieldset :disabled="!loggedIn()">
        <label class="wide">Nama produk <input v-model="form.name" name="name" type="text" /></label>
        <label>Harga (Rp) <input v-model="form.price" name="price" type="number" step="any" /></label>
        <label>Stok <input v-model="form.stock" name="stock" type="number" step="any" /></label>
        <button class="btn btn-primary">Tambah produk</button>
      </fieldset>
    </form>

    <dialog ref="editDlg">
      <form class="form" novalidate @submit.prevent="simpanUbah">
        <h3>Ubah produk <span class="muted" v-if="editing">#{{ editing.id }} - {{ editing.name }}</span></h3>
        <label>Harga (Rp) <input v-model="edit.price" name="price" type="number" step="any" /></label>
        <label>Stok <input v-model="edit.stock" name="stock" type="number" step="any" /></label>
        <div class="row end">
          <button type="button" class="btn" @click="editDlg.close()">Batal</button>
          <button class="btn btn-primary">Simpan</button>
        </div>
      </form>
    </dialog>

    <dialog ref="delDlg">
      <div class="form">
        <h3>Hapus produk?</h3>
        <p v-if="deleting">#{{ deleting.id }} - {{ deleting.name }} akan dihapus dari katalog.</p>
        <div class="row end">
          <button class="btn" @click="delDlg.close()">Batal</button>
          <button class="btn btn-danger" @click="hapus">Hapus</button>
        </div>
      </div>
    </dialog>
  </section>
</template>
