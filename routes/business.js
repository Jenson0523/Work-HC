/**
 * 14 张业务表的通用增删改查（接口自动生成）
 * ───────────────────────────────────────────────
 * - 列表/详情：按权限 + 数据范围(data_scope=self 只看本人)过滤
 * - 增/改/删：先判断该模块该操作是否需审批(needApproval)
 *     需审批 → 生成审批单(submitApproval)，返回 {pending:true}
 *     不需要 → 直接执行(executeWrite)
 * 实际落库逻辑在 lib/writeExec.js；审批逻辑在 routes/approval.js。
 */
const express = require('express');
const { query, queryOne } = require('../config/db');
const { TABLES } = require('../config/tables');
const { authRequired, requirePerm } = require('../middleware/auth');
const { getPage, ok, fail } = require('../lib/helpers');
const { executeWrite } = require('../lib/writeExec');
const { needApproval, submitApproval } = require('./approval');

// 构造 list 查询的 join / select / 搜索字段
function buildListParts(name) {
  const t = TABLES[name];
  const rels = t.columns.filter(c => c.relation);
  const selects = ['t.*', ...rels.map(c => `rel_${c.relation.table}.${c.relation.labelField} AS ${c.relation.as}`)];
  const joins = rels.map(c => `LEFT JOIN \`${c.relation.table}\` rel_${c.relation.table} ON t.\`${c.name}\` = rel_${c.relation.table}.id`);
  const searchCols = t.columns.filter(c => c.search).map(c => `t.\`${c.name}\``);
  if (t.serial) searchCols.unshift(`t.\`${t.serial.col}\``);
  return { selects, joins, searchCols };
}

// /all 下拉数据
async function allHandler(name, req) {
  if (name === 'enterprises') return query('SELECT id, company_name FROM enterprises ORDER BY company_name');
  if (name === 'projects') {
    if (req.query.enterprise_id) return query('SELECT id, project_name FROM projects WHERE enterprise_id=? ORDER BY id DESC', [parseInt(req.query.enterprise_id)]);
    return query('SELECT id, project_name FROM projects ORDER BY id DESC');
  }
  if (name === 'teams') {
    if (req.query.project_id) return query('SELECT id, team_name FROM teams WHERE project_id=? ORDER BY id DESC', [parseInt(req.query.project_id)]);
    return query('SELECT id, team_name FROM teams ORDER BY id DESC');
  }
  if (name === 'machinery') return query("SELECT id, entry_id, device_type, driver FROM machinery WHERE is_exited=0 ORDER BY id DESC");
  const t = TABLES[name];
  return query(`SELECT id ${t.serial ? ', `' + t.serial.col + '` AS serial' : ''} FROM \`${name}\` ORDER BY id DESC`);
}

function registerBusinessRoutes(app) {
  Object.keys(TABLES).forEach(name => {
    const router = express.Router();
    const { selects, joins, searchCols } = buildListParts(name);

    // 数据范围校验：data_scope=self 时只能操作本人创建的记录
    async function ensureScope(req, id) {
      if (req.user.data_scope !== 'self') return 'ok';
      const cur = await queryOne(`SELECT created_by FROM \`${name}\` WHERE id=?`, [id]);
      if (!cur) return 'notfound';
      return cur.created_by === req.user.id ? 'ok' : 'forbidden';
    }

    // 下拉（任意登录用户可用）
    router.get('/all', authRequired, async (req, res) => {
      try { ok(res, await allHandler(name, req)); } catch (e) { fail(res, e.message, 500); }
    });

    // 列表
    router.get('/', authRequired, requirePerm(`${name}:view`), async (req, res) => {
      try {
        const { pageSize, offset } = getPage(req);
        const where = [], params = [];
        const q = (req.query.q || '').trim();
        if (q && searchCols.length) {
          where.push('(' + searchCols.map(c => `${c} LIKE ?`).join(' OR ') + ')');
          searchCols.forEach(() => params.push(`%${q}%`));
        }
        if (name === 'finance_transactions' && req.query.trans_type) { where.push('t.trans_type=?'); params.push(req.query.trans_type); }
        if (name === 'projects' && req.query.enterprise_id) { where.push('t.enterprise_id=?'); params.push(parseInt(req.query.enterprise_id)); }
        // 数据范围：仅本人 → 只返回自己创建的记录
        if (req.user.data_scope === 'self') { where.push('t.created_by = ?'); params.push(req.user.id); }
        const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';

        const totalRow = await queryOne(`SELECT COUNT(*) AS c FROM \`${name}\` t ${whereSql}`, params);
        const rows = await query(
          `SELECT ${selects.join(', ')} FROM \`${name}\` t ${joins.join(' ')} ${whereSql} ORDER BY t.id DESC LIMIT ${offset}, ${pageSize}`,
          params
        );
        ok(res, { rows, total: totalRow.c });
      } catch (e) { fail(res, e.message, 500); }
    });

    // 详情
    router.get('/:id', authRequired, requirePerm(`${name}:view`), async (req, res) => {
      try {
        const row = await queryOne(`SELECT ${selects.join(', ')} FROM \`${name}\` t ${joins.join(' ')} WHERE t.id=?`, [req.params.id]);
        if (!row) return fail(res, '记录不存在', 404);
        if (req.user.data_scope === 'self' && row.created_by !== req.user.id) return fail(res, '只能查看本人创建的数据', 403);
        ok(res, row);
      } catch (e) { fail(res, e.message, 500); }
    });

    // 新增（可能走审批）
    router.post('/', authRequired, requirePerm(`${name}:create`), async (req, res) => {
      try {
        const t = TABLES[name];
        const required = t.columns.find(c => c.required && (req.body[c.name] === undefined || req.body[c.name] === '' || req.body[c.name] === null));
        if (required) return fail(res, `${required.name} 不能为空`);
        const body = Object.assign({}, req.body);
        if (await needApproval(name, 'create', req.user)) {
          const summary = await submitApproval({ module: name, action: 'create', recordId: null, payload: body, user: req.user });
          return ok(res, { pending: true, message: '已提交审批，等待审批通过后生效' });
        }
        const r = await executeWrite('create', name, null, body, req.user.id);
        ok(res, r);
      } catch (e) { fail(res, e.message, 500); }
    });

    // 修改（可能走审批）
    router.put('/:id', authRequired, requirePerm(`${name}:edit`), async (req, res) => {
      try {
        const scope = await ensureScope(req, req.params.id);
        if (scope === 'notfound') return fail(res, '记录不存在', 404);
        if (scope === 'forbidden') return fail(res, '只能修改本人创建的数据', 403);
        const body = Object.assign({}, req.body);
        if (await needApproval(name, 'edit', req.user)) {
          await submitApproval({ module: name, action: 'edit', recordId: req.params.id, payload: body, user: req.user });
          return ok(res, { pending: true, message: '修改已提交审批，等待通过后生效' });
        }
        const r = await executeWrite('edit', name, req.params.id, body, req.user.id);
        ok(res, r);
      } catch (e) { fail(res, e.message, 500); }
    });

    // 删除（可能走审批）
    router.delete('/:id', authRequired, requirePerm(`${name}:delete`), async (req, res) => {
      try {
        const scope = await ensureScope(req, req.params.id);
        if (scope === 'notfound') return fail(res, '记录不存在', 404);
        if (scope === 'forbidden') return fail(res, '只能删除本人创建的数据', 403);
        if (await needApproval(name, 'delete', req.user)) {
          await submitApproval({ module: name, action: 'delete', recordId: req.params.id, payload: {}, user: req.user });
          return ok(res, { pending: true, message: '删除已提交审批，等待通过后生效' });
        }
        await executeWrite('delete', name, req.params.id, {}, req.user.id);
        ok(res, null);
      } catch (e) { fail(res, e.message, 500); }
    });

    app.use(`/api/${name}`, router);
  });
}

module.exports = { registerBusinessRoutes };
