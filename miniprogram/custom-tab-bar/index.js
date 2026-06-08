/**
 * 自定义底部标签栏
 * 每个 Tab 页 onShow 时调 this.getTabBar().setData({selected:序号}) 来高亮。
 * 改标签文字/图标/顺序改下面的 list（要和 app.json 的 tabBar.list 对应）。
 */
Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/index/index',      icon: '🏠', text: '首页' },
      { pagePath: '/pages/customer/index',   icon: '🏢', text: '客户' },
      { pagePath: '/pages/asset/index',      icon: '🚛', text: '资产' },
      { pagePath: '/pages/production/index', icon: '⚙️', text: '生产' },
      { pagePath: '/pages/finance/index',    icon: '💰', text: '财务' },
    ]
  },
  methods: {
    switchTab(e) {
      const { index } = e.currentTarget.dataset;
      const { pagePath } = this.data.list[index];
      wx.switchTab({ url: pagePath });
    }
  }
});
