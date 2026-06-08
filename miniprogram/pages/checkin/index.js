/**
 * 机械打卡页（实时拍照 + 水印）
 * ───────────────────────────────────────────────
 * 流程：
 *   1. <camera> 实时取景（禁止相册，只能现拍）
 *   2. 拍照后用 canvas 在照片上叠加"时间 / 经纬度 / 定位地址"水印（不可改）
 *   3. 合成图上传后端，再创建 attendance_logs 打卡记录
 * 注意：camera/canvas 在开发者工具模拟器受限，需真机预览测试。
 *      定位中文地址需在 app.js 配 mapKey（腾讯位置服务），否则只显示经纬度。
 */
const api = require('../../utils/api');
const auth = require('../../utils/auth');
const app = getApp();

function pad(n) { return n < 10 ? '0' + n : '' + n; }
function nowStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

Page({
  data: {
    machineryList: [], machineryNames: [], machineryIndex: -1, machineryEntryId: '',
    checkinType: '上班', notes: '',
    nowText: '', locText: '定位中…', address: '',
    latitude: null, longitude: null,
    photoPath: '', photoUrl: '',
    submitting: false, camReady: true,
  },

  onLoad() {
    if (!auth.requireLogin()) return;
    this.loadMachinery();
    this.tick(); this._timer = setInterval(() => this.tick(), 1000);
    this.getLoc();
  },
  onUnload() { clearInterval(this._timer); },

  tick() { this.setData({ nowText: nowStr() }); },

  async loadMachinery() {
    try {
      const r = await api.all('machinery');
      if (r.success) {
        this.setData({
          machineryList: r.data,
          machineryNames: r.data.map(m => `${m.entry_id}　${m.device_type || ''}${m.driver ? ' / ' + m.driver : ''}`),
        });
      }
    } catch (e) {}
  },

  // 获取定位（经纬度 + 可选中文地址）
  getLoc() {
    wx.getLocation({
      type: 'gcj02',
      success: (r) => {
        this.setData({
          latitude: r.latitude, longitude: r.longitude,
          locText: `经度 ${r.longitude.toFixed(5)}　纬度 ${r.latitude.toFixed(5)}`,
        });
        this.reverseGeocode(r.latitude, r.longitude);
      },
      fail: () => {
        this.setData({ locText: '未获取到定位（请授权位置权限）' });
        wx.showModal({ title: '需要定位权限', content: '打卡需记录现场位置，请在设置中允许位置权限', showCancel: false });
      }
    });
  },

  // 逆地址解析（需 mapKey）
  reverseGeocode(lat, lng) {
    const key = app.globalData.mapKey;
    if (!key) return;
    wx.request({
      url: `https://apis.map.qq.com/ws/geocoder/v1/?location=${lat},${lng}&key=${key}`,
      success: (res) => {
        if (res.data && res.data.status === 0 && res.data.result) {
          this.setData({ address: res.data.result.address, locText: res.data.result.address });
        }
      }
    });
  },

  onMachinery(e) {
    const idx = parseInt(e.detail.value);
    this.setData({ machineryIndex: idx, machineryEntryId: this.data.machineryList[idx].entry_id });
  },
  setType(e) { this.setData({ checkinType: e.currentTarget.dataset.t }); },
  onNotes(e) { this.setData({ notes: e.detail.value }); },

  camError() {
    this.setData({ camReady: false });
    wx.showToast({ title: '相机不可用，请用真机并授权', icon: 'none', duration: 2500 });
  },

  // 拍照
  takePhoto() {
    if (!this.data.machineryEntryId) return wx.showToast({ title: '请先选择机械设备', icon: 'none' });
    const ctx = wx.createCameraContext();
    wx.showLoading({ title: '处理中…', mask: true });
    ctx.takePhoto({
      quality: 'high',
      success: (res) => this.composeWatermark(res.tempImagePath),
      fail: () => { wx.hideLoading(); wx.showToast({ title: '拍照失败', icon: 'none' }); }
    });
  },

  // canvas 叠加水印
  composeWatermark(src) {
    const q = wx.createSelectorQuery().in(this);
    q.select('#wmCanvas').fields({ node: true, size: true }).exec((res) => {
      if (!res[0]) { wx.hideLoading(); return; }
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const img = canvas.createImage();
      img.onload = () => {
        const W = Math.min(img.width, 1080);
        const scale = W / img.width;
        const H = Math.round(img.height * scale);
        canvas.width = W; canvas.height = H;
        ctx.drawImage(img, 0, 0, W, H);

        // 半透明水印底条
        const lines = [
          '时间：' + this.data.nowText,
          '经纬度：' + (this.data.longitude != null ? `${this.data.longitude.toFixed(5)}, ${this.data.latitude.toFixed(5)}` : '未获取'),
          '位置：' + (this.data.address || this.data.locText),
          '助企腾飞 · 现场打卡',
        ];
        const fs = Math.max(20, Math.round(W * 0.032));
        const lh = Math.round(fs * 1.5);
        const barH = lh * lines.length + lh * 0.6;
        const grad = ctx.createLinearGradient(0, H - barH, 0, H);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.25, 'rgba(0,0,0,0.55)');
        grad.addColorStop(1, 'rgba(0,0,0,0.75)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, H - barH, W, barH);

        // 左侧金色竖条
        ctx.fillStyle = '#e8c96a';
        ctx.fillRect(Math.round(W * 0.04), H - barH + lh * 0.5, 6, lh * lines.length);

        ctx.fillStyle = '#ffffff';
        ctx.font = `${fs}px sans-serif`;
        ctx.textBaseline = 'middle';
        const x = Math.round(W * 0.04) + 22;
        lines.forEach((t, i) => {
          if (i === lines.length - 1) { ctx.fillStyle = '#e8c96a'; ctx.font = `bold ${fs}px sans-serif`; }
          ctx.fillText(t, x, H - barH + lh * (i + 1));
        });

        wx.canvasToTempFilePath({
          canvas,
          success: (r) => { wx.hideLoading(); this.setData({ photoPath: r.tempFilePath }); this.uploadPhoto(r.tempFilePath); },
          fail: () => { wx.hideLoading(); wx.showToast({ title: '生成失败', icon: 'none' }); }
        });
      };
      img.src = src;
    });
  },

  uploadPhoto(path) {
    wx.showLoading({ title: '上传中…', mask: true });
    wx.uploadFile({
      url: app.globalData.baseUrl + '/api/upload/attendance',
      filePath: path, name: 'files',
      header: { Authorization: 'Bearer ' + auth.getToken() },
      success: (r) => {
        wx.hideLoading();
        try {
          const data = JSON.parse(r.data);
          if (data.success && data.data[0]) this.setData({ photoUrl: data.data[0].url });
          else wx.showToast({ title: '上传失败', icon: 'none' });
        } catch (e) { wx.showToast({ title: '上传异常', icon: 'none' }); }
      },
      fail: () => { wx.hideLoading(); wx.showToast({ title: '上传失败，检查网络', icon: 'none' }); }
    });
  },

  retake() { this.setData({ photoPath: '', photoUrl: '' }); },

  async submit() {
    if (!this.data.machineryEntryId) return wx.showToast({ title: '请选择机械设备', icon: 'none' });
    if (!this.data.photoUrl) return wx.showToast({ title: '请先拍照打卡', icon: 'none' });
    this.setData({ submitting: true });
    try {
      const r = await api.create('attendance_logs', {
        machinery_entry_id: this.data.machineryEntryId,
        checkin_type: this.data.checkinType,
        photo_attachment: this.data.photoUrl,
        notes: this.data.notes,
      });
      if (r.success) {
        if (r.data && r.data.pending) {
          wx.showModal({ title: '已提交审批', content: r.data.message || '打卡需审批通过后生效', showCancel: false, success: () => wx.navigateBack() });
          this.setData({ submitting: false });
          return;
        }
        wx.showToast({ title: '打卡成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1000);
      }
    } catch (e) {}
    this.setData({ submitting: false });
  },
});
