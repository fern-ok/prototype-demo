/**
 * @name 日志审计
 * @mode axure
 *
 * 日志审计页面（数据管理部门视角），归属「未确定需求 → 数据管理部门」菜单组。
 * 单页面结构：筛选区（10 项条件 + 查询 / 重置 / 导出下拉）+ 日志列表（复选框、分页、跨页勾选）。
 * 日志类型与操作类型为严格联动的枚举：每条演示日志的操作类型均属于其日志类型对应的枚举集合。
 * 导出为纯前端 CSV（UTF-8 BOM），支持「导出全部数据 / 导出当前筛选结果 / 导出已勾选数据」三种范围。
 *
 * 复用后台公共 Layout 与 backend-list.css 列表契约；本页特有样式统一以 .log-audit-scope / .la- 前缀限定，
 * 避免 SPA 局部切换时与其他页面的全局类名互相污染。
 */

import { Fragment, useMemo, useRef, useState } from 'react';
import { ChevronDown, Download } from 'lucide-react';
import Layout from '../../common/Layout';
import specContent from './spec.md?raw';
import changeLogContent from './change.md?raw';
import PasswordGuard from '../../common/PasswordGuard';
import './style.css';
import '../../common/backend-list.css';

/* ============================================================
 * 数据模型与枚举
 * ========================================================== */

type LogType = '登录日志' | '操作日志' | '访问日志' | '系统日志';
type ExecResult = '成功' | '失败';
type ExportScope = 'all' | 'filtered' | 'selected';

interface AuditLog {
  id: number;
  logType: LogType;
  operatorName: string;
  account: string;
  menu: string;
  operationType: string;
  content: string;
  time: string;
  result: ExecResult;
  ip: string;
  sessionId: string;
}

/** 日志类型下拉选项，同时决定演示数据的生成顺序 */
const LOG_TYPE_OPTIONS: LogType[] = ['登录日志', '操作日志', '访问日志', '系统日志'];

/** 执行结果下拉选项 */
const RESULT_OPTIONS: ExecResult[] = ['成功', '失败'];

/**
 * 日志类型 → 操作类型枚举（严格联动，列表演示数据与业务字典口径一致）。
 * 登录日志：登录、退出登录
 * 操作日志：新增、编辑、变更、撤销、删除、发布、取消发布、回复、隐藏、展示、导出、上报、禁用、启用、角色配置、权限设置、字典配置
 * 访问日志：调用、沙箱 / TEE 访问、越权访问
 * 系统日志：节点心跳、存证上链、数据同步
 */
const OPERATION_TYPE_MAP: Record<LogType, string[]> = {
  '登录日志': ['登录', '退出登录'],
  '操作日志': ['新增', '编辑', '变更', '撤销', '删除', '发布', '取消发布', '回复', '隐藏', '展示', '导出', '上报', '禁用', '启用', '角色配置', '权限设置', '字典配置'],
  '访问日志': ['调用', '沙箱 / TEE 访问', '越权访问'],
  '系统日志': ['节点心跳', '存证上链', '数据同步']
};

/** 各日志类型下常见的业务菜单（演示数据用） */
const MENU_BY_TYPE: Record<LogType, string[]> = {
  '登录日志': ['系统登录', '统一身份认证'],
  '操作日志': ['数据资源目录', '产品库', '机构监管', '备案管理', '订单交付监管', '数据资源授权/申请', '领域管理', '需求管理', '业务概览', '系统管理'],
  '访问日志': ['统一目录查询', '数据产品服务', '安全沙箱'],
  '系统日志': ['系统监控', '区块链存证', '数据同步任务']
};

/** 操作类型 → 操作内容示例文案 */
const CONTENT_BY_OPERATION: Record<string, string> = {
  '登录': '账号通过统一身份认证登录平台',
  '退出登录': '账号主动退出平台登录会话',
  '新增': '新增数据资源「湖南省医保结算数据集」',
  '编辑': '编辑数据资源目录「省本级法人基础信息」目录属性',
  '变更': '变更产品「长沙市企业信用信息核验API」版本信息',
  '撤销': '撤销备案单「BA202611030021」',
  '删除': '删除草稿数据资源「交通流量临时数据集」',
  '发布': '发布数据产品「湖南省医疗就诊数据再开发产品」',
  '取消发布': '取消发布数据产品「岳阳市水文气象预警API」',
  '回复': '回复需求「医保结算数据核验场景」处理意见',
  '隐藏': '隐藏产品库中的「产业链供应链数据集」',
  '展示': '展示产品库中的「教育质量评估数据集」',
  '导出': '导出机构监管名单（当前筛选结果 26 条）',
  '上报': '上报实施方案备案材料至省数据局',
  '禁用': '禁用运营机构账号「yunying_cs」',
  '启用': '启用实施机构账号「shishi_zz」',
  '角色配置': '为账号「zhangwei_hn」配置「数据管理部门」角色',
  '权限设置': '设置角色「监管专员」的菜单与数据权限',
  '字典配置': '配置数据字典「授权运营类型」枚举项',
  '调用': '调用 API 产品「企业信用信息核验接口」',
  '沙箱 / TEE 访问': '在安全沙箱中访问「医保结算个人画像数据集」',
  '越权访问': '尝试访问未授权的「省本级财政数据目录」被拦截',
  '节点心跳': '采集可信计算节点 NODE-07 心跳状态',
  '存证上链': '将授权凭证哈希写入区块链存证合约',
  '数据同步': '执行省本级数据资源目录增量同步任务'
};

/** 法人经办人与操作账号一一对应（演示数据） */
const OPERATORS = [
  { name: '张伟', account: 'zhangwei_hn' },
  { name: '李娜', account: 'lina_sjj' },
  { name: '王强', account: 'wangqiang_cs' },
  { name: '刘敏', account: 'liumin_xt' },
  { name: '陈杰', account: 'chenjie_data' },
  { name: '赵静', account: 'zhaojing_zz' },
  { name: '孙浩', account: 'sunhao_yy' },
  { name: '周婷', account: 'zhouting_hn' }
];

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * 演示日志：覆盖 4 类日志的全部 25 种操作类型，每种生成 2 条（共 50 条），
 * 时间、IP、会话 ID 由序号稳定推导，按操作时间倒序展示（最新在前）。
 */
const seedLogs: AuditLog[] = (function buildSeedLogs() {
  const list: AuditLog[] = [];
  let id = 1;
  LOG_TYPE_OPTIONS.forEach(function (logType) {
    const operations = OPERATION_TYPE_MAP[logType];
    const menus = MENU_BY_TYPE[logType];
    operations.forEach(function (operationType, opIndex) {
      for (let repeat = 0; repeat < 2; repeat++) {
        const person = OPERATORS[(id * 3 + opIndex) % OPERATORS.length];
        const day = 1 + ((id * 5 + opIndex) % 12);
        const hour = 8 + ((id * 3 + repeat) % 11);
        const minute = (id * 17 + opIndex * 7) % 60;
        const second = (id * 29 + repeat * 13) % 60;
        // 越权访问固定为失败，其余按序号周期性注入失败样本
        const failed = operationType === '越权访问' || (id + repeat) % 7 === 0;
        list.push({
          id: id,
          logType: logType,
          operatorName: person.name,
          account: person.account,
          menu: menus[(opIndex + repeat) % menus.length],
          operationType: operationType,
          content: CONTENT_BY_OPERATION[operationType] || ('执行「' + operationType + '」操作'),
          time: '2026-11-' + pad(day) + ' ' + pad(hour) + ':' + pad(minute) + ':' + pad(second),
          result: failed ? '失败' : '成功',
          ip: '10.24.' + ((id % 20) + 1) + '.' + (((id * 13) % 254) + 1),
          sessionId: 'SID202611' + pad(day) + String(1000 + id)
        });
        id += 1;
      }
    });
  });
  return list.sort(function (a, b) { return b.time.localeCompare(a.time); });
})();

/** 日志类型标签配色 */
const LOG_TYPE_CLASS: Record<LogType, string> = {
  '登录日志': 'la-type-login',
  '操作日志': 'la-type-operation',
  '访问日志': 'la-type-access',
  '系统日志': 'la-type-system'
};

/* ============================================================
 * CSV 导出工具（纯前端，不引入第三方依赖）
 * ========================================================== */

/** CSV 单元格转义：含逗号、引号、换行时以半角双引号包裹，内部引号加倍 */
function escapeCsvCell(value: string): string {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

/** 生成 CSV 文件并触发浏览器下载，内容带 UTF-8 BOM 保证 Excel 打开中文不乱码 */
function downloadCsv(fileName: string, rows: string[][]): void {
  const csv = rows.map(function (cols) { return cols.map(escapeCsvCell).join(','); }).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** 导出文件名时间戳：yyyyMMddHHmmss */
function buildTimeStamp(): string {
  const d = new Date();
  return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
}

/* ============================================================
 * 页面组件
 * ========================================================== */

const OriginalComponent = () => {
  const [activeMenu] = useState<'log-audit'>('log-audit');
  const [role, setRole] = useState('数据管理部门');

  const [records] = useState<AuditLog[]>(seedLogs);

  // 筛选条件（10 项，输入即生效；【查询】回到第一页，【重置】清空全部条件）
  const [filterLogType, setFilterLogType] = useState('');
  const [filterOperatorName, setFilterOperatorName] = useState('');
  const [filterAccount, setFilterAccount] = useState('');
  const [filterMenu, setFilterMenu] = useState('');
  const [filterOperationType, setFilterOperationType] = useState('');
  const [filterContent, setFilterContent] = useState('');
  const [filterTimeStart, setFilterTimeStart] = useState('');
  const [filterTimeEnd, setFilterTimeEnd] = useState('');
  const [filterResult, setFilterResult] = useState('');
  const [filterIp, setFilterIp] = useState('');
  const [filterSessionId, setFilterSessionId] = useState('');

  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 列表勾选（跨分页保留）、导出菜单、导出结果轻提示
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  /** 按已生效筛选条件过滤（操作时间按日期部分 yyyy-MM-dd 比较，文本类条件为模糊匹配） */
  const filteredList = useMemo(function () {
    return records.filter(function (r) {
      if (filterLogType && r.logType !== filterLogType) return false;
      if (filterOperatorName.trim() && !r.operatorName.includes(filterOperatorName.trim())) return false;
      if (filterAccount.trim() && !r.account.toLowerCase().includes(filterAccount.trim().toLowerCase())) return false;
      if (filterMenu.trim() && !r.menu.includes(filterMenu.trim())) return false;
      if (filterOperationType.trim() && !r.operationType.includes(filterOperationType.trim())) return false;
      if (filterContent.trim() && !r.content.includes(filterContent.trim())) return false;
      const day = r.time.slice(0, 10);
      if (filterTimeStart && day < filterTimeStart) return false;
      if (filterTimeEnd && day > filterTimeEnd) return false;
      if (filterResult && r.result !== filterResult) return false;
      if (filterIp.trim() && !r.ip.includes(filterIp.trim())) return false;
      if (filterSessionId.trim() && !r.sessionId.toLowerCase().includes(filterSessionId.trim().toLowerCase())) return false;
      return true;
    });
  }, [records, filterLogType, filterOperatorName, filterAccount, filterMenu, filterOperationType, filterContent, filterTimeStart, filterTimeEnd, filterResult, filterIp, filterSessionId]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = filteredList.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleQuery = () => {
    setCurrentPage(1);
    setShowExportMenu(false);
  };

  const handleReset = () => {
    setFilterLogType('');
    setFilterOperatorName('');
    setFilterAccount('');
    setFilterMenu('');
    setFilterOperationType('');
    setFilterContent('');
    setFilterTimeStart('');
    setFilterTimeEnd('');
    setFilterResult('');
    setFilterIp('');
    setFilterSessionId('');
    setCurrentPage(1);
    setShowExportMenu(false);
  };

  /** 已勾选数据（按列表原始顺序输出） */
  const selectedList = useMemo(function () {
    return records.filter(function (r) { return selectedIds.indexOf(r.id) >= 0; });
  }, [records, selectedIds]);

  const isSelected = (id: number) => selectedIds.indexOf(id) >= 0;
  const pageAllChecked = paginatedList.length > 0 && paginatedList.every(function (r) { return selectedIds.indexOf(r.id) >= 0; });

  const toggleRow = (id: number) => {
    setSelectedIds(function (prev) {
      return prev.indexOf(id) >= 0 ? prev.filter(function (x) { return x !== id; }) : prev.concat([id]);
    });
  };

  /** 表头复选框：勾选 / 取消当前页全部记录，跨页选择结果仍保留 */
  const toggleCurrentPage = () => {
    const pageIds = paginatedList.map(function (r) { return r.id; });
    setSelectedIds(function (prev) {
      const allIn = pageIds.length > 0 && pageIds.every(function (id) { return prev.indexOf(id) >= 0; });
      if (allIn) return prev.filter(function (id) { return pageIds.indexOf(id) < 0; });
      return prev.concat(pageIds.filter(function (id) { return prev.indexOf(id) < 0; }));
    });
  };

  /** 一次选中当前筛选结果的全部记录（不受每页条数限制） */
  const selectAllFiltered = () => setSelectedIds(filteredList.map(function (r) { return r.id; }));
  const clearSelection = () => setSelectedIds([]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(function () { setToastMessage(''); }, 2600);
  };

  /** 三种导出范围：全量 / 当前筛选结果 / 已勾选 */
  const exportScopes: Array<{ key: ExportScope; name: string; list: AuditLog[] }> = [
    { key: 'all', name: '导出全部数据', list: records },
    { key: 'filtered', name: '导出当前筛选结果', list: filteredList },
    { key: 'selected', name: '导出已勾选数据', list: selectedList }
  ];

  /** 导出列与列表可见列保持一致（复选框不导出，序号重新按导出范围编号） */
  const buildExportRows = (list: AuditLog[]) => {
    const rows: string[][] = [[
      '序号', '日志类型', '法人经办人姓名', '操作账号', '业务菜单', '操作类型',
      '操作内容', '操作时间', '执行结果', 'IP地址', '会话ID'
    ]];
    list.forEach(function (r, idx) {
      rows.push([
        String(idx + 1), r.logType, r.operatorName, r.account, r.menu, r.operationType,
        r.content, r.time, r.result, r.ip, r.sessionId
      ]);
    });
    return rows;
  };

  /** 执行导出：按所选范围生成 CSV 并下载，同时给出结果提示 */
  const handleExport = (scope: ExportScope) => {
    setShowExportMenu(false);
    const meta = exportScopes.filter(function (s) { return s.key === scope; })[0];
    if (!meta || meta.list.length === 0) {
      showToast('暂无可导出的数据，请调整导出范围或筛选条件');
      return;
    }
    downloadCsv('日志审计_' + buildTimeStamp() + '.csv', buildExportRows(meta.list));
    showToast('已导出「' + meta.name + '」共 ' + meta.list.length + ' 条记录');
  };

  /* ---------------- 渲染：筛选区 ---------------- */

  const renderFilter = () => (
    <div className="filter-section">
      <div className="filter-item filter-item-select">
        <label>日志类型</label>
        <select value={filterLogType} onChange={(e) => setFilterLogType(e.target.value)}>
          <option value="">请选择</option>
          {LOG_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="filter-item">
        <label>法人经办人姓名</label>
        <input type="text" placeholder="请输入" value={filterOperatorName} onChange={(e) => setFilterOperatorName(e.target.value)} />
      </div>
      <div className="filter-item">
        <label>操作账号</label>
        <input type="text" placeholder="请输入" value={filterAccount} onChange={(e) => setFilterAccount(e.target.value)} />
      </div>
      <div className="filter-item">
        <label>业务菜单</label>
        <input type="text" placeholder="请输入" value={filterMenu} onChange={(e) => setFilterMenu(e.target.value)} />
      </div>
      <div className="filter-item">
        <label>操作类型</label>
        <input type="text" placeholder="请输入" value={filterOperationType} onChange={(e) => setFilterOperationType(e.target.value)} />
      </div>
      <div className="filter-item">
        <label>操作内容</label>
        <input type="text" placeholder="请输入" value={filterContent} onChange={(e) => setFilterContent(e.target.value)} />
      </div>
      <div className="filter-item la-date-filter">
        <label>操作时间</label>
        <div className="date-range-control">
          <input type="date" aria-label="操作时间起" value={filterTimeStart} onChange={(e) => setFilterTimeStart(e.target.value)} />
          <span className="date-range-sep">至</span>
          <input type="date" aria-label="操作时间止" value={filterTimeEnd} onChange={(e) => setFilterTimeEnd(e.target.value)} />
        </div>
      </div>
      <div className="filter-item filter-item-select">
        <label>执行结果</label>
        <select value={filterResult} onChange={(e) => setFilterResult(e.target.value)}>
          <option value="">请选择</option>
          {RESULT_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="filter-item">
        <label>IP地址</label>
        <input type="text" placeholder="请输入" value={filterIp} onChange={(e) => setFilterIp(e.target.value)} />
      </div>
      <div className="filter-item">
        <label>会话ID</label>
        <input type="text" placeholder="请输入" value={filterSessionId} onChange={(e) => setFilterSessionId(e.target.value)} />
      </div>
      <div className="filter-actions">
        <div className="filter-actions-left">
          <button className="btn btn-primary btn-sm" onClick={handleQuery}>查询</button>
          <button className="btn btn-default btn-sm" onClick={handleReset}>重置</button>
          {renderExportDropdown()}
        </div>
        <div className="filter-actions-right">
          <span className="la-filter-total">当前筛选结果共 <b>{filteredList.length}</b> 条</span>
        </div>
      </div>
    </div>
  );

  /** 导出下拉：置于筛选区【查询】【重置】之后，展开三种导出范围 */
  const renderExportDropdown = () => (
    <div className="la-export-wrap">
      <button
        type="button"
        className={'btn btn-default btn-sm la-export-btn' + (showExportMenu ? ' active' : '')}
        onClick={() => setShowExportMenu(function (v) { return !v; })}
      >
        <Download size={13} />
        导出
        <ChevronDown size={13} className={'la-export-caret' + (showExportMenu ? ' open' : '')} />
      </button>
      {showExportMenu && (
        <Fragment>
          <div className="la-export-mask" onClick={() => setShowExportMenu(false)} />
          <div className="la-export-menu">
            {exportScopes.map(function (s) {
              return (
                <button
                  key={s.key}
                  type="button"
                  className="la-export-menu-item"
                  disabled={s.list.length === 0}
                  onClick={() => handleExport(s.key)}
                >
                  <span className="la-export-item-name">{s.name}</span>
                  <span className="la-export-item-count">{s.list.length} 条</span>
                </button>
              );
            })}
          </div>
        </Fragment>
      )}
    </div>
  );

  /* ---------------- 渲染：日志列表 ---------------- */

  const renderListToolbar = () => (
    <div className="list-toolbar la-list-toolbar">
      <div className="list-toolbar-left">
        {selectedIds.length > 0 ? (
          <Fragment>
            <span className="la-selected-badge">已勾选 <b>{selectedIds.length}</b> 条</span>
            <button type="button" className="la-toolbar-link" onClick={clearSelection}>清空勾选</button>
          </Fragment>
        ) : (
          <button type="button" className="la-toolbar-link" onClick={selectAllFiltered} disabled={filteredList.length === 0}>
            选择全部筛选结果
          </button>
        )}
      </div>
    </div>
  );

  const renderTable = () => (
    <div className="table-section">
      {renderListToolbar()}
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th className="col-checkbox">
                <input
                  type="checkbox"
                  aria-label="全选本页"
                  checked={pageAllChecked}
                  onChange={toggleCurrentPage}
                  disabled={paginatedList.length === 0}
                />
              </th>
              <th className="col-index">序号</th>
              <th className="la-col-type">日志类型</th>
              <th className="la-col-person">法人经办人姓名</th>
              <th className="la-col-account">操作账号</th>
              <th className="la-col-menu">业务菜单</th>
              <th className="la-col-operation">操作类型</th>
              <th className="la-col-content">操作内容</th>
              <th className="la-col-time">操作时间</th>
              <th className="la-col-result">执行结果</th>
              <th className="la-col-ip">IP地址</th>
              <th className="la-col-session">会话ID</th>
            </tr>
          </thead>
          <tbody>
            {paginatedList.length === 0 ? (
              <tr>
                <td colSpan={12} className="empty-state">
                  <div className="empty-state-icon">📭</div>
                  暂无数据
                </td>
              </tr>
            ) : (
              paginatedList.map((record, index) => (
                <tr key={record.id} className={isSelected(record.id) ? 'row-selected' : ''}>
                  <td className="col-checkbox">
                    <input
                      type="checkbox"
                      aria-label={'选择日志 ' + record.id}
                      checked={isSelected(record.id)}
                      onChange={() => toggleRow(record.id)}
                    />
                  </td>
                  <td className="col-index">{(safePage - 1) * pageSize + index + 1}</td>
                  <td className="la-col-type">
                    <span className={'la-type-tag ' + LOG_TYPE_CLASS[record.logType]}>{record.logType}</span>
                  </td>
                  <td className="la-col-person">{record.operatorName}</td>
                  <td className="la-col-account" title={record.account}>{record.account}</td>
                  <td className="la-col-menu" title={record.menu}>{record.menu}</td>
                  <td className="la-col-operation" title={record.operationType}>{record.operationType}</td>
                  <td className="la-col-content" title={record.content}>{record.content}</td>
                  <td className="la-col-time">{record.time}</td>
                  <td className="la-col-result">
                    <span className={'la-result-tag ' + (record.result === '成功' ? 'la-result-success' : 'la-result-failure')}>{record.result}</span>
                  </td>
                  <td className="la-col-ip">{record.ip}</td>
                  <td className="la-col-session" title={record.sessionId}>{record.sessionId}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <div className="pagination-info">共 {filteredList.length} 条记录</div>
        <div className="pagination-controls">
          <button className="page-btn" disabled={safePage <= 1} onClick={() => setCurrentPage(Math.max(1, safePage - 1))}>上一页</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
            .map((page, idx, arr) => (
              <span key={page} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                {idx > 0 && arr[idx - 1] !== page - 1 && <span style={{ color: '#999' }}>...</span>}
                <button className={'page-number' + (page === safePage ? ' active' : '')} onClick={() => setCurrentPage(page)}>{page}</button>
              </span>
            ))}
          <button className="page-btn" disabled={safePage >= totalPages} onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}>下一页</button>
          <select className="page-size-select" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}>
            <option value={10}>10 条/页</option>
            <option value={20}>20 条/页</option>
            <option value={50}>50 条/页</option>
          </select>
          <span className="jump-to">跳至</span>
          <input className="page-input" type="number" min={1} max={totalPages} value={safePage} onChange={(e) => { const v = Number(e.target.value); if (v >= 1 && v <= totalPages) setCurrentPage(v); }} />
          <span className="jump-to">页</span>
        </div>
      </div>
    </div>
  );

  return (
    <Layout
      activeMenu={activeMenu}
      breadcrumb="日志审计"
      role={role}
      onRoleChange={setRole}
      roleOptions={['数据管理部门']}
      title="日志审计"
      specContent={specContent}
      changeLogContent={changeLogContent}
    >
      <div className="log-audit-scope">
        {renderFilter()}
        {renderTable()}
      </div>
      {toastMessage && <div className="la-toast">{toastMessage}</div>}
    </Layout>
  );
};

const Component = () => (
  <PasswordGuard>
    <OriginalComponent />
  </PasswordGuard>
);

export default Component;
