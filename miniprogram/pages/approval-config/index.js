/**
 * 审批配置（仅超管）
 * 为每个业务模块设置：是否启用审批、哪些操作(增/改/删)需审批、审批角色。
 * 任意改动即时保存到后端。
 */
const api = require('../../utils/api');
const auth = require('../../utils/auth');

Page({
  data: { modules: [], actions: [], roles: [], roleNames: [] },

  onShow() {
    if (!auth.requireLogin()) return;
    if (!auth.isSuper()) {
      wx.showToast({ title: '仅超级主管理员可访问', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }
    this.load();
  },

  async load() {
    try {
      const r = await api.get('/api/approval/config');
      if (r.success) {
        this.setData({
          modules: r.data.modules,
          actions: r.data.actions,
          roles: r.data.roles,
          roleNames: r.data.roles.map(x => x.name),
        });
      }
    } catch (e) {}
  },

  // 启用/停用某模块审批
  toggleEnabled(e) {
    const i = e.currentTarget.dataset.i;
    this.setData({ [`modules[${i}].enabled`]: e.detail.value ? 1 : 0 });
    this.save(i);
  },

  // 切换"需审批操作"
  toggleAction(e) {
    const { i, a } = e.currentTarget.dataset;
    const acts = this.data.modules[i].need_actions.slice();
    const idx = acts.indexOf(a);
    if (idx >= 0) acts.splice(idx, 1); else acts.push(a);
    this.setData({ [`modules[${i}].need_actions`]: acts });
    this.save(i);
  },

  // 选择审批角色
  pickRole(e) {
    const i = e.currentTarget.dataset.i;
    const role = this.data.roles[parseInt(e.detail.value)];
    this.setData({ [`modules[${i}].approver_role_id`]: role.id, [`modules[${i}].approver_role_name`]: role.name });
    this.save(i);
  },

  async save(i) {
    const m = this.data.modules[i];
    try {
      const r = await api.put(`/api/approval/config/${m.module}`, {
        enabled: m.enabled, need_actions: m.need_actions, approver_role_id: m.approver_role_id,
      });
      if (r.success) wx.showToast({ title: '已保存', icon: 'success', duration: 600 });
    } catch (e) {}
  },
});
