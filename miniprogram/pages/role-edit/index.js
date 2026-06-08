/**
 * 角色权限编辑页（权限矩阵）
 * ───────────────────────────────────────────────
 * 从 GET /api/meta/permissions 拿到"模块×操作"矩阵元数据渲染勾选界面。
 * selected 用 { '模块:操作': true } 记录勾选状态；
 * 保存时转成 permissions 数组(['enterprises:view',...])提交。
 * 权限项来源：后端 config/permissions.js 的 PERMISSION_GROUPS。
 */
const api = require('../../utils/api');

Page({
  data: {
    id: null, name: '', description: '',
    groups: [], actions: [],
    selected: {},      // { 'enterprises:view': true, ... }
    dataScopes: [],    // 数据范围可选项 [{key,name}]，来自后端
    dataScope: 'all',  // 当前选中的数据范围 all/self
    scopeIndex: 0,     // 数据范围在 picker 中的索引
    isSystem: false, loading: false,
  },

  async onLoad(opt) {
    // 加载权限元数据
    let groups = [], actions = [], dataScopes = [];
    try {
      const meta = await api.get('/api/meta/permissions');
      if (meta.success) { groups = meta.data.groups; actions = meta.data.actions; dataScopes = meta.data.dataScopes || []; }
    } catch (e) {}

    let name = '', description = '', selected = {}, isSystem = false, dataScope = 'all';

    if (opt.id) {
      wx.setNavigationBarTitle({ title: '编辑角色' });
      this.setData({ id: opt.id });
      try {
        const r = await api.getOne('roles', opt.id);
        if (r.success) {
          name = r.data.name;
          description = r.data.description || '';
          isSystem = !!r.data.is_system;
          dataScope = r.data.data_scope || 'all';
          const perms = r.data.permissions || [];
          const star = perms.includes('*');
          groups.forEach(g => g.modules.forEach(m => {
            const modStar = perms.includes(m.key + ':*');
            actions.forEach(a => {
              const key = m.key + ':' + a.key;
              if (star || modStar || perms.includes(key)) selected[key] = true;
            });
          }));
        }
      } catch (e) {}
    } else {
      wx.setNavigationBarTitle({ title: '新增角色' });
    }

    const scopeIndex = Math.max(0, dataScopes.findIndex(s => s.key === dataScope));
    this.setData({ groups, actions, dataScopes, dataScope, scopeIndex, name, description, selected, isSystem });
  },

  onName(e) { this.setData({ name: e.detail.value }); },
  onDesc(e) { this.setData({ description: e.detail.value }); },
  // 选择数据范围（全部数据 / 仅本人数据）
  onScope(e) { const i = parseInt(e.detail.value); this.setData({ scopeIndex: i, dataScope: this.data.dataScopes[i].key }); },

  toggleCell(e) {
    const key = e.currentTarget.dataset.key;
    const s = Object.assign({}, this.data.selected);
    if (s[key]) delete s[key]; else s[key] = true;
    this.setData({ selected: s });
  },

  // 模块整行全选 / 反选
  toggleModule(e) {
    const mod = e.currentTarget.dataset.mod;
    const keys = this.data.actions.map(a => mod + ':' + a.key);
    const s = Object.assign({}, this.data.selected);
    const allOn = keys.every(k => s[k]);
    keys.forEach(k => { if (allOn) delete s[k]; else s[k] = true; });
    this.setData({ selected: s });
  },

  // 全部模块全选 / 清空
  selectAll() {
    const s = {};
    this.data.groups.forEach(g => g.modules.forEach(m => this.data.actions.forEach(a => { s[m.key + ':' + a.key] = true; })));
    this.setData({ selected: s });
  },
  clearAll() { this.setData({ selected: {} }); },

  async save() {
    if (!this.data.name) return wx.showToast({ title: '请输入角色名称', icon: 'none' });
    const permissions = Object.keys(this.data.selected).filter(k => this.data.selected[k]);
    this.setData({ loading: true });
    try {
      const payload = { name: this.data.name, description: this.data.description, permissions, data_scope: this.data.dataScope };
      const r = this.data.id ? await api.update('roles', this.data.id, payload) : await api.create('roles', payload);
      if (r.success) {
        wx.showToast({ title: '已保存', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 800);
      }
    } catch (e) {}
    this.setData({ loading: false });
  },
});
