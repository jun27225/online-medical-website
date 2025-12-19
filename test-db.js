// test-db.js
const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
    });
    const [rows] = await conn.query('SELECT DATABASE() as db, 1+1 as test');
    console.log('DB test OK:', rows);
    await conn.end();
  } catch (err) {
    console.error('DB test ERROR (full):', err);
    process.exit(1);
  }
})();
