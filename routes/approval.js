/**
 * 审批流路由
 * ───────────────────────────────────────────────
 * 设计（对应需求②"超管按模块配置"）：
 *   - 超管在"审批配置"为每个业务模块设置：是否启用审批、哪些操作(增/改/删)需审批、审批角色
 *   - 普通用户对"需审批"的操作，不直接落库，而是生成一条"审批单"(pending)
 *   - 审批角色的人在"审批中心"通过/驳回；通过后才真正执行该操作
 *   - 超级主管理员的操作豁免审批（直接执行）
 *
 * 对外提供：
 *   registerApprovalRoutes(app)  注册路由
 *   needApproval(module,action,user)  business.js 写操作前调用，判断是否要走审批
 *   submitApproval({...})            business.js 创建审批单
 */
const { query, queryOne } = require('../config/db');
const { TABLES } = require('../config/tables');
const { BIZ_MODULES } = require('../config/permissions');
const { authRequired, requireSuper } = require('../middleware/auth');
const { executeWrite } = require('../lib/writeExec');
const { ok, fail, now } = require('../lib/helpers');

// 审批只针对写操作
const APPROVAL_ACTIONS = [
  { key: 'create', name: '新增' },
  { key: 'edit', name: '修改' },
  { key: 'delete', name: '删除' },
];
const ACTION_CN = { create: '新增', edit: '修改', delete: '删除' };

function parseActions(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') { try { return JSON.parse(v); } catch (e) { return []; } }
  return [];
}

// 该操作是否需要审批
async function needApproval(module, action, user) {
  if (user && user.is_super) return false;           // 超管豁免
  const cfg = await queryOne('SELECT * FROM approval_config WHERE module=?', [module]);
  if (!cfg || !cfg.enabled) return false;
  return parseActions(cfg.need_actions).includes(action);
}

// 生成审批单摘要（便于审批人识别）
function genSummary(module, action, payload) {
  const label = TABLES[module] ? TABLES[module].label : module;
  const key = payload.company_name || payload.project_name || payload.team_name
    || payload.summary || payload.operator || payload.device_type || payload.machinery_entry_id || '';
  return `${label} · ${ACTION_CN[action] || action}${key ? ' · ' + key : ''}`;
}

// 创建审批单
async function submitApproval({ module, action, recordId, payload, user }) {
  const cfg = await queryOne('SELECT approver_role_id FROM approval_config WHERE module=?', [module]);
  const approverRole = cfg ? cfg.approver_role_id : null;
  const summary = genSummary(module, action, payload || {});
  await query(
    `INSERT INTO approval_requests
       (module, action, record_id, payload, summary, applicant_id, applicant_name, approver_role_id, status)
     VALUES (?,?,?,?,?,?,?,?,'pending')`,
    [module, action, recordId || null, JSON.stringify(payload || {}), summary, user.id, user.name || user.username, approverRole]
  );
  return summary;
}

function registerApprovalRoutes(app) {
  // ── 审批配置：列出所有业务模块的配置（超管）──
  app.get('/api/approval/config', authRequired, requireSuper, async (req, res) => {
    try {
      const cfgs = await query('SELECT * FROM approval_config');
      const map = {}; cfgs.forEach(c => map[c.module] = c);
      const roles = await query('SELECT id, name FROM roles');
      const roleMap = {}; roles.forEach(r => roleMap[r.id] = r.name);
      const modules = BIZ_MODULES.map(m => {
        const c = map[m] || {};
        return {
          module: m,
          label: TABLES[m] ? TABLES[m].label : m,
          enabled: c.enabled ? 1 : 0,
          need_actions: parseActions(c.need_actions),
          approver_role_id: c.approver_role_id || null,
          approver_role_name: c.approver_role_id ? (roleMap[c.approver_role_id] || '') : '',
        };
      });
      ok(res, { modules, actions: APPROVAL_ACTIONS, roles });
    } catch (e) { fail(res, e.message, 500); }
  });

  // ── 保存某模块审批配置（超管）──
  app.put('/api/approval/config/:module', authRequired, requireSuper, async (req, res) => {
    const { enabled, need_actions, approver_role_id } = req.body;
    try {
      await query(
        `INSERT INTO approval_config (module, enabled, need_actions, approver_role_id) VALUES (?,?,?,?)
         ON DUPLICATE KEY UPDATE enabled=VALUES(enabled), need_actions=VALUES(need_actions), approver_role_id=VALUES(approver_role_id)`,
        [req.params.module, enabled ? 1 : 0, JSON.stringify(need_actions || []), approver_role_id || null]
      );
      ok(res, null);
    } catch (e) { fail(res, e.message, 500); }
  });

  // ── 审批单列表：type=todo(待我审批) / mine(我发起的) ──
  app.get('/api/approval/requests', authRequired, async (req, res) => {
    try {
      const type = req.query.type || 'todo';
      const where = [], params = [];
      if (type === 'mine') {
        where.push('applicant_id=?'); params.push(req.user.id);
      } else { // todo
        where.push("status='pending'");
        if (!req.user.is_super) { where.push('approver_role_id=?'); params.push(req.user.role_id); }
      }
      if (req.query.status) { where.push('status=?'); params.push(req.query.status); }
      const rows = await query(
        `SELECT * FROM approval_requests ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC LIMIT 100`,
        params
      );
      rows.forEach(r => {
        r.module_label = TABLES[r.module] ? TABLES[r.module].label : r.module;
        r.action_cn = ACTION_CN[r.action] || r.action;
      });
      ok(res, { rows, total: rows.length });
    } catch (e) { fail(res, e.message, 500); }
  });

  // ── 待我审批数量（红点）──
  app.get('/api/approval/pending-count', authRequired, async (req, res) => {
    try {
      let sql = "SELECT COUNT(*) c FROM approval_requests WHERE status='pending'";
      const params = [];
      if (!req.user.is_super) { sql += ' AND approver_role_id=?'; params.push(req.user.role_id); }
      const r = await queryOne(sql, params);
      ok(res, { count: r.c });
    } catch (e) { fail(res, e.message, 500); }
  });

  // 校验当前用户能否审批该单
  function canReview(user, reqRow) {
    return user.is_super || user.role_id === reqRow.approver_role_id;
  }

  // ── 通过 ──
  app.post('/api/approval/requests/:id/approve', authRequired, async (req, res) => {
    try {
      const r = await queryOne('SELECT * FROM approval_requests WHERE id=?', [req.params.id]);
      if (!r) return fail(res, '审批单不存在', 404);
      if (r.status !== 'pending') return fail(res, '该申请已处理');
      if (!canReview(req.user, r)) return fail(res, '您不是该模块的审批人', 403);
      let payload = r.payload;
      if (typeof payload === 'string') { try { payload = JSON.parse(payload); } catch (e) { payload = {}; } }
      // 真正执行原操作
      await executeWrite(r.action, r.module, r.record_id, payload, r.applicant_id);
      await query(
        'UPDATE approval_requests SET status=?, review_comment=?, reviewer_id=?, reviewer_name=?, reviewed_at=? WHERE id=?',
        ['approved', req.body.comment || '', req.user.id, req.user.name || req.user.username, now(), req.params.id]
      );
      ok(res, null);
    } catch (e) { fail(res, '执行失败：' + e.message, 500); }
  });

  // ── 驳回 ──
  app.post('/api/approval/requests/:id/reject', authRequired, async (req, res) => {
    try {
      const r = await queryOne('SELECT * FROM approval_requests WHERE id=?', [req.params.id]);
      if (!r) return fail(res, '审批单不存在', 404);
      if (r.status !== 'pending') return fail(res, '该申请已处理');
      if (!canReview(req.user, r)) return fail(res, '您不是该模块的审批人', 403);
      await query(
        'UPDATE approval_requests SET status=?, review_comment=?, reviewer_id=?, reviewer_name=?, reviewed_at=? WHERE id=?',
        ['rejected', req.body.comment || '', req.user.id, req.user.name || req.user.username, now(), req.params.id]
      );
      ok(res, null);
    } catch (e) { fail(res, e.message, 500); }
  });
}

module.exports = { registerApprovalRoutes, needApproval, submitApproval };
