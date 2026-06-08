/**
 * 助企腾飞管理系统 · 后端主入口
 * 架构：Express + MySQL(mysql2) + JWT 登录 + RBAC 权限
 *
 * 目录说明（方便后续修改）：
 *   .env                 数据库/端口/密钥配置（上线改这里）
 *   config/db.js         数据库连接池
 *   config/tables.js     ★业务表字段定义（增删字段改这里，自动生效）
 *   config/permissions.js★权限模块、预设角色（调整权限改这里）
 *   routes/auth.js       登录、改密码
 *   routes/business.js   14张业务表通用增删改查（带权限）
 *   routes/admin.js      用户管理、角色管理
 *   routes/stats.js      首页概览、财务分析
 *   export.js            Excel / Word 导出
 *   init-db.js           一键建库建表、初始化管理员、导入演示数据
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const { pool } = require('./config/db');
const { authRequired } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const { registerBusinessRoutes } = require('./routes/business');
const { registerAdminRoutes } = require('./routes/admin');
const { registerStatsRoutes } = require('./routes/stats');
const { registerApprovalRoutes } = require('./routes/approval');
const { registerExportRoutes } = require('./export');

const app = express();
const PORT = process.env.PORT || 3000;

['uploads', 'public'].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });

// ── 文件上传 ──
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = `uploads/${req.params.module || 'misc'}`;
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname)),
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// 健康检查（无需登录）
app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } }));

// 文件上传（需登录）
app.post('/api/upload/:module', authRequired, upload.array('files', 10), (req, res) => {
  const files = (req.files || []).map(f => ({
    originalName: f.originalname,
    url: `/uploads/${req.params.module}/${f.filename}`,
    size: f.size,
  }));
  res.json({ success: true, data: files });
});

// ── 路由注册 ──
app.use('/api/auth', authRoutes);   // 登录相关（无需 token 的 login 在内部处理）
registerStatsRoutes(app);           // /api/dashboard, /api/finance_analytics
registerApprovalRoutes(app);        // /api/approval/* 审批配置与审批单
registerBusinessRoutes(app);        // /api/<14张表>  增删改查（写操作可能走审批）
registerAdminRoutes(app);           // /api/users, /api/roles, /api/meta/permissions
registerExportRoutes(app);          // /api/export/:module

// ── 启动 ──
async function start() {
  // 启动前测试数据库连接
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log('✓ 数据库连接成功');
  } catch (e) {
    console.error('\n✗ 数据库连接失败：', e.message);
    console.error('  请检查：1) MySQL 是否已启动  2) .env 里的账号密码是否正确  3) 是否已运行 node init-db.js\n');
  }
  app.listen(PORT, () => {
    console.log('========================================');
    console.log('  助企腾飞管理系统 后端已启动');
    console.log(`  本地访问: http://localhost:${PORT}`);
    console.log('========================================');
  });
}
start();
