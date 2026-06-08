/**
 * 写操作执行器（被 business.js 直接调用，或被审批通过后调用）
 * 把"新增/修改/删除"的实际落库逻辑 + 业务钩子集中在这里，
 * 这样"无需审批直接执行"和"审批通过后执行"用的是同一套代码。
 */
const { query, queryOne } = require('../config/db');
const { TABLES } = require('../config/tables');
const { genSerialNo, numToChinese, now, today } = require('./helpers');

// 字段值规范化
function normalize(c, val) {
  if (val === undefined) val = null;
  if (c.number)   return (val === null || val === '') ? 0 : (parseFloat(val) || 0);
  if (c.bool)     return (val === 1 || val === '1' || val === true) ? 1 : 0;
  if (c.relation) return (val === null || val === '') ? null : (parseInt(val) || null);
  if (val === '') return null;
  return val;
}

// 通用插入
async function insertRow(name, body, userId) {
  const t = TABLES[name];
  const fields = [], qs = [], vals = [];
  if (t.serial) { fields.push(t.serial.col); qs.push('?'); vals.push(genSerialNo(t.serial.prefix)); }
  t.columns.forEach(c => { fields.push(c.name); qs.push('?'); vals.push(normalize(c, body[c.name])); });
  fields.push('created_by'); qs.push('?'); vals.push(userId || null);
  const sql = `INSERT INTO \`${name}\` (${fields.map(f => '`' + f + '`').join(',')}) VALUES (${qs.join(',')})`;
  const r = await query(sql, vals);
  return r.insertId;
}

// 通用更新
async function updateRow(name, id, body) {
  const t = TABLES[name];
  const sets = [], vals = [];
  t.columns.forEach(c => { sets.push('`' + c.name + '`=?'); vals.push(normalize(c, body[c.name])); });
  vals.push(id);
  await query(`UPDATE \`${name}\` SET ${sets.join(',')} WHERE id=?`, vals);
}

// 按机械进场号补全子表信息
async function enrichFromMachinery(body) {
  if (!body.machinery_entry_id) return;
  const m = await queryOne('SELECT * FROM machinery WHERE entry_id=?', [body.machinery_entry_id]);
  if (!m) return;
  if (body.is_exited === undefined || body.is_exited === null || body.is_exited === '') body.is_exited = m.is_exited;
  if (!body.device_type) body.device_type = m.device_type;
  if (!body.driver) body.driver = m.driver;
  if (!body.project_id) body.project_id = m.project_id;
  if (!body.team_id) body.team_id = m.team_id;
  if (!body.entry_datetime) body.entry_datetime = m.entry_datetime;
}

// 创建前钩子
async function beforeCreate(name, body) {
  switch (name) {
    case 'finance_transactions':
      body.transaction_date = body.transaction_date || today();
      body.trans_type = body.trans_type || '支出';
      body.amount_cny = numToChinese(body.amount);
      break;
    case 'finance_accounts':
      body.apply_date = body.apply_date || today();
      body.status = body.status || '待审核';
      break;
    case 'finance_bookkeeping': {
      body.book_date = body.book_date || today();
      body.account_type = body.account_type || '支出';
      const last = await queryOne('SELECT balance FROM finance_bookkeeping ORDER BY id DESC LIMIT 1');
      const lastBal = last ? parseFloat(last.balance) : 0;
      const amt = parseFloat(body.amount) || 0;
      body.balance = body.account_type === '收入' ? lastBal + amt : lastBal - amt;
      break;
    }
    case 'machinery':
      body.entry_datetime = body.entry_datetime || today();
      body.checkin_time = now();
      if (body.is_exited === undefined) body.is_exited = 0;
      break;
    case 'machinery_transfer':
      await enrichFromMachinery(body);
      body.status = body.status || '待审批';
      break;
    case 'machinery_supplement':
      await enrichFromMachinery(body);
      break;
    case 'machinery_exit':
      await enrichFromMachinery(body);
      body.exit_time = body.exit_time || now();
      body.is_exited = 1;
      break;
    case 'attendance_logs':
      await enrichFromMachinery(body);
      body.checkin_time = body.checkin_time || now();
      body.checkin_type = body.checkin_type || '上班';
      break;
    case 'fuel_measurements':
      await enrichFromMachinery(body);
      break;
    case 'project_measurements':
      await enrichFromMachinery(body);
      body.measure_time = body.measure_time || now();
      body.unit = body.unit || '方';
      break;
    case 'fuel_receipts':
      body.receipt_time = body.receipt_time || now();
      break;
  }
}

// 创建后钩子（联动）
async function afterCreate(name, body) {
  if (name === 'machinery_exit' && body.machinery_entry_id) {
    await query('UPDATE machinery SET is_exited=1 WHERE entry_id=?', [body.machinery_entry_id]);
  }
  if (name === 'attendance_logs' && body.machinery_entry_id) {
    await query('UPDATE machinery SET checkin_time=? WHERE entry_id=?', [body.checkin_time, body.machinery_entry_id]);
  }
}

async function beforeUpdate(name, body) {
  if (name === 'finance_transactions') body.amount_cny = numToChinese(body.amount);
}

/**
 * 真正执行写操作
 * @param action  create | edit | delete
 * @param name    表名
 * @param recordId 记录id（edit/delete 用）
 * @param body    数据（create/edit 用）
 * @param userId  操作人
 */
async function executeWrite(action, name, recordId, body, userId) {
  if (action === 'create') {
    await beforeCreate(name, body);
    const id = await insertRow(name, body, userId);
    await afterCreate(name, body);
    return { id };
  }
  if (action === 'edit') {
    await beforeUpdate(name, body);
    await updateRow(name, recordId, body);
    return { id: recordId };
  }
  if (action === 'delete') {
    await query(`DELETE FROM \`${name}\` WHERE id=?`, [recordId]);
    return null;
  }
  throw new Error('未知操作类型：' + action);
}

module.exports = { executeWrite, normalize, insertRow, updateRow };
