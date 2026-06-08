/**
 * 演示数据注入脚本
 * 运行方式: node seed.js
 * 注意: 需要先启动 server.js
 */
const http = require('http');

const BASE = 'http://localhost:3000';

function post(path, data) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(data);
    const req = http.request(BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch(e) { resolve({}); } });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function seed() {
  console.log('开始注入演示数据...\n');

  // ===== 一、企业信息 =====
  console.log('→ 企业信息');
  const e1 = await post('/api/enterprises', {
    company_name: '华兴建设集团有限公司',
    credit_code:  '91110108MA001ABC01',
    legal_rep:    '张建国',
    reg_address:  '北京市朝阳区建国路88号',
    phone:        '010-85678901',
    bank_name:    '中国建设银行北京分行',
    bank_account: '11001234567890123456',
  });
  const e2 = await post('/api/enterprises', {
    company_name: '鑫源矿业开发有限公司',
    credit_code:  '91340100MA002DEF02',
    legal_rep:    '李鑫源',
    reg_address:  '安徽省合肥市包河区工业大道188号',
    phone:        '0551-63456789',
    bank_name:    '中国工商银行合肥分行',
    bank_account: '10020987654321098765',
  });
  const e3 = await post('/api/enterprises', {
    company_name: '恒通土石方工程有限公司',
    credit_code:  '91420100MA003GHI03',
    legal_rep:    '王恒通',
    reg_address:  '湖北省武汉市东西湖区金银湖路56号',
    phone:        '027-83456789',
    bank_name:    '交通银行武汉分行',
    bank_account: '32001234567890001234',
  });
  console.log('  ✓ 3家企业');

  // ===== 二、项目档案 =====
  console.log('→ 项目档案');
  const p1 = await post('/api/projects', {
    project_name:    '合肥新站区铁矿石开采项目',
    enterprise_id:   e2.data.id,
    location:        '安徽省合肥市新站区',
    main_content:    '铁矿石露天开采及运输，设计年产量120万吨，含道路修建及排土场建设',
    status:          '进行中',
    start_date:      '2024-03-01',
    planned_end_date:'2026-12-31',
    manager:         '陈大伟',
    manager_phone:   '13812345678',
    notes:           '重点项目，需严格执行安全生产规程',
  });
  const p2 = await post('/api/projects', {
    project_name:    '武汉市蔡甸区土方平整工程',
    enterprise_id:   e3.data.id,
    location:        '湖北省武汉市蔡甸区',
    main_content:    '工业园区场地平整，土方量约85万立方，需外运弃土30万立方',
    status:          '进行中',
    start_date:      '2025-01-15',
    planned_end_date:'2025-09-30',
    manager:         '刘志强',
    manager_phone:   '13698765432',
  });
  const p3 = await post('/api/projects', {
    project_name:    '北京顺义砂石料供应项目',
    enterprise_id:   e1.data.id,
    location:        '北京市顺义区',
    main_content:    '建筑用砂石骨料生产及配送，供应北京东部区域建设项目',
    status:          '已完工',
    start_date:      '2023-06-01',
    planned_end_date:'2024-12-31',
    manager:         '赵明',
    manager_phone:   '13500001234',
  });
  console.log('  ✓ 3个项目');

  // ===== 三、班组信息 =====
  console.log('→ 班组信息');
  const t1 = await post('/api/teams', {
    enterprise_id: e2.data.id, project_id: p1.data.id,
    team_name: '矿山开采一队', team_type: '开采队',
    team_leader: '孙大明', site_manager: '周建平',
    contact: '孙大明', contact_phone: '13711112222',
  });
  const t2 = await post('/api/teams', {
    enterprise_id: e2.data.id, project_id: p1.data.id,
    team_name: '运输车队', team_type: '运输队',
    team_leader: '钱运来', site_manager: '陈大伟',
    contact: '钱运来', contact_phone: '13833334444',
  });
  const t3 = await post('/api/teams', {
    enterprise_id: e3.data.id, project_id: p2.data.id,
    team_name: '土方作业队', team_type: '施工队',
    team_leader: '吴土方', site_manager: '刘志强',
    contact: '吴土方', contact_phone: '13955556666',
  });
  console.log('  ✓ 3个班组');

  // ===== 四、机械进场 =====
  console.log('→ 机械进场');
  const m1 = await post('/api/machinery', {
    device_type: '挖掘机 PC360', operator: '陈大伟',
    ownership: '租用', partner_name: '鑫源矿业开发有限公司',
    project_id: p1.data.id, team_id: t1.data.id,
    driver: '张师傅', origin_point: '合肥矿区A区',
    entry_datetime: '2024-03-05',
  });
  const m2 = await post('/api/machinery', {
    device_type: '自卸卡车 豪沃T7H', operator: '陈大伟',
    ownership: '租用', partner_name: '合肥重运物流有限公司',
    project_id: p1.data.id, team_id: t2.data.id,
    driver: '李运输', origin_point: '合肥矿区A区',
    entry_datetime: '2024-03-06',
  });
  const m3 = await post('/api/machinery', {
    device_type: '自卸卡车 豪沃T7H', operator: '陈大伟',
    ownership: '自有', partner_name: '',
    project_id: p1.data.id, team_id: t2.data.id,
    driver: '王卡车', origin_point: '合肥矿区B区',
    entry_datetime: '2024-03-08',
  });
  const m4 = await post('/api/machinery', {
    device_type: '推土机 D8T', operator: '刘志强',
    ownership: '租用', partner_name: '武汉工程机械租赁公司',
    project_id: p2.data.id, team_id: t3.data.id,
    driver: '赵推土', origin_point: '蔡甸园区东区',
    entry_datetime: '2025-01-20',
  });
  const m5 = await post('/api/machinery', {
    device_type: '装载机 ZL50CN', operator: '刘志强',
    ownership: '自有', partner_name: '',
    project_id: p2.data.id, team_id: t3.data.id,
    driver: '孙装载', origin_point: '蔡甸园区西区',
    entry_datetime: '2025-01-22',
  });
  const m6 = await post('/api/machinery', {
    device_type: '挖掘机 CAT320', operator: '赵明',
    ownership: '自有', partner_name: '',
    project_id: p3.data.id, team_id: t1.data.id,
    driver: '钱挖掘', origin_point: '顺义砂石场',
    entry_datetime: '2023-06-10',
    is_exited: '1',
  });
  console.log('  ✓ 6台机械（5在场，1已退场）');

  // ===== 五、在岗日志 =====
  console.log('→ 在岗日志');
  const today = new Date().toISOString().substring(0, 10);
  const logs = [
    { machinery_entry_id: m1.data.entry_id, device_type: '挖掘机 PC360',     driver: '张师傅', checkin_type: '上班', checkin_time: today + 'T07:32:00' },
    { machinery_entry_id: m2.data.entry_id, device_type: '自卸卡车 豪沃T7H', driver: '李运输', checkin_type: '上班', checkin_time: today + 'T07:45:00' },
    { machinery_entry_id: m3.data.entry_id, device_type: '自卸卡车 豪沃T7H', driver: '王卡车', checkin_type: '上班', checkin_time: today + 'T08:01:00' },
    { machinery_entry_id: m4.data.entry_id, device_type: '推土机 D8T',       driver: '赵推土', checkin_type: '上班', checkin_time: today + 'T07:55:00' },
    { machinery_entry_id: m1.data.entry_id, device_type: '挖掘机 PC360',     driver: '张师傅', checkin_type: '下班', checkin_time: today + 'T17:30:00' },
  ];
  for (const l of logs) await post('/api/attendance_logs', l);
  console.log('  ✓ 5条打卡记录');

  // ===== 六、油料入库 =====
  console.log('→ 油料入库');
  await post('/api/fuel_receipts', {
    operator: '陈大伟', enterprise_id: e2.data.id, project_id: p1.data.id,
    supplier: '中石化合肥供应站', fuel_depot: '矿区A区油库',
    fuel_type: '柴油', vehicle_plate: '皖A·88888',
    total_volume: 5000, receipt_time: '2024-06-01T09:00:00',
    acceptance_method: '流量计量',
  });
  await post('/api/fuel_receipts', {
    operator: '刘志强', enterprise_id: e3.data.id, project_id: p2.data.id,
    supplier: '武汉中燃油品有限公司', fuel_depot: '蔡甸工地油库',
    fuel_type: '柴油', vehicle_plate: '鄂A·12345',
    total_volume: 3000, receipt_time: '2025-02-10T14:30:00',
    acceptance_method: '磅秤称重',
  });
  console.log('  ✓ 2条油料入库');

  // ===== 七、工程计量 =====
  console.log('→ 工程计量');
  const measures = [
    { machinery_entry_id: m2.data.entry_id, unload_point: '矿区排土场1号', vehicle_plate: '皖A·33321', volume: 38.5, unit: '方', measure_time: today + 'T10:20:00' },
    { machinery_entry_id: m3.data.entry_id, unload_point: '矿区排土场1号', vehicle_plate: '皖A·44432', volume: 42.0, unit: '方', measure_time: today + 'T11:05:00' },
    { machinery_entry_id: m2.data.entry_id, unload_point: '矿区排土场2号', vehicle_plate: '皖A·33321', volume: 40.0, unit: '方', measure_time: today + 'T14:30:00' },
    { machinery_entry_id: m4.data.entry_id, unload_point: '弃土区3号', vehicle_plate: '鄂A·55543', volume: 120.0, unit: '方', measure_time: today + 'T09:50:00' },
  ];
  for (const m of measures) await post('/api/project_measurements', m);
  console.log('  ✓ 4条工程计量');

  // ===== 八、财务收支 =====
  console.log('→ 财务收支');
  const txns = [
    { operator: '财务部', enterprise_id: e2.data.id, trans_type: '收入', category: '工程款', summary: '合肥矿山项目第一期工程款', amount: 2500000, transaction_date: '2024-05-01', department: '财务部' },
    { operator: '财务部', enterprise_id: e2.data.id, trans_type: '收入', category: '工程款', summary: '合肥矿山项目第二期工程款', amount: 1800000, transaction_date: '2024-09-15', department: '财务部' },
    { operator: '陈大伟', enterprise_id: e2.data.id, trans_type: '支出', category: '机械租赁', summary: '挖掘机PC360月租费用', amount: 85000, transaction_date: '2024-04-01', department: '工程部' },
    { operator: '陈大伟', enterprise_id: e2.data.id, trans_type: '支出', category: '油料费用', summary: '5000升柴油采购款', amount: 41000, transaction_date: '2024-06-02', department: '工程部' },
    { operator: '刘志强', enterprise_id: e3.data.id, trans_type: '收入', category: '工程款', summary: '蔡甸土方项目预付款', amount: 900000, transaction_date: '2025-01-10', department: '财务部' },
    { operator: '刘志强', enterprise_id: e3.data.id, trans_type: '支出', category: '机械租赁', summary: '推土机D8T租赁费', amount: 62000, transaction_date: '2025-02-01', department: '工程部' },
    { operator: '刘志强', enterprise_id: e3.data.id, trans_type: '支出', category: '人工费', summary: '土方作业队2月工资', amount: 156000, transaction_date: '2025-03-05', department: '工程部' },
    { operator: '财务部', enterprise_id: e1.data.id, trans_type: '收入', category: '货款', summary: '顺义砂石项目尾款结算', amount: 380000, transaction_date: '2025-01-20', department: '财务部' },
  ];
  for (const t of txns) await post('/api/finance_transactions', t);
  console.log('  ✓ 8条财务收支');

  // ===== 九、财务记账 =====
  console.log('→ 财务记账');
  const books = [
    { operator: '财务部', enterprise_id: e2.data.id, account_type: '收入', amount: 2500000, summary: '合肥矿山一期款', book_date: '2024-05-01', project_id: p1.data.id },
    { operator: '财务部', enterprise_id: e2.data.id, account_type: '支出', amount: 85000,   summary: '挖掘机月租',     book_date: '2024-05-05', project_id: p1.data.id },
    { operator: '财务部', enterprise_id: e2.data.id, account_type: '收入', amount: 1800000, summary: '合肥矿山二期款', book_date: '2024-09-15', project_id: p1.data.id },
    { operator: '财务部', enterprise_id: e2.data.id, account_type: '支出', amount: 41000,   summary: '柴油采购',       book_date: '2024-09-20', project_id: p1.data.id },
    { operator: '财务部', enterprise_id: e3.data.id, account_type: '收入', amount: 900000,  summary: '蔡甸项目预付款', book_date: '2025-01-10', project_id: p2.data.id },
    { operator: '财务部', enterprise_id: e3.data.id, account_type: '支出', amount: 218000,  summary: '租赁+工资',     book_date: '2025-03-05', project_id: p2.data.id },
    { operator: '财务部', enterprise_id: e1.data.id, account_type: '收入', amount: 380000,  summary: '顺义砂石尾款',  book_date: '2025-01-20', project_id: p3.data.id },
  ];
  for (const b of books) await post('/api/finance_bookkeeping', b);
  console.log('  ✓ 7条财务记账');

  console.log('\n====== 演示数据注入完成 ======');
  console.log('现在刷新小程序即可看到数据 🎉');
}

seed().catch(e => {
  console.error('注入失败：', e.message);
  console.error('请确认 server.js 已启动（node server.js）');
});
