/**
 * @name 数据产品管理
 * @mode axure
 *
 * 数据产品管理列表，归属「产品开发管理」一级菜单，面向运营机构与其他经营主体
 * 提供产品开发信息登记、安全审查提交与状态跟踪。
 */

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Info, Upload } from 'lucide-react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import './style.css';
import '../../common/backend-list.css';

interface ProductRecord {
  id: number;
  applyNo: string;
  name: string;
  type: string;
  industry: string;
  source: string;
  createTime: string;
  applyTime: string;
  reviewTime: string;
  reviewStatus: string;
}

/** 关联产品开发信息（「选择产品开发信息」弹窗数据） */
interface LinkedProduct {
  id: number;
  name: string;
  type: string;
  code: string;
  source: '可信数据空间' | '数据开发中心';
}

const PRODUCT_TYPES = ['API产品', '数据集'];
const SOURCE_OPTIONS = ['可信数据空间', '数据开发中心'];
const REVIEW_STATUS_OPTIONS = ['待审查', '审查通过', '审查不通过'];
const INDUSTRY_OPTIONS = ['制造业', '医疗健康', '交通运输', '教育', '文化旅游', '自然资源', '金融服务', '公共服务'];
const REGION_OPTIONS = ['请选择', '湖南省', '长沙市', '株洲市', '常德市', '岳阳市'];
const DELIVERY_OPTIONS = ['API传输', '文件传输', '数据服务'];
const SUBJECT_OPTIONS = ['个人信息', '企业数据', '其他'];

const seedData: ProductRecord[] = [
  { id: 1, applyNo: 'AQSC1803224511', name: '智能化医保核保开发', type: 'API产品', industry: '制造业', source: '可信数据空间', createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', reviewTime: '2022-03-10 20:21:11', reviewStatus: '审查通过' },
  { id: 2, applyNo: 'AQSC1803224512', name: '智能化医保核保开发', type: 'API产品', industry: '制造业', source: '可信数据空间', createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', reviewTime: '2022-03-10 20:21:11', reviewStatus: '审查不通过' },
  { id: 3, applyNo: 'AQSC1803224513', name: '智能化医保核保开发', type: 'API产品', industry: '制造业', source: '数据开发中心', createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', reviewTime: '2022-03-10 20:21:11', reviewStatus: '待审查' },
  { id: 4, applyNo: '', name: '智能化医保核保开发', type: 'API产品', industry: '制造业', source: '数据开发中心', createTime: '2022-03-10 20:21:11', applyTime: '', reviewTime: '', reviewStatus: '' }
];

const LINKED_PRODUCTS: LinkedProduct[] = [
  { id: 1, name: '智能化医保核保开发', type: 'API产品', code: '69143105750602924H4300OR6K95001', source: '可信数据空间' },
  { id: 2, name: '医疗行业健康普查数据产品', type: '数据集', code: '69143105750602924H4300OR6K95002', source: '数据开发中心' },
  { id: 3, name: '东软核保基础产品', type: 'API产品', code: '69143105750602924H4300OR6K95003', source: '可信数据空间' }
];

const PROVIDER_NAME = '湖南数据产业集团有限公司';
const PROVIDER_INTRO = '湖南省唯一省属地方金融控股公司财信金控旗下企业，定位为公共数据运营服务商。该集团在长沙正式揭牌，重点开展公共数据加工治理、产品开发及生态培育等业务，致力于推动数据要素市场化配置和数字经济发展。集团计划未来3-5年通过建设公共数据平台、培育数据要素市场等举措，打造中部地区有影响力的数据产业集团，并牵头成立湖南省数据产业联盟，推动行业协同发展。';
const API_URL = 'https://apiqw.misuan.com:22262/api/query/ds2078009761795407872';
const API_REQ_PARAMS = [{ name: 'mdtrt_id', position: 'BODY', required: '否', type: '字符型', desc: '' }];
const API_RES_PARAMS = [{ name: 'date', type: '字符型', desc: '' }];
const DATASET_FIELDS = [
  { index: 1, name: 'aa', cnName: 'aa', type: '字符型', primary: '否', nullable: '否', desc: 'aa' },
  { index: 2, name: 'bb', cnName: 'bb', type: '字符型', primary: '否', nullable: '否', desc: 'bb' },
  { index: 3, name: 'cc', cnName: 'cc', type: '字符型', primary: '否', nullable: '否', desc: 'cc' }
];

type AddForm = {
  source: string;
  linkedProductName: string;
  productName: string;
  productType: string;
  coverStart: string;
  coverEnd: string;
  industry: string;
  region: string;
  personalInfo: '是' | '否';
  deliveryMode: string;
  authUse: '是' | '否';
  dataSubject: string;
  dataScale: string;
  dataScaleUnit: string;
  updateFreq: string;
  updateFreqUnit: string;
  authForPersonalOrEnterprise: '是' | '否';
  resourceCode: string;
  extCode: string;
  intro: string;
  usageLimit: string;
  devPlanFile: string;
  providerName: string;
  providerType: string;
  creditCode: string;
  legalHandler: string;
  legalPhone: string;
  authLetterFile: string;
  providerIntro: string;
  sampleFile: string;
  complianceFile: string;
  sourceFile: string;
  securityFile: string;
  qualityFile: string;
};

const createEmptyAddForm = (): AddForm => ({
  source: '可信数据空间',
  linkedProductName: '',
  productName: '',
  productType: '',
  coverStart: '',
  coverEnd: '',
  industry: '',
  region: '请选择',
  personalInfo: '否',
  deliveryMode: '',
  authUse: '是',
  dataSubject: '',
  dataScale: '',
  dataScaleUnit: 'MB',
  updateFreq: '',
  updateFreqUnit: '次/天',
  authForPersonalOrEnterprise: '是',
  resourceCode: '',
  extCode: '',
  intro: '',
  usageLimit: '',
  devPlanFile: '',
  providerName: PROVIDER_NAME,
  providerType: '法人',
  creditCode: '91430105750602924H',
  legalHandler: '',
  legalPhone: '',
  authLetterFile: '',
  providerIntro: PROVIDER_INTRO,
  sampleFile: '',
  complianceFile: '',
  sourceFile: '',
  securityFile: '',
  qualityFile: ''
});

const formatNow = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const getReviewStatusClass = (status: string) => {
  if (status === '审查通过') return 'status-approved';
  if (status === '审查不通过') return 'status-rejected';
  if (status === '待审查') return 'status-pending';
  return 'status-default';
};

/** 审查通过 → 可查看存证；审查不通过或未提交（保存草稿）→ 可编辑；未提交 → 可删除、提交安全审查 */
const canEvidence = (r: ProductRecord) => r.reviewStatus === '审查通过';
const canEdit = (r: ProductRecord) => r.reviewStatus === '审查不通过' || r.reviewStatus === '';
const canDelete = (r: ProductRecord) => r.reviewStatus === '';
const canSubmitReview = (r: ProductRecord) => r.reviewStatus === '';

const emptyQuery = () => ({
  applyNo: '',
  name: '',
  type: '',
  source: '',
  createStart: '',
  createEnd: '',
  applyStart: '',
  applyEnd: '',
  reviewStart: '',
  reviewEnd: '',
  reviewStatus: ''
});

const OriginalComponent = () => {
  const [role, setRole] = useState('运营机构');
  const [records, setRecords] = useState<ProductRecord[]>(seedData);
  const [message, setMessage] = useState('');

  // 筛选条件（点击查询后生效）
  const [query, setQuery] = useState(emptyQuery());
  const [submitted, setSubmitted] = useState(emptyQuery());

  // 分页
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 查看 / 存证 / 删除确认
  const [viewTarget, setViewTarget] = useState<ProductRecord | null>(null);
  const [evidenceTarget, setEvidenceTarget] = useState<ProductRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductRecord | null>(null);

  // 新增 / 编辑弹窗
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [addTab, setAddTab] = useState<'basic' | 'config'>('basic');
  const [addForm, setAddForm] = useState<AddForm>(createEmptyAddForm());
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSelectedId, setPickerSelectedId] = useState<number | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  const filteredList = useMemo(() => {
    return records.filter(r => {
      if (submitted.applyNo && !r.applyNo.toLowerCase().includes(submitted.applyNo.trim().toLowerCase())) return false;
      if (submitted.name && !r.name.includes(submitted.name.trim())) return false;
      if (submitted.type && r.type !== submitted.type) return false;
      if (submitted.source && r.source !== submitted.source) return false;
      if (submitted.reviewStatus && r.reviewStatus !== submitted.reviewStatus) return false;
      if (submitted.createStart && r.createTime < submitted.createStart) return false;
      if (submitted.createEnd && r.createTime > submitted.createEnd + ' 23:59:59') return false;
      if (submitted.applyStart && r.applyTime < submitted.applyStart) return false;
      if (submitted.applyEnd && r.applyTime > submitted.applyEnd + ' 23:59:59') return false;
      if (submitted.reviewStart && r.reviewTime < submitted.reviewStart) return false;
      if (submitted.reviewEnd && r.reviewTime > submitted.reviewEnd + ' 23:59:59') return false;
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

  const updateAdd = <K extends keyof AddForm>(key: K, value: AddForm[K]) => {
    setAddForm(prev => ({ ...prev, [key]: value }));
    if (addErrors[key as string]) {
      setAddErrors(prev => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  };

  const openAdd = () => {
    setEditId(null);
    setAddForm(createEmptyAddForm());
    setAddErrors({});
    setAddTab('basic');
    setAddOpen(true);
  };

  const openEdit = (r: ProductRecord) => {
    setEditId(r.id);
    setAddForm({
      ...createEmptyAddForm(),
      source: r.source || '可信数据空间',
      linkedProductName: r.name,
      productName: r.name,
      productType: r.type,
      industry: r.industry,
      resourceCode: ''
    });
    setAddErrors({});
    setAddTab('basic');
    setAddOpen(true);
  };

  const openPicker = () => {
    setPickerSelectedId(null);
    setPickerOpen(true);
  };

  const confirmPicker = () => {
    const p = LINKED_PRODUCTS.find(x => x.id === pickerSelectedId);
    if (!p) return;
    setAddForm(prev => ({
      ...prev,
      linkedProductName: p.name,
      productName: prev.productName || p.name,
      productType: p.type,
      resourceCode: p.code,
      source: p.source
    }));
    setAddErrors(prev => {
      const next = { ...prev };
      delete next.linkedProductName;
      return next;
    });
    setPickerOpen(false);
  };

  /** 保存（草稿）或提交安全审查：提交后进入「待审查」 */
  const saveAdd = (submitReview: boolean) => {
    const errors: Record<string, string> = {};
    if (!addForm.source) errors.source = '请选择产品来源';
    if (!addForm.linkedProductName) errors.linkedProductName = '请选择产品开发信息';
    if (!addForm.productName.trim()) errors.productName = '请输入产品名称';
    if (!addForm.legalHandler.trim()) errors.legalHandler = '请输入法人经办人姓名';
    if (!addForm.legalPhone.trim()) errors.legalPhone = '请输入法人经办人电话';
    setAddErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const now = formatNow();
    if (editId !== null) {
      setRecords(prev => prev.map(r => r.id === editId ? {
        ...r,
        name: addForm.productName.trim(),
        type: addForm.productType || r.type,
        industry: addForm.industry || r.industry,
        source: addForm.source,
        ...(submitReview ? { applyNo: r.applyNo || 'AQSC' + String(Date.now()).slice(-10), reviewStatus: '待审查', applyTime: now, reviewTime: '' } : {})
      } : r));
      setAddOpen(false);
      setMessage(submitReview ? '已提交安全审查' : '保存成功');
      return;
    }

    const newRecord: ProductRecord = {
      id: Date.now(),
      applyNo: submitReview ? 'AQSC' + String(Date.now()).slice(-10) : '',
      name: addForm.productName.trim(),
      type: addForm.productType || 'API产品',
      industry: addForm.industry || '制造业',
      source: addForm.source,
      createTime: now,
      applyTime: submitReview ? now : '',
      reviewTime: '',
      reviewStatus: submitReview ? '待审查' : ''
    };
    setRecords(prev => [newRecord, ...prev]);
    setAddOpen(false);
    setMessage(submitReview ? '已提交安全审查' : '保存成功');
  };

  const handleSubmitReview = (r: ProductRecord) => {
    const now = formatNow();
    setRecords(prev => prev.map(item => item.id === r.id ? {
      ...item,
      applyNo: item.applyNo || 'AQSC' + String(Date.now()).slice(-10),
      reviewStatus: '待审查',
      applyTime: now,
      reviewTime: ''
    } : item));
    setMessage('已提交安全审查');
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setRecords(prev => prev.filter(item => item.id !== deleteTarget.id));
    setDeleteTarget(null);
    setMessage('删除成功');
  };

  const renderFilter = () => (
    <div className="filter-section">
      <div className="filter-item">
        <label>申请单号</label>
        <input type="text" value={query.applyNo} onChange={e => setQuery({ ...query, applyNo: e.target.value })} />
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
      <div className="filter-item filter-item-select">
        <label>产品来源</label>
        <select value={query.source} onChange={e => setQuery({ ...query, source: e.target.value })}>
          <option value="">请选择</option>
          {SOURCE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="filter-item filter-item-date">
        <label>创建时间</label>
        <div className="date-range">
          <input type="date" value={query.createStart} onChange={e => setQuery({ ...query, createStart: e.target.value })} aria-label="创建时间开始" />
          <span className="date-sep">-</span>
          <input type="date" value={query.createEnd} onChange={e => setQuery({ ...query, createEnd: e.target.value })} aria-label="创建时间结束" />
        </div>
      </div>
      <div className="filter-item filter-item-date">
        <label>申请时间</label>
        <div className="date-range">
          <input type="date" value={query.applyStart} onChange={e => setQuery({ ...query, applyStart: e.target.value })} aria-label="申请时间开始" />
          <span className="date-sep">-</span>
          <input type="date" value={query.applyEnd} onChange={e => setQuery({ ...query, applyEnd: e.target.value })} aria-label="申请时间结束" />
        </div>
      </div>
      <div className="filter-item filter-item-date">
        <label>审查时间</label>
        <div className="date-range">
          <input type="date" value={query.reviewStart} onChange={e => setQuery({ ...query, reviewStart: e.target.value })} aria-label="审查时间开始" />
          <span className="date-sep">-</span>
          <input type="date" value={query.reviewEnd} onChange={e => setQuery({ ...query, reviewEnd: e.target.value })} aria-label="审查时间结束" />
        </div>
      </div>
      <div className="filter-item filter-item-select">
        <label>审查状态</label>
        <select value={query.reviewStatus} onChange={e => setQuery({ ...query, reviewStatus: e.target.value })}>
          <option value="">请选择</option>
          {REVIEW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="filter-actions filter-actions-right">
        <button className="btn btn-default btn-sm" onClick={handleReset}>重置</button>
        <button className="btn btn-primary btn-sm" onClick={handleQuery}>查询</button>
        <button className="btn btn-primary btn-sm" onClick={openAdd}>新增</button>
      </div>
    </div>
  );

  const renderTable = () => (
    <div className="table-section">
      <div className="table-wrapper">
        <table className="data-table dpm-table">
          <thead>
            <tr>
              <th className="col-index">序号</th>
              <th className="col-apply-no">申请单号</th>
              <th className="col-name">产品名称</th>
              <th className="col-type">产品类型</th>
              <th className="col-industry">行业分类</th>
              <th className="col-source">产品来源</th>
              <th className="col-time">创建时间</th>
              <th className="col-time">申请时间</th>
              <th className="col-time">审查时间</th>
              <th className="col-status">审查状态</th>
              <th className="col-action">操作</th>
            </tr>
          </thead>
          <tbody>
            {paginatedList.length === 0 ? (
              <tr><td colSpan={11} style={{ textAlign: 'center', color: '#909399' }}>暂无数据</td></tr>
            ) : paginatedList.map((record, index) => (
              <tr key={record.id}>
                <td>{(safePage - 1) * pageSize + index + 1}</td>
                <td title={record.applyNo}>{record.applyNo || ''}</td>
                <td title={record.name}>{record.name}</td>
                <td>{record.type}</td>
                <td>{record.industry}</td>
                <td>{record.source}</td>
                <td>{record.createTime}</td>
                <td>{record.applyTime}</td>
                <td>{record.reviewTime}</td>
                <td>
                  {record.reviewStatus
                    ? <span className={'status-tag ' + getReviewStatusClass(record.reviewStatus)}>{record.reviewStatus}</span>
                    : ''}
                </td>
                <td className="action-cell">
                  <div className="action-buttons">
                    <button className="action-btn" onClick={() => setViewTarget(record)}>查看</button>
                    {canEvidence(record) && <button className="action-btn" onClick={() => setEvidenceTarget(record)}>查看存证</button>}
                    {canEdit(record) && <button className="action-btn" onClick={() => openEdit(record)}>编辑</button>}
                    {canDelete(record) && <button className="action-btn" onClick={() => setDeleteTarget(record)}>删除</button>}
                    {canSubmitReview(record) && <button className="action-btn" onClick={() => handleSubmitReview(record)}>提交安全审查</button>}
                  </div>
                </td>
              </tr>
            ))}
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
            >{p}</button>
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
              <div className="d-label">申请单号</div><div className="d-value">{rec.applyNo || '-'}</div>
              <div className="d-label">产品名称</div><div className="d-value">{rec.name}</div>
              <div className="d-label">产品类型</div><div className="d-value">{rec.type}</div>
              <div className="d-label">行业分类</div><div className="d-value">{rec.industry}</div>
              <div className="d-label">产品来源</div><div className="d-value">{rec.source}</div>
              <div className="d-label">创建时间</div><div className="d-value">{rec.createTime}</div>
              <div className="d-label">申请时间</div><div className="d-value">{rec.applyTime || '-'}</div>
              <div className="d-label">审查时间</div><div className="d-value">{rec.reviewTime || '-'}</div>
              <div className="d-label">审查状态</div><div className="d-value">{rec.reviewStatus || '-'}</div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-default" onClick={() => setViewTarget(null)}>关闭</button>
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
      ['产品名称', rec.name],
      ['产品类型', rec.type],
      ['产品来源', rec.source],
      ['审查状态', rec.reviewStatus],
      ['审查时间', rec.reviewTime || rec.applyTime]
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

  const renderDeleteModal = () => {
    if (!deleteTarget) return null;
    return (
      <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
        <div className="modal-box" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h3>删除确认</h3>
            <button className="modal-close" onClick={() => setDeleteTarget(null)} aria-label="关闭">×</button>
          </div>
          <div className="modal-body">
            <p className="modal-tip">确认删除产品「{deleteTarget.name}」吗？删除后不可恢复。</p>
          </div>
          <div className="modal-footer">
            <button className="btn btn-default" onClick={() => setDeleteTarget(null)}>取消</button>
            <button className="btn btn-primary" onClick={confirmDelete}>确认删除</button>
          </div>
        </div>
      </div>
    );
  };

  const renderRadio = (key: 'personalInfo' | 'authUse' | 'authForPersonalOrEnterprise') => (
    <div className="cf-radios">
      {(['是', '否'] as const).map(opt => (
        <label key={opt} className="cf-radio">
          <input type="radio" name={'dpm-' + key} checked={addForm[key] === opt} onChange={() => updateAdd(key, opt)} />
          <span>{opt}</span>
        </label>
      ))}
    </div>
  );

  const renderFileControl = (label: string, key: keyof AddForm, hint: string, opts: { required?: boolean } = {}) => {
    const fileName = String(addForm[key] || '');
    return (
      <div className="cf-item">
        <label>{opts.required && <span className="req">*</span>}{label}</label>
        <div className="cf-control cf-file">
          <div className="cf-file-actions">
            <label className="cf-upload-btn">
              <Upload size={13} />选择文件
              <input hidden type="file" onChange={e => { const f = e.target.files?.[0]; if (f) updateAdd(key, f.name as never); e.target.value = ''; }} />
            </label>
            <button type="button" className="cf-template-btn"><Download size={13} />下载模板</button>
          </div>
          <div className="cf-file-hint">{hint}</div>
          {fileName && (
            <div className="cf-file-name">
              <span className="cf-file-name-text">{fileName}</span>
              <CheckCircle2 size={15} className="cf-file-ok" />
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderConfigTab = () => {
    if (!addForm.productType) {
      return (
        <div style={{ padding: '24px 0', textAlign: 'center', color: '#909399', fontSize: 13 }}>
          请先选择关联产品开发信息
        </div>
      );
    }
    if (addForm.productType === '数据集') {
      return (
        <>
          <div className="cf-group-title">字段信息</div>
          <table className="change-table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>序号</th>
                <th>字段名称</th>
                <th>字段中文名</th>
                <th>数据类型</th>
                <th style={{ width: 80 }}>主键</th>
                <th style={{ width: 90 }}>允许为空</th>
                <th>描述</th>
              </tr>
            </thead>
            <tbody>
              {DATASET_FIELDS.map(row => (
                <tr key={row.index}>
                  <td>{row.index}</td>
                  <td>{row.name}</td>
                  <td>{row.cnName}</td>
                  <td>{row.type}</td>
                  <td>{row.primary}</td>
                  <td>{row.nullable}</td>
                  <td>{row.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      );
    }
    return (
      <>
        <div className="cf-group-title">API接口信息</div>
        <div className="cf-grid">
          <div className="cf-item cf-full">
            <label>接口名称</label>
            <div className="cf-control"><input className="cf-input" value={addForm.productName || addForm.linkedProductName} disabled /></div>
          </div>
          <div className="cf-item cf-full">
            <label>接口地址</label>
            <div className="cf-control"><input className="cf-input" value={API_URL} disabled /></div>
          </div>
          <div className="cf-item">
            <label>请求方式</label>
            <div className="cf-control"><input className="cf-input" value="POST" disabled /></div>
          </div>
          <div className="cf-item">
            <label>返回格式</label>
            <div className="cf-control"><input className="cf-input" value="JSON" disabled /></div>
          </div>
          <div className="cf-item cf-full">
            <label>接口描述</label>
            <div className="cf-control"><textarea className="cf-textarea" rows={3} value="" disabled readOnly /></div>
          </div>
          <div className="cf-item cf-full">
            <label>请求参数</label>
            <div className="cf-control">
              <table className="change-table">
                <thead>
                  <tr><th>参数名</th><th>参数位置</th><th>必填</th><th>字段类型</th><th>描述</th></tr>
                </thead>
                <tbody>
                  {API_REQ_PARAMS.map(p => (
                    <tr key={p.name}><td>{p.name}</td><td>{p.position}</td><td>{p.required}</td><td>{p.type}</td><td>{p.desc}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="cf-item cf-full">
            <label>返回参数</label>
            <div className="cf-control">
              <table className="change-table">
                <thead>
                  <tr><th>参数名</th><th>字段类型</th><th>描述</th></tr>
                </thead>
                <tbody>
                  {API_RES_PARAMS.map(p => (
                    <tr key={p.name}><td>{p.name}</td><td>{p.type}</td><td>{p.desc}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </>
    );
  };

  const renderAddModal = () => {
    if (!addOpen) return null;
    return (
      <div className="modal-overlay" onClick={() => setAddOpen(false)}>
        <div className="change-modal" onClick={e => e.stopPropagation()}>
          <div className="change-modal-header">
            <h3>{editId !== null ? '编辑' : '新增'}</h3>
            <button className="change-close" onClick={() => setAddOpen(false)} aria-label="关闭">×</button>
          </div>
          <div className="change-body">
            <div className="cf-group-title">关联产品开发信息</div>
            <div className="cf-grid">
              <div className="cf-item cf-full">
                <label><span className="req">*</span>产品来源</label>
                <div className="cf-radios">
                  {SOURCE_OPTIONS.map(opt => (
                    <label key={opt} className="cf-radio">
                      <input type="radio" name="dpm-source" checked={addForm.source === opt} onChange={() => updateAdd('source', opt)} />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="cf-item cf-full">
                <label><span className="req">*</span>关联产品名称</label>
                <div className="cf-control">
                  <button type="button" className="cf-link-btn" onClick={openPicker}>+ 选择产品开发信息</button>
                  {addForm.linkedProductName && <span style={{ marginLeft: 10, color: '#1f2329', fontSize: 13 }}>{addForm.linkedProductName}</span>}
                  {addErrors.linkedProductName && <div className="cf-err">{addErrors.linkedProductName}</div>}
                </div>
              </div>
            </div>

            <div className="change-tabs">
              <button className={'change-tab' + (addTab === 'basic' ? ' active' : '')} onClick={() => setAddTab('basic')}>基本信息</button>
              <button className={'change-tab' + (addTab === 'config' ? ' active' : '')} onClick={() => setAddTab('config')}>配置信息</button>
            </div>

            {addTab === 'config' ? renderConfigTab() : (
              <>
                <div className="cf-group-title">基本信息</div>
                <div className="cf-grid">
                  <div className="cf-item">
                    <label><span className="req">*</span>产品名称</label>
                    <div className="cf-control">
                      <input
                        className={'cf-input' + (addErrors.productName ? ' has-error' : '')}
                        placeholder="请输入产品名称"
                        value={addForm.productName}
                        onChange={e => updateAdd('productName', e.target.value)}
                      />
                      {addErrors.productName && <div className="cf-err">{addErrors.productName}</div>}
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>产品类型</label>
                    <div className="cf-control">
                      <select className="cf-select" value={addForm.productType} onChange={e => updateAdd('productType', e.target.value)}>
                        <option value="">请选择产品开发信息</option>
                        {PRODUCT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>覆盖时间范围</label>
                    <div className="cf-control cf-date-range">
                      <input type="date" className="cf-input" value={addForm.coverStart} onChange={e => updateAdd('coverStart', e.target.value)} aria-label="覆盖时间开始" />
                      <span className="cf-date-sep">-</span>
                      <input type="date" className="cf-input" value={addForm.coverEnd} onChange={e => updateAdd('coverEnd', e.target.value)} aria-label="覆盖时间结束" />
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>行业分类</label>
                    <div className="cf-control">
                      <select className="cf-select" value={addForm.industry} onChange={e => updateAdd('industry', e.target.value)}>
                        <option value="">请选择</option>
                        {INDUSTRY_OPTIONS.map(i => <option key={i} value={i}>{i}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="cf-item">
                    <label>地域分类</label>
                    <div className="cf-control">
                      <select className="cf-select" value={addForm.region} onChange={e => updateAdd('region', e.target.value)}>
                        {REGION_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>是否涉及个人信息</label>
                    <div className="cf-control">{renderRadio('personalInfo')}</div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>交付方式</label>
                    <div className="cf-control">
                      <select className="cf-select" value={addForm.deliveryMode} onChange={e => updateAdd('deliveryMode', e.target.value)}>
                        <option value="">请选择</option>
                        {DELIVERY_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>授权使用</label>
                    <div className="cf-control">{renderRadio('authUse')}</div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>数据主体</label>
                    <div className="cf-control">
                      <select className="cf-select" value={addForm.dataSubject} onChange={e => updateAdd('dataSubject', e.target.value)}>
                        <option value="">请选择</option>
                        {SUBJECT_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>数据规模</label>
                    <div className="cf-control cf-unit">
                      <input className="cf-input" placeholder="请输入" value={addForm.dataScale} onChange={e => updateAdd('dataScale', e.target.value)} aria-label="数据规模" />
                      <select className="cf-select cf-unit-select" value={addForm.dataScaleUnit} onChange={e => updateAdd('dataScaleUnit', e.target.value)} aria-label="数据规模单位">
                        <option>MB</option><option>GB</option>
                      </select>
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>更新频率</label>
                    <div className="cf-control cf-unit">
                      <input className="cf-input" placeholder="请输入" value={addForm.updateFreq} onChange={e => updateAdd('updateFreq', e.target.value)} aria-label="更新频率" />
                      <select className="cf-select cf-unit-select" value={addForm.updateFreqUnit} onChange={e => updateAdd('updateFreqUnit', e.target.value)} aria-label="更新频率单位">
                        <option>次/天</option><option>次/周</option><option>次/月</option>
                      </select>
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>个人或企业授权使用</label>
                    <div className="cf-control">{renderRadio('authForPersonalOrEnterprise')}</div>
                  </div>
                  <div className="cf-item cf-full">
                    <label>数据资源标识码</label>
                    <div className="cf-control">
                      {addForm.resourceCode
                        ? <div className="cf-code">{addForm.resourceCode}</div>
                        : <span className="cf-placeholder">请选择产品开发信息</span>}
                    </div>
                  </div>
                  <div className="cf-item cf-full">
                    <label>扩展码 <Info size={13} style={{ verticalAlign: '-2px', color: '#909399' }} /></label>
                    <div className="cf-control">
                      <input className="cf-input" placeholder="请输入" value={addForm.extCode} onChange={e => updateAdd('extCode', e.target.value)} />
                    </div>
                  </div>
                  <div className="cf-item cf-full">
                    <label><span className="req">*</span>产品简介</label>
                    <div className="cf-control">
                      <textarea className="cf-textarea" rows={3} placeholder="请输入" value={addForm.intro} onChange={e => updateAdd('intro', e.target.value)} />
                    </div>
                  </div>
                  <div className="cf-item cf-full">
                    <label><span className="req">*</span>使用限制</label>
                    <div className="cf-control">
                      <textarea className="cf-textarea" rows={3} placeholder="请输入" value={addForm.usageLimit} onChange={e => updateAdd('usageLimit', e.target.value)} />
                    </div>
                  </div>
                  {renderFileControl('产品开发方案', 'devPlanFile', '支持格式: pdf, 单个文件不能超过15MB', { required: true })}
                </div>

                <div className="cf-group-title">提供方信息</div>
                <div className="cf-grid">
                  <div className="cf-item">
                    <label><span className="req">*</span>提供方名称</label>
                    <div className="cf-control"><input className="cf-input" value={addForm.providerName} disabled /></div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>提供方主体类型</label>
                    <div className="cf-control">
                      <select className="cf-select" value={addForm.providerType} disabled><option>{addForm.providerType}</option></select>
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>身份标识码</label>
                    <div className="cf-control"><input className="cf-input" value={addForm.creditCode} disabled /></div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>法人经办人姓名</label>
                    <div className="cf-control">
                      <input
                        className={'cf-input' + (addErrors.legalHandler ? ' has-error' : '')}
                        placeholder="请输入"
                        value={addForm.legalHandler}
                        onChange={e => updateAdd('legalHandler', e.target.value)}
                      />
                      {addErrors.legalHandler && <div className="cf-err">{addErrors.legalHandler}</div>}
                    </div>
                  </div>
                  <div className="cf-item">
                    <label><span className="req">*</span>法人经办人电话</label>
                    <div className="cf-control">
                      <input
                        className={'cf-input' + (addErrors.legalPhone ? ' has-error' : '')}
                        placeholder="请输入"
                        value={addForm.legalPhone}
                        onChange={e => updateAdd('legalPhone', e.target.value)}
                      />
                      {addErrors.legalPhone && <div className="cf-err">{addErrors.legalPhone}</div>}
                    </div>
                  </div>
                  {renderFileControl('授权委托书', 'authLetterFile', '支持格式: pdf, 单个文件不能超过15MB')}
                  <div className="cf-item cf-full">
                    <label><span className="req">*</span>提供方简介</label>
                    <div className="cf-control">
                      <textarea className="cf-textarea" rows={4} value={addForm.providerIntro} disabled />
                    </div>
                  </div>
                </div>

                <div className="cf-group-title">声明信息</div>
                <div className="cf-grid">
                  {renderFileControl('数据样例', 'sampleFile', '支持格式: zip,rar 单个文件不能超过30MB')}
                  {renderFileControl('合法合规声明', 'complianceFile', '支持格式: pdf, 单个文件不能超过15MB')}
                  {renderFileControl('数据来源声明', 'sourceFile', '支持格式: pdf, 单个文件不能超过15MB')}
                  {renderFileControl('安全分级分类', 'securityFile', '支持格式: pdf, 单个文件不能超过15MB')}
                  {renderFileControl('数据质量产品价值评估报告', 'qualityFile', '支持格式: pdf, 单个文件不能超过15MB')}
                </div>
              </>
            )}
          </div>
          <div className="change-footer">
            <button className="cf-btn" onClick={() => setAddOpen(false)}>取消</button>
            <button className="cf-btn" onClick={() => saveAdd(false)}>保存</button>
            <button className="cf-btn cf-btn-primary" onClick={() => saveAdd(true)}>提交安全审查</button>
          </div>
        </div>
      </div>
    );
  };

  const renderPickerModal = () => {
    if (!pickerOpen) return null;
    return (
      <div className="modal-overlay" style={{ zIndex: 1100 }} onClick={() => setPickerOpen(false)}>
        <div className="dpm-picker-modal" onClick={e => e.stopPropagation()}>
          <div className="change-modal-header">
            <h3>选择产品开发信息</h3>
            <button className="change-close" onClick={() => setPickerOpen(false)} aria-label="关闭">×</button>
          </div>
          <div className="dpm-picker-body">
            <table className="dpm-picker-table">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>选择</th>
                  <th>产品名称</th>
                  <th style={{ width: 90 }}>产品类型</th>
                  <th>数据资源标识码</th>
                  <th style={{ width: 110 }}>产品来源</th>
                </tr>
              </thead>
              <tbody>
                {LINKED_PRODUCTS.map(p => (
                  <tr
                    key={p.id}
                    className={pickerSelectedId === p.id ? 'is-selected' : ''}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setPickerSelectedId(p.id)}
                  >
                    <td>
                      <input type="radio" name="dpm-pick" checked={pickerSelectedId === p.id} onChange={() => setPickerSelectedId(p.id)} />
                    </td>
                    <td>{p.name}</td>
                    <td>{p.type}</td>
                    <td>{p.code}</td>
                    <td>{p.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="change-footer">
            <button className="cf-btn" onClick={() => setPickerOpen(false)}>取消</button>
            <button className="cf-btn cf-btn-primary" onClick={confirmPicker} disabled={pickerSelectedId === null} style={pickerSelectedId === null ? { opacity: .5, cursor: 'not-allowed' } : undefined}>确定</button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Layout
      activeMenu="data-product-management"
      breadcrumb="数据产品管理"
      role={role}
      onRoleChange={setRole}
      roleOptions={['运营机构', '其他经营主体']}
      title="数据产品管理"
    >
      {message && <div className="dpm-message" role="alert">{message}</div>}
      {renderFilter()}
      {renderTable()}
      {viewTarget && renderViewModal()}
      {evidenceTarget && renderEvidenceModal()}
      {deleteTarget && renderDeleteModal()}
      {renderAddModal()}
      {renderPickerModal()}
    </Layout>
  );
};

const Component = () => (
  <PasswordGuard>
    <OriginalComponent />
  </PasswordGuard>
);

export default Component;
