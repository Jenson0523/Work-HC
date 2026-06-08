/**
 * 首页（底部第1个标签）
 * 功能：顶部概览数据 + 收支余额 + 快捷操作 + 模块入口 + 最近项目/收支
 * 数据来源：GET /api/dashboard（后端 routes/stats.js）
 * 权限：根据当前用户权限(perm)自动隐藏无权访问的模块卡/快捷/财务卡
 */
const api = require('../../utils/api');
const auth = require('../../utils/auth');

Page({
  data: {
    stats: {},
    recentProjects: [],
    recentTransactions: [],
    today: '', weekday: '', greeting: '', userName: '',
    perm: {},
  },

  onShow() {
    if (!auth.requireLogin()) return;
    if (this.getTabBar) this.getTabBar().setData({ selected: 0 });

    const d = new Date();
    const weeks = ['周日','周一','周二','周三','周四','周五','周六'];
    const h = d.getHours();
    const greeting = h < 6 ? '夜深了' : h < 9 ? '早上好' : h < 12 ? '上午好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好';
    const user = auth.getUser() || {};

    // 权限：控制模块/快捷/财务卡显隐
    const perm = {
      customer: auth.canModule('enterprises') || auth.canModule('projects') || auth.canModule('teams'),
      asset: auth.canModule('machinery') || auth.canModule('machinery_transfer') || auth.canModule('machinery_supplement') || auth.canModule('machinery_exit'),
      production: auth.canModule('attendance_logs') || auth.canModule('fuel_receipts') || auth.canModule('fuel_measurements') || auth.canModule('project_measurements'),
      finance: auth.hasPerm('finance_transactions:view'),
      qCheckin: auth.hasPerm('attendance_logs:create'),
      qFuel: auth.hasPerm('fuel_receipts:create'),
      qMeasure: auth.hasPerm('project_measurements:create'),
      qTxn: auth.hasPerm('finance_transactions:create'),
    };
    perm.anyQuick = perm.qCheckin || perm.qFuel || perm.qMeasure || perm.qTxn;

    this.setData({
      today: `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`,
      weekday: weeks[d.getDay()], greeting,
      userName: user.name || user.username || '',
      perm,
    });
    this.loadData();
  },

  async loadData() {
    try {
      const r = await api.get('/api/dashboard');
      if (r.success) {
        this.setData({
          stats: r.data,
          recentProjects: (r.data.recentProjects || []).filter(p => p.status === '进行中').slice(0, 4),
          recentTransactions: (r.data.recentTransactions || []).slice(0, 5),
        });
      }
    } catch (e) {}
  },

  // 顶部 KPI 点击 → 切到对应 Tab 的对应子标签
  goKpi(e) {
    const map = {
      enterprises: { page: '/pages/customer/index', module: 'enterprises', perm: 'enterprises:view' },
      projects:    { page: '/pages/customer/index', module: 'projects',    perm: 'projects:view' },
      machinery:   { page: '/pages/asset/index',    module: 'machinery',   perm: 'machinery:view' },
      attendance:  { page: '/pages/production/index', module: 'attendance_logs', perm: 'attendance_logs:view' },
    };
    const it = map[e.currentTarget.dataset.target];
    if (!it) return;
    if (!auth.hasPerm(it.perm)) { wx.showToast({ title: '没有该模块查看权限', icon: 'none' }); return; }
    getApp().globalData.jumpModule = it.module;   // 目标页 onShow 读取并切到该子标签
    wx.switchTab({ url: it.page });
  },

  goCustomer()   { wx.switchTab({ url: '/pages/customer/index' }); },
  goAsset()      { wx.switchTab({ url: '/pages/asset/index' }); },
  goProduction() { wx.switchTab({ url: '/pages/production/index' }); },
  goFinance()    { wx.switchTab({ url: '/pages/finance/index' }); },
  goStats()      { wx.navigateTo({ url: '/pages/stats/index' }); },
  goManage()     { wx.navigateTo({ url: '/pages/manage/index' }); },

  goCheckin()     { wx.navigateTo({ url: '/pages/checkin/index' }); },
  goFuel()        { wx.navigateTo({ url: '/pages/form/index?module=fuel_receipts&title=' + encodeURIComponent('油料入库') }); },
  goMeasure()     { wx.navigateTo({ url: '/pages/form/index?module=project_measurements&title=' + encodeURIComponent('工程计量') }); },
  goTransaction() { wx.navigateTo({ url: '/pages/form/index?module=finance_transactions&title=' + encodeURIComponent('财务收支') }); },
});
