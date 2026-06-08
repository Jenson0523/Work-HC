/**
 * 用户管理页
 * 功能：用户列表、新增/编辑(底部弹层)、重置密码、删除
 * 接口：/api/users（增删改查）、/api/roles/all（角色下拉）
 * 按钮按 users:create/edit/delete 权限显隐。
 */
const api = require('../../utils/api');
const auth = require('../../utils/auth');

Page({
  data: {
    list: [], total: 0, q: '',
    roles: [], roleNames: [],
    showForm: false, editId: null, roleIndex: -1,
    form: { username: '', password: '', name: '', phone: '', role_id: null, status: 1 },
    perm: {},
  },

  onShow() {
    if (!auth.requireLogin()) return;
    // 用户管理仅"唯一超级主管理员"可用
    if (!auth.isSuper()) {
      wx.showToast({ title: '仅超级主管理员可访问', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }
    this.setData({ perm: { create: true, edit: true, delete: true } });
    this.loadRoles();
    this.load();
  },

  async loadRoles() {
    try {
      const r = await api.all('roles');
      if (r.success) this.setData({ roles: r.data, roleNames: r.data.map(x => x.name) });
    } catch (e) {}
  },

  async load() {
    try {
      const r = await api.list('users', { page: 1, pageSize: 100, q: this.data.q });
      if (r.success) this.setData({ list: r.data.rows, total: r.data.total });
    } catch (e) {}
  },

  onSearch(e) {
    this.setData({ q: e.detail.value });
    clearTimeout(this._t); this._t = setTimeout(() => this.load(), 350);
  },

  openAdd() {
    this.setData({
      showForm: true, editId: null, roleIndex: -1,
      form: { username: '', password: '', name: '', phone: '', role_id: null, status: 1 },
    });
  },

  async openEdit(e) {
    const { id } = e.currentTarget.dataset;
    try {
      const r = await api.getOne('users', id);
      if (r.success) {
        const roleIndex = this.data.roles.findIndex(x => x.id === r.data.role_id);
        this.setData({
          showForm: true, editId: id, roleIndex,
          form: { username: r.data.username, password: '', name: r.data.name || '', phone: r.data.phone || '', role_id: r.data.role_id, status: r.data.status },
        });
      }
    } catch (e) {}
  },

  closeForm() { this.setData({ showForm: false }); },
  stopProp() {},

  onFormInput(e) { this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  onRolePick(e) {
    const idx = parseInt(e.detail.value);
    this.setData({ roleIndex: idx, 'form.role_id': this.data.roles[idx].id });
  },
  onStatus(e) { this.setData({ 'form.status': e.detail.value ? 1 : 0 }); },

  async save() {
    const f = this.data.form;
    if (!f.username) return wx.showToast({ title: '请输入账号', icon: 'none' });
    if (!this.data.editId && (!f.password || f.password.length < 6)) return wx.showToast({ title: '密码至少6位', icon: 'none' });
    if (!f.role_id) return wx.showToast({ title: '请选择角色', icon: 'none' });
    try {
      let r;
      if (this.data.editId) r = await api.update('users', this.data.editId, { name: f.name, phone: f.phone, role_id: f.role_id, status: f.status });
      else r = await api.create('users', f);
      if (r.success) {
        wx.showToast({ title: this.data.editId ? '已保存' : '已创建', icon: 'success' });
        this.closeForm(); this.load();
      }
    } catch (e) {}
  },

  resetPwd(e) {
    const { id, name } = e.currentTarget.dataset;
    wx.showModal({
      title: `重置「${name}」密码`, editable: true, placeholderText: '输入新密码（至少6位）',
      success: async (res) => {
        if (!res.confirm) return;
        if (!res.content || res.content.length < 6) return wx.showToast({ title: '密码至少6位', icon: 'none' });
        try {
          const r = await api.post(`/api/users/${id}/reset-password`, { new_password: res.content });
          if (r.success) wx.showToast({ title: '密码已重置', icon: 'success' });
        } catch (e) {}
      }
    });
  },

  del(e) {
    const { id, name } = e.currentTarget.dataset;
    wx.showModal({
      title: '删除用户', content: `确定删除「${name}」吗？`, confirmColor: '#f04438',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          const r = await api.remove('users', id);
          if (r.success) { wx.showToast({ title: '已删除', icon: 'success' }); this.load(); }
        } catch (e) {}
      }
    });
  },
});
