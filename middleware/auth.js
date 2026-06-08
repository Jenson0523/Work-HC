const jwt = require('jsonwebtoken');
const { hasPermission } = require('../config/permissions');
const { fail } = require('../lib/helpers');

const SECRET = process.env.JWT_SECRET || 'yida_secret';
const EXPIRES = process.env.JWT_EXPIRES || '7d';

function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: EXPIRES });
}

// 登录校验：解析 token，挂到 req.user
function authRequired(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : (req.query.token || '');
  if (!token) return fail(res, '未登录或登录已过期', 401);
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch (e) {
    return fail(res, '登录已过期，请重新登录', 401);
  }
}

// 权限校验工厂：requirePerm('finance_transactions:view')
function requirePerm(perm) {
  return (req, res, next) => {
    if (!req.user) return fail(res, '未登录', 401);
    const perms = req.user.permissions || [];
    if (hasPermission(perms, perm)) return next();
    return fail(res, '没有操作权限：' + perm, 403);
  };
}

// 唯一超级主管理员校验：用户/角色管理等敏感操作仅超管可用
function requireSuper(req, res, next) {
  if (!req.user) return fail(res, '未登录', 401);
  if (req.user.is_super === 1) return next();
  return fail(res, '仅超级主管理员可操作', 403);
}

module.exports = { signToken, authRequired, requirePerm, requireSuper, SECRET };
