/**
 * ★表单字段配置（新增/编辑页 pages/form 使用）
 * ───────────────────────────────────────────────
 * 决定每个模块"新增/编辑"表单出现哪些输入框、类型、顺序。
 * 字段对象属性：
 *   key       字段英文名，必须和数据库字段名(config/tables.js 的 name)一致
 *   label     中文标题
 *   type      text单行 / number数字 / tel电话 / textarea多行 / date日期
 *             / select固定下拉(配 options:[...]) / relation关联下拉(配 source:'表名')
 *             关联机械的用 valueField:'entry_id'
 *   required  true=必填
 * 改表单 = 改对应模块的 fields 数组（顺序即显示顺序）。
 */

const FORM_CONFIG = {
  enterprises: {
    title: '企业信息',
    fields: [
      { key: 'company_name', label: '企业名称', type: 'text', required: true },
      { key: 'credit_code',  label: '统一社会信用代码', type: 'text' },
      { key: 'legal_rep',    label: '法定代表人', type: 'text' },
      { key: 'reg_address',  label: '注册地址', type: 'text' },
      { key: 'phone',        label: '联系电话', type: 'tel' },
      { key: 'bank_name',    label: '开户银行', type: 'text' },
      { key: 'bank_account', label: '银行账号', type: 'text' },
      { key: 'notes',        label: '备注', type: 'textarea' },
    ]
  },
  projects: {
    title: '项目档案',
    fields: [
      { key: 'project_name',     label: '项目名称', type: 'text', required: true },
      { key: 'enterprise_id',    label: '所属企业', type: 'relation', source: 'enterprises', labelField: 'company_name' },
      { key: 'location',         label: '项目地点', type: 'text' },
      { key: 'main_content',     label: '主要工程内容', type: 'textarea' },
      { key: 'status',           label: '项目状态', type: 'select', options: ['进行中','已完工','暂停','取消'] },
      { key: 'start_date',       label: '开工日期', type: 'date' },
      { key: 'planned_end_date', label: '计划完工日期', type: 'date' },
      { key: 'manager',          label: '项目负责人', type: 'text' },
      { key: 'manager_phone',    label: '联系电话', type: 'tel' },
      { key: 'notes',            label: '备注', type: 'textarea' },
    ]
  },
  teams: {
    title: '班组信息',
    fields: [
      { key: 'team_name',     label: '班组名称', type: 'text', required: true },
      { key: 'enterprise_id', label: '所属企业', type: 'relation', source: 'enterprises', labelField: 'company_name' },
      { key: 'project_id',    label: '所属项目', type: 'relation', source: 'projects',    labelField: 'project_name' },
      { key: 'team_type',     label: '班组类型', type: 'text' },
      { key: 'team_leader',   label: '班组组长', type: 'text' },
      { key: 'site_manager',  label: '现场管理员', type: 'text' },
      { key: 'contact',       label: '联系人', type: 'text' },
      { key: 'contact_phone', label: '联系电话', type: 'tel' },
      { key: 'notes',         label: '备注', type: 'textarea' },
    ]
  },
  machinery: {
    title: '机械进场',
    fields: [
      { key: 'device_type',    label: '设备类型', type: 'text', required: true },
      { key: 'operator',       label: '经办人', type: 'text' },
      { key: 'ownership',      label: '权属', type: 'select', options: ['自有','租用','合作'] },
      { key: 'partner_name',   label: '合作单位名称', type: 'text' },
      { key: 'project_id',     label: '所属项目', type: 'relation', source: 'projects', labelField: 'project_name' },
      { key: 'team_id',        label: '所属班组', type: 'relation', source: 'teams',    labelField: 'team_name' },
      { key: 'driver',         label: '使用人/司机', type: 'text' },
      { key: 'origin_point',   label: '当前起运点', type: 'text' },
      { key: 'entry_datetime', label: '进场日期', type: 'date' },
      { key: 'is_exited',      label: '是否已退场', type: 'select', options: ['否','是'], valueMap: {'否':0,'是':1} },
      { key: 'notes',          label: '备注', type: 'textarea' },
    ]
  },
  machinery_transfer: {
    title: '转运点申请',
    fields: [
      { key: 'machinery_entry_id', label: '机械进场标识', type: 'relation', source: 'machinery', labelField: 'entry_id', valueField: 'entry_id' },
      { key: 'device_type',        label: '设备类型', type: 'text' },
      { key: 'driver',             label: '司机', type: 'text' },
      { key: 'project_id',         label: '所属项目', type: 'relation', source: 'projects', labelField: 'project_name' },
      { key: 'team_id',            label: '所属班组', type: 'relation', source: 'teams',    labelField: 'team_name' },
      { key: 'current_origin',     label: '当前起运点', type: 'text' },
      { key: 'apply_new_origin',   label: '申请转换起运点', type: 'text', required: true },
      { key: 'status',             label: '审批状态', type: 'select', options: ['待审批','已审批','驳回'] },
      { key: 'notes',              label: '备注', type: 'textarea' },
    ]
  },
  machinery_supplement: {
    title: '机械基础补录',
    fields: [
      { key: 'machinery_entry_id',    label: '机械进场标识', type: 'relation', source: 'machinery', labelField: 'entry_id', valueField: 'entry_id' },
      { key: 'device_type',           label: '设备类型', type: 'text' },
      { key: 'driver',                label: '司机', type: 'text' },
      { key: 'invoice_attachment',    label: '发票附件URL', type: 'text' },
      { key: 'contract_attachment',   label: '合同附件URL', type: 'text' },
      { key: 'insurance_attachment',  label: '保险单附件URL', type: 'text' },
      { key: 'license_attachment',    label: '行驶证附件URL', type: 'text' },
      { key: 'notes',                 label: '备注', type: 'textarea' },
    ]
  },
  machinery_exit: {
    title: '机械退场',
    fields: [
      { key: 'machinery_entry_id', label: '机械进场标识', type: 'relation', source: 'machinery', labelField: 'entry_id', valueField: 'entry_id' },
      { key: 'mine',       label: '矿山', type: 'text' },
      { key: 'project_id', label: '所属项目', type: 'relation', source: 'projects', labelField: 'project_name' },
      { key: 'exit_time',  label: '退场时间', type: 'date' },
      { key: 'reason',     label: '退场原因', type: 'text' },
      { key: 'notes',      label: '备注', type: 'textarea' },
    ]
  },
  attendance_logs: {
    title: '在岗日志',
    fields: [
      { key: 'machinery_entry_id', label: '机械进场标识', type: 'relation', source: 'machinery', labelField: 'entry_id', valueField: 'entry_id' },
      { key: 'device_type',        label: '设备类型', type: 'text' },
      { key: 'driver',             label: '司机', type: 'text' },
      { key: 'checkin_type',       label: '打卡类型', type: 'select', options: ['上班','下班'] },
      { key: 'photo_attachment',   label: '现场照片URL', type: 'text' },
      { key: 'notes',              label: '备注', type: 'textarea' },
    ]
  },
  fuel_receipts: {
    title: '油料入库',
    fields: [
      { key: 'operator',          label: '经办人', type: 'text', required: true },
      { key: 'enterprise_id',     label: '所属公司', type: 'relation', source: 'enterprises', labelField: 'company_name' },
      { key: 'project_id',        label: '所属项目', type: 'relation', source: 'projects',    labelField: 'project_name' },
      { key: 'supplier',          label: '油料供应方', type: 'text' },
      { key: 'fuel_depot',        label: '入库归属油库', type: 'text' },
      { key: 'fuel_type',         label: '油品类型', type: 'select', options: ['柴油','汽油','其他'] },
      { key: 'vehicle_plate',     label: '运输车辆车牌号', type: 'text' },
      { key: 'total_volume',      label: '入库总量(L)', type: 'number' },
      { key: 'receipt_time',      label: '入库时间', type: 'date' },
      { key: 'acceptance_method', label: '验收方式', type: 'text' },
      { key: 'notes',             label: '备注', type: 'textarea' },
    ]
  },
  fuel_measurements: {
    title: '油量计量',
    fields: [
      { key: 'machinery_entry_id', label: '机械进场标识', type: 'relation', source: 'machinery', labelField: 'entry_id', valueField: 'entry_id' },
      { key: 'vehicle_plate', label: '车牌号', type: 'text' },
      { key: 'device_type',   label: '设备类型', type: 'text' },
      { key: 'device_name',   label: '设备名称', type: 'text' },
      { key: 'driver',        label: '司机', type: 'text' },
      { key: 'fuel_depot',    label: '加油油库', type: 'text' },
      { key: 'fuel_amount',   label: '加油量(L)', type: 'number' },
      { key: 'notes',         label: '备注', type: 'textarea' },
    ]
  },
  project_measurements: {
    title: '工程计量',
    fields: [
      { key: 'machinery_entry_id', label: '机械进场标识', type: 'relation', source: 'machinery', labelField: 'entry_id', valueField: 'entry_id' },
      { key: 'unload_point',  label: '卸货点', type: 'text' },
      { key: 'vehicle_plate', label: '车牌号码', type: 'text' },
      { key: 'volume',        label: '工程量', type: 'number' },
      { key: 'unit',          label: '单位', type: 'text' },
      { key: 'measure_time',  label: '计量时间', type: 'date' },
      { key: 'notes',         label: '备注', type: 'textarea' },
    ]
  },
  finance_transactions: {
    title: '财务收支',
    fields: [
      { key: 'operator',         label: '经办人', type: 'text', required: true },
      { key: 'trans_type',       label: '收支类型', type: 'select', options: ['收入','支出'] },
      { key: 'enterprise_id',    label: '所属公司', type: 'relation', source: 'enterprises', labelField: 'company_name' },
      { key: 'department',       label: '所属部门', type: 'text' },
      { key: 'category',         label: '项目类别', type: 'text' },
      { key: 'amount',           label: '金额(元)', type: 'number', required: true },
      { key: 'transaction_date', label: '经办日期', type: 'date' },
      { key: 'summary',          label: '摘要', type: 'textarea' },
      { key: 'notes',            label: '备注', type: 'textarea' },
    ]
  },
  finance_accounts: {
    title: '财务核算',
    fields: [
      { key: 'operator',          label: '经办人', type: 'text', required: true },
      { key: 'enterprise_id',     label: '所属公司', type: 'relation', source: 'enterprises', labelField: 'company_name' },
      { key: 'category',          label: '项目类别', type: 'text' },
      { key: 'construction_type', label: '施工类别', type: 'text' },
      { key: 'account_type',      label: '核算类别', type: 'text' },
      { key: 'project_id',        label: '所属项目', type: 'relation', source: 'projects', labelField: 'project_name' },
      { key: 'team_id',           label: '施工班组', type: 'relation', source: 'teams',    labelField: 'team_name' },
      { key: 'amount',            label: '金额(元)', type: 'number' },
      { key: 'apply_date',        label: '申请日期', type: 'date' },
      { key: 'status',            label: '审核状态', type: 'select', options: ['待审核','已审核','驳回'] },
      { key: 'summary',           label: '摘要', type: 'textarea' },
      { key: 'notes',             label: '备注', type: 'textarea' },
    ]
  },
  finance_bookkeeping: {
    title: '财务记账',
    fields: [
      { key: 'operator',      label: '经办人', type: 'text', required: true },
      { key: 'account_type',  label: '账目类型', type: 'select', options: ['收入','支出'] },
      { key: 'enterprise_id', label: '所属公司', type: 'relation', source: 'enterprises', labelField: 'company_name' },
      { key: 'amount',        label: '金额(元)', type: 'number', required: true },
      { key: 'project_id',    label: '关联项目', type: 'relation', source: 'projects', labelField: 'project_name' },
      { key: 'book_date',     label: '记账日期', type: 'date' },
      { key: 'summary',       label: '摘要', type: 'textarea' },
      { key: 'notes',         label: '备注', type: 'textarea' },
    ]
  },
};

module.exports = FORM_CONFIG;
