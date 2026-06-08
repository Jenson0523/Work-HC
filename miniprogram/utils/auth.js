/**
 * 登录态 & 权限工具
 * ───────────────────────────────────────────────
 * - saveLogin/getUser/getToken  管理本地登录信息(存在微信 Storage)
 * - requireLogin                 页面 onShow 调用，未登录跳登录页
 * - hasPerm('表名:操作')         判断当前用户是否有某权限
 * - permSet('表名')              返回该表的 增/删/改/查/导出 权限集合
 * 权限数据来自登录时后端返回的 user.permissions 数组。
 */
const KEY_TOKEN = 'yida_token';
const KEY_USER = 'yida_user';

function saveLogin(token, user) {
  wx.setStorageSync(KEY_TOKEN, token);
  wx.setStorageSync(KEY_USER, user || {});
}
function getToken() { return wx.getStorageSync(KEY_TOKEN) || ''; }
function getUser()  { return wx.getStorageSync(KEY_USER) || null; }
function isLogin()  { return !!getToken(); }

function clearLogin() {
  wx.removeStorageSync(KEY_TOKEN);
  wx.removeStorageSync(KEY_USER);
}
function logout() {
  clearLogin();
  wx.reLaunch({ url: '/pages/login/index' });
}

// 未登录则跳登录页；返回是否已登录
function requireLogin() {
  if (!isLogin()) { wx.reLaunch({ url: '/pages/login/index' }); return false; }
  return true;
}

// 权限判断： "finance_transactions:view"
function hasPerm(perm) {
  const u = getUser();
  if (!u || !Array.isArray(u.permissions)) return false;
  const p = u.permissions;
  if (p.includes('*')) return true;
  if (p.includes(perm)) return true;
  const mod = perm.split(':')[0];
  if (p.includes(mod + ':*')) return true;
  return false;
}

// 该模块是否有任一操作权限（用于判断是否显示入口）
function canModule(mod) {
  return hasPerm(`${mod}:view`) || hasPerm(`${mod}:create`) || hasPerm(`${mod}:edit`);
}

// 是否唯一超级主管理员（用户/角色管理仅超管可用）
function isSuper() {
  const u = getUser();
  return !!(u && u.is_super === 1);
}

// 计算某模块的增删改查导出权限集合
function permSet(mod) {
  return {
    view:   hasPerm(`${mod}:view`),
    create: hasPerm(`${mod}:create`),
    edit:   hasPerm(`${mod}:edit`),
    delete: hasPerm(`${mod}:delete`),
    export: hasPerm(`${mod}:export`),
  };
}

module.exports = { saveLogin, getToken, getUser, isLogin, clearLogin, logout, requireLogin, hasPerm, canModule, permSet, isSuper };
