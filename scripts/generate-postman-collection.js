'use strict';

/**
 * Generator koleksi Postman. Jalankan: npm run build:collection
 * Output: postman/collection.json dan postman/environment.json
 *
 * Konvensi:
 *  - Request "BUG-00x" memakai assertion expected-correct. Gagal = bug muncul kembali (lihat docs/03).
 *  - Request "DD-" adalah data-driven (dibaca dari postman/testdata.csv, 1 baris = 1 iterasi).
 *  - Flow fungsional hanya berjalan di iterasi pertama; iterasi berikutnya hanya DD-.
 */

const fs = require('fs');
const path = require('path');

const T_STATUS = (code) =>
  `pm.test('Status code is ${code}', function () { pm.response.to.have.status(${code}); });`;
const T_TIME =
  "pm.test('Response time < 500ms', function () { pm.expect(pm.response.responseTime).to.be.below(500); });";
const T_SCHEMA = (title, schema) =>
  `pm.test('${title}', function () { pm.response.to.have.jsonSchema(${JSON.stringify(schema)}); });`;
const T_ERROR = (code) =>
  [
    T_STATUS(code),
    T_TIME,
    T_SCHEMA('Error response matches JSON schema', {
      type: 'object',
      required: ['error'],
      properties: { error: { type: 'string' } },
    }),
  ];

const productSchema = {
  type: 'object',
  required: ['id', 'name', 'price', 'stock'],
  properties: {
    id: { type: 'integer' },
    name: { type: 'string' },
    price: { type: 'number' },
    stock: { type: 'integer' },
  },
};
const orderSchema = {
  type: 'object',
  required: ['data'],
  properties: {
    data: {
      type: 'object',
      required: ['id', 'userId', 'items', 'subtotal', 'discountAmount', 'shipping', 'total', 'status'],
      properties: {
        id: { type: 'integer' },
        userId: { type: 'integer' },
        items: { type: 'array', minItems: 1 },
        subtotal: { type: 'number' },
        discountAmount: { type: 'number' },
        shipping: { type: 'number' },
        total: { type: 'number' },
        status: { type: 'string', enum: ['CREATED', 'CANCELLED'] },
      },
    },
  },
};
const userDataSchema = {
  type: 'object',
  required: ['data'],
  properties: {
    data: {
      type: 'object',
      required: ['id', 'name', 'email'],
      properties: { id: { type: 'integer' }, name: { type: 'string' }, email: { type: 'string' } },
      additionalProperties: false,
    },
  },
};

const STAMP = "const stamp = Date.now() + '' + Math.floor(Math.random() * 1000);";

function item({ name, method, url, auth, body, pre, tests }) {
  const request = {
    method,
    header: [{ key: 'Content-Type', value: 'application/json' }],
    url: {
      raw: `{{baseUrl}}${url}`,
      host: ['{{baseUrl}}'],
      path: url.split('/').filter(Boolean),
    },
  };
  if (auth === 'user2') {
    request.auth = { type: 'bearer', bearer: [{ key: 'token', value: '{{token2}}', type: 'string' }] };
  } else if (auth === 'none') {
    request.auth = { type: 'noauth' };
  } else {
    request.auth = { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] };
  }
  if (body !== undefined) {
    request.body = {
      mode: 'raw',
      raw: typeof body === 'string' ? body : JSON.stringify(body, null, 2),
      options: { raw: { language: 'json' } },
    };
  }
  const event = [];
  if (pre) event.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: pre } });
  event.push({ listen: 'test', script: { type: 'text/javascript', exec: tests } });
  return { name, event, request };
}

const folders = [];

// ---------------------------------------------------------------- 01 Auth
folders.push({
  name: '01 Auth',
  item: [
    item({
      name: 'Register - valid user (201)',
      method: 'POST',
      url: '/auth/register',
      auth: 'none',
      pre: [
        STAMP,
        "pm.environment.set('userEmail', 'qa.' + stamp + '@retailflow.test');",
        "pm.environment.set('userPassword', 'Passw0rd123');",
      ],
      body: '{ "name": "QA Tester", "email": "{{userEmail}}", "password": "{{userPassword}}" }',
      tests: [
        T_STATUS(201),
        T_TIME,
        T_SCHEMA('Response matches user JSON schema (no password field)', userDataSchema),
        "pm.test('Returned email equals request email', function () { pm.expect(pm.response.json().data.email).to.eql(pm.environment.get('userEmail')); });",
      ],
    }),
    item({
      name: 'Register - duplicate email (409)',
      method: 'POST',
      url: '/auth/register',
      auth: 'none',
      body: '{ "name": "QA Tester", "email": "{{userEmail}}", "password": "{{userPassword}}" }',
      tests: T_ERROR(409),
    }),
    item({
      name: 'Register - password too short (400)',
      method: 'POST',
      url: '/auth/register',
      auth: 'none',
      pre: [STAMP, "pm.variables.set('tmpEmail', 'short.' + stamp + '@retailflow.test');"],
      body: '{ "name": "QA Tester", "email": "{{tmpEmail}}", "password": "Pass1" }',
      tests: [
        ...T_ERROR(400),
        "pm.test('Details mention password length', function () { pm.expect(pm.response.json().details.join(' ')).to.include('password'); });",
      ],
    }),
    item({
      name: 'Login - valid credentials (200) + save JWT',
      method: 'POST',
      url: '/auth/login',
      auth: 'none',
      body: '{ "email": "{{userEmail}}", "password": "{{userPassword}}" }',
      tests: [
        T_STATUS(200),
        T_TIME,
        T_SCHEMA('Login response matches JSON schema', {
          type: 'object',
          required: ['token', 'expiresIn', 'user'],
          properties: {
            token: { type: 'string', minLength: 20 },
            expiresIn: { type: 'integer' },
            user: { type: 'object', required: ['id', 'name', 'email'] },
          },
        }),
        "const json = pm.response.json();",
        "pm.environment.set('token', json.token);",
        "pm.environment.set('userId', json.user.id);",
        "pm.test('JWT saved to environment (request chaining)', function () { pm.expect(pm.environment.get('token')).to.be.a('string').and.not.empty; });",
        "pm.test('JWT has 3 segments', function () { pm.expect(json.token.split('.')).to.have.lengthOf(3); });",
      ],
    }),
    item({
      name: 'Login - wrong password (401)',
      method: 'POST',
      url: '/auth/login',
      auth: 'none',
      body: '{ "email": "{{userEmail}}", "password": "WrongPass999" }',
      tests: T_ERROR(401),
    }),
    item({
      name: 'Login - missing password (400)',
      method: 'POST',
      url: '/auth/login',
      auth: 'none',
      body: '{ "email": "{{userEmail}}" }',
      tests: T_ERROR(400),
    }),
  ],
});

// ---------------------------------------------------------------- 02 Products
folders.push({
  name: '02 Products',
  item: [
    item({
      name: 'Get all products (200)',
      method: 'GET',
      url: '/products',
      auth: 'none',
      tests: [
        T_STATUS(200),
        T_TIME,
        T_SCHEMA('Product list matches JSON schema', {
          type: 'object',
          required: ['data', 'total'],
          properties: { data: { type: 'array', items: productSchema }, total: { type: 'integer' } },
        }),
        "pm.test('total equals data length', function () { const j = pm.response.json(); pm.expect(j.total).to.eql(j.data.length); });",
      ],
    }),
    item({
      name: 'Create product - valid (201) + save productId',
      method: 'POST',
      url: '/products',
      pre: [STAMP, "pm.environment.set('productName', 'QA Sneakers ' + stamp);"],
      body: '{ "name": "{{productName}}", "price": 250000, "stock": 10 }',
      tests: [
        T_STATUS(201),
        T_TIME,
        T_SCHEMA('Created product matches JSON schema', {
          type: 'object',
          required: ['data'],
          properties: { data: productSchema },
        }),
        "pm.environment.set('productId', pm.response.json().data.id);",
        "pm.test('Price and stock stored correctly', function () { const d = pm.response.json().data; pm.expect(d.price).to.eql(250000); pm.expect(d.stock).to.eql(10); });",
      ],
    }),
    item({
      name: 'Create product - no token (401)',
      method: 'POST',
      url: '/products',
      auth: 'none',
      body: '{ "name": "No Auth", "price": 1000, "stock": 1 }',
      tests: T_ERROR(401),
    }),
    item({
      name: 'Create product - price 0 (400)',
      method: 'POST',
      url: '/products',
      body: '{ "name": "Zero Price", "price": 0, "stock": 1 }',
      tests: T_ERROR(400),
    }),
    item({
      name: 'Update product - valid (200)',
      method: 'PUT',
      url: '/products/{{productId}}',
      body: '{ "price": 275000, "stock": 12 }',
      tests: [
        T_STATUS(200),
        T_TIME,
        T_SCHEMA('Updated product matches JSON schema', {
          type: 'object',
          required: ['data'],
          properties: { data: productSchema },
        }),
        "pm.test('Price updated to 275000', function () { pm.expect(pm.response.json().data.price).to.eql(275000); });",
      ],
    }),
    item({
      name: 'Update product - not found (404)',
      method: 'PUT',
      url: '/products/999999',
      body: '{ "price": 1000 }',
      tests: T_ERROR(404),
    }),
  ],
});

// ---------------------------------------------------------------- 03 Orders
folders.push({
  name: '03 Orders',
  item: [
    item({
      name: 'Create order - valid, 10% discount (201) + save orderId',
      method: 'POST',
      url: '/orders',
      body: '{ "items": [ { "productId": {{productId}}, "quantity": 2 } ], "discountPercent": 10 }',
      tests: [
        T_STATUS(201),
        T_TIME,
        T_SCHEMA('Order matches JSON schema', orderSchema),
        "const o = pm.response.json().data;",
        "pm.environment.set('orderId', o.id);",
        "pm.test('Subtotal = 275000 x 2 = 550000', function () { pm.expect(o.subtotal).to.eql(550000); });",
        "pm.test('Total = 550000 - 55000 + free shipping = 495000', function () { pm.expect(o.discountAmount).to.eql(55000); pm.expect(o.shipping).to.eql(0); pm.expect(o.total).to.eql(495000); });",
        "pm.test('Order status is CREATED', function () { pm.expect(o.status).to.eql('CREATED'); });",
      ],
    }),
    item({
      name: 'Create order - no token (401)',
      method: 'POST',
      url: '/orders',
      auth: 'none',
      body: '{ "items": [ { "productId": 1, "quantity": 1 } ] }',
      tests: T_ERROR(401),
    }),
    item({
      name: 'Create order - product not found (404)',
      method: 'POST',
      url: '/orders',
      body: '{ "items": [ { "productId": 999999, "quantity": 1 } ] }',
      tests: T_ERROR(404),
    }),
    item({
      name: 'Create order - quantity 0 (400)',
      method: 'POST',
      url: '/orders',
      body: '{ "items": [ { "productId": {{productId}}, "quantity": 0 } ] }',
      tests: T_ERROR(400),
    }),
    item({
      name: 'Setup - register 2nd user',
      method: 'POST',
      url: '/auth/register',
      auth: 'none',
      pre: [STAMP, "pm.environment.set('user2Email', 'qa2.' + stamp + '@retailflow.test');"],
      body: '{ "name": "QA Second", "email": "{{user2Email}}", "password": "Passw0rd123" }',
      tests: [T_STATUS(201), T_TIME],
    }),
    item({
      name: 'Setup - login 2nd user + save token2',
      method: 'POST',
      url: '/auth/login',
      auth: 'none',
      body: '{ "email": "{{user2Email}}", "password": "Passw0rd123" }',
      tests: [
        T_STATUS(200),
        T_TIME,
        "pm.environment.set('token2', pm.response.json().token);",
      ],
    }),
    item({
      name: 'Cancel order - other user (403)',
      method: 'PATCH',
      url: '/orders/{{orderId}}/cancel',
      auth: 'user2',
      tests: T_ERROR(403),
    }),
    item({
      name: 'Cancel order - owner (200)',
      method: 'PATCH',
      url: '/orders/{{orderId}}/cancel',
      tests: [
        T_STATUS(200),
        T_TIME,
        T_SCHEMA('Cancelled order matches JSON schema', orderSchema),
        "pm.test('Order status is CANCELLED', function () { pm.expect(pm.response.json().data.status).to.eql('CANCELLED'); });",
      ],
    }),
    item({
      name: 'Cancel order - already cancelled (409)',
      method: 'PATCH',
      url: '/orders/{{orderId}}/cancel',
      tests: T_ERROR(409),
    }),
    item({
      name: 'Cancel order - not found (404)',
      method: 'PATCH',
      url: '/orders/999999/cancel',
      tests: T_ERROR(404),
    }),
  ],
});

// ---------------------------------------------------------------- 04 Regression probes
const bugOnly = (code, title) => [
  T_STATUS(code).replace("'Status code is", `'[${title}] Expected status code`),
  T_TIME,
];

folders.push({
  name: '04 Regression probes for BUG-001..007 (expected-correct assertions)',
  item: [
    item({
      name: 'BUG-001 Register - email without valid domain should be rejected',
      method: 'POST',
      url: '/auth/register',
      auth: 'none',
      pre: [STAMP, "pm.variables.set('bugEmail', 'bug1.' + stamp + '@localhost');"],
      body: '{ "name": "Bug One", "email": "{{bugEmail}}", "password": "Passw0rd123" }',
      tests: bugOnly(400, 'BUG-001'),
    }),
    item({
      name: 'BUG-002 Create product - negative stock should be rejected',
      method: 'POST',
      url: '/products',
      body: '{ "name": "Negative Stock", "price": 10000, "stock": -5 }',
      tests: bugOnly(400, 'BUG-002'),
    }),
    item({
      name: 'BUG-003 Setup - create product with stock 0',
      method: 'POST',
      url: '/products',
      body: '{ "name": "Zero Stock Item", "price": 10000, "stock": 0 }',
      tests: [
        T_STATUS(201),
        T_TIME,
        "pm.environment.set('zeroStockProductId', pm.response.json().data.id);",
      ],
    }),
    item({
      name: 'BUG-003 Create order - stock 0 should be rejected',
      method: 'POST',
      url: '/orders',
      body: '{ "items": [ { "productId": {{zeroStockProductId}}, "quantity": 1 } ] }',
      tests: bugOnly(409, 'BUG-003'),
    }),
    item({
      name: 'BUG-004 Create order - discount -50 should be rejected',
      method: 'POST',
      url: '/orders',
      body: '{ "items": [ { "productId": {{productId}}, "quantity": 1 } ], "discountPercent": -50 }',
      tests: [
        ...bugOnly(400, 'BUG-004a'),
        "pm.test('[BUG-004a] Negative discount must not inflate total', function () { const j = pm.response.json(); if (j.data) { pm.expect(j.data.total).to.be.at.most(j.data.subtotal + j.data.shipping); } });",
      ],
    }),
    item({
      name: 'BUG-004 Create order - discount 150 should be rejected',
      method: 'POST',
      url: '/orders',
      body: '{ "items": [ { "productId": {{productId}}, "quantity": 1 } ], "discountPercent": 150 }',
      tests: bugOnly(400, 'BUG-004b'),
    }),
    item({
      name: 'BUG-005 Update product - negative price should be rejected',
      method: 'PUT',
      url: '/products/{{productId}}',
      body: '{ "price": -100 }',
      tests: bugOnly(400, 'BUG-005'),
    }),
    item({
      name: 'BUG-006 Setup - create product stock 10',
      method: 'POST',
      url: '/products',
      body: '{ "name": "Stock Restore Item", "price": 10000, "stock": 10 }',
      tests: [T_STATUS(201), T_TIME, "pm.environment.set('restoreProductId', pm.response.json().data.id);"],
    }),
    item({
      name: 'BUG-006 Setup - order 2 units (stock 10 -> 8)',
      method: 'POST',
      url: '/orders',
      body: '{ "items": [ { "productId": {{restoreProductId}}, "quantity": 2 } ] }',
      tests: [T_STATUS(201), T_TIME, "pm.environment.set('restoreOrderId', pm.response.json().data.id);"],
    }),
    item({
      name: 'BUG-006 Setup - cancel that order',
      method: 'PATCH',
      url: '/orders/{{restoreOrderId}}/cancel',
      tests: [T_STATUS(200), T_TIME],
    }),
    item({
      name: 'BUG-006 Verify - stock should be restored to 10 after cancel',
      method: 'GET',
      url: '/products',
      auth: 'none',
      tests: [
        T_TIME,
        "pm.test('[BUG-006] Stock restored to 10 after cancellation', function () { const id = Number(pm.environment.get('restoreProductId')); const p = pm.response.json().data.find(function (x) { return x.id === id; }); pm.expect(p.stock).to.eql(10); });",
      ],
    }),
    item({
      name: 'BUG-007 Setup - create product to delete',
      method: 'POST',
      url: '/products',
      body: '{ "name": "Delete Me", "price": 10000, "stock": 1 }',
      tests: [T_STATUS(201), T_TIME, "pm.environment.set('deleteProductId', pm.response.json().data.id);"],
    }),
    item({
      name: 'BUG-007 Delete product - without token should be rejected',
      method: 'DELETE',
      url: '/products/{{deleteProductId}}',
      auth: 'none',
      tests: bugOnly(401, 'BUG-007'),
    }),
  ],
});

// ---------------------------------------------------------------- 05 Cleanup (delete)
folders.push({
  name: '05 Delete products',
  item: [
    item({
      name: 'Delete product - valid token (200)',
      method: 'DELETE',
      url: '/products/{{productId}}',
      tests: [
        T_STATUS(200),
        T_TIME,
        T_SCHEMA('Delete response matches JSON schema', {
          type: 'object',
          required: ['message'],
          properties: { message: { type: 'string' } },
        }),
      ],
    }),
    item({
      name: 'Delete product - not found (404)',
      method: 'DELETE',
      url: '/products/999999',
      tests: T_ERROR(404),
    }),
  ],
});

// ---------------------------------------------------------------- 06 Data-driven
folders.push({
  name: '06 Data-driven (testdata.csv)',
  item: [
    item({
      name: 'DD-Register - scenario from CSV',
      method: 'POST',
      url: '/auth/register',
      auth: 'none',
      pre: [
        STAMP,
        "const row = function (k, d) { const v = pm.iterationData.get(k); return (v === undefined || v === null || v === '') ? d : v; };",
        "pm.variables.set('dd_scenario', row('scenario', 'default valid'));",
        "pm.variables.set('dd_email', String(row('email', 'UNIQUE@retailflow.test')).replace('UNIQUE', 'dd.' + stamp));",
        "pm.variables.set('dd_password', row('password', 'Passw0rd123'));",
        "pm.variables.set('dd_name', row('name', 'Data Driven'));",
        "pm.variables.set('dd_expected', row('expected_status', '201'));",
      ],
      body: '{ "name": "{{dd_name}}", "email": "{{dd_email}}", "password": "{{dd_password}}" }',
      tests: [
        "const expected = Number(pm.variables.get('dd_expected'));",
        "const scenario = pm.variables.get('dd_scenario');",
        "pm.test('[' + scenario + '] status code is ' + expected, function () { pm.response.to.have.status(expected); });",
        "pm.test('[' + scenario + '] response time < 500ms', function () { pm.expect(pm.response.responseTime).to.be.below(500); });",
        "pm.test('[' + scenario + '] body matches expected schema', function () { const schema = expected === 201 ? { type: 'object', required: ['data'] } : { type: 'object', required: ['error'] }; pm.response.to.have.jsonSchema(schema); });",
      ],
    }),
  ],
});

const collection = {
  info: {
    name: 'RetailFlow API - QA Collection',
    description:
      'Positive/negative tests untuk 8 endpoint RetailFlow API. Folder 04 adalah regression probe untuk BUG-001..007 (assertion expected-correct; gagal = bug muncul kembali). Folder 06 data-driven memakai postman/testdata.csv.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  event: [
    {
      listen: 'prerequest',
      script: {
        type: 'text/javascript',
        exec: [
          '// Flow fungsional hanya di iterasi pertama; iterasi berikutnya hanya request DD-.',
          "const isDataDriven = pm.info.requestName.indexOf('DD-') === 0;",
          'if (pm.info.iteration > 0 && !isDataDriven && pm.execution && pm.execution.skipRequest) {',
          '  pm.execution.skipRequest();',
          '}',
        ],
      },
    },
  ],
  item: folders,
};

const environment = {
  id: 'retailflow-local-env',
  name: 'RetailFlow Local',
  values: [
    'baseUrl:http://localhost:3000',
    'token:',
    'token2:',
    'userEmail:',
    'userPassword:',
    'userId:',
    'productId:',
    'orderId:',
  ].map((kv) => {
    const idx = kv.indexOf(':');
    return { key: kv.slice(0, idx), value: kv.slice(idx + 1), type: 'default', enabled: true };
  }),
  _postman_variable_scope: 'environment',
};

fs.writeFileSync(path.join(__dirname, '..', 'postman', 'collection.json'), JSON.stringify(collection, null, 2) + '\n');
fs.writeFileSync(path.join(__dirname, '..', 'postman', 'environment.json'), JSON.stringify(environment, null, 2) + '\n');

const count = JSON.stringify(collection).split("pm.test(").length - 1;
console.log(`Generated collection: ${count} pm.test statements`);
