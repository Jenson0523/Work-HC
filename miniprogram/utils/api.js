/**
 * 网络请求封装（所有页面通过它访问后端）
 * ───────────────────────────────────────────────
 * - 自动在请求头带上登录 token（Authorization: Bearer xxx）
 * - 401(登录失效) 自动清登录态并跳回登录页
 * - 403(无权限) 自动 toast 提示
 * - 提供 list/getOne/create/update/remove/all 等快捷方法
 * - exportFile 下载并打开 Excel/Word
 * 服务器地址取自 app.js 的 globalData.baseUrl。
 */
const auth = require('./auth');

function baseUrl() { return getApp().globalData.baseUrl; }

let redirecting = false;

function request(method, path, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: baseUrl() + path,
      method,
      data,
      header: {
        'content-type': 'application/json',
        'Authorization': 'Bearer ' + auth.getToken(),
      },
      success(res) {
        // 登录失效
        if (res.statusCode === 401) {
          if (!redirecting) {
            redirecting = true;
            auth.clearLogin();
            wx.showToast({ title: '登录已过期，请重新登录', icon: 'none' });
            setTimeout(() => { redirecting = false; wx.reLaunch({ url: '/pages/login/index' }); }, 800);
          }
          return reject(res.data);
        }
        // 无权限
        if (res.statusCode === 403) {
          wx.showToast({ title: (res.data && res.data.message) || '没有操作权限', icon: 'none' });
          return reject(res.data);
        }
        if (res.statusCode >= 200 && res.statusCode < 300) return resolve(res.data);
        wx.showToast({ title: (res.data && res.data.message) || '请求失败', icon: 'none' });
        reject(res.data);
      },
      fail(err) {
        wx.showToast({ title: '网络错误，请检查服务器', icon: 'none', duration: 2000 });
        reject(err);
      }
    });
  });
}

const api = {
  get:    (path)       => request('GET',    path),
  post:   (path, data) => request('POST',   path, data),
  put:    (path, data) => request('PUT',    path, data),
  delete: (path)       => request('DELETE', path),

  list: (module, params = {}) => {
    const qs = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    return request('GET', `/api/${module}${qs ? '?' + qs : ''}`);
  },
  getOne: (module, id)       => request('GET',    `/api/${module}/${id}`),
  create: (module, data)     => request('POST',   `/api/${module}`, data),
  update: (module, id, data) => request('PUT',    `/api/${module}/${id}`, data),
  remove: (module, id)       => request('DELETE', `/api/${module}/${id}`),
  all:    (module)           => request('GET',    `/api/${module}/all`),

  // 导出（带 token）
  exportFile(module, format) {
    const fileType = format === 'word' ? 'doc' : 'xlsx';
    wx.showLoading({ title: '正在生成...', mask: true });
    wx.downloadFile({
      url: `${baseUrl()}/api/export/${module}?format=${format}`,
      header: { 'Authorization': 'Bearer ' + auth.getToken() },
      success(res) {
        wx.hideLoading();
        if (res.statusCode !== 200) { wx.showToast({ title: '导出失败或无权限', icon: 'none' }); return; }
        wx.openDocument({
          filePath: res.tempFilePath, fileType, showMenu: true,
          fail() { wx.showToast({ title: '无法打开文件', icon: 'none' }); }
        });
      },
      fail() { wx.hideLoading(); wx.showToast({ title: '导出失败，请检查网络', icon: 'none' }); }
    });
  },
};

module.exports = api;
