'use strict';

const {
  validateRegistration,
  validateProduct,
  calculateOrderTotal,
} = require('../src/services/businessLogic');

/*
 * Test bertanda "BUG-00x fixed" adalah regression test untuk defect yang sudah diperbaiki
 * (lihat docs/03-defect-report-metrics.md).
 */

describe('validateRegistration (V(G)=8)', () => {
  const valid = { name: 'Budi Santoso', email: 'budi@retailflow.test', password: 'Passw0rd1' };

  test('menerima data registrasi valid', () => {
    expect(validateRegistration(valid)).toEqual({ valid: true, errors: [] });
  });

  test('tanpa argumen menghasilkan 3 error (default param)', () => {
    const result = validateRegistration();
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(3);
  });

  test('menolak nama 1 karakter dan nama hanya spasi', () => {
    expect(validateRegistration({ ...valid, name: 'A' }).errors[0]).toMatch(/name/);
    expect(validateRegistration({ ...valid, name: '   ' }).errors[0]).toMatch(/name/);
  });

  test('menolak nama non-string', () => {
    expect(validateRegistration({ ...valid, name: 123 }).valid).toBe(false);
  });

  test('menolak email tanpa "@" dan email non-string', () => {
    expect(validateRegistration({ ...valid, email: 'budi.retailflow.test' }).valid).toBe(false);
    expect(validateRegistration({ ...valid, email: 123 }).valid).toBe(false);
  });

  test('menolak email dengan spasi atau tanpa bagian domain', () => {
    expect(validateRegistration({ ...valid, email: 'bu di@x.com' }).valid).toBe(false);
    expect(validateRegistration({ ...valid, email: 'budi@' }).valid).toBe(false);
  });

  test('BUG-001 fixed: email tanpa domain valid ditolak', () => {
    expect(validateRegistration({ ...valid, email: 'user@localhost' }).valid).toBe(false);
    expect(validateRegistration({ ...valid, email: 'user@x' }).valid).toBe(false);
    expect(validateRegistration({ ...valid, email: 'user@x.' }).valid).toBe(false);
    expect(validateRegistration({ ...valid, email: 'user@x.co' }).valid).toBe(true);
  });

  test('BVA password: 7 karakter ditolak, 8 karakter diterima', () => {
    const short = validateRegistration({ ...valid, password: 'Passwo1' });
    expect(short.valid).toBe(false);
    expect(short.errors[0]).toMatch(/at least 8/);
    expect(validateRegistration({ ...valid, password: 'Passwor1' }).valid).toBe(true);
  });

  test('menolak password tanpa angka', () => {
    const result = validateRegistration({ ...valid, password: 'PasswordOnly' });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/digit/);
  });

  test('menolak password non-string', () => {
    expect(validateRegistration({ ...valid, password: 12345678 }).valid).toBe(false);
  });
});

describe('validateProduct (V(G)=12)', () => {
  test('menerima produk valid pada create', () => {
    expect(validateProduct({ name: 'Sepatu', price: 250000, stock: 10 })).toEqual({
      valid: true,
      errors: [],
    });
  });

  test('tanpa argumen pada create menghasilkan error name dan price', () => {
    const result = validateProduct();
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(2);
  });

  test('menolak nama kosong atau non-string pada create', () => {
    expect(validateProduct({ name: '', price: 100 }).valid).toBe(false);
    expect(validateProduct({ name: '  ', price: 100 }).valid).toBe(false);
    expect(validateProduct({ name: 5, price: 100 }).valid).toBe(false);
  });

  test('BVA price: 0 ditolak, 1 diterima', () => {
    expect(validateProduct({ name: 'A', price: 0 }).valid).toBe(false);
    expect(validateProduct({ name: 'A', price: -1 }).valid).toBe(false);
    expect(validateProduct({ name: 'A', price: 1 }).valid).toBe(true);
  });

  test('menolak price bertipe string', () => {
    expect(validateProduct({ name: 'A', price: '100' }).valid).toBe(false);
  });

  test('stok tidak dikirim = valid; stok 0 = valid', () => {
    expect(validateProduct({ name: 'A', price: 1 }).valid).toBe(true);
    expect(validateProduct({ name: 'A', price: 1, stock: 0 }).valid).toBe(true);
  });

  test('menolak stok desimal atau non-angka', () => {
    const result = validateProduct({ name: 'A', price: 1, stock: 1.5 });
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(validateProduct({ name: 'A', price: 1, stock: 'x' }).valid).toBe(false);
  });

  test('BUG-002 fixed: stok negatif ditolak', () => {
    expect(validateProduct({ name: 'A', price: 1, stock: -1 }).valid).toBe(false);
    expect(validateProduct({ name: 'A', price: 1, stock: -5 }).errors).toHaveLength(1);
  });

  test('update parsial: hanya stok dikirim = valid, tanpa error name', () => {
    expect(validateProduct({ stock: 3 }, true)).toEqual({ valid: true, errors: [] });
  });

  test('update dengan name valid diterima', () => {
    expect(validateProduct({ name: 'Nama Baru' }, true)).toEqual({ valid: true, errors: [] });
  });

  test('update dengan name kosong ditolak', () => {
    expect(validateProduct({ name: '' }, true).valid).toBe(false);
  });

  test('BUG-005 fixed: update dengan harga 0 atau negatif ditolak', () => {
    expect(validateProduct({ price: -100 }, true).valid).toBe(false);
    expect(validateProduct({ price: 0 }, true).valid).toBe(false);
  });

  test('update tanpa field apa pun = valid', () => {
    expect(validateProduct({}, true)).toEqual({ valid: true, errors: [] });
  });

  test('update dengan harga valid diterima', () => {
    expect(validateProduct({ price: 5000 }, true)).toEqual({ valid: true, errors: [] });
  });
});

describe('calculateOrderTotal (V(G)=10)', () => {
  test('hitung total tanpa diskon, ongkir 15.000 untuk subtotal < 500.000', () => {
    expect(calculateOrderTotal([{ price: 100000, quantity: 2 }])).toEqual({
      subtotal: 200000,
      discountAmount: 0,
      shipping: 15000,
      total: 215000,
    });
  });

  test('menjumlahkan banyak item', () => {
    const result = calculateOrderTotal([
      { price: 50000, quantity: 2 },
      { price: 25000, quantity: 4 },
    ]);
    expect(result.subtotal).toBe(200000);
  });

  test('diskon 10% mengurangi total', () => {
    const result = calculateOrderTotal([{ price: 100000, quantity: 2 }], 10);
    expect(result.discountAmount).toBe(20000);
    expect(result.total).toBe(195000);
  });

  test('BVA ongkir: subtotal 499.999 kena ongkir, 500.000 gratis', () => {
    expect(calculateOrderTotal([{ price: 499999, quantity: 1 }]).total).toBe(514999);
    const free = calculateOrderTotal([{ price: 500000, quantity: 1 }]);
    expect(free.shipping).toBe(0);
    expect(free.total).toBe(500000);
  });

  test('diskon 100% menyisakan ongkir saja', () => {
    expect(calculateOrderTotal([{ price: 100000, quantity: 2 }], 100).total).toBe(15000);
  });

  test('melempar error jika items bukan array atau kosong', () => {
    expect(() => calculateOrderTotal('x')).toThrow('items must be a non-empty array');
    expect(() => calculateOrderTotal([])).toThrow('items must be a non-empty array');
  });

  test('melempar error untuk quantity 0, negatif, atau desimal', () => {
    expect(() => calculateOrderTotal([{ price: 1, quantity: 0 }])).toThrow(/quantity/);
    expect(() => calculateOrderTotal([{ price: 1, quantity: -1 }])).toThrow(/quantity/);
    expect(() => calculateOrderTotal([{ price: 1, quantity: 1.5 }])).toThrow(/quantity/);
  });

  test('BUG-004 fixed: diskon negatif ditolak', () => {
    expect(() => calculateOrderTotal([{ price: 100000, quantity: 2 }], -1)).toThrow(/discountPercent/);
  });

  test('BUG-004 fixed: diskon > 100 ditolak', () => {
    expect(() => calculateOrderTotal([{ price: 100000, quantity: 2 }], 101)).toThrow(/discountPercent/);
    expect(() => calculateOrderTotal([{ price: 100000, quantity: 2 }], 150)).toThrow(/discountPercent/);
  });

  test('diskon non-angka (NaN, string, null) ditolak', () => {
    expect(() => calculateOrderTotal([{ price: 1, quantity: 1 }], NaN)).toThrow(/discountPercent/);
    expect(() => calculateOrderTotal([{ price: 1, quantity: 1 }], '10')).toThrow(/discountPercent/);
    expect(() => calculateOrderTotal([{ price: 1, quantity: 1 }], null)).toThrow(/discountPercent/);
  });

  test('BVA diskon: 0 dan 100 diterima', () => {
    expect(calculateOrderTotal([{ price: 100000, quantity: 2 }], 0).total).toBe(215000);
    expect(calculateOrderTotal([{ price: 100000, quantity: 2 }], 100).total).toBe(15000);
  });
});
