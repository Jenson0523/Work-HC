require('dotenv').config();
const mysql = require('mysql2/promise');

// 连接池（不含 database，用于建库）
function poolConfig(withDb = true) {
  const cfg = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    dateStrings: true,      // 日期以字符串返回，避免时区漂移
    multipleStatements: false,
  };
  if (withDb) cfg.database = process.env.DB_NAME || 'yida';
  return cfg;
}

const pool = mysql.createPool(poolConfig(true));

async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

module.exports = { pool, query, queryOne, poolConfig };
