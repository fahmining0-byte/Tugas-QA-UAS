'use strict';

const express = require('express');
const jwt = require('jsonwebtoken');
const { state, nextId } = require('../store');
const { JWT_SECRET } = require('../middleware/auth');
const { hashPassword, verifyPassword } = require('../utils/password');
const { validateRegistration } = require('../services/businessLogic');

const router = express.Router();

// Endpoint 1: POST /auth/register
router.post('/register', (req, res) => {
  const { valid, errors } = validateRegistration(req.body);
  if (!valid) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  const { name, email, password } = req.body;
  const exists = state.users.some((u) => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const user = { id: nextId('user'), name: name.trim(), email, passwordHash: hashPassword(password) };
  state.users.push(user);

  return res.status(201).json({ data: { id: user.id, name: user.name, email: user.email } });
});

// Endpoint 2: POST /auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const user = state.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1h' });
  return res.status(200).json({
    token,
    expiresIn: 3600,
    user: { id: user.id, name: user.name, email: user.email },
  });
});

module.exports = router;
