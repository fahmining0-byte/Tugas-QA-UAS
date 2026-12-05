'use strict';

/**
 * Tiga fungsi logika bisnis utama RetailFlow (objek white-box testing).
 * Perbaikan bug ditandai dengan komentar "BUG-00x (fixed)" (lihat docs/03-defect-report-metrics.md).
 */

// BUG-001 (fixed): domain wajib memuat titik dan TLD minimal 2 karakter.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const FREE_SHIPPING_THRESHOLD = 500000;
const SHIPPING_FEE = 15000;

/**
 * Fungsi 1 - validasi data registrasi. V(G) = 8
 * @returns {{valid: boolean, errors: string[]}}
 */
function validateRegistration({ name, email, password } = {}) {
  const errors = [];

  if (typeof name !== 'string' || name.trim().length < 2) {
    errors.push('name must be at least 2 characters');
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
    errors.push('email format is invalid');
  }

  if (typeof password !== 'string' || password.length < 8) {
    errors.push('password must be at least 8 characters');
  } else if (!/\d/.test(password)) {
    errors.push('password must contain at least one digit');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Fungsi 2 - validasi produk (create dan update). V(G) = 12
 * @param {object} product
 * @param {boolean} isUpdate - true = partial update (field boleh tidak dikirim)
 */
function validateProduct(product = {}, isUpdate = false) {
  const errors = [];
  const { name, price, stock } = product;

  if (!isUpdate || name !== undefined) {
    if (typeof name !== 'string' || name.trim() === '') {
      errors.push('name is required');
    }
  }

  // BUG-005 (fixed): harga divalidasi saat create dan juga saat update bila dikirim.
  if (!isUpdate || price !== undefined) {
    if (typeof price !== 'number' || price <= 0) {
      errors.push('price must be a number greater than 0');
    }
  }

  // Validasi tipe dan nilai input stok produk
  if (stock !== undefined) {
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push('stock must be a non-negative integer');
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Fungsi 3 - hitung total order. V(G) = 10
 * Aturan: subtotal - diskon% + ongkir (gratis jika subtotal >= 500.000, selain itu 15.000).
 * @param {{price:number, quantity:number}[]} items
 * @param {number} discountPercent
 * @throws {Error} jika items/quantity tidak valid
 */
function calculateOrderTotal(items, discountPercent = 0) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('items must be a non-empty array');
  }

  // BUG-004 (fixed): diskon wajib angka berhingga pada rentang 0-100.
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    throw new Error('discountPercent must be a number between 0 and 100');
  }

  let subtotal = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error('quantity must be a positive integer');
    }
    subtotal += item.price * item.quantity;
  }

  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = Math.round(subtotal - discountAmount + shipping);

  return { subtotal, discountAmount, shipping, total };
}

module.exports = {
  validateRegistration,
  validateProduct,
  calculateOrderTotal,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
};
