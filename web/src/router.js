import { createRouter, createWebHashHistory } from 'vue-router';
import ProdukView from './views/ProdukView.vue';
import OrderView from './views/OrderView.vue';
import MasukView from './views/MasukView.vue';
import UatView from './views/UatView.vue';
import LogView from './views/LogView.vue';

// Hash history dipakai agar Express tidak perlu fallback route (src/app.js membalas 404 JSON untuk path tak dikenal).
export default createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/produk' },
    { path: '/produk', component: ProdukView, meta: { title: 'Produk' } },
    { path: '/order', component: OrderView, meta: { title: 'Order' } },
    { path: '/masuk', component: MasukView, meta: { title: 'Akun' } },
    { path: '/uat', component: UatView, meta: { title: 'Panduan UAT' } },
    { path: '/log', component: LogView, meta: { title: 'Log API' } },
    { path: '/:rest(.*)', redirect: '/produk' },
  ],
  scrollBehavior: () => ({ top: 0 }),
});
