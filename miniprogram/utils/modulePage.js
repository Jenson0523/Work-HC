// 模块列表页公共逻辑工厂（含登录校验 + 权限按钮控制）
const api = require('./api');
const auth = require('./auth');
const LIST_CONFIG = require('./listConfig');

function createModulePage(tabIndex, tabs) {
  return {
    data: {
      tabs,
      activeTab: tabs[0].module,
      list: [], total: 0, page: 1, hasMore: false,
      loading: false, firstLoad: true, refreshing: false,
      searchQuery: '',
      cfg: LIST_CONFIG[tabs[0].module] || {},
      perm: { view: true, create: true, edit: true, delete: true, export: true },
      noPerm: false,
    },

    onShow() {
      if (!auth.requireLogin()) return;
      if (this.getTabBar) this.getTabBar().setData({ selected: tabIndex });
      // 首页 KPI 点击跳转：若指定了本页的某个子标签，则切过去
      const app = getApp();
      const jm = app.globalData.jumpModule;
      if (jm && this.data.tabs.some(t => t.module === jm)) {
        app.globalData.jumpModule = null;
        this.setData({ activeTab: jm, cfg: LIST_CONFIG[jm] || {}, list: [], total: 0, page: 1, hasMore: false, searchQuery: '', firstLoad: true });
      }
      this.updatePerm(this.data.activeTab);
      this.loadList(true);
    },

    updatePerm(mod) {
      const perm = auth.permSet(mod || this.data.activeTab);
      this.setData({ perm, noPerm: !perm.view });
    },

    switchTab(e) {
      const mod = e.currentTarget.dataset.module;
      if (mod === this.data.activeTab) return;
      this.setData({
        activeTab: mod, cfg: LIST_CONFIG[mod] || {},
        list: [], total: 0, page: 1, hasMore: false, searchQuery: '', firstLoad: true,
      });
      this.updatePerm(mod);
      this.loadList(true);
    },

    onSearch(e) {
      this.setData({ searchQuery: e.detail.value, list: [], page: 1 });
      clearTimeout(this._t);
      this._t = setTimeout(() => this.loadList(true), 350);
    },

    async loadList(reset = false) {
      if (!this.data.perm.view) { this.setData({ list: [], total: 0, firstLoad: false }); return; }
      if (this.data.loading) return;
      const pg = reset ? 1 : this.data.page;
      this.setData({ loading: true });
      try {
        const r = await api.list(this.data.activeTab, { page: pg, pageSize: 15, q: this.data.searchQuery });
        if (r.success) {
          const newList = reset ? r.data.rows : [...this.data.list, ...r.data.rows];
          this.setData({ list: newList, total: r.data.total, page: pg + 1, hasMore: newList.length < r.data.total, firstLoad: false });
        }
      } catch (e) {}
      this.setData({ loading: false, refreshing: false });
    },

    loadMore() { if (this.data.hasMore && !this.data.loading) this.loadList(); },
    onRefresh() { this.setData({ refreshing: true, page: 1 }); this.loadList(true); },

    onAdd() {
      if (!this.data.perm.create) return wx.showToast({ title: '无新增权限', icon: 'none' });
      // 在岗日志 → 专用相机打卡页（实时拍照+水印），不走普通表单
      if (this.data.activeTab === 'attendance_logs') { wx.navigateTo({ url: '/pages/checkin/index' }); return; }
      const title = LIST_CONFIG[this.data.activeTab] ? LIST_CONFIG[this.data.activeTab].title : '';
      wx.navigateTo({ url: `/pages/form/index?module=${this.data.activeTab}&title=${encodeURIComponent(title || '')}` });
    },

    onEdit(e) {
      const { id } = e.currentTarget.dataset;
      const title = LIST_CONFIG[this.data.activeTab] ? LIST_CONFIG[this.data.activeTab].title : '';
      wx.navigateTo({ url: `/pages/form/index?module=${this.data.activeTab}&id=${id}&title=${encodeURIComponent(title || '')}` });
    },

    onDelete(e) {
      const { id } = e.currentTarget.dataset;
      wx.showModal({
        title: '确认删除', content: '删除后不可恢复，确定继续吗？', confirmColor: '#f04438',
        success: async (res) => {
          if (!res.confirm) return;
          try {
            const r = await api.remove(this.data.activeTab, id);
            if (r.success) {
              // 命中审批：未真正删除，仅生成审批单
              if (r.data && r.data.pending) { wx.showModal({ title: '已提交审批', content: r.data.message || '删除需审批通过后生效', showCancel: false }); return; }
              wx.showToast({ title: '删除成功', icon: 'success' });
              this.setData({ list: this.data.list.filter(x => x.id !== id), total: Math.max(0, this.data.total - 1) });
            }
          } catch (e) {}
        }
      });
    },

    onExport() {
      const title = LIST_CONFIG[this.data.activeTab] ? LIST_CONFIG[this.data.activeTab].title : '数据';
      wx.showActionSheet({
        itemList: ['导出为 Excel 表格', '导出为 Word 文档'],
        success: (res) => api.exportFile(this.data.activeTab, res.tapIndex === 0 ? 'excel' : 'word'),
      });
    },
  };
}

module.exports = createModulePage;
