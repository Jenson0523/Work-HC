/**
 * 通用工具函数
 *   genSerialNo  生成业务编号（前缀-日期-随机码），如 QY-20260603-A1B2C3
 *   numToChinese 金额转中文大写（财务收支用）
 *   getPage      解析分页参数
 *   ok / fail    统一的成功/失败 JSON 返回
 */

// 生成业务编号：prefix 为表的前缀（见 config/tables.js 的 serial.prefix）
function genSerialNo(prefix) {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substr(2, 6).toUpperCase();
  return `${prefix}-${y}${m}${day}-${rand}`;
}

function now() { return new Date().toISOString().replace('T', ' ').substring(0, 19); }
function today() { return new Date().toISOString().substring(0, 10); }

function numToChinese(num) {
  if (!num || isNaN(num)) return '';
  const digits = ['零','壹','贰','叁','肆','伍','陆','柒','捌','玖'];
  const units = ['','拾','佰','仟'];
  const bigUnits = ['','万','亿'];
  num = Math.abs(parseFloat(num));
  let intPart = Math.floor(num);
  let decPart = Math.round((num - intPart) * 100);
  let result = '';
  if (intPart === 0) { result = '零'; }
  else {
    const groups = [];
    let tmp = intPart;
    while (tmp > 0) { groups.push(tmp % 10000); tmp = Math.floor(tmp / 10000); }
    for (let g = groups.length - 1; g >= 0; g--) {
      const grp = groups[g];
      if (grp === 0) { result += '零'; continue; }
      let grpStr = ''; let zeroFlag = false;
      for (let i = 3; i >= 0; i--) {
        const d2 = Math.floor(grp / Math.pow(10, i)) % 10;
        if (d2 === 0) { zeroFlag = true; }
        else { if (zeroFlag) { grpStr += '零'; zeroFlag = false; } grpStr += digits[d2] + units[i]; }
      }
      result += grpStr + bigUnits[g];
    }
    result = result.replace(/零+/g, '零').replace(/零$/, '');
  }
  result += '元';
  if (decPart === 0) { result += '整'; }
  else {
    const jiao = Math.floor(decPart / 10), fen = decPart % 10;
    if (jiao > 0) result += digits[jiao] + '角';
    if (fen > 0) result += digits[fen] + '分';
  }
  return result;
}

// 解析分页参数：page 页码、pageSize 每页条数(最大100)、offset 偏移量
function getPage(req) {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 20));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

// 统一返回格式：前端通过 success 判断成败
const ok = (res, data) => res.json({ success: true, data });
const fail = (res, msg, status = 400) => res.status(status).json({ success: false, message: msg });

module.exports = { genSerialNo, now, today, numToChinese, getPage, ok, fail };
