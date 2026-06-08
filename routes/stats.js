/**
 * 统计与分析路由
 *   GET /api/dashboard          首页概览（登录即可看）
 *   GET /api/finance_analytics  财务分析（需 finance_transactions:view 权限）
 */
const { query, queryOne } = require('../config/db');
const { authRequired, requirePerm } = require('../middleware/auth');
const { ok, fail, today } = require('../lib/helpers');

async function dashboard() {
  const c = async (sql, p = []) => (await queryOne(sql, p)).v;
  const enterprises = await c('SELECT COUNT(*) v FROM enterprises');
  const projects    = await c('SELECT COUNT(*) v FROM projects');
  const teams       = await c('SELECT COUNT(*) v FROM teams');
  const machinery   = await c('SELECT COUNT(*) v FROM machinery');
  const activeMachinery = await c('SELECT COUNT(*) v FROM machinery WHERE is_exited=0');
  const todayCheckin = await c('SELECT COUNT(*) v FROM attendance_logs WHERE checkin_time LIKE ?', [today() + '%']);
  const income  = await c("SELECT COALESCE(SUM(amount),0) v FROM finance_transactions WHERE trans_type='收入'");
  const expense = await c("SELECT COALESCE(SUM(amount),0) v FROM finance_transactions WHERE trans_type='支出'");

  const recentProjects = await query(
    `SELECT p.*, e.company_name FROM projects p LEFT JOIN enterprises e ON p.enterprise_id=e.id ORDER BY p.id DESC LIMIT 6`
  );
  const recentTransactions = await query(
    `SELECT * FROM finance_transactions ORDER BY id DESC LIMIT 6`
  );

  return {
    enterprises, projects, teams, machinery, activeMachinery, todayCheckin,
    income: +income, expense: +expense, balance: +income - +expense,
    recentProjects, recentTransactions,
  };
}

async function financeAnalytics() {
  const inc = await queryOne("SELECT COALESCE(SUM(amount),0) v, COUNT(*) c FROM finance_transactions WHERE trans_type='收入'");
  const exp = await queryOne("SELECT COALESCE(SUM(amount),0) v, COUNT(*) c FROM finance_transactions WHERE trans_type='支出'");
  const income = +inc.v, expense = +exp.v;

  // 按类别（收入/支出）
  const catRows = await query(
    `SELECT COALESCE(NULLIF(category,''),'未分类') category, trans_type, SUM(amount) total
     FROM finance_transactions GROUP BY category, trans_type`
  );
  const catMap = {};
  catRows.forEach(r => {
    if (!catMap[r.category]) catMap[r.category] = { category: r.category, income: 0, expense: 0 };
    if (r.trans_type === '收入') catMap[r.category].income += +r.total;
    else catMap[r.category].expense += +r.total;
  });
  const byCategory = Object.values(catMap).sort((a, b) => (b.income + b.expense) - (a.income + a.expense));
  const expenseByCat = byCategory.filter(c => c.expense > 0).map(c => ({ name: c.category, value: c.expense })).sort((a, b) => b.value - a.value);

  // 月度
  const monRows = await query(
    `SELECT LEFT(COALESCE(NULLIF(transaction_date,''), created_at),7) month, trans_type, SUM(amount) total
     FROM finance_transactions GROUP BY month, trans_type ORDER BY month`
  );
  const monMap = {};
  monRows.forEach(r => {
    if (!r.month) return;
    if (!monMap[r.month]) monMap[r.month] = { month: r.month, income: 0, expense: 0 };
    if (r.trans_type === '收入') monMap[r.month].income += +r.total;
    else monMap[r.month].expense += +r.total;
  });
  const monthly = Object.values(monMap).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);

  // 项目核算金额
  const projRows = await query(
    `SELECT COALESCE(p.project_name,'未关联项目') name, SUM(a.amount) amount
     FROM finance_accounts a LEFT JOIN projects p ON a.project_id=p.id
     GROUP BY name ORDER BY amount DESC LIMIT 6`
  );
  const byProject = projRows.map(r => ({ name: r.name, amount: +r.amount }));

  return {
    income, expense, balance: income - expense,
    incomeCount: inc.c, expenseCount: exp.c, txnCount: inc.c + exp.c,
    avgIncome: inc.c ? income / inc.c : 0,
    byCategory, expenseByCat, monthly, byProject,
  };
}

function registerStatsRoutes(app) {
  app.get('/api/dashboard', authRequired, async (req, res) => {
    try { ok(res, await dashboard()); } catch (e) { fail(res, e.message, 500); }
  });
  app.get('/api/finance_analytics', authRequired, requirePerm('finance_transactions:view'), async (req, res) => {
    try { ok(res, await financeAnalytics()); } catch (e) { fail(res, e.message, 500); }
  });
}

module.exports = { registerStatsRoutes };
