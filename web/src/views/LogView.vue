<script setup>
import { clearLogs, state } from '../store';
</script>

<template>
  <section class="page">
    <div class="page-head">
      <div>
        <h1>Log API</h1>
        <p class="hint">Kode status dan isi respons tiap aksi, untuk bukti UAT. Token dipotong otomatis. Menyimpan 50 catatan terakhir.</p>
      </div>
      <button class="btn" :disabled="!state.logs.length" @click="clearLogs">Bersihkan</button>
    </div>

    <p v-if="!state.logs.length" class="hint">Belum ada permintaan.</p>
    <ul class="logs">
      <li v-for="l in state.logs" :key="l.id" class="panel flush">
        <details :class="{ err: l.status < 200 || l.status >= 300 }">
          <summary>
            <span><b>{{ l.method }}</b> {{ l.path }}</span>
            <span class="mono" :class="{ warn: l.status < 200 || l.status >= 300 }">{{ l.status }} · {{ l.ms }} ms · {{ l.time }}</span>
          </summary>
          <pre>{{ l.body }}</pre>
        </details>
      </li>
    </ul>
  </section>
</template>
