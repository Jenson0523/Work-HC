/**
 * 角色列表页
 * 显示所有角色及其权限数、使用人数。新增/编辑跳到 role-edit 权限矩阵页。
 * 系统内置角色(is_system)不可删除。按 roles:create/edit/delete 权限显隐按钮。
 */
const api = require('../../utils/api');
const auth = require('../../utils/auth');

Page({
  data: { list: [], perm: {} },

  onShow() {
    if (!auth.requireLogin()) return;
    // 角色管理仅"唯一超级主管理员"可用
    if (!auth.isSuper()) {
      wx.showToast({ title: '仅超级主管理员可访问', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }
    this.setData({ perm: { create: true, edit: true, delete: true } });
    this.load();
  },

  async load() {
    try {
      const r = await api.list('roles', {});
      if (r.success) {
        const list = r.data.rows.map(x => ({
          ...x,
          permLabel: (x.permissions || []).includes('*') ? '全部权限' : `${(x.permissions || []).length} 项权限`,
        }));
        this.setData({ list });
      }
    } catch (e) {}
  },

  add() { wx.navigateTo({ url: '/pages/role-edit/index' }); },
  edit(e) { wx.navigateTo({ url: '/pages/role-edit/index?id=' + e.currentTarget.dataset.id }); },

  del(e) {
    const { id, name } = e.currentTarget.dataset;
    wx.showModal({
      title: '删除角色', content: `确定删除角色「${name}」吗？`, confirmColor: '#f04438',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          const r = await api.remove('roles', id);
          if (r.success) { wx.showToast({ title: '已删除', icon: 'success' }); this.load(); }
        } catch (e) {}
      }
    });
  },
});
