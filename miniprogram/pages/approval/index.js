/**
 * 审批中心
 *   待我审批(todo)：审批角色的人通过/驳回
 *   我发起的(mine)：查看自己提交的审批进度
 */
const api = require('../../utils/api');
const auth = require('../../utils/auth');

Page({
  data: { tab: 'todo', list: [], loading: true },

  onShow() {
    if (!auth.requireLogin()) return;
    this.load();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === this.data.tab) return;
    this.setData({ tab, list: [] });
    this.load();
  },

  async load() {
    this.setData({ loading: true });
    try {
      const r = await api.get(`/api/approval/requests?type=${this.data.tab}`);
      if (r.success) this.setData({ list: r.data.rows });
    } catch (e) {}
    this.setData({ loading: false });
  },

  approve(e) {
    const { id, summary } = e.currentTarget.dataset;
    wx.showModal({
      title: '通过审批', content: `确认通过：${summary}？通过后将立即执行该操作。`, confirmColor: '#12b76a',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          const r = await api.post(`/api/approval/requests/${id}/approve`, { comment: '同意' });
          if (r.success) { wx.showToast({ title: '已通过', icon: 'success' }); this.load(); }
        } catch (e) {}
      }
    });
  },

  reject(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '驳回审批', editable: true, placeholderText: '请输入驳回理由（可选）',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          const r = await api.post(`/api/approval/requests/${id}/reject`, { comment: res.content || '驳回' });
          if (r.success) { wx.showToast({ title: '已驳回', icon: 'none' }); this.load(); }
        } catch (e) {}
      }
    });
  },
});
