/**
 * 修改密码页
 * 调 POST /api/auth/change-password，需原密码校验，新密码≥6位。
 */
const api = require('../../utils/api');

Page({
  data: { old_password: '', new_password: '', confirm: '', loading: false },

  onInput(e) { this.setData({ [e.currentTarget.dataset.key]: e.detail.value }); },

  async submit() {
    const { old_password, new_password, confirm } = this.data;
    if (!old_password) return wx.showToast({ title: '请输入原密码', icon: 'none' });
    if (!new_password || new_password.length < 6) return wx.showToast({ title: '新密码至少6位', icon: 'none' });
    if (new_password !== confirm) return wx.showToast({ title: '两次密码不一致', icon: 'none' });

    this.setData({ loading: true });
    try {
      const r = await api.post('/api/auth/change-password', { old_password, new_password });
      if (r.success) {
        wx.showToast({ title: '修改成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1000);
      }
    } catch (e) {}
    this.setData({ loading: false });
  },
});
