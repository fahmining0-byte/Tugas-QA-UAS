'use strict';

const app = require('./app');

const PORT = process.env.PORT || 3000;
// 0.0.0.0 = menerima koneksi dari luar mesin (diperlukan saat dijalankan di VPS/server)
const HOST = process.env.HOST || '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`RetailFlow API listening on http://${HOST}:${PORT}`);
});
