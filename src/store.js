'use strict';

// In-memory datastore. Data hilang saat server restart (sengaja, agar test mudah diulang).
const state = {
  users: [],
  products: [],
  orders: [],
  seq: { user: 1, product: 1, order: 1 },
};

function nextId(kind) {
  const id = state.seq[kind];
  state.seq[kind] += 1;
  return id;
}

function reset() {
  state.users = [];
  state.products = [];
  state.orders = [];
  state.seq = { user: 1, product: 1, order: 1 };

  [
    { name: 'Kaos Polos', price: 50000, stock: 100 },
    { name: 'Topi Baseball', price: 35000, stock: 50 },
    { name: 'Tas Ransel', price: 250000, stock: 20 },
  ].forEach((p) => state.products.push({ id: nextId('product'), ...p }));
}

reset();

module.exports = { state, nextId, reset };
