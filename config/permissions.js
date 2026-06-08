// 权限元数据：模块 × 操作（模块+操作级 RBAC）

const ACTIONS = [
  { key: 'view',   name: '查看' },
  { key: 'create', name: '新增' },
  { key: 'edit',   name: '编辑' },
  { key: 'delete', name: '删除' },
  { key: 'export', name: '导出' },
];

const PERMISSION_GROUPS = [
  { group: '客户管理', modules: [
    { key: 'enterprises', name: '企业信息' },
    { key: 'projects',    name: '项目档案' },
    { key: 'teams',       name: '班组信息' },
  ]},
  { group: '资产管理', modules: [
    { key: 'machinery',            name: '机械进场' },
    { key: 'machinery_transfer',   name: '转运点申请' },
    { key: 'machinery_supplement', name: '机械基础补录' },
    { key: 'machinery_exit',       name: '机械退场' },
  ]},
  { group: '生产管理', modules: [
    { key: 'attendance_logs',      name: '在岗日志' },
    { key: 'fuel_receipts',        name: '油料入库' },
    { key: 'fuel_measurements',    name: '油量计量' },
    { key: 'project_measurements', name: '工程计量' },
  ]},
  { group: '财务管理', modules: [
    { key: 'finance_transactions', name: '财务收支' },
    { key: 'finance_accounts',     name: '财务核算' },
    { key: 'finance_bookkeeping',  name: '财务记账' },
  ]},
  { group: '系统管理', modules: [
    { key: 'users', name: '用户管理' },
    { key: 'roles', name: '角色管理' },
  ]},
];

// 所有业务/系统模块 key
const ALL_MODULES = PERMISSION_GROUPS.flatMap(g => g.modules.map(m => m.key));

// 生成 "模块:操作" 全集
function allPermsFor(modules, actions = ACTIONS.map(a => a.key)) {
  const list = [];
  modules.forEach(m => actions.forEach(a => list.push(`${m}:${a}`)));
  return list;
}

// 业务模块（不含系统管理）
const BIZ_MODULES = PERMISSION_GROUPS.filter(g => g.group !== '系统管理').flatMap(g => g.modules.map(m => m.key));
const FINANCE_MODULES = ['finance_transactions', 'finance_accounts', 'finance_bookkeeping'];

// 预设角色
// 数据可见范围（数据行级权限）：
//   all  看所有数据
//   self 仅看自己创建的数据（按业务表的 created_by 过滤）
const DATA_SCOPES = [
  { key: 'all',  name: '全部数据' },
  { key: 'self', name: '仅本人数据' },
];

// 预设角色（data_scope 控制该角色能看到的数据范围）
const PRESET_ROLES = [
  {
    name: '超级管理员',
    description: '拥有系统全部权限，可管理用户与角色',
    permissions: ['*'],
    data_scope: 'all',
    is_system: 1,
  },
  {
    name: '财务主管',
    description: '财务模块全部权限 + 其他模块查看/导出',
    permissions: [
      ...FINANCE_MODULES.map(m => `${m}:*`),
      ...allPermsFor(BIZ_MODULES.filter(m => !FINANCE_MODULES.includes(m)), ['view', 'export']),
    ],
    data_scope: 'all',
    is_system: 0,
  },
  {
    name: '业务员',
    description: '客户/资产/生产模块录入权限，仅看本人数据',
    permissions: allPermsFor(
      BIZ_MODULES.filter(m => !FINANCE_MODULES.includes(m)),
      ['view', 'create', 'edit', 'export']
    ),
    data_scope: 'self',
    is_system: 0,
  },
  {
    name: '只读访客',
    description: '仅可查看与导出所有业务数据',
    permissions: allPermsFor(BIZ_MODULES, ['view', 'export']),
    data_scope: 'all',
    is_system: 0,
  },
];

// 权限校验：用户权限数组是否满足某个 "module:action"
function hasPermission(perms, required) {
  if (!Array.isArray(perms)) return false;
  if (perms.includes('*')) return true;
  if (perms.includes(required)) return true;
  const moduleKey = required.split(':')[0];
  if (perms.includes(`${moduleKey}:*`)) return true;
  return false;
}

module.exports = {
  ACTIONS, PERMISSION_GROUPS, ALL_MODULES, BIZ_MODULES, FINANCE_MODULES,
  PRESET_ROLES, hasPermission, allPermsFor, DATA_SCOPES,
};
