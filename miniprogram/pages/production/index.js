/**
 * 生产管理 Tab 页（底部第4个标签）
 * 通用逻辑在 utils/modulePage.js。
 * 特殊处理：「在岗日志」列表项采用 左2/3信息 + 右1/3打卡照片 的布局，
 *           并支持点击照片放大预览。
 */
const createModulePage = require('../../utils/modulePage');

// 子标签 → 数据库表
const TABS = [
  { name: '在岗日志', module: 'attendance_logs' },
  { name: '油料入库', module: 'fuel_receipts' },
  { name: '油量计量', module: 'fuel_measurements' },
  { name: '工程计量', module: 'project_measurements' },
];

const base = createModulePage(3, TABS); // 3 = 底部标签第4个

Page(Object.assign({}, base, {
  data: Object.assign({}, base.data, { baseUrl: '' }),

  onLoad() {
    // 照片是相对路径(/uploads/...)，需拼服务器地址才能显示
    this.setData({ baseUrl: getApp().globalData.baseUrl });
  },

  // 点击打卡照片放大预览
  previewPhoto(e) {
    const url = e.currentTarget.dataset.url;
    if (url) wx.previewImage({ urls: [url], current: url });
  },
}));
