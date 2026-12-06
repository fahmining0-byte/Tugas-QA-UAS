<script setup>
import { UAT, setUat, state, uatCount } from '../store';
</script>

<template>
  <section class="page">
    <div class="page-head">
      <div>
        <h1>Panduan UAT</h1>
        <p class="hint">Centang tiap skenario setelah dicoba. Progres tersimpan di browser ini.</p>
      </div>
      <p class="progress"><b>{{ uatCount() }}</b>/10 selesai</p>
    </div>

    <div class="panel flush">
      <ul class="uat">
        <li v-for="[id, text, to] in UAT" :key="id">
          <label>
            <input type="checkbox" :checked="!!state.uat[id]" @change="setUat(id, $event.target.checked)" />
            <span><b>{{ id }}</b> {{ text }}</span>
          </label>
          <RouterLink :to="to" class="link small">Buka halaman</RouterLink>
        </li>
      </ul>
    </div>
  </section>
</template>
