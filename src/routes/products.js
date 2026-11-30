'use strict';

const express = require('express');
const { state, nextId } = require('../store');
const { authenticate } = require('../middleware/auth');
const { validateProduct } = require('../services/businessLogic');

const router = express.Router();

// Endpoint 3: GET /products (publik)
router.get('/', (req, res) => {
  res.status(200).json({ data: state.products, total: state.products.length });
});

// Endpoint 4: POST /products
router.post('/', authenticate, (req, res) => {
  const { valid, errors } = validateProduct(req.body, false);
  if (!valid) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  const { name, price, stock } = req.body;
  const product = {
    id: nextId('product'),
    name: name.trim(),
    price,
    stock: stock === undefined ? 0 : stock,
  };
  state.products.push(product);

  return res.status(201).json({ data: product });
});

// Endpoint 5: PUT /products/:id
router.put('/:id', authenticate, (req, res) => {
  const product = state.products.find((p) => p.id === Number(req.params.id));
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const { valid, errors } = validateProduct(req.body, true);
  if (!valid) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  const { name, price, stock } = req.body;
  if (name !== undefined) product.name = name.trim();
  if (price !== undefined) product.price = price;
  if (stock !== undefined) product.stock = stock;

  return res.status(200).json({ data: product });
});

// Endpoint 6: DELETE /products/:id
// BUG-007 (fixed): endpoint kini wajib autentikasi.
router.delete('/:id', authenticate, (req, res) => {
  const index = state.products.findIndex((p) => p.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  state.products.splice(index, 1);
  return res.status(200).json({ message: 'Product deleted' });
});

module.exports = router;
