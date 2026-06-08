/**
 * 管理中心
 * 包含：数据导出中心、财务分析入口、用户管理/角色权限入口、账号设置(改密码/退出)
 * 各入口按当前用户权限显隐（canUsers/canRoles/canStats，导出项按 export 权限过滤）。
 */
const api = require('../../utils/api');
const auth = require('../../utils/auth');
const app = getApp();

// 导出中心的分组：每张表按"模块:export"权限过滤后才显示
const RAW_GROUPS = [
  { title: '客户管理', color: '#3b5bdb', items: [
    { module: 'enterprises', name: '企业信息表' },
    { module: 'projects', name: '项目档案表' },
    { module: 'teams', name: '班组信息表' },
  ]},
  { title: '资产管理', color: '#0ea5b7', items: [
    { module: 'machinery', name: '机械进场表' },
    { module: 'machinery_transfer', name: '转运点申请表' },
    { module: 'machinery_supplement', name: '机械补录表' },
    { module: 'machinery_exit', name: '机械退场表' },
  ]},
  { title: '生产管理', color: '#12b76a', items: [
    { module: 'attendance_logs', name: '在岗日志表' },
    { module: 'fuel_receipts', name: '油料入库表' },
    { module: 'fuel_measurements', name: '油量计量表' },
    { module: 'project_measurements', name: '工程计量表' },
  ]},
  { title: '财务管理', color: '#8b5cf6', items: [
    { module: 'finance_transactions', name: '财务收支表' },
    { module: 'finance_accounts', name: '财务核算表' },
    { module: 'finance_bookkeeping', name: '财务记账表' },
  ]},
];

Page({
  data: {
    serverUrl: '', user: {}, groups: [],
    canUsers: false, canRoles: false, canStats: false,
    canApprovalCfg: false, pendingCount: 0,
  },

  onShow() {
    if (!auth.requireLogin()) return;
    const groups = RAW_GROUPS
      .map(g => ({ ...g, items: g.items.filter(it => auth.hasPerm(it.module + ':export')) }))
      .filter(g => g.items.length);
    // 用户管理、角色管理仅"唯一超级主管理员"可见
    this.setData({
      serverUrl: app.globalData.baseUrl,
      user: auth.getUser() || {},
      canUsers: auth.isSuper(),
      canRoles: auth.isSuper(),
      canApprovalCfg: auth.isSuper(),
      canStats: auth.hasPerm('finance_transactions:view'),
      groups,
    });
    this.loadPending();
  },

  // 加载"待我审批"数量（红点）
  async loadPending() {
    try {
      const r = await api.get('/api/approval/pending-count');
      if (r.success) this.setData({ pendingCount: r.data.count });
    } catch (e) {}
  },

  goApproval()       { wx.navigateTo({ url: '/pages/approval/index' }); },
  goApprovalConfig() { wx.navigateTo({ url: '/pages/approval-config/index' }); },

  exportExcel(e) { api.exportFile(e.currentTarget.dataset.module, 'excel'); },
  exportWord(e)  { api.exportFile(e.currentTarget.dataset.module, 'word'); },

  goStats()     { wx.navigateTo({ url: '/pages/stats/index' }); },
  goUsers()     { wx.navigateTo({ url: '/pages/users/index' }); },
  goRoles()     { wx.navigateTo({ url: '/pages/roles/index' }); },
  goChangePwd() { wx.navigateTo({ url: '/pages/change-pwd/index' }); },

  copyUrl() { wx.setClipboardData({ data: this.data.serverUrl, success() { wx.showToast({ title: '已复制' }); } }); },

  logout() {
    wx.showModal({
      title: '退出登录', content: '确定退出当前账号吗？', confirmColor: '#f04438',
      success: (r) => { if (r.confirm) auth.logout(); }
    });
  },

  about() {
    wx.showModal({
      title: '关于系统',
      content: '助企腾飞企业运营管理平台 v2.0\n\nMySQL 数据库 · 登录鉴权 · RBAC 权限\n支持数据导出 Excel / Word',
      showCancel: false, confirmText: '知道了'
    });
  },
});
