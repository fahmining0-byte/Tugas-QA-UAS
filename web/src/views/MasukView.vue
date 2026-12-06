<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api, fail, loggedIn, logout, setSession, state, toast } from '../store';

const router = useRouter();
const tab = ref('login');
const login = reactive({ email: '', password: '' });
const reg = reactive({ name: '', email: '', password: '' });
const busy = ref(false);

async function doLogin() {
  busy.value = true;
  const r = await api('POST', '/auth/login', { email: login.email, password: login.password });
  busy.value = false;
  if (r.ok) {
    setSession(r.data.token, r.data.user);
    login.email = login.password = '';
    toast('Login berhasil. Token tersimpan di browser.', 'ok');
    router.push('/produk');
  } else fail(r);
}

async function doRegister() {
  busy.value = true;
  const r = await api('POST', '/auth/register', { name: reg.name, email: reg.email, password: reg.password });
  busy.value = false;
  if (r.ok) {
    toast('Akun berhasil dibuat. Silakan login.', 'ok');
    login.email = reg.email;
    login.password = '';
    reg.name = reg.email = reg.password = '';
    tab.value = 'login';
  } else fail(r);
}
</script>

<template>
  <section class="page narrow">
    <h1>Akun</h1>

    <div v-if="loggedIn()" class="panel">
      <p>Anda login sebagai <b>{{ state.user.email }}</b> (id {{ state.user.id }}). Produk dan order sudah terbuka.</p>
      <div class="row">
        <RouterLink to="/produk" class="btn btn-primary">Ke halaman produk</RouterLink>
        <button class="btn" @click="logout()">Logout</button>
      </div>
    </div>

    <div v-else class="panel">
      <div class="tabs" role="tablist">
        <button role="tab" :aria-selected="tab === 'login'" :class="{ on: tab === 'login' }" @click="tab = 'login'">Login</button>
        <button role="tab" :aria-selected="tab === 'register'" :class="{ on: tab === 'register' }" @click="tab = 'register'">Register</button>
      </div>

      <form v-if="tab === 'login'" class="form" novalidate @submit.prevent="doLogin">
        <p class="hint">Skenario U-03.</p>
        <label>Email <input v-model="login.email" name="email" type="text" autocomplete="username" /></label>
        <label>Password <input v-model="login.password" name="password" type="password" autocomplete="current-password" /></label>
        <button class="btn btn-primary" :disabled="busy">Login</button>
      </form>

      <form v-else class="form" novalidate @submit.prevent="doRegister">
        <p class="hint">Skenario U-01 dan U-02. Setelah mendaftar, login untuk membuka produk dan order.</p>
        <label>Nama <input v-model="reg.name" name="name" type="text" autocomplete="name" /></label>
        <label>Email <input v-model="reg.email" name="email" type="text" autocomplete="email" /></label>
        <label>Password <span class="hint">(min. 8 karakter, memuat angka)</span>
          <input v-model="reg.password" name="password" type="password" autocomplete="new-password" />
        </label>
        <button class="btn btn-primary" :disabled="busy">Daftar</button>
      </form>
    </div>
  </section>
</template>
