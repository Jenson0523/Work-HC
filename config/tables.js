/**
 * 业务表单一数据源：
 *   - 建表 SQL（init-db 使用）
 *   - CRUD 字段白名单 / 搜索字段 / 关联(join) / 数字字段
 * 通用列由系统自动追加：id, [serial], created_by, created_at, updated_at
 * 日期类字段统一用 VARCHAR(40) 存字符串，规避时区/格式问题。
 */

const TABLES = {
  // ───────── 一、客户管理 ─────────
  enterprises: {
    label: '企业信息', serial: { col: 'serial_no', prefix: 'QY' },
    columns: [
      { name: 'company_name', sql: 'VARCHAR(200) NOT NULL', search: true, required: true },
      { name: 'credit_code',  sql: 'VARCHAR(50)',  search: true },
      { name: 'legal_rep',    sql: 'VARCHAR(50)',  search: true },
      { name: 'reg_address',  sql: 'VARCHAR(255)' },
      { name: 'phone',        sql: 'VARCHAR(30)',  search: true },
      { name: 'bank_name',    sql: 'VARCHAR(100)' },
      { name: 'bank_account', sql: 'VARCHAR(50)' },
      { name: 'attachments',  sql: 'TEXT' },
      { name: 'notes',        sql: 'VARCHAR(500)' },
    ],
  },
  projects: {
    label: '项目档案', serial: { col: 'serial_no', prefix: 'XM' },
    columns: [
      { name: 'project_name',     sql: 'VARCHAR(200) NOT NULL', search: true, required: true },
      { name: 'enterprise_id',    sql: 'INT', relation: { table: 'enterprises', labelField: 'company_name', as: 'company_name' } },
      { name: 'location',         sql: 'VARCHAR(200)', search: true },
      { name: 'main_content',     sql: 'TEXT' },
      { name: 'start_date',       sql: 'VARCHAR(40)' },
      { name: 'planned_end_date', sql: 'VARCHAR(40)' },
      { name: 'status',           sql: "VARCHAR(20) DEFAULT '进行中'" },
      { name: 'manager',          sql: 'VARCHAR(50)', search: true },
      { name: 'manager_phone',    sql: 'VARCHAR(30)' },
      { name: 'notes',            sql: 'VARCHAR(500)' },
    ],
  },
  teams: {
    label: '班组信息', serial: { col: 'serial_no', prefix: 'BZ' },
    columns: [
      { name: 'team_name',     sql: 'VARCHAR(100) NOT NULL', search: true, required: true },
      { name: 'enterprise_id', sql: 'INT', relation: { table: 'enterprises', labelField: 'company_name', as: 'company_name' } },
      { name: 'project_id',    sql: 'INT', relation: { table: 'projects', labelField: 'project_name', as: 'project_name' } },
      { name: 'team_type',     sql: 'VARCHAR(50)' },
      { name: 'team_leader',   sql: 'VARCHAR(50)', search: true },
      { name: 'site_manager',  sql: 'VARCHAR(50)' },
      { name: 'contact',       sql: 'VARCHAR(50)' },
      { name: 'contact_phone', sql: 'VARCHAR(30)', search: true },
      { name: 'notes',         sql: 'VARCHAR(500)' },
    ],
  },

  // ───────── 二、资产管理 ─────────
  machinery: {
    label: '机械进场', serial: { col: 'entry_id', prefix: 'JC' },
    columns: [
      { name: 'operator',       sql: 'VARCHAR(50)' },
      { name: 'device_type',    sql: 'VARCHAR(100) NOT NULL', search: true, required: true },
      { name: 'ownership',      sql: 'VARCHAR(20)' },
      { name: 'partner_name',   sql: 'VARCHAR(200)', search: true },
      { name: 'project_id',     sql: 'INT', relation: { table: 'projects', labelField: 'project_name', as: 'project_name' } },
      { name: 'team_id',        sql: 'INT', relation: { table: 'teams', labelField: 'team_name', as: 'team_name' } },
      { name: 'driver',         sql: 'VARCHAR(50)', search: true },
      { name: 'origin_point',   sql: 'VARCHAR(100)' },
      { name: 'entry_datetime', sql: 'VARCHAR(40)' },
      { name: 'is_exited',      sql: 'TINYINT DEFAULT 0', bool: true },
      { name: 'checkin_time',   sql: 'VARCHAR(40)' },
      { name: 'attachments',    sql: 'TEXT' },
      { name: 'notes',          sql: 'VARCHAR(500)' },
    ],
  },
  machinery_transfer: {
    label: '转运点申请', serial: { col: 'transfer_id', prefix: 'ZY' },
    columns: [
      { name: 'machinery_entry_id', sql: 'VARCHAR(40)', search: true },
      { name: 'is_exited',      sql: 'TINYINT DEFAULT 0', bool: true },
      { name: 'device_type',    sql: 'VARCHAR(100)' },
      { name: 'project_id',     sql: 'INT', relation: { table: 'projects', labelField: 'project_name', as: 'project_name' } },
      { name: 'team_id',        sql: 'INT', relation: { table: 'teams', labelField: 'team_name', as: 'team_name' } },
      { name: 'driver',         sql: 'VARCHAR(50)', search: true },
      { name: 'current_origin', sql: 'VARCHAR(100)' },
      { name: 'apply_new_origin', sql: 'VARCHAR(100)', required: true },
      { name: 'status',         sql: "VARCHAR(20) DEFAULT '待审批'" },
      { name: 'notes',          sql: 'VARCHAR(500)' },
    ],
  },
  machinery_supplement: {
    label: '机械基础补录', serial: { col: 'supplement_id', prefix: 'BL' },
    columns: [
      { name: 'machinery_entry_id',   sql: 'VARCHAR(40)', search: true },
      { name: 'device_type',          sql: 'VARCHAR(100)' },
      { name: 'driver',               sql: 'VARCHAR(50)', search: true },
      { name: 'invoice_attachment',   sql: 'TEXT' },
      { name: 'contract_attachment',  sql: 'TEXT' },
      { name: 'insurance_attachment', sql: 'TEXT' },
      { name: 'license_attachment',   sql: 'TEXT' },
      { name: 'notes',                sql: 'VARCHAR(500)' },
    ],
  },
  machinery_exit: {
    label: '机械退场', serial: { col: 'exit_id', prefix: 'TC' },
    columns: [
      { name: 'machinery_entry_id', sql: 'VARCHAR(40)', search: true },
      { name: 'is_exited',  sql: 'TINYINT DEFAULT 1', bool: true },
      { name: 'mine',       sql: 'VARCHAR(100)', search: true },
      { name: 'project_id', sql: 'INT', relation: { table: 'projects', labelField: 'project_name', as: 'project_name' } },
      { name: 'exit_time',  sql: 'VARCHAR(40)' },
      { name: 'reason',     sql: 'VARCHAR(255)' },
      { name: 'notes',      sql: 'VARCHAR(500)' },
    ],
  },

  // ───────── 三、生产管理 ─────────
  attendance_logs: {
    label: '在岗日志', serial: { col: 'log_id', prefix: 'DK' },
    columns: [
      { name: 'machinery_entry_id', sql: 'VARCHAR(40)', search: true },
      { name: 'is_exited',        sql: 'TINYINT DEFAULT 0', bool: true },
      { name: 'device_type',      sql: 'VARCHAR(100)', search: true },
      { name: 'driver',           sql: 'VARCHAR(50)', search: true },
      { name: 'checkin_type',     sql: "VARCHAR(10) DEFAULT '上班'" },
      { name: 'checkin_time',     sql: 'VARCHAR(40)' },
      { name: 'photo_attachment', sql: 'TEXT' },
      { name: 'notes',            sql: 'VARCHAR(500)' },
    ],
  },
  fuel_receipts: {
    label: '油料入库', serial: { col: 'receipt_no', prefix: 'YR' },
    columns: [
      { name: 'operator',          sql: 'VARCHAR(50)', search: true },
      { name: 'enterprise_id',     sql: 'INT', relation: { table: 'enterprises', labelField: 'company_name', as: 'company_name' } },
      { name: 'project_id',        sql: 'INT', relation: { table: 'projects', labelField: 'project_name', as: 'project_name' } },
      { name: 'supplier',          sql: 'VARCHAR(200)', search: true },
      { name: 'fuel_depot',        sql: 'VARCHAR(100)' },
      { name: 'fuel_type',         sql: "VARCHAR(20) DEFAULT '柴油'", search: true },
      { name: 'vehicle_plate',     sql: 'VARCHAR(20)', search: true },
      { name: 'total_volume',      sql: 'DECIMAL(15,2) DEFAULT 0', number: true },
      { name: 'receipt_time',      sql: 'VARCHAR(40)' },
      { name: 'acceptance_method', sql: 'VARCHAR(50)' },
      { name: 'doc_attachment',    sql: 'TEXT' },
      { name: 'photo_attachment',  sql: 'TEXT' },
      { name: 'notes',             sql: 'VARCHAR(500)' },
    ],
  },
  fuel_measurements: {
    label: '油量计量', serial: { col: 'measure_id', prefix: 'YJ' },
    columns: [
      { name: 'machinery_entry_id', sql: 'VARCHAR(40)', search: true },
      { name: 'is_exited',     sql: 'TINYINT DEFAULT 0', bool: true },
      { name: 'vehicle_plate', sql: 'VARCHAR(20)', search: true },
      { name: 'device_type',   sql: 'VARCHAR(100)' },
      { name: 'device_name',   sql: 'VARCHAR(100)' },
      { name: 'driver',        sql: 'VARCHAR(50)', search: true },
      { name: 'entry_datetime', sql: 'VARCHAR(40)' },
      { name: 'fuel_depot',    sql: 'VARCHAR(100)' },
      { name: 'fuel_amount',   sql: 'DECIMAL(15,2) DEFAULT 0', number: true },
      { name: 'notes',         sql: 'VARCHAR(500)' },
    ],
  },
  project_measurements: {
    label: '工程计量', serial: { col: 'measure_id', prefix: 'GJ' },
    columns: [
      { name: 'machinery_entry_id', sql: 'VARCHAR(40)', search: true },
      { name: 'unload_point',  sql: 'VARCHAR(100)', search: true },
      { name: 'is_exited',     sql: 'TINYINT DEFAULT 0', bool: true },
      { name: 'vehicle_plate', sql: 'VARCHAR(20)', search: true },
      { name: 'volume',        sql: 'DECIMAL(15,2) DEFAULT 0', number: true },
      { name: 'unit',          sql: "VARCHAR(10) DEFAULT '方'" },
      { name: 'measure_time',  sql: 'VARCHAR(40)' },
      { name: 'notes',         sql: 'VARCHAR(500)' },
    ],
  },

  // ───────── 四、财务管理 ─────────
  finance_transactions: {
    label: '财务收支', serial: { col: 'transaction_no', prefix: 'CS' },
    columns: [
      { name: 'operator',         sql: 'VARCHAR(50) NOT NULL', search: true, required: true },
      { name: 'enterprise_id',    sql: 'INT', relation: { table: 'enterprises', labelField: 'company_name', as: 'company_name' } },
      { name: 'department',       sql: 'VARCHAR(100)' },
      { name: 'summary',          sql: 'VARCHAR(255)', search: true },
      { name: 'transaction_date', sql: 'VARCHAR(40)' },
      { name: 'category',         sql: 'VARCHAR(50)', search: true },
      { name: 'trans_type',       sql: "VARCHAR(10) DEFAULT '支出'" },
      { name: 'amount',           sql: 'DECIMAL(15,2) DEFAULT 0', number: true, required: true },
      { name: 'amount_cny',       sql: 'VARCHAR(100)' },
      { name: 'notes',            sql: 'VARCHAR(500)' },
      { name: 'attachments',      sql: 'TEXT' },
    ],
  },
  finance_accounts: {
    label: '财务核算', serial: { col: 'account_no', prefix: 'HS' },
    columns: [
      { name: 'operator',          sql: 'VARCHAR(50) NOT NULL', search: true, required: true },
      { name: 'enterprise_id',     sql: 'INT', relation: { table: 'enterprises', labelField: 'company_name', as: 'company_name' } },
      { name: 'summary',           sql: 'VARCHAR(255)', search: true },
      { name: 'apply_date',        sql: 'VARCHAR(40)' },
      { name: 'category',          sql: 'VARCHAR(50)', search: true },
      { name: 'project_id',        sql: 'INT', relation: { table: 'projects', labelField: 'project_name', as: 'project_name' } },
      { name: 'team_id',           sql: 'INT', relation: { table: 'teams', labelField: 'team_name', as: 'team_name' } },
      { name: 'construction_type', sql: 'VARCHAR(50)' },
      { name: 'account_type',      sql: 'VARCHAR(50)' },
      { name: 'amount',            sql: 'DECIMAL(15,2) DEFAULT 0', number: true },
      { name: 'status',            sql: "VARCHAR(20) DEFAULT '待审核'" },
      { name: 'notes',             sql: 'VARCHAR(500)' },
      { name: 'attachments',       sql: 'TEXT' },
    ],
  },
  finance_bookkeeping: {
    label: '财务记账', serial: { col: 'book_no', prefix: 'JZ' },
    columns: [
      { name: 'operator',     sql: 'VARCHAR(50) NOT NULL', search: true, required: true },
      { name: 'enterprise_id', sql: 'INT', relation: { table: 'enterprises', labelField: 'company_name', as: 'company_name' } },
      { name: 'account_type', sql: "VARCHAR(10) DEFAULT '支出'" },
      { name: 'amount',       sql: 'DECIMAL(15,2) DEFAULT 0', number: true, required: true },
      { name: 'balance',      sql: 'DECIMAL(15,2) DEFAULT 0', number: true },
      { name: 'summary',      sql: 'VARCHAR(255)', search: true },
      { name: 'book_date',    sql: 'VARCHAR(40)' },
      { name: 'project_id',   sql: 'INT', relation: { table: 'projects', labelField: 'project_name', as: 'project_name' } },
      { name: 'notes',        sql: 'VARCHAR(500)' },
    ],
  },
};

// 生成某张表的 CREATE TABLE 语句
function buildCreateSQL(name) {
  const t = TABLES[name];
  const lines = ['  `id` INT AUTO_INCREMENT PRIMARY KEY'];
  if (t.serial) lines.push(`  \`${t.serial.col}\` VARCHAR(40) UNIQUE`);
  t.columns.forEach(c => lines.push(`  \`${c.name}\` ${c.sql}`));
  lines.push('  `created_by` INT NULL');
  lines.push('  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP');
  lines.push('  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
  return `CREATE TABLE IF NOT EXISTS \`${name}\` (\n${lines.join(',\n')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`;
}

module.exports = { TABLES, buildCreateSQL };
