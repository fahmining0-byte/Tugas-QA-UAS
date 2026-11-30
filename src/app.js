'use strict';

const path = require('path');
const express = require('express');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');

const app = express();
app.use(express.json());

// Antarmuka web statis untuk UAT (public/index.html), tersedia di http://localhost:3000
app.use(express.static(path.join(__dirname, '../public')));

// Endpoint infrastruktur (bukan bagian dari 8 endpoint bisnis); dipakai CI untuk readiness check.
app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

app.use('/auth', authRoutes);
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  return res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
