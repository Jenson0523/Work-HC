/**
 * 财务分析报表页
 * 数据来源：GET /api/finance_analytics（后端 routes/stats.js）
 * 含：KPI卡、支出构成环形图(CSS conic-gradient)、月度柱状图、类别/项目排行。
 * 顶部"导出"可导出财务相关表为 Excel/Word。
 */
const api = require('../../utils/api');

// 环形图/图例配色
const PALETTE = ['#3b5bdb', '#6b8afd', '#12b76a', '#f79009', '#f04438', '#98a2b3'];

Page({
  data: {
    a: {},
    loading: true,
    monthly: [],
    donutStyle: '',
    donutSegs: [],
    catRank: [],
    projRank: [],
  },

  onLoad() { this.load(); },
  onPullDownRefresh() { this.load().then(() => wx.stopPullDownRefresh()); },

  async load() {
    this.setData({ loading: true });
    try {
      const r = await api.get('/api/finance_analytics');
      if (!r.success) return;
      const a = r.data;

      // 月度柱状（归一化）
      const maxM = Math.max(...a.monthly.map(m => Math.max(m.income, m.expense)), 1);
      const monthly = a.monthly.map(m => ({
        month: m.month.substring(5),
        income: m.income, expense: m.expense,
        incomeH: Math.round(m.income / maxM * 180),
        expenseH: Math.round(m.expense / maxM * 180),
        incomeT: this.short(m.income),
        expenseT: this.short(m.expense),
      }));

      // 支出构成饼图（top5 + 其他）
      const exp = a.expenseByCat || [];
      const top = exp.slice(0, 5);
      const restVal = exp.slice(5).reduce((s, x) => s + x.value, 0);
      const segData = restVal > 0 ? [...top, { name: '其他', value: restVal }] : top;
      const totalExp = segData.reduce((s, x) => s + x.value, 0) || 1;

      let acc = 0;
      const stops = [];
      const donutSegs = segData.map((s, i) => {
        const pct = s.value / totalExp * 100;
        const start = acc, end = acc + pct;
        acc = end;
        const color = PALETTE[i % PALETTE.length];
        stops.push(`${color} ${start.toFixed(2)}% ${end.toFixed(2)}%`);
        return { name: s.name, value: s.value, pct: pct.toFixed(1), color };
      });
      const donutStyle = segData.length
        ? `background:conic-gradient(${stops.join(',')});`
        : 'background:#eef0f4;';

      // 类别排行（收入+支出合计）
      const maxC = Math.max(...(a.byCategory || []).map(c => c.income + c.expense), 1);
      const catRank = (a.byCategory || []).slice(0, 6).map(c => ({
        name: c.category,
        income: c.income, expense: c.expense,
        w: Math.round((c.income + c.expense) / maxC * 100),
      }));

      // 项目排行
      const maxP = Math.max(...(a.byProject || []).map(p => p.amount), 1);
      const projRank = (a.byProject || []).map(p => ({
        name: p.name, amount: p.amount, w: Math.round(p.amount / maxP * 100),
      }));

      this.setData({ a, monthly, donutStyle, donutSegs, catRank, projRank });
    } catch (e) {}
    this.setData({ loading: false });
  },

  short(v) {
    v = Number(v) || 0;
    if (v >= 100000000) return (v / 100000000).toFixed(1) + '亿';
    if (v >= 10000) return (v / 10000).toFixed(1) + '万';
    return v.toFixed(0);
  },

  onExport() {
    wx.showActionSheet({
      itemList: ['导出收支表(Excel)', '导出收支表(Word)', '导出核算表(Excel)', '导出记账表(Excel)'],
      success: (res) => {
        const map = [
          ['finance_transactions', 'excel'],
          ['finance_transactions', 'word'],
          ['finance_accounts', 'excel'],
          ['finance_bookkeeping', 'excel'],
        ];
        const [mod, fmt] = map[res.tapIndex];
        api.exportFile(mod, fmt);
      }
    });
  },
});
