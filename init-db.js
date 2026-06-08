/**
 * 数据库一键初始化脚本
 *   用法：
 *     node init-db.js          仅建库建表 + 创建角色和管理员
 *     node init-db.js --seed   额外导入 yida.json 里的演示数据
 *
 * 安全：可重复执行，已存在的库/表/角色/管理员不会被覆盖。
 */
require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const { poolConfig } = require('./config/db');
const { TABLES, buildCreateSQL } = require('./config/tables');
const { PRESET_ROLES } = require('./config/permissions');

const DB_NAME = process.env.DB_NAME || 'yida';
const ADMIN_USER = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASSWORD || 'admin123';

// 系统表：角色、用户
const SYSTEM_TABLES = {
  roles: `CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL COMMENT '角色名称',
    description VARCHAR(255) COMMENT '角色说明',
    permissions JSON COMMENT '权限数组，如 ["finance_transactions:view"]，["*"]为全部',
    data_scope VARCHAR(10) DEFAULT 'all' COMMENT '数据范围 all=全部 self=仅本人',
    is_system TINYINT DEFAULT 0 COMMENT '1=系统内置不可删',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色表';`,

  users: `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL COMMENT '登录账号',
    password VARCHAR(255) NOT NULL COMMENT 'bcrypt 加密密码',
    name VARCHAR(50) COMMENT '姓名',
    phone VARCHAR(30) COMMENT '手机号',
    role_id INT COMMENT '所属角色',
    status TINYINT DEFAULT 1 COMMENT '1=启用 0=禁用',
    is_super TINYINT DEFAULT 0 COMMENT '1=唯一超级主管理员（不可删/不可被改权限）',
    last_login DATETIME NULL COMMENT '最后登录时间',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';`,

  // 审批配置：超管为每个模块设置"哪些操作需审批、谁审批"
  approval_config: `CREATE TABLE IF NOT EXISTS approval_config (
    id INT AUTO_INCREMENT PRIMARY KEY,
    module VARCHAR(50) UNIQUE NOT NULL COMMENT '业务模块(表名)',
    enabled TINYINT DEFAULT 0 COMMENT '1=该模块启用审批',
    need_actions JSON COMMENT '需审批的操作 ["create","edit","delete"]',
    approver_role_id INT COMMENT '审批人所属角色(该角色的人可审批)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='审批配置表';`,

  // 审批单：一条待审批的增/删/改请求，通过后才真正执行
  approval_requests: `CREATE TABLE IF NOT EXISTS approval_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    module VARCHAR(50) NOT NULL COMMENT '业务模块',
    action VARCHAR(10) NOT NULL COMMENT 'create/edit/delete',
    record_id INT NULL COMMENT '目标记录id(新增时为空)',
    payload JSON COMMENT '待执行的数据',
    summary VARCHAR(255) COMMENT '摘要(便于审批人识别)',
    applicant_id INT COMMENT '申请人',
    applicant_name VARCHAR(50),
    approver_role_id INT COMMENT '审批角色',
    status VARCHAR(10) DEFAULT 'pending' COMMENT 'pending/approved/rejected',
    review_comment VARCHAR(255) COMMENT '审批意见',
    reviewer_id INT, reviewer_name VARCHAR(50), reviewed_at DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='审批单表';`,
};

async function main() {
  console.log('\n====== 助企腾飞 · 数据库初始化 ======\n');

  // 1) 建库（连接时不指定 database）
  const root = await mysql.createConnection(poolConfig(false));
  await root.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
  console.log(`✓ 数据库 ${DB_NAME} 就绪`);
  await root.end();

  // 2) 连接到目标库
  const db = await mysql.createConnection(poolConfig(true));

  // 3) 系统表 + 自动补列（老库重跑也能补上 data_scope / is_super）
  for (const [name, sql] of Object.entries(SYSTEM_TABLES)) {
    await db.query(sql);
    console.log(`✓ 系统表 ${name}`);
  }
  await syncSystemColumns(db);

  // 4) 业务表（由 config/tables.js 自动生成）+ 自动补列
  //    以后在 config/tables.js 增加字段后，重跑本脚本即可同步到已有表，无需手写 ALTER
  for (const name of Object.keys(TABLES)) {
    await db.query(buildCreateSQL(name));
    await syncColumns(db, name);
  }
  console.log(`✓ 业务表 ${Object.keys(TABLES).length} 张（已同步字段）`);

  // 5) 预设角色
  for (const r of PRESET_ROLES) {
    const [ex] = await db.query('SELECT id FROM roles WHERE name=?', [r.name]);
    if (!ex.length) {
      await db.query('INSERT INTO roles (name, description, permissions, data_scope, is_system) VALUES (?,?,?,?,?)',
        [r.name, r.description, JSON.stringify(r.permissions), r.data_scope || 'all', r.is_system]);
      console.log(`  + 角色：${r.name}`);
    }
  }
  console.log('✓ 预设角色就绪');

  // 6) 初始管理员（唯一超级主管理员 is_super=1）
  const [adminRole] = await db.query("SELECT id FROM roles WHERE name='超级管理员'");
  const [exU] = await db.query('SELECT id FROM users WHERE username=?', [ADMIN_USER]);
  if (!exU.length) {
    const hash = await bcrypt.hash(ADMIN_PASS, 10);
    await db.query('INSERT INTO users (username, password, name, role_id, status, is_super) VALUES (?,?,?,?,1,1)',
      [ADMIN_USER, hash, '超级管理员', adminRole[0].id]);
    console.log(`✓ 超级管理员账号已创建：${ADMIN_USER} / ${ADMIN_PASS}`);
  } else {
    console.log(`· 管理员 ${ADMIN_USER} 已存在，跳过`);
  }

  // 6.1) 修正既有数据：确保超管角色 data_scope=all、admin 为唯一超级主管理员
  await db.query("UPDATE roles SET data_scope='all' WHERE name='超级管理员'");
  await db.query('UPDATE users SET is_super=1 WHERE username=?', [ADMIN_USER]);

  // 7) 演示数据（可选）
  if (process.argv.includes('--seed')) {
    await importSeed(db);
  }

  await db.end();
  console.log('\n====== 初始化完成 ======');
  console.log(`登录账号：${ADMIN_USER}    密码：${ADMIN_PASS}`);
  console.log('启动服务：node server.js\n');
  process.exit(0);
}

// 系统表补列：老库重跑时补上后加的 data_scope / is_super 字段
async function syncSystemColumns(db) {
  const adds = [
    ['roles', 'data_scope', "VARCHAR(10) DEFAULT 'all'"],
    ['users', 'is_super', 'TINYINT DEFAULT 0'],
  ];
  for (const [t, col, sql] of adds) {
    const [ex] = await db.query(`SHOW COLUMNS FROM \`${t}\` LIKE ?`, [col]);
    if (!ex.length) {
      await db.query(`ALTER TABLE \`${t}\` ADD COLUMN \`${col}\` ${sql}`);
      console.log(`  ~ ${t} 补充字段：${col}`);
    }
  }
}

// 自动补列：对比 config/tables.js 与实际表结构，缺失的字段自动 ADD COLUMN
async function syncColumns(db, name) {
  const t = TABLES[name];
  const [existing] = await db.query(`SHOW COLUMNS FROM \`${name}\``);
  const existCols = existing.map(r => r.Field);
  const want = [];
  if (t.serial) want.push({ name: t.serial.col, sql: 'VARCHAR(40)' });
  t.columns.forEach(c => want.push({ name: c.name, sql: c.sql.replace(/\s+UNIQUE/i, '') }));
  for (const c of want) {
    if (!existCols.includes(c.name)) {
      await db.query(`ALTER TABLE \`${name}\` ADD COLUMN \`${c.name}\` ${c.sql}`);
      console.log(`  ~ ${name} 补充字段：${c.name}`);
    }
  }
}

// 从 yida.json（旧版演示数据）导入
async function importSeed(db) {
  if (!fs.existsSync('yida.json')) { console.log('· 未找到 yida.json，跳过演示数据'); return; }
  const data = JSON.parse(fs.readFileSync('yida.json', 'utf8'));
  console.log('\n→ 导入演示数据...');
  for (const name of Object.keys(TABLES)) {
    const rows = data[name] || [];
    if (!rows.length) continue;
    const [cnt] = await db.query(`SELECT COUNT(*) c FROM \`${name}\``);
    if (cnt[0].c > 0) { console.log(`  · ${name} 已有数据，跳过`); continue; }
    const t = TABLES[name];
    const cols = ['id'];
    if (t.serial) cols.push(t.serial.col);
    t.columns.forEach(c => cols.push(c.name));
    for (const row of rows) {
      const vals = cols.map(col => {
        let v = row[col];
        if (v === undefined) v = null;
        if (typeof v === 'object' && v !== null) v = JSON.stringify(v);
        return v;
      });
      await db.query(
        `INSERT INTO \`${name}\` (${cols.map(c => '`' + c + '`').join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
        vals
      );
    }
    console.log(`  + ${name}：${rows.length} 条`);
  }
}

main().catch(e => {
  console.error('\n✗ 初始化失败：', e.message);
  if (e.code === 'ER_ACCESS_DENIED_ERROR') console.error('  → MySQL 账号或密码错误，请检查 .env 里的 DB_USER / DB_PASSWORD');
  if (e.code === 'ECONNREFUSED') console.error('  → 无法连接 MySQL，请确认 MySQL 服务已启动');
  process.exit(1);
});
