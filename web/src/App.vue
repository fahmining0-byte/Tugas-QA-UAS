<script setup>
import { onMounted } from 'vue';
import { RouterLink, RouterView, useRouter } from 'vue-router';
import { state, loggedIn, logout, loadProducts, uatCount } from './store';

const router = useRouter();
onMounted(loadProducts);

function keluar() {
  logout();
  router.push('/masuk');
}
</script>

<template>
  <header class="topbar">
    <div class="wrap topbar-in">
      <RouterLink to="/produk" class="brand">RetailFlow <small>antarmuka UAT</small></RouterLink>
      <nav class="nav" aria-label="Menu utama">
        <RouterLink to="/produk">Produk</RouterLink>
        <RouterLink to="/order">Order</RouterLink>
        <RouterLink to="/uat">Panduan UAT <span class="count">{{ uatCount() }}/10</span></RouterLink>
        <RouterLink to="/log">Log API</RouterLink>
      </nav>
      <div class="who">
        <template v-if="loggedIn()">
          <span class="who-mail">{{ state.user.email }}</span>
          <button class="btn btn-sm" @click="keluar">Logout</button>
        </template>
        <RouterLink v-else to="/masuk" class="btn btn-sm">Login / Daftar</RouterLink>
      </div>
    </div>
  </header>

  <main class="wrap main">
    <RouterView />
  </main>

  <footer class="wrap foot">RetailFlow API · UAS Pengujian dan Validasi Perangkat Lunak</footer>

  <div class="toasts" aria-live="polite">
    <div v-for="t in state.toasts" :key="t.id" class="toast" :class="'toast-' + t.kind">{{ t.message }}</div>
  </div>
</template>
