/**
 * 资产管理 Tab 页（底部第3个标签）
 * 通用逻辑在 utils/modulePage.js。修改子标签改 TABS；
 * 字段配置在 utils/formConfig.js / listConfig.js 里对应 module。
 */
const createModulePage = require('../../utils/modulePage');

// 子标签 → 数据库表
const TABS = [
  { name: '机械进场',     module: 'machinery' },
  { name: '转运点申请',   module: 'machinery_transfer' },
  { name: '机械基础补录', module: 'machinery_supplement' },
  { name: '机械退场',     module: 'machinery_exit' },
];

Page(createModulePage(2, TABS)); // 2 = 底部标签第3个
