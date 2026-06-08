/**
 * 通用表单页（所有模块的"新增/编辑"共用这一个页面）
 * ───────────────────────────────────────────────
 * 工作原理：
 *   1. 跳转时通过 url 参数传入 module(表名) 和可选 id(编辑时)
 *   2. 读取 utils/formConfig.js 里该 module 的字段定义，自动渲染表单
 *   3. relation 类型字段会去 /api/<表>/all 拉取下拉选项
 *   4. 提交：有 id 调 PUT 更新，无 id 调 POST 新增
 * 要改某模块表单字段：改 utils/formConfig.js，不用动这个文件。
 */
const api = require('../../utils/api');
const FORM_CONFIG = require('../../utils/formConfig');

Page({
  data: {
    module: '',
    id: null,
    fields: [],
    formData: {},
    formDisplay: {},   // 关联字段的显示文字（企业名、项目名等）
    relationOptions: {},
    submitting: false,
    isEdit: false,
  },

  async onLoad(options) {
    const { module, id, title } = options;
    const cfg = FORM_CONFIG[module];
    if (!cfg) { wx.showToast({ title: '配置缺失', icon: 'none' }); return; }

    wx.setNavigationBarTitle({
      title: (id ? '编辑' : '新增') + ' · ' + (title ? decodeURIComponent(title) : cfg.title)
    });

    // 默认值：今天日期
    const today = new Date().toISOString().substring(0, 10);
    const defaults = {};
    cfg.fields.forEach(f => {
      if (f.type === 'date' && !id) defaults[f.key] = today;
      if (f.type === 'select' && f.options && !id) defaults[f.key] = f.options[0];
    });

    const moduleTitle = title ? decodeURIComponent(title) : cfg.title;
    this.setData({ module, id: id || null, isEdit: !!id, fields: cfg.fields, formData: defaults, moduleTitle });

    wx.showLoading({ title: '加载中...' });
    // 先加载关联数据，再加载已有记录（保证解析显示名时 options 已就绪）
    await this.loadRelationData(cfg.fields);
    if (id) await this.loadExisting(module, id);
    wx.hideLoading();
  },

  async loadRelationData(fields) {
    const sources = [...new Set(
      fields.filter(f => f.type === 'relation').map(f => f.source)
    )];
    if (!sources.length) return;

    const results = await Promise.all(
      sources.map(s => api.all(s).catch(() => ({ success: false, data: [] })))
    );

    const relationOptions = {};
    sources.forEach((s, i) => {
      const r = results[i];
      relationOptions[s] = (r.success ? r.data : []).map(item => ({
        id:       item.id,
        entry_id: item.entry_id,
        label: item.company_name || item.project_name || item.team_name
               || (item.entry_id ? item.entry_id + (item.device_type ? ' · ' + item.device_type : '') : '')
               || String(item.id),
      }));
    });
    this.setData({ relationOptions });
  },

  async loadExisting(module, id) {
    const r = await api.getOne(module, id);
    if (!r.success) return;
    const formData = Object.assign({}, this.data.formData, r.data);

    // 解析关联字段的显示名
    const formDisplay = {};
    this.data.fields.forEach(f => {
      if (f.type !== 'relation') return;
      const val = formData[f.key];
      if (!val) return;
      const opts = this.data.relationOptions[f.source] || [];
      const useEntryId = (f.valueField === 'entry_id');
      const found = opts.find(o => (useEntryId ? o.entry_id : o.id) == val);
      if (found) formDisplay[f.key] = found.label;
    });

    this.setData({ formData, formDisplay });
  },

  onInput(e) {
    const { key } = e.currentTarget.dataset;
    this.setData({ [`formData.${key}`]: e.detail.value });
  },

  onDateChange(e) {
    const { key } = e.currentTarget.dataset;
    this.setData({ [`formData.${key}`]: e.detail.value });
  },

  onSelectChange(e) {
    const { key, options } = e.currentTarget.dataset;
    const val = options[parseInt(e.detail.value)];
    this.setData({ [`formData.${key}`]: val });
  },

  onRelationChange(e) {
    const { key, source, valuefield } = e.currentTarget.dataset;
    const opts = this.data.relationOptions[source] || [];
    const selected = opts[parseInt(e.detail.value)];
    if (!selected) return;
    const val = valuefield === 'entry_id' ? selected.entry_id : selected.id;
    this.setData({
      [`formData.${key}`]:   val,
      [`formDisplay.${key}`]: selected.label,
    });
  },

  async onSubmit() {
    if (this.data.submitting) return;

    // 必填校验
    const failed = this.data.fields.find(
      f => f.required && (this.data.formData[f.key] === undefined || this.data.formData[f.key] === '')
    );
    if (failed) {
      wx.showToast({ title: failed.label + ' 不能为空', icon: 'none', duration: 2000 });
      return;
    }

    this.setData({ submitting: true });
    wx.showLoading({ title: '保存中...' });

    try {
      const { module, id, isEdit, formData } = this.data;
      const r = isEdit
        ? await api.update(module, id, formData)
        : await api.create(module, formData);

      if (r.success) {
        // 命中审批：未直接保存，生成审批单
        if (r.data && r.data.pending) {
          wx.hideLoading();
          wx.showModal({ title: '已提交审批', content: r.data.message || '操作需审批通过后生效', showCancel: false, success: () => wx.navigateBack() });
          this.setData({ submitting: false });
          return;
        }
        wx.showToast({ title: isEdit ? '修改成功' : '新增成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1200);
      } else {
        wx.showToast({ title: r.message || '保存失败', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '网络错误，请检查连接', icon: 'none' });
    }

    wx.hideLoading();
    this.setData({ submitting: false });
  },
});
