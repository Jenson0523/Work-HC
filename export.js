/**
 * 导出路由（从 MySQL 读取）
 *   GET /api/export/:module?format=excel|word   需要 <module>:export 权限
 * Excel 用 exceljs 生成（带主题样式），Word 用 HTML-based .doc（微信可直接打开）
 *
 * 如需调整导出的列与表头，改下方 EXPORT_COLUMNS 即可。
 */
const ExcelJS = require('exceljs');
const { query } = require('./config/db');
const { TABLES } = require('./config/tables');
const { authRequired, requirePerm } = require('./middleware/auth');

// ── 各模块导出列：{ key, label, type? }  type: number|date|datetime|exit ──
const EXPORT_COLUMNS = {
  enterprises: { title: '企业信息表', cols: [
    { key: 'serial_no', label: '建档编号' }, { key: 'company_name', label: '企业名称' },
    { key: 'credit_code', label: '统一社会信用代码' }, { key: 'legal_rep', label: '法定代表人' },
    { key: 'reg_address', label: '注册地址' }, { key: 'phone', label: '联系电话' },
    { key: 'bank_name', label: '开户银行' }, { key: 'bank_account', label: '银行账号' },
    { key: 'notes', label: '备注' }, { key: 'created_at', label: '登记时间', type: 'datetime' },
  ]},
  projects: { title: '项目档案表', cols: [
    { key: 'serial_no', label: '流水号' }, { key: 'project_name', label: '项目名称' },
    { key: 'company_name', label: '所属企业' }, { key: 'location', label: '项目地点' },
    { key: 'main_content', label: '主要工程内容' }, { key: 'status', label: '项目状态' },
    { key: 'start_date', label: '开工日期' }, { key: 'planned_end_date', label: '计划完工' },
    { key: 'manager', label: '项目负责人' }, { key: 'manager_phone', label: '联系电话' }, { key: 'notes', label: '备注' },
  ]},
  teams: { title: '班组信息表', cols: [
    { key: 'serial_no', label: '流水号' }, { key: 'team_name', label: '班组名称' },
    { key: 'company_name', label: '所属企业' }, { key: 'project_name', label: '所属项目' },
    { key: 'team_type', label: '班组类型' }, { key: 'team_leader', label: '班组组长' },
    { key: 'site_manager', label: '现场管理员' }, { key: 'contact', label: '联系人' },
    { key: 'contact_phone', label: '联系电话' }, { key: 'notes', label: '备注' },
  ]},
  machinery: { title: '机械进场表', cols: [
    { key: 'entry_id', label: '进场标识' }, { key: 'device_type', label: '设备类型' },
    { key: 'ownership', label: '权属' }, { key: 'partner_name', label: '合作单位' },
    { key: 'driver', label: '使用人/司机' }, { key: 'project_name', label: '所属项目' },
    { key: 'team_name', label: '所属班组' }, { key: 'origin_point', label: '当前起运点' },
    { key: 'entry_datetime', label: '进场日期', type: 'date' }, { key: 'is_exited', label: '状态', type: 'exit' },
    { key: 'operator', label: '经办人' },
  ]},
  machinery_transfer: { title: '转运点申请表', cols: [
    { key: 'transfer_id', label: '申请标识' }, { key: 'machinery_entry_id', label: '机械进场号' },
    { key: 'device_type', label: '设备类型' }, { key: 'driver', label: '司机' },
    { key: 'current_origin', label: '当前起运点' }, { key: 'apply_new_origin', label: '申请转换起运点' },
    { key: 'status', label: '审批状态' }, { key: 'notes', label: '备注' },
  ]},
  machinery_supplement: { title: '机械基础补录表', cols: [
    { key: 'supplement_id', label: '补录标识' }, { key: 'machinery_entry_id', label: '机械进场号' },
    { key: 'device_type', label: '设备类型' }, { key: 'driver', label: '司机' },
    { key: 'invoice_attachment', label: '发票' }, { key: 'contract_attachment', label: '合同' },
    { key: 'insurance_attachment', label: '保险单' }, { key: 'license_attachment', label: '行驶证' }, { key: 'notes', label: '备注' },
  ]},
  machinery_exit: { title: '机械退场表', cols: [
    { key: 'exit_id', label: '退场标识' }, { key: 'machinery_entry_id', label: '机械进场号' },
    { key: 'mine', label: '矿山' }, { key: 'project_name', label: '所属项目' },
    { key: 'exit_time', label: '退场时间', type: 'datetime' }, { key: 'reason', label: '退场原因' }, { key: 'notes', label: '备注' },
  ]},
  attendance_logs: { title: '在岗日志表', cols: [
    { key: 'log_id', label: '打卡标识' }, { key: 'machinery_entry_id', label: '机械进场号' },
    { key: 'device_type', label: '设备类型' }, { key: 'driver', label: '司机' },
    { key: 'checkin_type', label: '打卡类型' }, { key: 'checkin_time', label: '打卡时间', type: 'datetime' },
    { key: 'is_exited', label: '机械状态', type: 'exit' },
  ]},
  fuel_receipts: { title: '油料入库表', cols: [
    { key: 'receipt_no', label: '入库单号' }, { key: 'operator', label: '经办人' },
    { key: 'company_name', label: '所属公司' }, { key: 'project_name', label: '所属项目' },
    { key: 'supplier', label: '油料供应方' }, { key: 'fuel_depot', label: '入库油库' },
    { key: 'fuel_type', label: '油品类型' }, { key: 'vehicle_plate', label: '运输车牌' },
    { key: 'total_volume', label: '入库总量(L)', type: 'number' }, { key: 'acceptance_method', label: '验收方式' },
    { key: 'receipt_time', label: '入库时间', type: 'datetime' },
  ]},
  fuel_measurements: { title: '油量计量表', cols: [
    { key: 'measure_id', label: '计量标识' }, { key: 'machinery_entry_id', label: '机械进场号' },
    { key: 'vehicle_plate', label: '车牌号' }, { key: 'device_type', label: '设备类型' },
    { key: 'device_name', label: '设备名称' }, { key: 'driver', label: '司机' },
    { key: 'fuel_depot', label: '加油油库' }, { key: 'fuel_amount', label: '加油量(L)', type: 'number' }, { key: 'notes', label: '备注' },
  ]},
  project_measurements: { title: '工程计量表', cols: [
    { key: 'measure_id', label: '计量标识' }, { key: 'machinery_entry_id', label: '机械进场号' },
    { key: 'unload_point', label: '卸货点' }, { key: 'vehicle_plate', label: '车牌号码' },
    { key: 'volume', label: '工程量', type: 'number' }, { key: 'unit', label: '单位' },
    { key: 'measure_time', label: '计量时间', type: 'datetime' }, { key: 'notes', label: '备注' },
  ]},
  finance_transactions: { title: '财务收支表', cols: [
    { key: 'transaction_no', label: '收支单号' }, { key: 'trans_type', label: '类型' },
    { key: 'operator', label: '经办人' }, { key: 'company_name', label: '所属公司' },
    { key: 'department', label: '所属部门' }, { key: 'summary', label: '摘要' },
    { key: 'category', label: '项目类别' }, { key: 'amount', label: '金额(元)', type: 'number' },
    { key: 'amount_cny', label: '大写金额' }, { key: 'transaction_date', label: '经办日期' }, { key: 'notes', label: '备注' },
  ]},
  finance_accounts: { title: '财务核算表', cols: [
    { key: 'account_no', label: '核算单号' }, { key: 'operator', label: '经办人' },
    { key: 'company_name', label: '所属公司' }, { key: 'summary', label: '摘要' },
    { key: 'category', label: '项目类别' }, { key: 'project_name', label: '所属项目' },
    { key: 'team_name', label: '施工班组' }, { key: 'construction_type', label: '施工类别' },
    { key: 'account_type', label: '核算类别' }, { key: 'amount', label: '金额(元)', type: 'number' },
    { key: 'status', label: '审核状态' }, { key: 'apply_date', label: '申请日期' },
  ]},
  finance_bookkeeping: { title: '财务记账表', cols: [
    { key: 'book_no', label: '记账单号' }, { key: 'account_type', label: '类型' },
    { key: 'operator', label: '经办人' }, { key: 'company_name', label: '所属公司' },
    { key: 'summary', label: '摘要' }, { key: 'amount', label: '金额(元)', type: 'number' },
    { key: 'balance', label: '余额(元)', type: 'number' }, { key: 'project_name', label: '关联项目' }, { key: 'book_date', label: '记账日期' },
  ]},
};

// 取全量数据（含关联名称）
async function getEnrichedRows(name) {
  const t = TABLES[name];
  const rels = t.columns.filter(c => c.relation);
  const selects = ['t.*', ...rels.map(c => `rel_${c.relation.table}.${c.relation.labelField} AS ${c.relation.as}`)];
  const joins = rels.map(c => `LEFT JOIN \`${c.relation.table}\` rel_${c.relation.table} ON t.\`${c.name}\`=rel_${c.relation.table}.id`);
  return query(`SELECT ${selects.join(', ')} FROM \`${name}\` t ${joins.join(' ')} ORDER BY t.id DESC`);
}

function fmtCell(val, type) {
  if (val === null || val === undefined || val === '') return '';
  if (type === 'datetime') return String(val).replace('T', ' ').substring(0, 16);
  if (type === 'date') return String(val).substring(0, 10);
  if (type === 'exit') return (val === 1 || val === '1') ? '已退场' : '在场';
  if (type === 'number') return Number(val);
  return val;
}

async function buildExcel(name) {
  const conf = EXPORT_COLUMNS[name];
  const rows = await getEnrichedRows(name);
  const wb = new ExcelJS.Workbook();
  wb.creator = '助企腾飞管理系统';
  const ws = wb.addWorksheet(conf.title, { views: [{ state: 'frozen', ySplit: 3 }] });
  const lastCol = ws.getColumn(conf.cols.length).letter;

  ws.mergeCells(`A1:${lastCol}1`);
  const tc = ws.getCell('A1');
  tc.value = `助企腾飞 · ${conf.title}`;
  tc.font = { name: '微软雅黑', size: 18, bold: true, color: { argb: 'FF1A1F36' } };
  tc.alignment = { vertical: 'middle', horizontal: 'center' };
  ws.getRow(1).height = 34;

  ws.mergeCells(`A2:${lastCol}2`);
  const sc = ws.getCell('A2');
  sc.value = `导出时间：${new Date().toLocaleString('zh-CN')}    共 ${rows.length} 条记录`;
  sc.font = { name: '微软雅黑', size: 10, color: { argb: 'FF8A94A6' } };
  sc.alignment = { vertical: 'middle', horizontal: 'right' };
  ws.getRow(2).height = 20;

  const hr = ws.getRow(3);
  conf.cols.forEach((c, i) => {
    const cell = hr.getCell(i + 1);
    cell.value = c.label;
    cell.font = { name: '微软雅黑', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B5BDB' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = { top: { style: 'thin', color: { argb: 'FFD0D5DD' } }, bottom: { style: 'thin', color: { argb: 'FFD0D5DD' } }, left: { style: 'thin', color: { argb: 'FFD0D5DD' } }, right: { style: 'thin', color: { argb: 'FFD0D5DD' } } };
  });
  hr.height = 26;

  rows.forEach((r, ri) => {
    const row = ws.getRow(ri + 4);
    conf.cols.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      cell.value = fmtCell(r[c.key], c.type);
      cell.font = { name: '微软雅黑', size: 10, color: { argb: 'FF333333' } };
      cell.alignment = { vertical: 'middle', horizontal: c.type === 'number' ? 'right' : 'left', wrapText: true };
      if (ri % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F7FB' } };
      cell.border = { bottom: { style: 'thin', color: { argb: 'FFEAECF0' } }, right: { style: 'thin', color: { argb: 'FFEAECF0' } } };
      if (c.type === 'number') cell.numFmt = '#,##0.00';
    });
    row.height = 22;
  });

  conf.cols.forEach((c, i) => {
    let maxLen = c.label.length * 2.2;
    rows.forEach(r => {
      const v = String(fmtCell(r[c.key], c.type) ?? '');
      let len = 0;
      for (const ch of v) len += ch.charCodeAt(0) > 255 ? 2 : 1;
      if (len > maxLen) maxLen = len;
    });
    ws.getColumn(i + 1).width = Math.min(Math.max(maxLen + 2, 10), 42);
  });

  return wb.xlsx.writeBuffer();
}

async function buildWordHtml(name) {
  const conf = EXPORT_COLUMNS[name];
  const rows = await getEnrichedRows(name);
  const now = new Date().toLocaleString('zh-CN');
  const ths = conf.cols.map(c => `<th>${c.label}</th>`).join('');
  const trs = rows.map(r => {
    const tds = conf.cols.map(c => {
      let v = fmtCell(r[c.key], c.type);
      if (c.type === 'number' && v !== '') v = Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 2 });
      return `<td>${v === '' || v === undefined ? '-' : v}</td>`;
    }).join('');
    return `<tr>${tds}</tr>`;
  }).join('');

  return `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${conf.title}</title><style>
  body{font-family:'微软雅黑',sans-serif}
  h1{font-size:22px;color:#1a1f36;text-align:center;margin-bottom:4px}
  .sub{text-align:center;color:#8a94a6;font-size:11px;margin-bottom:16px}
  table{border-collapse:collapse;width:100%}
  th{background:#3b5bdb;color:#fff;font-size:11px;padding:8px 6px;border:1px solid #d0d5dd}
  td{font-size:10px;padding:6px;border:1px solid #eaecf0;color:#333}
  tr:nth-child(even) td{background:#f5f7fb}
  </style></head><body>
  <h1>助企腾飞 · ${conf.title}</h1>
  <div class="sub">导出时间：${now}　共 ${rows.length} 条记录</div>
  <table><thead><tr>${ths}</tr></thead><tbody>${trs || `<tr><td colspan="${conf.cols.length}" style="text-align:center;padding:20px">暂无数据</td></tr>`}</tbody></table>
  </body></html>`;
}

function registerExportRoutes(app) {
  app.get('/api/export/:module', authRequired, (req, res, next) => {
    // 动态权限：<module>:export
    if (!EXPORT_COLUMNS[req.params.module]) return res.status(404).json({ success: false, message: '该模块不支持导出' });
    return requirePerm(`${req.params.module}:export`)(req, res, next);
  }, async (req, res) => {
    const { module } = req.params;
    const format = req.query.format || 'excel';
    const conf = EXPORT_COLUMNS[module];
    const fileBase = encodeURIComponent(`${conf.title}_${Date.now()}`);
    try {
      if (format === 'word') {
        const html = await buildWordHtml(module);
        res.setHeader('Content-Type', 'application/msword');
        res.setHeader('Content-Disposition', `attachment; filename=${fileBase}.doc`);
        return res.send('﻿' + html);
      } else {
        const buffer = await buildExcel(module);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=${fileBase}.xlsx`);
        return res.send(Buffer.from(buffer));
      }
    } catch (e) {
      console.error('导出失败', e);
      res.status(500).json({ success: false, message: '导出失败：' + e.message });
    }
  });
}

module.exports = { registerExportRoutes };
