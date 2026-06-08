/**
 * 登录页
 * 调 POST /api/auth/login，成功后用 auth.saveLogin 把 token 和用户信息
 * (含权限数组)存到本地，再 reLaunch 进首页。
 */
const api = require('../../utils/api');
const auth = require('../../utils/auth');

Page({
  data: { username: '', password: '', loading: false, showPwd: false },

  onUser(e) { this.setData({ username: e.detail.value }); },
  onPwd(e)  { this.setData({ password: e.detail.value }); },
  togglePwd() { this.setData({ showPwd: !this.data.showPwd }); },

  async onLogin() {
    const { username, password } = this.data;
    if (!username || !password) { wx.showToast({ title: '请输入账号和密码', icon: 'none' }); return; }
    this.setData({ loading: true });
    try {
      const r = await api.post('/api/auth/login', { username, password });
      if (r.success) {
        auth.saveLogin(r.data.token, r.data.user);
        wx.showToast({ title: '登录成功', icon: 'success' });
        setTimeout(() => wx.reLaunch({ url: '/pages/index/index' }), 600);
      }
    } catch (e) {}
    this.setData({ loading: false });
  },
});
