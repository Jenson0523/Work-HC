/**
 * ★列表展示配置（各 Tab 页列表卡片用）
 * ───────────────────────────────────────────────
 * 决定每个模块列表里每张卡片显示哪些字段。
 *   titleField      卡片大标题用哪个字段
 *   subtitleFields  卡片中间显示的几项 { key:字段名, label:中文 }（建议≤3项）
 *   serialField     卡片底部显示的业务编号字段
 *   badgeField      右上角状态标签字段（如 status/trans_type，可不填）
 * key 必须和数据库字段名一致；关联字段(如 company_name)由后端 join 自动带出。
 * 改列表显示 = 改对应模块的这些配置。
 */
const LIST_CONFIG = {
  enterprises: {
    titleField: 'company_name',
    subtitleFields: [
      { key: 'credit_code',  label: '信用代码' },
      { key: 'legal_rep',    label: '法人' },
      { key: 'phone',        label: '电话' },
    ],
    serialField: 'serial_no',
    badgeField: null,
  },
  projects: {
    titleField: 'project_name',
    subtitleFields: [
      { key: 'company_name',  label: '所属企业' },
      { key: 'location',      label: '地点' },
      { key: 'manager',       label: '负责人' },
    ],
    serialField: 'serial_no',
    badgeField: 'status',
  },
  teams: {
    titleField: 'team_name',
    subtitleFields: [
      { key: 'project_name', label: '所属项目' },
      { key: 'team_leader',  label: '班组长' },
      { key: 'team_type',    label: '类型' },
    ],
    serialField: 'serial_no',
    badgeField: null,
  },
  machinery: {
    titleField: 'device_type',
    subtitleFields: [
      { key: 'driver',        label: '司机' },
      { key: 'project_name',  label: '项目' },
      { key: 'origin_point',  label: '起运点' },
    ],
    serialField: 'entry_id',
    badgeField: null,
    customBadge: (item) => item.is_exited ? '已退场' : '在场',
  },
  machinery_transfer: {
    titleField: 'apply_new_origin',
    subtitleFields: [
      { key: 'machinery_entry_id', label: '机械号' },
      { key: 'current_origin',     label: '当前起运点' },
      { key: 'driver',             label: '司机' },
    ],
    serialField: 'transfer_id',
    badgeField: 'status',
  },
  machinery_supplement: {
    titleField: 'machinery_entry_id',
    subtitleFields: [
      { key: 'device_type', label: '设备类型' },
      { key: 'driver',      label: '司机' },
    ],
    serialField: 'supplement_id',
    badgeField: null,
  },
  machinery_exit: {
    titleField: 'machinery_entry_id',
    subtitleFields: [
      { key: 'mine',         label: '矿山' },
      { key: 'project_name', label: '项目' },
      { key: 'exit_time',    label: '退场时间' },
    ],
    serialField: 'exit_id',
    badgeField: null,
  },
  attendance_logs: {
    titleField: 'driver',
    subtitleFields: [
      { key: 'machinery_entry_id', label: '机械号' },
      { key: 'device_type',        label: '设备类型' },
      { key: 'checkin_time',       label: '打卡时间' },
    ],
    serialField: 'log_id',
    badgeField: 'checkin_type',
  },
  fuel_receipts: {
    titleField: 'supplier',
    subtitleFields: [
      { key: 'fuel_type',    label: '油品' },
      { key: 'total_volume', label: '总量(L)' },
      { key: 'fuel_depot',   label: '油库' },
    ],
    serialField: 'receipt_no',
    badgeField: null,
  },
  fuel_measurements: {
    titleField: 'driver',
    subtitleFields: [
      { key: 'vehicle_plate', label: '车牌' },
      { key: 'fuel_depot',    label: '加油库' },
      { key: 'fuel_amount',   label: '加油量(L)' },
    ],
    serialField: 'measure_id',
    badgeField: null,
  },
  project_measurements: {
    titleField: 'machinery_entry_id',
    subtitleFields: [
      { key: 'unload_point',  label: '卸货点' },
      { key: 'vehicle_plate', label: '车牌' },
      { key: 'volume',        label: '工程量' },
    ],
    serialField: 'measure_id',
    badgeField: null,
  },
  finance_transactions: {
    titleField: 'summary',
    subtitleFields: [
      { key: 'operator',         label: '经办人' },
      { key: 'amount',           label: '金额(元)' },
      { key: 'transaction_date', label: '日期' },
    ],
    serialField: 'transaction_no',
    badgeField: 'trans_type',
  },
  finance_accounts: {
    titleField: 'summary',
    subtitleFields: [
      { key: 'operator',     label: '经办人' },
      { key: 'project_name', label: '项目' },
      { key: 'amount',       label: '金额(元)' },
    ],
    serialField: 'account_no',
    badgeField: 'status',
  },
  finance_bookkeeping: {
    titleField: 'summary',
    subtitleFields: [
      { key: 'operator', label: '经办人' },
      { key: 'amount',   label: '金额(元)' },
      { key: 'balance',  label: '余额(元)' },
    ],
    serialField: 'book_no',
    badgeField: 'account_type',
  },
};

module.exports = LIST_CONFIG;
