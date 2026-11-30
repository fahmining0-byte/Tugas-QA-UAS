'use strict';

const express = require('express');
const { state, nextId } = require('../store');
const { authenticate } = require('../middleware/auth');
const { calculateOrderTotal } = require('../services/businessLogic');

const router = express.Router();

// Endpoint 7: POST /orders
router.post('/', authenticate, (req, res) => {
  const { items, discountPercent } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'items must be a non-empty array' });
  }

  const lines = [];
  for (const item of items) {
    const productId = Number(item && item.productId);
    const product = state.products.find((p) => p.id === productId);
    if (!product) {
      return res.status(404).json({ error: `Product ${item && item.productId} not found` });
    }
    lines.push({ product, quantity: item.quantity, price: product.price });
  }

  let totals;
  try {
    totals = calculateOrderTotal(lines, discountPercent);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  // BUG-003 (fixed): stok harus mencukupi quantity.
  for (const line of lines) {
    if (line.product.stock < line.quantity) {
      return res.status(409).json({ error: `Insufficient stock for ${line.product.name}` });
    }
  }

  lines.forEach((line) => {
    line.product.stock -= line.quantity;
  });

  const order = {
    id: nextId('order'),
    userId: req.user.id,
    items: lines.map((l) => ({
      productId: l.product.id,
      name: l.product.name,
      quantity: l.quantity,
      unitPrice: l.price,
    })),
    ...totals,
    status: 'CREATED',
    createdAt: new Date().toISOString(),
  };
  state.orders.push(order);

  return res.status(201).json({ data: order });
});

// Endpoint 8: PATCH /orders/:id/cancel
router.patch('/:id/cancel', authenticate, (req, res) => {
  const order = state.orders.find((o) => o.id === Number(req.params.id));
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  if (order.userId !== req.user.id) {
    return res.status(403).json({ error: 'You are not allowed to cancel this order' });
  }
  if (order.status === 'CANCELLED') {
    return res.status(409).json({ error: 'Order already cancelled' });
  }

  // BUG-006 (fixed): stok produk dikembalikan saat order dibatalkan.
  order.items.forEach((line) => {
    const product = state.products.find((p) => p.id === line.productId);
    if (product) product.stock += line.quantity;
  });
  order.status = 'CANCELLED';

  return res.status(200).json({ data: order });
});

module.exports = router;
