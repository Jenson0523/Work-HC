/**
 * 系统管理路由（仅"唯一超级主管理员"可访问）
 *   GET  /api/meta/permissions  权限矩阵元数据 + 数据范围选项（角色编辑页用）
 *   /api/roles                  角色 增删改查（含 data_scope 数据范围）
 *   /api/users                  用户 增删改查 + 重置密码
 * 说明：
 *   - 需求①"超级主管理员唯一可设权限"：用户/角色管理用 requireSuper 守卫
 *   - 超管账号(is_super=1)受保护：不可被编辑/删除/重置密码
 *   - 角色 permissions 为 JSON 数组；data_scope 为 'all' 或 'self'
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const { query, queryOne } = require('../config/db');
const { authRequired, requireSuper } = require('../middleware/auth');
const { ok, fail, getPage } = require('../lib/helpers');
const { PERMISSION_GROUPS, ACTIONS, DATA_SCOPES } = require('../config/permissions');

function parsePerms(p) {
  if (Array.isArray(p)) return p;
  if (typeof p === 'string') { try { return JSON.parse(p); } catch (e) { return []; } }
  return [];
}

function registerAdminRoutes(app) {
  // ── 权限元数据（角色配置界面用：模块×操作 + 数据范围）──
  app.get('/api/meta/permissions', authRequired, (req, res) => {
    ok(res, { groups: PERMISSION_GROUPS, actions: ACTIONS, dataScopes: DATA_SCOPES });
  });

  // ───────────── 角色管理（仅超管）─────────────
  const roles = express.Router();

  // 角色下拉（用户表单选角色用，登录即可）
  roles.get('/all', authRequired, async (req, res) => {
    try { ok(res, await query('SELECT id, name FROM roles ORDER BY id')); }
    catch (e) { fail(res, e.message, 500); }
  });

  roles.get('/', authRequired, requireSuper, async (req, res) => {
    try {
      const rows = await query(
        `SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count
         FROM roles r ORDER BY r.id`
      );
      rows.forEach(r => r.permissions = parsePerms(r.permissions));
      ok(res, { rows, total: rows.length });
    } catch (e) { fail(res, e.message, 500); }
  });

  roles.get('/:id', authRequired, requireSuper, async (req, res) => {
    try {
      const r = await queryOne('SELECT * FROM roles WHERE id=?', [req.params.id]);
      if (!r) return fail(res, '角色不存在', 404);
      r.permissions = parsePerms(r.permissions);
      ok(res, r);
    } catch (e) { fail(res, e.message, 500); }
  });

  roles.post('/', authRequired, requireSuper, async (req, res) => {
    const { name, description, permissions, data_scope } = req.body;
    if (!name) return fail(res, '角色名称必填');
    try {
      const exist = await queryOne('SELECT id FROM roles WHERE name=?', [name]);
      if (exist) return fail(res, '角色名称已存在');
      const r = await query(
        'INSERT INTO roles (name, description, permissions, data_scope, is_system) VALUES (?,?,?,?,0)',
        [name, description || '', JSON.stringify(permissions || []), data_scope || 'all']
      );
      ok(res, { id: r.insertId });
    } catch (e) { fail(res, e.message, 500); }
  });

  roles.put('/:id', authRequired, requireSuper, async (req, res) => {
    const { name, description, permissions, data_scope } = req.body;
    try {
      await query(
        'UPDATE roles SET name=?, description=?, permissions=?, data_scope=? WHERE id=?',
        [name, description || '', JSON.stringify(permissions || []), data_scope || 'all', req.params.id]
      );
      ok(res, { id: req.params.id });
    } catch (e) { fail(res, e.message, 500); }
  });

  roles.delete('/:id', authRequired, requireSuper, async (req, res) => {
    try {
      const r = await queryOne('SELECT * FROM roles WHERE id=?', [req.params.id]);
      if (!r) return fail(res, '角色不存在', 404);
      if (r.is_system) return fail(res, '系统内置角色不可删除');
      const used = await queryOne('SELECT COUNT(*) AS c FROM users WHERE role_id=?', [req.params.id]);
      if (used.c > 0) return fail(res, `该角色下还有 ${used.c} 个用户，无法删除`);
      await query('DELETE FROM roles WHERE id=?', [req.params.id]);
      ok(res, null);
    } catch (e) { fail(res, e.message, 500); }
  });

  app.use('/api/roles', roles);

  // ───────────── 用户管理（仅超管）─────────────
  const users = express.Router();

  users.get('/', authRequired, requireSuper, async (req, res) => {
    try {
      const { pageSize, offset } = getPage(req);
      const q = (req.query.q || '').trim();
      const where = q ? 'WHERE u.username LIKE ? OR u.name LIKE ? OR u.phone LIKE ?' : '';
      const params = q ? [`%${q}%`, `%${q}%`, `%${q}%`] : [];
      const totalRow = await queryOne(`SELECT COUNT(*) AS c FROM users u ${where}`, params);
      const rows = await query(
        `SELECT u.id, u.username, u.name, u.phone, u.status, u.is_super, u.last_login, u.role_id, u.created_at,
                r.name AS role_name, r.data_scope
         FROM users u LEFT JOIN roles r ON u.role_id = r.id ${where} ORDER BY u.id DESC LIMIT ${offset}, ${pageSize}`,
        params
      );
      ok(res, { rows, total: totalRow.c });
    } catch (e) { fail(res, e.message, 500); }
  });

  users.get('/:id', authRequired, requireSuper, async (req, res) => {
    try {
      const u = await queryOne('SELECT id, username, name, phone, status, is_super, role_id FROM users WHERE id=?', [req.params.id]);
      if (!u) return fail(res, '用户不存在', 404);
      ok(res, u);
    } catch (e) { fail(res, e.message, 500); }
  });

  users.post('/', authRequired, requireSuper, async (req, res) => {
    const { username, password, name, phone, role_id, status } = req.body;
    if (!username || !password) return fail(res, '用户名和密码必填');
    if (password.length < 6) return fail(res, '密码至少 6 位');
    try {
      const exist = await queryOne('SELECT id FROM users WHERE username=?', [username]);
      if (exist) return fail(res, '用户名已存在');
      const hash = await bcrypt.hash(password, 10);
      // 新建用户一律非超管（is_super 固定为 0，超管唯一）
      const r = await query('INSERT INTO users (username, password, name, phone, role_id, status, is_super) VALUES (?,?,?,?,?,?,0)',
        [username, hash, name || username, phone || '', role_id || null, status === undefined ? 1 : (status ? 1 : 0)]);
      ok(res, { id: r.insertId });
    } catch (e) { fail(res, e.message, 500); }
  });

  users.put('/:id', authRequired, requireSuper, async (req, res) => {
    const { name, phone, role_id, status } = req.body;
    try {
      const target = await queryOne('SELECT is_super FROM users WHERE id=?', [req.params.id]);
      if (!target) return fail(res, '用户不存在', 404);
      if (target.is_super === 1) return fail(res, '超级主管理员账号受保护，不可修改');
      await query('UPDATE users SET name=?, phone=?, role_id=?, status=? WHERE id=?',
        [name, phone || '', role_id || null, status ? 1 : 0, req.params.id]);
      ok(res, { id: req.params.id });
    } catch (e) { fail(res, e.message, 500); }
  });

  users.post('/:id/reset-password', authRequired, requireSuper, async (req, res) => {
    const { new_password } = req.body;
    if (!new_password || new_password.length < 6) return fail(res, '新密码至少 6 位');
    try {
      const target = await queryOne('SELECT is_super FROM users WHERE id=?', [req.params.id]);
      if (!target) return fail(res, '用户不存在', 404);
      if (target.is_super === 1) return fail(res, '超级主管理员请用"修改密码"自行修改');
      const hash = await bcrypt.hash(new_password, 10);
      await query('UPDATE users SET password=? WHERE id=?', [hash, req.params.id]);
      ok(res, null);
    } catch (e) { fail(res, e.message, 500); }
  });

  users.delete('/:id', authRequired, requireSuper, async (req, res) => {
    try {
      if (parseInt(req.params.id) === req.user.id) return fail(res, '不能删除当前登录账号');
      const target = await queryOne('SELECT is_super FROM users WHERE id=?', [req.params.id]);
      if (!target) return fail(res, '用户不存在', 404);
      if (target.is_super === 1) return fail(res, '超级主管理员账号不可删除');
      await query('DELETE FROM users WHERE id=?', [req.params.id]);
      ok(res, null);
    } catch (e) { fail(res, e.message, 500); }
  });

  app.use('/api/users', users);
}

module.exports = { registerAdminRoutes };
