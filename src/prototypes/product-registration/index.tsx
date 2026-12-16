/**
 * @name 产品登记管理
 * @mode axure
 *
 * 产品登记列表，面向运营机构与其他经营主体提供登记申请及状态跟踪。
 */
import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Upload } from 'lucide-react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import specContent from './spec.md?raw';
import changeLogContent from './change.md?raw';
import './style.css';
import '../../common/backend-list.css';

type ProductRecord = { id: number; applyNo: string; code: string; name: string; type: string; industry: string; updated: string; status: string };
const statuses = [' 待登记', ' 首次登记待审核', '变更登记待审核', '撤销登记待审核', '首次登记未通过', '变更登记未通过', '撤销登记未通过', '已通过', '已撤销'];
const seed: ProductRecord[] = [
  { id: 1, applyNo: 'CPDJ2026080600000006', code: '', name: '撤销登记未通过产品', type: '数据集', industry: '公共服务', updated: '2026-08-06 13:27:51', status: ' 待登记' },
  { id: 2, applyNo: 'CPDJ2026081200000008', code: '', name: '省级医疗就诊记录查询', type: 'API产品', industry: '医疗健康', updated: '2026-08-12 10:05:22', status: ' 首次登记待审核' },
  { id: 3, applyNo: 'CPDJ2026081000000003', code: '', name: '公共卫生监测数据集', type: '数据集', industry: '医疗健康', updated: '2026-08-10 15:18:02', status: '首次登记未通过' },
  { id: 4, applyNo: 'CPDJ2026080800000012', code: '691430105750602924H4301G1ET8FIIG', name: '道路交通流量分析 API', type: 'API产品', industry: '交通运输', updated: '2026-08-08 09:13:01', status: '变更登记待审核' },
  { id: 5, applyNo: 'CPDJ2026072800000006', code: '691430105750602924H43019DMXAGDEH', name: '省级教育统计数据集', type: '数据集', industry: '教育', updated: '2026-07-28 17:42:26', status: '变更登记未通过' },
  { id: 6, applyNo: 'CPDJ2026071500000007', code: '691430105750602924H4301UCA5CBPCK', name: '居民健康档案数据', type: '数据集', industry: '医疗健康', updated: '2026-07-15 14:30:02', status: '撤销登记待审核' },
  { id: 7, applyNo: 'CPDJ2026081300000001', code: '691430105750602924H4301A1REG001', name: '省级公共数据登记', type: 'API产品', industry: '公共服务', updated: '2026-08-13 09:20:11', status: '撤销登记未通过' },
  { id: 8, applyNo: 'CPDJ2026081200000002', code: '691430105750602924H4301A1REG002', name: '产品变更申请', type: '数据集', industry: '医疗健康', updated: '2026-08-12 16:42:08', status: '已撤销' },
  { id: 9, applyNo: 'CPDJ2026081100000003', code: '691430105750602924H4301A1REG003', name: '产品撤销申请', type: 'API产品', industry: '交通运输', updated: '2026-08-11 11:18:44', status: '已通过' }
];

const statusClass = (status: string) => status === '已通过' ? 'status-ok' : status.includes('未通过') ? 'status-danger' : status === '已撤销' ? 'status-muted' : 'status-warn';

/** 变更弹窗表单结构 */
type ChangeForm = {
  productName: string;
  productType: string;
  coverStart: string;
  coverEnd: string;
  industries: string[];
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
  changeReason: string;
};

const PROVIDER_NAME = '湖南数据产业集团有限公司';
const PROVIDER_INTRO = '湖南省唯一省属地方金融控股公司财信金控旗下企业，定位为公共数据运营服务商。该集团在长沙正式揭牌，重点开展公共数据加工治理、产品开发及生态培育等业务，致力于推动数据要素市场化配置和数字经济发展。集团计划未来3-5年通过建设公共数据平台、培育数据要素市场等举措，打造中部地区有影响力的数据产业集团，并牵头成立湖南省数据产业联盟，推动行业协同发展。';
const API_URL = 'https://apiqw.misuan.com:22262/api/query/ds2078009761795407872';
const API_REQ_PARAMS = [{ name: 'mdtrt_id', position: 'BODY', required: '否', type: '字符型', desc: '' }];
const API_RES_PARAMS = [{ name: 'date', type: '字符型', desc: '' }];
/** 数据集字段信息（配置信息页签，只读展示） */
const DATASET_FIELDS = [
  { index: 1, name: 'aa', cnName: 'aa', type: '字符型', primary: '否', nullable: '否', desc: 'aa' },
  { index: 2, name: 'bb', cnName: 'bb', type: '字符型', primary: '否', nullable: '否', desc: 'bb' },
  { index: 3, name: 'cc', cnName: 'cc', type: '字符型', primary: '否', nullable: '否', desc: 'cc' }
];
const REGION_OPTIONS = ['请选择', '湖南省', '长沙市', '株洲市', '常德市', '岳阳市'];
const DELIVERY_OPTIONS = ['API传输', '文件传输', '数据服务'];
const SUBJECT_OPTIONS = ['个人信息', '企业数据', '其他'];

/** 按产品类型生成变更弹窗初始值（API 产品与数据集使用不同示例数据） */
const createChangeForm = (record: ProductRecord): ChangeForm => {
  const isApi = record.type === 'API产品';
  return {
    productName: record.name,
    productType: record.type,
    coverStart: isApi ? '2026-08-31' : '2026-07-08',
    coverEnd: isApi ? '2026-09-25' : '2026-07-31',
    industries: isApi ? ['血吸虫病'] : ['综合医院', '中医院', '中西医结合医院'],
    region: isApi ? '请选择' : '湖南省',
    personalInfo: isApi ? '否' : '是',
    deliveryMode: 'API传输',
    authUse: '否',
    dataSubject: isApi ? '个人信息' : '企业数据',
    dataScale: isApi ? '1.00' : '12.00',
    dataScaleUnit: 'MB',
    updateFreq: isApi ? '1' : '12',
    updateFreqUnit: '次/天',
    authForPersonalOrEnterprise: '否',
    resourceCode: record.code || '-',
    intro: isApi ? '1' : '卫生健康普查第一季度',
    usageLimit: isApi ? '1' : '卫生健康普查第一季度',
    devPlanFile: isApi ? 'AUTOREG-304684-material.pdf' : 'test.pdf',
    providerName: PROVIDER_NAME,
    providerType: '法人',
    creditCode: '91430105750602924H',
    legalHandler: '',
    legalPhone: '',
    authLetterFile: '',
    providerIntro: PROVIDER_INTRO,
    sampleFile: isApi ? '' : 'test.zip',
    complianceFile: isApi ? 'AUTOREG-304684-material.pdf' : 'test.pdf',
    sourceFile: isApi ? 'AUTOREG-304684-material.pdf' : 'test.pdf',
    securityFile: isApi ? '' : 'test.pdf',
    qualityFile: isApi ? '' : 'test.pdf',
    changeReason: ''
  };
};

const OriginalComponent = () => {
  const [role, setRole] = useState('运营机构');
  const [records, setRecords] = useState<ProductRecord[]>(seed);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState({ applyNo: '', code: '', name: '', type: '', status: '', start: '', end: '' });
  const [submitted, setSubmitted] = useState(query);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialog, setDialog] = useState<{ title: string; record: ProductRecord; action?: string } | null>(null);

  // 变更弹窗状态
  const [changeRecord, setChangeRecord] = useState<ProductRecord | null>(null);
  const [changeTab, setChangeTab] = useState<'basic' | 'config'>('basic');
  const [changeForm, setChangeForm] = useState<ChangeForm | null>(null);
  const [changeErrors, setChangeErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  const rows = useMemo(() => records.filter(r => (!submitted.applyNo || r.applyNo.includes(submitted.applyNo)) && (!submitted.code || r.code.includes(submitted.code)) && (!submitted.name || r.name.includes(submitted.name)) && (!submitted.type || r.type === submitted.type) && (!submitted.status || r.status === submitted.status) && (!submitted.start || r.updated.slice(0, 10) >= submitted.start) && (!submitted.end || r.updated.slice(0, 10) <= submitted.end)), [records, submitted]);
  const visible = rows.slice((page - 1) * pageSize, page * pageSize);
  const canApply = role === '运营机构' || role === '其他经营主体';
  const reset = () => { const empty = { applyNo: '', code: '', name: '', type: '', status: '', start: '', end: '' }; setQuery(empty); setSubmitted(empty); setPage(1); };
  const action = (record: ProductRecord, actionName: string) => setDialog({ title: actionName + '确认', record, action: actionName });

  // 打开变更弹窗：按记录产品类型生成表单初始值
  const openChange = (record: ProductRecord) => {
    setChangeRecord(record);
    setChangeTab('basic');
    setChangeForm(createChangeForm(record));
    setChangeErrors({});
  };

  const closeChange = () => {
    setChangeRecord(null);
    setChangeForm(null);
    setChangeErrors({});
  };

  const updateChange = <K extends keyof ChangeForm>(key: K, value: ChangeForm[K]) => {
    setChangeForm(prev => prev ? { ...prev, [key]: value } : prev);
    if (changeErrors[key as string]) {
      setChangeErrors(prev => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  };

  const submitChange = () => {
    if (!changeForm || !changeRecord) return;
    const errors: Record<string, string> = {};
    if (!changeForm.productName.trim()) errors.productName = '请输入产品名称';
    if (!changeForm.changeReason.trim()) errors.changeReason = '请输入变更说明';
    setChangeErrors(errors);
    if (Object.keys(errors).length > 0) return;
    const targetId = changeRecord.id;
    setRecords(prev => prev.map(r => r.id === targetId ? { ...r, status: '变更登记待审核' } : r));
    closeChange();
    setMessage('变更申请已提交，等待审核');
  };

  const pickRename = (key: keyof ChangeForm, file?: File) => {
    if (file) updateChange(key, file.name);
  };

  return <Layout activeMenu={'product-registration'} breadcrumb="产品登记" role={role} roleOptions={['运营机构', '其他经营主体']} onRoleChange={setRole} title="产品登记" specContent={specContent} changeLogContent={changeLogContent}>
    {message && <div className="pr-message" role="alert">{message}</div>}
    <section className="registration-page">
      <div className="filter-section">
        <div className="filter-grid filter-row">
          <div className="filter-item"><label>申请单号</label><input value={query.applyNo} onChange={e => setQuery({ ...query, applyNo: e.target.value })} placeholder="请输入申请单号" /></div>
          <div className="filter-item"><label>数据产品标识码</label><input value={query.code} onChange={e => setQuery({ ...query, code: e.target.value })} placeholder="请输入标识码" /></div>
          <div className="filter-item"><label>产品名称</label><input value={query.name} onChange={e => setQuery({ ...query, name: e.target.value })} placeholder="请输入产品名称" /></div>
          <div className="filter-item filter-item-select"><label>产品类型</label><select value={query.type} onChange={e => setQuery({ ...query, type: e.target.value })}><option value="">请选择</option><option>API产品</option><option>数据集</option></select></div></div>
        <div className="filter-row">
          <div className="filter-item date-range"><label>更新时间</label><div className="date-inputs"><input type="date" value={query.start} onChange={e => setQuery({ ...query, start: e.target.value })} /><span>-</span><input type="date" value={query.end} onChange={e => setQuery({ ...query, end: e.target.value })} /></div></div>
          <div className="filter-item filter-item-select"><label>审核状态</label><select value={query.status} onChange={e => setQuery({ ...query, status: e.target.value })}><option value="">请选择</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></div>
        </div>
        <div className="filter-actions"><div className="filter-actions-left"><button className="btn btn-primary btn-sm" onClick={() => { setSubmitted(query); setPage(1); }}>查询</button><button className="btn btn-default btn-sm" onClick={reset}>重置</button></div></div>
      </div>
      <div className="table-section">
        <div className="table-wrapper">
          <table className="data-table registration-table">
            <thead><tr><th className="col-index">序号</th><th>申请单号</th><th>数据产品标识码</th><th>产品名称</th><th>产品类型</th><th>行业分类</th><th>更新时间</th><th>审核状态</th><th className="col-action">操作</th></tr></thead>
            <tbody>{visible.map((r, i) => <tr key={r.id}><td className="col-index">{(page - 1) * pageSize + i + 1}</td><td>{r.applyNo}</td>
            <td className="ellipsis" title={r.code}>{r.code}</td><td className="ellipsis" title={r.name}>{r.name}</td>
            <td>{r.type}</td><td>{r.industry}</td><td>{r.updated}</td><td><span className={'status-tag ' + statusClass(r.status)}>{r.status}</span></td>
            <td className="action-cell"><button className="action-btn" onClick={() => setDialog({ title: '产品登记详情', record: r })}>查看</button>
            {canApply && ['已通过', '变更登记未通过', '撤销登记未通过'].includes(r.status) && <button className="action-btn" onClick={() => openChange(r)}>变更</button>}
            {canApply && ['已通过', '变更登记未通过', '撤销登记未通过'].includes(r.status) && <button className="action-btn" onClick={() => action(r, '撤销')}>撤销</button>}
            {canApply && [' 待登记'].includes(r.status) && <button className="action-btn" onClick={() => action(r, '登记')}>登记</button>}
            {canApply && ['首次登记未通过'].includes(r.status) && <button className="action-btn" onClick={() => action(r, '编辑')}>编辑</button>}
            {['已通过', '变更登记未通过', '撤销登记未通过'].includes(r.status) && <button className="action-btn" onClick={() => setDialog({ title: '存证信息', record: r })}>查看存证</button>}
            </td></tr>)}</tbody></table></div>
        <div className="pagination"><div className="pagination-info">共 {rows.length} 条记录</div><div className="pagination-controls"><button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>上一页</button><button className="page-number active">{page}</button><button className="page-btn" disabled={page * pageSize >= rows.length} onClick={() => setPage(page + 1)}>下一页</button><select className="page-size-select" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}><option value={10}>10 条/页</option><option value={20}>20 条/页</option></select><span className="jump-to">跳至</span><input className="page-input" value={page} onChange={e => setPage(Math.max(1, Number(e.target.value) || 1))} /><span className="jump-to">页</span></div></div>
      </div>
    </section>
    {dialog && <div className="modal-mask" onClick={() => setDialog(null)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-head"><h3>{dialog.title}</h3><button onClick={() => setDialog(null)}>×</button></div>{dialog.action ? <><p>确认对产品“{dialog.record.name}”发起{dialog.action}申请吗？</p><div className="modal-actions"><button className="btn-secondary" onClick={() => setDialog(null)}>取消</button><button className="btn-primary" onClick={() => setDialog(null)}>确认提交</button></div></> : <div className="detail-grid"><span>申请单号</span><strong>{dialog.record.applyNo}</strong><span>产品标识码</span><strong>{dialog.record.code}</strong><span>产品名称</span><strong>{dialog.record.name}</strong><span>产品类型</span><strong>{dialog.record.type}</strong><span>审核状态</span><strong>{dialog.record.status}</strong><span>更新时间</span><strong>{dialog.record.updated}</strong></div>}</div></div>}

    {changeRecord && changeForm && (
      <div className="modal-overlay" onClick={closeChange}>
        <div className="change-modal" onClick={e => e.stopPropagation()}>
          <div className="change-modal-header">
            <h3>变更</h3>
            <button className="change-close" onClick={closeChange} aria-label="关闭">×</button>
          </div>
          <div className="change-tabs">
            <button className={'change-tab' + (changeTab === 'basic' ? ' active' : '')} onClick={() => setChangeTab('basic')}>基本信息</button>
            <button className={'change-tab' + (changeTab === 'config' ? ' active' : '')} onClick={() => setChangeTab('config')}>配置信息</button>
          </div>
          <div className="change-body">
            {changeTab === 'basic' ? renderBasicTab() : renderConfigTab()}
          </div>
          <div className="change-footer">
            <button className="cf-btn" onClick={closeChange}>取消</button>
            <button className="cf-btn cf-btn-primary" onClick={submitChange}>提交</button>
          </div>
        </div>
      </div>
    )}
  </Layout>;

  function renderRadio(key: 'personalInfo' | 'authUse' | 'authForPersonalOrEnterprise') {
    if (!changeForm) return null;
    return (
      <div className="cf-radios">
        {(['是', '否'] as const).map(opt => (
          <label key={opt} className="cf-radio">
            <input type="radio" name={'change-' + key} checked={changeForm[key] === opt} onChange={() => updateChange(key, opt)} />
            <span>{opt}</span>
          </label>
        ))}
      </div>
    );
  }

  function renderFileControl(
    label: string,
    key: keyof ChangeForm,
    hint: string,
    opts: { required?: boolean; showTemplate?: boolean } = {}
  ) {
    if (!changeForm) return null;
    const fileName = String(changeForm[key] || '');
    return (
      <div className="cf-item">
        <label>{opts.required && <span className="req">*</span>}{label}</label>
        <div className="cf-control cf-file">
          <div className="cf-file-actions">
            <label className="cf-upload-btn">
              <Upload size={13} />选择文件
              <input hidden type="file" onChange={e => { pickRename(key, e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            {opts.showTemplate !== false && (
              <button type="button" className="cf-template-btn"><Download size={13} />下载模板</button>
            )}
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
  }

  function renderChangeReason() {
    if (!changeForm) return null;
    return (
      <>
        <div className="cf-group-title">变更说明</div>
        <div className="cf-grid">
          <div className="cf-item cf-full">
            <label><span className="req">*</span>变更说明</label>
            <div className="cf-control">
              <textarea
                className={'cf-textarea' + (changeErrors.changeReason ? ' has-error' : '')}
                rows={3}
                placeholder="请输入"
                value={changeForm.changeReason}
                onChange={e => updateChange('changeReason', e.target.value)}
              />
              {changeErrors.changeReason && <div className="cf-err">{changeErrors.changeReason}</div>}
            </div>
          </div>
        </div>
      </>
    );
  }

  function renderBasicTab() {
    if (!changeForm) return null;
    const f = changeForm;
    return (
      <>
        <div className="cf-group-title">基本信息</div>
        <div className="cf-grid">
          <div className="cf-item">
            <label><span className="req">*</span>产品名称</label>
            <div className="cf-control">
              <input className={'cf-input' + (changeErrors.productName ? ' has-error' : '')} value={f.productName} onChange={e => updateChange('productName', e.target.value)} />
              {changeErrors.productName && <div className="cf-err">{changeErrors.productName}</div>}
            </div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>产品类型</label>
            <div className="cf-control">
              <select className="cf-select" value={f.productType} disabled>
                <option>{f.productType}</option>
              </select>
            </div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>覆盖时间范围</label>
            <div className="cf-control cf-date-range">
              <input type="date" className="cf-input" value={f.coverStart} onChange={e => updateChange('coverStart', e.target.value)} aria-label="覆盖时间开始" />
              <span className="cf-date-sep">-</span>
              <input type="date" className="cf-input" value={f.coverEnd} onChange={e => updateChange('coverEnd', e.target.value)} aria-label="覆盖时间结束" />
            </div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>行业分类</label>
            <div className="cf-control cf-tags">
              {f.industries.map(tag => (
                <span key={tag} className="cf-tag">
                  {tag}
                  <button type="button" onClick={() => updateChange('industries', f.industries.filter(t => t !== tag))} aria-label={'移除' + tag}>×</button>
                </span>
              ))}
            </div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>地域分类</label>
            <div className="cf-control">
              <select className="cf-select" value={f.region} onChange={e => updateChange('region', e.target.value)}>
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
              <select className="cf-select" value={f.deliveryMode} onChange={e => updateChange('deliveryMode', e.target.value)}>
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
              <select className="cf-select" value={f.dataSubject} onChange={e => updateChange('dataSubject', e.target.value)}>
                {SUBJECT_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>数据规模</label>
            <div className="cf-control cf-unit">
              <input className="cf-input" value={f.dataScale} onChange={e => updateChange('dataScale', e.target.value)} aria-label="数据规模" />
              <select className="cf-select cf-unit-select" value={f.dataScaleUnit} onChange={e => updateChange('dataScaleUnit', e.target.value)} aria-label="数据规模单位">
                <option>MB</option><option>GB</option>
              </select>
            </div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>更新频率</label>
            <div className="cf-control cf-unit">
              <input className="cf-input" value={f.updateFreq} onChange={e => updateChange('updateFreq', e.target.value)} aria-label="更新频率" />
              <select className="cf-select cf-unit-select" value={f.updateFreqUnit} onChange={e => updateChange('updateFreqUnit', e.target.value)} aria-label="更新频率单位">
                <option>次/天</option><option>次/周</option><option>次/月</option>
              </select>
            </div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>个人或企业授权使用</label>
            <div className="cf-control">{renderRadio('authForPersonalOrEnterprise')}</div>
          </div>
          <div className="cf-item">
            <label>数据资源标识码</label>
            <div className="cf-control">
              <div className="cf-code">{f.resourceCode}</div>
            </div>
          </div>
          <div className="cf-item cf-full">
            <label><span className="req">*</span>产品简介</label>
            <div className="cf-control">
              <textarea className="cf-textarea" rows={3} value={f.intro} onChange={e => updateChange('intro', e.target.value)} />
            </div>
          </div>
          <div className="cf-item cf-full">
            <label><span className="req">*</span>使用限制</label>
            <div className="cf-control">
              <textarea className="cf-textarea" rows={3} value={f.usageLimit} onChange={e => updateChange('usageLimit', e.target.value)} />
            </div>
          </div>
          {renderFileControl('产品开发方案', 'devPlanFile', '支持格式: pdf, 单个文件不能超过15MB', { required: true })}
        </div>

        <div className="cf-group-title">提供方信息</div>
        <div className="cf-grid">
          <div className="cf-item">
            <label><span className="req">*</span>提供方名称</label>
            <div className="cf-control"><input className="cf-input" value={f.providerName} disabled /></div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>提供方主体类型</label>
            <div className="cf-control">
              <select className="cf-select" value={f.providerType} disabled><option>{f.providerType}</option></select>
            </div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>身份标识码</label>
            <div className="cf-control"><input className="cf-input" value={f.creditCode} disabled /></div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>法人经办人姓名</label>
            <div className="cf-control"><input className="cf-input" placeholder="请输入" value={f.legalHandler} onChange={e => updateChange('legalHandler', e.target.value)} /></div>
          </div>
          <div className="cf-item">
            <label><span className="req">*</span>法人经办人电话</label>
            <div className="cf-control"><input className="cf-input" placeholder="请输入" value={f.legalPhone} onChange={e => updateChange('legalPhone', e.target.value)} /></div>
          </div>
          {renderFileControl('授权委托书', 'authLetterFile', '支持格式: pdf, 单个文件不能超过15MB')}
          <div className="cf-item cf-full">
            <label><span className="req">*</span>提供方简介</label>
            <div className="cf-control">
              <textarea className="cf-textarea" rows={4} value={f.providerIntro} disabled />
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

        {renderChangeReason()}
      </>
    );
  }

  function renderConfigTab() {
    if (!changeForm || !changeRecord) return null;
    const isApi = changeRecord.type === 'API产品';
    if (!isApi) {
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
          {renderChangeReason()}
        </>
      );
    }
    return (
      <>
        <div className="cf-group-title">API接口信息</div>
        <div className="cf-grid">
          <div className="cf-item cf-full">
            <label>接口名称</label>
            <div className="cf-control"><input className="cf-input" value={changeForm.productName} disabled /></div>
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
                    <tr key={p.name}>
                      <td>{p.name}</td><td>{p.position}</td><td>{p.required}</td><td>{p.type}</td><td>{p.desc}</td>
                    </tr>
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
                    <tr key={p.name}>
                      <td>{p.name}</td><td>{p.type}</td><td>{p.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        {renderChangeReason()}
      </>
    );
  }
};

export default function ProductRegistrationPage() { return <PasswordGuard><OriginalComponent /></PasswordGuard>; }
