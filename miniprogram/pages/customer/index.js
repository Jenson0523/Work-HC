/**
 * 客户管理 Tab 页（底部第2个标签）
 * ─────────────────────────────────────────────
 * 本页只负责"配置"，真正的列表/增删改查/权限逻辑全部在
 *   utils/modulePage.js（通用工厂）里实现，所有 Tab 页共用。
 *
 * 如何修改：
 *   - 增删子标签：改下面的 TABS 数组（name=中文标题, module=数据库表名）
 *   - 列表显示字段：改 utils/listConfig.js 里对应 module 的配置
 *   - 表单字段：改 utils/formConfig.js 里对应 module 的配置
 * createModulePage(1, TABS) 的 1 = 底部标签栏选中第几个（首页0/客户1/资产2/生产3/财务4）
 */
const createModulePage = require('../../utils/modulePage');

// 本模块下的子标签：每项对应一张数据库表
const TABS = [
  { name: '企业信息', module: 'enterprises' },
  { name: '项目档案', module: 'projects' },
  { name: '班组信息', module: 'teams' },
];

Page(createModulePage(1, TABS));
