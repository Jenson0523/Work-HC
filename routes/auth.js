/**
 * 认证路由
 *   POST /api/auth/login            登录，校验密码后签发 JWT，token 内含权限
 *   GET  /api/auth/me               获取当前登录用户（实时查库取最新权限）
 *   POST /api/auth/change-password  修改密码（需原密码校验）
 * 密码用 bcrypt 加密存储，登录时 bcrypt.compare 比对。
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const { query, queryOne } = require('../config/db');
const { signToken, authRequired } = require('../middleware/auth');
const { ok, fail, now } = require('../lib/helpers');

const router = express.Router();

function parsePerms(p) {
  if (Array.isArray(p)) return p;
  if (typeof p === 'string') { try { return JSON.parse(p); } catch (e) { return []; } }
  return [];
}

// 登录
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return fail(res, '请输入用户名和密码');
  try {
    const u = await queryOne(
      `SELECT u.*, r.name AS role_name, r.permissions, r.data_scope
       FROM users u LEFT JOIN roles r ON u.role_id = r.id
       WHERE u.username = ?`, [username]
    );
    if (!u) return fail(res, '用户名或密码错误', 401);
    if (u.status === 0) return fail(res, '该账号已被禁用，请联系管理员', 403);

    const matched = await bcrypt.compare(password, u.password);
    if (!matched) return fail(res, '用户名或密码错误', 401);

    const permissions = parsePerms(u.permissions);
    // is_super=1 的超级主管理员强制 data_scope=all（看全部数据）
    const data_scope = u.is_super === 1 ? 'all' : (u.data_scope || 'all');
    const payload = {
      id: u.id, username: u.username, name: u.name,
      role_id: u.role_id, role_name: u.role_name,
      permissions, is_super: u.is_super || 0, data_scope,
    };
    const token = signToken(payload);

    await query('UPDATE users SET last_login = ? WHERE id = ?', [now(), u.id]);

    ok(res, {
      token,
      user: {
        id: u.id, username: u.username, name: u.name, phone: u.phone,
        role_id: u.role_id, role_name: u.role_name,
        permissions, is_super: u.is_super || 0, data_scope,
      },
    });
  } catch (e) {
    console.error('登录错误', e);
    fail(res, '登录失败：' + e.message, 500);
  }
});

// 获取当前登录用户（重新查库，确保权限最新）
router.get('/me', authRequired, async (req, res) => {
  try {
    const u = await queryOne(
      `SELECT u.id, u.username, u.name, u.phone, u.role_id, u.is_super, r.name AS role_name, r.permissions, r.data_scope
       FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.id = ?`, [req.user.id]
    );
    if (!u) return fail(res, '用户不存在', 404);
    u.permissions = parsePerms(u.permissions);
    u.data_scope = u.is_super === 1 ? 'all' : (u.data_scope || 'all');
    ok(res, u);
  } catch (e) { fail(res, e.message, 500); }
});

// 修改密码
router.post('/change-password', authRequired, async (req, res) => {
  const { old_password, new_password } = req.body;
  if (!new_password || new_password.length < 6) return fail(res, '新密码至少 6 位');
  try {
    const u = await queryOne('SELECT * FROM users WHERE id = ?', [req.user.id]);
    const matched = await bcrypt.compare(old_password || '', u.password);
    if (!matched) return fail(res, '原密码错误');
    const hash = await bcrypt.hash(new_password, 10);
    await query('UPDATE users SET password = ? WHERE id = ?', [hash, req.user.id]);
    ok(res, null);
  } catch (e) { fail(res, e.message, 500); }
});

module.exports = router;
