const auth = require('./utils/auth');

App({
  globalData: {
    // 本地开发：填你电脑局域网 IP；上线改成 https 域名
    baseUrl: 'http://192.168.1.5:3000',
    // 腾讯位置服务 key（用于把打卡经纬度逆解析成中文地址；留空则水印只显示经纬度）
    // 申请地址：https://lbs.qq.com/  申请后填到这里即可，无需改代码
    mapKey: 'GT2BZ-3S2W4-3OZUP-KYYJG-U65FS-CABYL',
    // 首页 KPI 点击跳转时，临时记录要切换到的子标签（被目标 Tab 页 onShow 读取后清空）
    jumpModule: null
  },
  onLaunch() {
    // 未登录直接进登录页
    if (!auth.isLogin()) {
      wx.reLaunch({ url: '/pages/login/index' });
    }
  }
});
