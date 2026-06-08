/**
 * 财务管理 Tab 页（底部第5个标签）
 * 在通用工厂 modulePage 基础上扩展：顶部多一张"收支余额"总览卡。
 * 修改子标签改 TABS；字段配置在 formConfig.js / listConfig.js。
 */
const createModulePage = require('../../utils/modulePage');
const api = require('../../utils/api');

// 子标签 → 数据库表
const TABS = [
  { name: '财务收支', module: 'finance_transactions' },
  { name: '财务核算', module: 'finance_accounts' },
  { name: '财务记账', module: 'finance_bookkeeping' },
];

const base = createModulePage(4, TABS); // 4 = 底部标签第5个

// Object.assign 把通用逻辑和本页特有逻辑(顶部总览卡)合并
Page(Object.assign({}, base, {
  data: Object.assign({}, base.data, { summary: {} }), // summary 存收支总览数据

  onShow() {
    if (this.getTabBar) this.getTabBar().setData({ selected: 4 });
    this.loadList(true);
    this.loadSummary();
  },

  async loadSummary() {
    try {
      const r = await api.get('/api/finance_analytics');
      if (r.success) this.setData({ summary: r.data });
    } catch (e) {}
  },

  goStats() { wx.navigateTo({ url: '/pages/stats/index' }); },
}));
