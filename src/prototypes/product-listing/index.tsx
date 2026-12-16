/**
 * @name 产品上下架
 * @mode axure
 *
 * 产品上下架列表，面向运营机构与其他经营主体，支持上架、下架申请及审核状态跟踪
 */

import { useEffect, useMemo, useState } from 'react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import './style.css';
import '../../common/backend-list.css';

interface ListingRecord {
  id: number;
  applyNo: string;
  code: string;
  name: string;
  type: string;
  applyTime: string;
  auditStatus: string;
  shelfStatus: string;
}

const PRODUCT_TYPES = ['API产品', '数据集'];
const AUDIT_STATUS_OPTIONS = ['上架待审核', '上架已通过', '上架不通过', '下架待审核', '下架已通过', '下架不通过'];
const SHELF_STATUS_OPTIONS = ['已上架', '未上架'];

const seedData: ListingRecord[] = [
  { id: 1, applyNo: '-', code: '1803224511', name: '智能化医保核保开发', type: 'API产品', applyTime: '-', auditStatus: '-', shelfStatus: '未上架' },
  { id: 2, applyNo: 'CPSJ1803224511', code: '1803224511', name: '智能化医保核保开发', type: '数据集', applyTime: '2022-03-10 20:21:11', auditStatus: '上架待审核', shelfStatus: '未上架' },
  { id: 3, applyNo: 'CPSJ1803224512', code: '1803224511', name: '智能化医保核保开发', type: 'API产品', applyTime: '2022-03-10 20:21:11', auditStatus: '上架已通过', shelfStatus: '已上架' },
  { id: 4, applyNo: 'CPSJ1803224512', code: '1803224511', name: '智能化医保核保开发', type: 'API产品', applyTime: '2022-03-10 20:21:11', auditStatus: '上架不通过', shelfStatus: '未上架' },
  { id: 5, applyNo: 'CPSJ1803224512', code: '1803224511', name: '智能化医保核保开发', type: 'API产品', applyTime: '2022-03-10 20:21:11', auditStatus: '下架待审核', shelfStatus: '已上架' },
  { id: 6, applyNo: 'CPSJ1803224512', code: '1803224511', name: '智能化医保核保开发', type: 'API产品', applyTime: '2022-03-10 20:21:11', auditStatus: '下架已通过', shelfStatus: '未上架' },
  { id: 7, applyNo: 'CPSJ1803224512', code: '1803224511', name: '智能化医保核保开发', type: 'API产品', applyTime: '2022-03-10 20:21:11', auditStatus: '下架不通过', shelfStatus: '已上架' }
];

/** 审核状态标签色：通过为绿、待审核为蓝、不通过为红 */
const getAuditStatusClass = (status: string) => {
  if (status === '上架已通过' || status === '下架已通过') return 'status-approved';
  if (status === '上架待审核' || status === '下架待审核') return 'status-pending';
  if (status === '上架不通过' || status === '下架不通过') return 'status-rejected';
  return 'status-default';
};

/** 可发起上架：未上架，且当前不在审核中（初始未上架 / 上架不通过 / 下架已通过） */
const canApplyShelf = (r: ListingRecord) =>
  r.shelfStatus === '未上架' && ['-', '上架不通过', '下架已通过'].includes(r.auditStatus);

/** 可发起下架：已上架，且当前不在审核中（上架已通过 / 下架不通过） */
const canApplyOffShelf = (r: ListingRecord) =>
  r.shelfStatus === '已上架' && ['上架已通过', '下架不通过'].includes(r.auditStatus);

/** 可查看存证：已有审核结果或已进入下架流程的记录 */
const hasEvidence = (r: ListingRecord) =>
  ['上架已通过', '下架不通过', '下架待审核'].includes(r.auditStatus);

const emptyQuery = () => ({ applyNo: '', code: '', name: '', type: '', start: '', end: '', auditStatus: '', shelfStatus: '' });

const OriginalComponent = () => {
  const [role, setRole] = useState('运营机构');
  const [records, setRecords] = useState<ListingRecord[]>(seedData);
  const [message, setMessage] = useState('');

  // 筛选条件（点击查询后才生效）
  const [query, setQuery] = useState(emptyQuery());
  const [submitted, setSubmitted] = useState(emptyQuery());

  // 分页
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 弹窗
  const [viewTarget, setViewTarget] = useState<ListingRecord | null>(null);
  const [shelfTarget, setShelfTarget] = useState<{ record: ListingRecord; action: '上架' | '下架' } | null>(null);
  const [evidenceTarget, setEvidenceTarget] = useState<ListingRecord | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  const filteredList = useMemo(() => {
    return records.filter(r => {
      if (submitted.applyNo && !r.applyNo.toLowerCase().includes(submitted.applyNo.trim().toLowerCase())) return false;
      if (submitted.code && !r.code.includes(submitted.code.trim())) return false;
      if (submitted.name && !r.name.includes(submitted.name.trim())) return false;
      if (submitted.type && r.type !== submitted.type) return false;
      if (submitted.auditStatus && r.auditStatus !== submitted.auditStatus) return false;
      if (submitted.shelfStatus && r.shelfStatus !== submitted.shelfStatus) return false;
      if (submitted.start && r.applyTime < submitted.start) return false;
      if (submitted.end && r.applyTime > submitted.end + ' 23:59:59') return false;
      return true;
    });
  }, [records, submitted]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedList = filteredList.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleQuery = () => {
    setSubmitted(query);
    setPage(1);
  };

  const handleReset = () => {
    setQuery(emptyQuery());
    setSubmitted(emptyQuery());
    setPage(1);
  };

  /** 确认上架 / 下架：提交后进入对应待审核状态，等待监管审核 */
  const handleShelfSubmit = () => {
    if (!shelfTarget) return;
    const { record, action } = shelfTarget;
    const nextAuditStatus = action === '上架' ? '上架待审核' : '下架待审核';
    setRecords(prev => prev.map(r => r.id === record.id ? { ...r, auditStatus: nextAuditStatus } : r));
    setShelfTarget(null);
    setMessage(action === '上架' ? '上架申请已提交，等待审核' : '下架申请已提交，等待审核');
  };

  const renderFilter = () => (
    <div className="filter-section">
      <div className="filter-item">
        <label>申请单号</label>
        <input type="text" placeholder="请输入" value={query.applyNo} onChange={e => setQuery({ ...query, applyNo: e.target.value })} />
      </div>
      <div className="filter-item">
        <label>数据产品标识码</label>
        <input type="text" placeholder="请输入" value={query.code} onChange={e => setQuery({ ...query, code: e.target.value })} />
      </div>
      <div className="filter-item">
        <label>产品名称</label>
        <input type="text" placeholder="请输入" value={query.name} onChange={e => setQuery({ ...query, name: e.target.value })} />
      </div>
      <div className="filter-item filter-item-select">
        <label>产品类型</label>
        <select value={query.type} onChange={e => setQuery({ ...query, type: e.target.value })}>
          <option value="">请选择</option>
          {PRODUCT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="filter-item filter-item-date">
        <label>申请时间</label>
        <div className="date-range">
          <input type="date" value={query.start} onChange={e => setQuery({ ...query, start: e.target.value })} aria-label="申请时间开始" />
          <span className="date-sep">-</span>
          <input type="date" value={query.end} onChange={e => setQuery({ ...query, end: e.target.value })} aria-label="申请时间结束" />
        </div>
      </div>
      <div className="filter-item filter-item-select">
        <label>审核状态</label>
        <select value={query.auditStatus} onChange={e => setQuery({ ...query, auditStatus: e.target.value })}>
          <option value="">请选择</option>
          {AUDIT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="filter-item filter-item-select">
        <label>上架状态</label>
        <select value={query.shelfStatus} onChange={e => setQuery({ ...query, shelfStatus: e.target.value })}>
          <option value="">请选择</option>
          {SHELF_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="filter-actions" style={{ justifyContent: 'flex-end' }}>
        <button className="btn btn-default btn-sm" onClick={handleReset}>重置</button>
        <button className="btn btn-primary btn-sm" onClick={handleQuery}>查询</button>
      </div>
    </div>
  );

  const renderTable = () => (
    <div className="table-section">
      <div className="table-wrapper">
        <table className="data-table listing-table">
          <thead>
            <tr>
              <th className="col-index">序号</th>
              <th className="col-apply-no">申请单号</th>
              <th className="col-code">数据产品标识码</th>
              <th className="col-name">产品名称</th>
              <th className="col-type">产品类型</th>
              <th className="col-time">申请时间</th>
              <th className="col-audit-status">审核状态</th>
              <th className="col-shelf-status">上架状态</th>
              <th className="col-action">操作</th>
            </tr>
          </thead>
          <tbody>
            {paginatedList.length === 0 ? (
              <tr>
                <td colSpan={9} className="empty-state" style={{ textAlign: 'center', color: '#909399' }}>暂无数据</td>
              </tr>
            ) : (
              paginatedList.map((record, index) => (
                <tr key={record.id}>
                  <td>{(safePage - 1) * pageSize + index + 1}</td>
                  <td title={record.applyNo}>{record.applyNo}</td>
                  <td>{record.code}</td>
                  <td title={record.name}>{record.name}</td>
                  <td>{record.type}</td>
                  <td>{record.applyTime}</td>
                  <td>
                    {record.auditStatus === '-'
                      ? '-'
                      : <span className={'status-tag ' + getAuditStatusClass(record.auditStatus)}>{record.auditStatus}</span>}
                  </td>
                  <td>
                    <span className={'status-tag ' + (record.shelfStatus === '已上架' ? 'status-approved' : 'status-default')}>
                      {record.shelfStatus}
                    </span>
                  </td>
                  <td className="action-cell">
                    <div className="action-buttons">
                      <button className="action-btn" onClick={() => setViewTarget(record)}>查看</button>
                      {canApplyShelf(record) && (
                        <button className="action-btn" onClick={() => setShelfTarget({ record, action: '上架' })}>上架</button>
                      )}
                      {canApplyOffShelf(record) && (
                        <button className="action-btn" onClick={() => setShelfTarget({ record, action: '下架' })}>下架</button>
                      )}
                      {hasEvidence(record) && (
                        <button className="action-btn" onClick={() => setEvidenceTarget(record)}>查看存证</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <div className="pagination-info">共 {filteredList.length} 条记录</div>
        <div className="pagination-controls">
          <button className="page-btn" disabled={safePage <= 1} onClick={() => setPage(Math.max(1, safePage - 1))}>上一页</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              className={'page-number' + (p === safePage ? ' active' : '')}
              style={p === safePage ? { color: '#fff', background: '#0f63f4', borderColor: '#0f63f4' } : undefined}
              onClick={() => setPage(p)}
            >
              {p}
            </button>
          ))}
          <button className="page-btn" disabled={safePage >= totalPages} onClick={() => setPage(Math.min(totalPages, safePage + 1))}>下一页</button>
          <select className="page-size-select" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
            <option value={10}>10 条/页</option>
            <option value={20}>20 条/页</option>
            <option value={50}>50 条/页</option>
          </select>
          <span className="jump-to">跳至</span>
          <input
            className="page-input"
            type="number"
            min={1}
            max={totalPages}
            value={safePage}
            onChange={e => { const v = Number(e.target.value); if (v >= 1 && v <= totalPages) setPage(v); }}
          />
          <span className="jump-to">页</span>
        </div>
      </div>
    </div>
  );

  const renderViewModal = () => {
    const rec = viewTarget;
    if (!rec) return null;
    return (
      <div className="modal-overlay" onClick={() => setViewTarget(null)}>
        <div className="modal-box" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h3>查看</h3>
            <button className="modal-close" onClick={() => setViewTarget(null)} aria-label="关闭">×</button>
          </div>
          <div className="modal-body">
            <div className="detail-grid">
              <div className="d-label">申请单号</div><div className="d-value">{rec.applyNo}</div>
              <div className="d-label">数据产品标识码</div><div className="d-value">{rec.code}</div>
              <div className="d-label">产品名称</div><div className="d-value">{rec.name}</div>
              <div className="d-label">产品类型</div><div className="d-value">{rec.type}</div>
              <div className="d-label">申请时间</div><div className="d-value">{rec.applyTime}</div>
              <div className="d-label">审核状态</div>
              <div className="d-value">{rec.auditStatus === '-' ? '-' : rec.auditStatus}</div>
              <div className="d-label">上架状态</div><div className="d-value">{rec.shelfStatus}</div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-default" onClick={() => setViewTarget(null)}>关闭</button>
          </div>
        </div>
      </div>
    );
  };

  const renderShelfModal = () => {
    if (!shelfTarget) return null;
    const { record, action } = shelfTarget;
    return (
      <div className="modal-overlay" onClick={() => setShelfTarget(null)}>
        <div className="modal-box" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h3>{action}确认</h3>
            <button className="modal-close" onClick={() => setShelfTarget(null)} aria-label="关闭">×</button>
          </div>
          <div className="modal-body">
            <p className="modal-tip">
              确认对产品「{record.name}」发起{action}申请吗？提交后需等待监管审核。
            </p>
          </div>
          <div className="modal-footer">
            <button className="btn btn-default" onClick={() => setShelfTarget(null)}>取消</button>
            <button className="btn btn-primary" onClick={handleShelfSubmit}>确认提交</button>
          </div>
        </div>
      </div>
    );
  };

  const renderEvidenceModal = () => {
    const rec = evidenceTarget;
    if (!rec) return null;
    const rows: Array<[string, string]> = [
      ['电子证据', '0xe754c8828d9f84b6f6a6e83d63c1397e8e5ff9bccc444778902e569a70fe17f5a'],
      ['区块链ID', '0x01c509eb4f10e45a25124160474ac267e5cc9bb2f31d167a1703ba222d4cdd69'],
      ['申请单号', rec.applyNo],
      ['数据产品标识码', rec.code],
      ['产品名称', rec.name],
      ['产品类型', rec.type],
      ['审核状态', rec.auditStatus],
      ['上架状态', rec.shelfStatus]
    ];
    return (
      <div className="modal-overlay" onClick={() => setEvidenceTarget(null)}>
        <div className="modal-box" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h3>区块链存证凭证</h3>
            <button className="modal-close" onClick={() => setEvidenceTarget(null)} aria-label="关闭">×</button>
          </div>
          <div className="modal-body">
            <div className="evidence-list">
              {rows.map(([label, value]) => (
                <div className="evidence-row" key={label}>
                  <span className="e-label">{label}：</span>
                  <span className="e-value">{value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-default" onClick={() => setEvidenceTarget(null)}>关闭</button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Layout
      activeMenu="product-listing"
      breadcrumb="产品上下架"
      role={role}
      onRoleChange={setRole}
      roleOptions={['运营机构', '其他经营主体']}
      title="产品上下架"
    >
      {message && <div className="listing-message" role="alert">{message}</div>}
      {renderFilter()}
      {renderTable()}
      {viewTarget && renderViewModal()}
      {shelfTarget && renderShelfModal()}
      {evidenceTarget && renderEvidenceModal()}
    </Layout>
  );
};

const Component = () => (
  <PasswordGuard>
    <OriginalComponent />
  </PasswordGuard>
);

export default Component;
