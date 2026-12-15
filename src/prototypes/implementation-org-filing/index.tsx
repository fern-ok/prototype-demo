/**
 * @name 实施机构备案
 * @mode axure
 *
 * 公共数据资源授权运营管理平台 → 备案管理 → 实施机构备案
 * 列表主页、新增备案弹窗、查看详情弹窗（申请信息 / 审核信息 Tab）、
 * 区块链存证弹窗、省级退回编辑弹窗。
 */

import { useMemo, useState } from 'react';
import { AlertCircle, HelpCircle, ShieldCheck, Paperclip } from 'lucide-react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import specContent from './spec.md?raw';
import changeLogContent from './change.md?raw';
import './style.css';
import '../../common/backend-list.css';

interface ImplOrgFiling {
  id: number;
  region: string;
  authType: string;
  domain: string;
  implOrg: string;
  creditCode: string;
  legalHandler: string;
  legalHandlerPhone: string;
  createTime: string;
  status: string;
  filingTime: string;
  remark?: string;
  attachment?: string;
  minutesFile?: string;
  qualFile?: string;
  evidenceHash: string;
  blockchainId: string;
  evidenceTime: string;
  rejectReason?: string;
}

interface AuditHistoryItem {
  id: number;
  node: string;
  status: string;
  org: string;
  handler: string;
  time: string;
  result: string;
  opinion: string;
}

interface ImplOrgFormData {
  authType: string;
  domain: string;
  implOrg: string;
  creditCode: string;
  legalHandler: string;
  legalHandlerPhone: string;
  minutesFile: string;
  qualFile: string;
  attachment: string;
  remark: string;
}

const STATUS_OPTIONS = ['已备案', '待省级确认', '省级退回'];
const AUTH_TYPE_OPTIONS = ['分领域授权运营', '整体授权运营'];
const DOMAIN_OPTIONS = ['医疗健康', '交通运输', '教育', '文化旅游', '自然资源'];
const REGION_OPTIONS = ['省本级', '长沙市', '株洲市', '湘潭市', '衡阳市', '邵阳市', '岳阳市', '常德市', '张家界市', '益阳市', '郴州市', '永州市', '怀化市', '娄底市', '湘西土家族苗族自治州'];
const REGION_DEFAULT = '省本级';

/** 法人经办人电话格式：11 位手机号 */
const LEGAL_HANDLER_PHONE_REGEX = /^1[3-9]\d{9}$/;

const filingSeed: ImplOrgFiling[] = [
  {
    id: 1,
    region: '长沙市',
    authType: '分领域授权运营',
    domain: '医疗健康',
    implOrg: '长沙市卫生健康委员会实施机构',
    minutesFile: '三重一大会议纪要.pdf',
    qualFile: '机构资格证明.pdf',
    attachment: '其他证明材料.pdf',
    creditCode: '11430100MB1A23456X',
    legalHandler: '张文博',
    legalHandlerPhone: '13807310011',
    createTime: '2026-05-18 10:05:57',
    status: '已备案',
    filingTime: '2026-05-18 15:30:10',
    remark: '负责全省医疗健康领域公共数据授权运营的具体实施工作，涵盖医疗机构就诊数据与居民健康档案数据。',
    evidenceHash: '0xce062244b9d792689dae5cef09e59173eb983868dc522918511de6704f06a397',
    blockchainId: '0x76bb8cbffa85f757cc67967842dc257da2c3f81a7b2633c780ee1ba4f8f57bf',
    evidenceTime: '2026-05-18 15:30:11'
  },
  {
    id: 2,
    region: '省本级',
    authType: '分领域授权运营',
    domain: '交通运输',
    implOrg: '湖南省交通运输厅数据运营中心',
    minutesFile: '三重一大会议纪要.pdf',
    qualFile: '机构资格证明.pdf',
    attachment: '其他证明材料.pdf',
    creditCode: '12430000MB1B87654X',
    legalHandler: '李建国',
    legalHandlerPhone: '13807310012',
    createTime: '2026-06-01 09:30:22',
    status: '待省级确认',
    filingTime: '2026-06-01 09:30:22',
    remark: '承担交通运输领域道路监控与交通流量数据的授权运营实施。',
    evidenceHash: '0x8a1f3d5c9e2b4a7f6d8c0e1b3a5f7d9c2e4b6a8f0d2c4e6b8a0f1d3c5e7b9a01',
    blockchainId: '0x3f5a7c9e1b2d4f6a8c0e2b4d6f8a0c1e3b5d7f9a1c3e5b7d9f0a2c4e6b8d0f12',
    evidenceTime: '2026-06-01 09:30:23'
  },
  {
    id: 3,
    region: '长沙市',
    authType: '分领域授权运营',
    domain: '教育',
    implOrg: '长沙市岳麓区智慧教育数据实施发展有限公司',
    minutesFile: '三重一大会议纪要.pdf',
    qualFile: '机构资格证明.pdf',
    attachment: '其他证明材料.pdf',
    creditCode: '91430104MA4C56789X',
    legalHandler: '王思远',
    legalHandlerPhone: '13807310013',
    createTime: '2026-06-05 14:20:15',
    status: '省级退回',
    filingTime: '2026-06-06 08:45:33',
    rejectReason: '实施方案中数据使用权限范围描述不明确，请补充详细的数据使用范围与限制条款后重新提交。',
    remark: '教育领域数据授权运营实施机构，负责区域教育数据产品开发。',
    evidenceHash: '0x5b7d9f1a3c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5b70',
    blockchainId: '0x9c1e3b5d7f9a1c3e5b7d9f1a3c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e',
    evidenceTime: '2026-06-05 14:20:16'
  },
  {
    id: 4,
    region: '岳阳市',
    authType: '分领域授权运营',
    domain: '自然资源',
    implOrg: '岳阳市自然资源和规划局数据中心',
    minutesFile: '三重一大会议纪要.pdf',
    qualFile: '机构资格证明.pdf',
    attachment: '其他证明材料.pdf',
    creditCode: '12430600MB1C11223X',
    legalHandler: '赵敏',
    legalHandlerPhone: '13807310014',
    createTime: '2026-06-15 13:50:44',
    status: '已备案',
    filingTime: '2026-06-16 09:28:17',
    remark: '自然资源领域土地利用与矿产资源数据的授权运营实施。',
    evidenceHash: '0x7f9a1c3e5b7d9f1a3c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a',
    blockchainId: '0x1a3c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5b7d9f1a3c',
    evidenceTime: '2026-06-16 09:28:18'
  },
  {
    id: 5,
    region: '省本级',
    authType: '整体授权运营',
    domain: '文化旅游',
    implOrg: '湖南文旅大数据实施运营有限公司',
    minutesFile: '三重一大会议纪要.pdf',
    qualFile: '机构资格证明.pdf',
    attachment: '其他证明材料.pdf',
    creditCode: '91430000MA4D99887X',
    legalHandler: '孙佳怡',
    legalHandlerPhone: '13807310015',
    createTime: '2026-06-10 11:15:28',
    status: '省级退回',
    filingTime: '2026-06-11 10:02:09',
    rejectReason: '统一社会信用代码填写有误，请核对后重新提交。',
    remark: '文化旅游领域整体授权运营实施机构。',
    evidenceHash: '0x2d4f6a8c0e2b4d6f8a0c2e4b6d8f0a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f',
    blockchainId: '0x6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8a0c2e4b6d8f0a2c4e6b8d0f2a4c6e8b',
    evidenceTime: '2026-06-10 11:15:29'
  },
  {
    id: 6,
    region: '株洲市',
    authType: '分领域授权运营',
    domain: '交通运输',
    implOrg: '株洲市轨道交通与智慧交通数据运营实施集团有限公司',
    minutesFile: '三重一大会议纪要.pdf',
    qualFile: '机构资格证明.pdf',
    attachment: '其他证明材料.pdf',
    creditCode: '12430200MB1E44556X',
    legalHandler: '周文涛',
    legalHandlerPhone: '13807310016',
    createTime: '2026-07-02 16:41:41',
    status: '待省级确认',
    filingTime: '2026-07-02 16:41:41',
    remark: '轨道交通客流与城市交通运行数据的授权运营实施。',
    evidenceHash: '0x8b1d3f5c9e2a4b7f6d8c0e1b3a5f7d9c2e4b6a8f0d2c4e6b8a0f1d3c5e7b9a22',
    blockchainId: '0x3f5a7c9e1b2d4f6a8c0e2b4d6f8a0c1e3b5d7f9a1c3e5b7d9f0a2c4e6b8d0f33',
    evidenceTime: '2026-07-02 16:41:42'
  },
  {
    id: 7,
    region: '省本级',
    authType: '分领域授权运营',
    domain: '医疗健康',
    implOrg: '湖南省全民健康信息平台实施运营中心',
    minutesFile: '三重一大会议纪要.pdf',
    qualFile: '机构资格证明.pdf',
    attachment: '其他证明材料.pdf',
    creditCode: '12430000MB1F77889X',
    legalHandler: '陈雨桐',
    legalHandlerPhone: '13807310017',
    createTime: '2026-07-16 09:07:23',
    status: '已备案',
    filingTime: '2026-07-16 14:22:51',
    remark: '负责全省全民健康信息平台公共数据的授权运营实施。',
    evidenceHash: '0x7f9a1c3e5b7d9f1a3c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9b',
    blockchainId: '0x1a3c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5b7d9f1a4d',
    evidenceTime: '2026-07-16 14:22:52'
  }
];

/** 生成伪随机十六进制哈希（用于新增备案的演示存证数据） */
const randomHex = (len: number) => {
  const chars = '0123456789abcdef';
  let out = '0x';
  for (let i = 0; i < len; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
};

/** 当前时间格式化为 YYYY-MM-DD HH:mm:ss */
const nowText = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

/** 法人经办人姓名脱敏：保留首尾，中间以 * 代替 */
const maskName = (name: string) => {
  const trimmed = (name || '').trim();
  if (!trimmed) return '-';
  if (trimmed.length === 1) return trimmed;
  if (trimmed.length === 2) return `${trimmed[0]}*`;
  return `${trimmed[0]}${'*'.repeat(trimmed.length - 2)}${trimmed[trimmed.length - 1]}`;
};

const createEmptyForm = (): ImplOrgFormData => ({
  authType: '分领域授权运营',
  domain: '',
  implOrg: '',
  creditCode: '',
  legalHandler: '',
  legalHandlerPhone: '',
  minutesFile: '',
  qualFile: '',
  attachment: '',
  remark: ''
});

/** 构建审核流程历史（流程示例节点：提交备案、区县级确认备案） */
const buildAuditHistory = (record: ImplOrgFiling): AuditHistoryItem[] => {
  const list: AuditHistoryItem[] = [
    {
      id: 1,
      node: '提交备案',
      status: '已完成',
      org: record.implOrg,
      handler: record.legalHandler,
      time: record.createTime,
      result: '备案通过',
      opinion: '提交实施机构备案申请'
    }
  ];
  if (record.status === '已备案') {
    list.push({
      id: 2,
      node: '区县级确认备案',
      status: '已完成',
      org: '岳麓区数据局',
      handler: '李*',
      time: record.createTime,
      result: '备案通过',
      opinion: '同意备案'
    });
    list.push({
      id: 3,
      node: '省级确认备案',
      status: '已完成',
      org: '省数据局',
      handler: '王*',
      time: record.filingTime,
      result: '备案通过',
      opinion: '同意备案'
    });
  } else if (record.status === '待省级确认') {
    list.push({
      id: 2,
      node: '区县级确认备案',
      status: '已完成',
      org: '岳麓区数据局',
      handler: '李*',
      time: record.createTime,
      result: '备案通过',
      opinion: '同意备案'
    });
    list.push({
      id: 3,
      node: '省级确认备案',
      status: '进行中',
      org: '省数据局',
      handler: '-',
      time: '-',
      result: '-',
      opinion: '待省级确认'
    });
  } else {
    list.push({
      id: 2,
      node: '区县级确认备案',
      status: '已完成',
      org: '岳麓区数据局',
      handler: '李*',
      time: record.createTime,
      result: '备案通过',
      opinion: '同意备案'
    });
    list.push({
      id: 3,
      node: '省级退回备案',
      status: '已完成',
      org: '省数据局',
      handler: '王*',
      time: record.filingTime,
      result: '退回',
      opinion: record.rejectReason || '材料需补充'
    });
  }
  return list;
};

const getStatusClass = (status: string) => {
  if (status === '已备案') return 'status-approved';
  if (status === '省级退回') return 'status-province-rejected';
  return 'status-pending';
};

const OriginalComponent = () => {
  const [records, setRecords] = useState<ImplOrgFiling[]>(filingSeed);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 弹窗状态
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmRecord, setConfirmRecord] = useState<ImplOrgFiling | null>(null);
  const [currentRecord, setCurrentRecord] = useState<ImplOrgFiling | null>(null);
  const [viewTab, setViewTab] = useState<'apply' | 'audit'>('apply');
  const [formData, setFormData] = useState<ImplOrgFormData>(createEmptyForm());
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [role, setRole] = useState('行业主管部门');
  // 数据管理部门视角：列表增加筛选区与「所属地域」列，操作增加「确认」，不提供新增/编辑
  const isDM = role === '数据管理部门';

  // 列表筛选（仅数据管理部门视角使用）
  const [filters, setFilters] = useState<Record<string, string>>({
    region: '', authType: '', domain: '', implOrg: '', creditCode: '', createTime: '', status: ''
  });
  const handleFilterChange = (field: string, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setCurrentPage(1);
  };
  const handleResetFilter = () => {
    setFilters({ region: '', authType: '', domain: '', implOrg: '', creditCode: '', createTime: '', status: '' });
    setCurrentPage(1);
  };
  const handleSearchFilter = () => setCurrentPage(1);

  // 列表按创建时间倒序
  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => (a.createTime < b.createTime ? 1 : -1)),
    [records]
  );

  const displayedRecords = useMemo(() => {
    if (!isDM) return sortedRecords;
    const kw = (k: string) => (filters[k] || '').trim();
    return sortedRecords.filter(r => {
      if (kw('region') && r.region !== kw('region')) return false;
      if (kw('authType') && r.authType !== kw('authType')) return false;
      if (kw('domain') && r.domain !== kw('domain')) return false;
      if (kw('implOrg') && !r.implOrg.includes(kw('implOrg'))) return false;
      if (kw('creditCode') && !r.creditCode.includes(kw('creditCode'))) return false;
      if (kw('createTime') && !r.createTime.startsWith(kw('createTime'))) return false;
      if (kw('status') && r.status !== kw('status')) return false;
      return true;
    });
  }, [sortedRecords, filters, isDM]);

  const totalRecords = isDM ? displayedRecords : sortedRecords;
  const totalPages = Math.max(1, Math.ceil(totalRecords.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = totalRecords.slice((safePage - 1) * pageSize, safePage * pageSize);

  // 操作按钮权限规则（按角色 + 状态分支，详见列表操作列渲染）

  /* ---------------- 新增 / 编辑弹窗 ---------------- */
  const closeFormModals = () => {
    setShowAddModal(false);
    setShowEditModal(false);
  };

  const handleAdd = () => {
    setFormData(createEmptyForm());
    setFormErrors({});
    setShowAddModal(true);
  };

  const handleEdit = (record: ImplOrgFiling) => {
    setCurrentRecord(record);
    setFormData({
      authType: record.authType,
      domain: record.domain,
      implOrg: record.implOrg,
      creditCode: record.creditCode,
      legalHandler: record.legalHandler,
      legalHandlerPhone: record.legalHandlerPhone || '',
      minutesFile: record.minutesFile || '',
      qualFile: record.qualFile || '',
      attachment: record.attachment || '',
      remark: record.remark || ''
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  const handleFormChange = (field: keyof ImplOrgFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.authType.trim()) errors.authType = '请选择授权运营类型';
    if (!formData.domain.trim()) errors.domain = '请选择领域名称';
    if (!formData.implOrg.trim()) errors.implOrg = '请输入实施机构名称';
    if (!formData.creditCode.trim()) errors.creditCode = '请输入统一社会信用代码';
    if (!formData.legalHandler.trim()) errors.legalHandler = '请输入法人经办人姓名';
    if (!formData.legalHandlerPhone.trim()) {
      errors.legalHandlerPhone = '请输入法人经办人电话';
    } else if (!LEGAL_HANDLER_PHONE_REGEX.test(formData.legalHandlerPhone.trim())) {
      errors.legalHandlerPhone = '法人经办人电话格式不正确（应为 11 位手机号）';
    }
    if (!formData.minutesFile.trim()) errors.minutesFile = '请上传会议纪要';
    if (!formData.qualFile.trim()) errors.qualFile = '请上传机构资格证明';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitAdd = () => {
    if (!validateForm()) return;
    const time = nowText();
    const newRecord: ImplOrgFiling = {
      id: Math.max(0, ...records.map(r => r.id)) + 1,
      region: REGION_DEFAULT,
      authType: formData.authType,
      domain: formData.domain,
      implOrg: formData.implOrg.trim(),
      creditCode: formData.creditCode.trim(),
      minutesFile: formData.minutesFile.trim(),
      qualFile: formData.qualFile.trim(),
      attachment: formData.attachment.trim(),
      legalHandler: formData.legalHandler.trim(),
      legalHandlerPhone: formData.legalHandlerPhone.trim(),
      createTime: time,
      status: '已备案',
      filingTime: time,
      remark: formData.remark.trim() || undefined,
      evidenceHash: randomHex(64),
      blockchainId: randomHex(62),
      evidenceTime: time
    };
    setRecords(prev => [...prev, newRecord]);
    setCurrentPage(1);
    closeFormModals();
    alert('备案提交成功，备案状态：已备案');
  };

  const handleSubmitEdit = () => {
    if (!validateForm() || !currentRecord) return;
    setRecords(prev => prev.map(r => (r.id === currentRecord.id
      ? { ...r, authType: formData.authType, domain: formData.domain, implOrg: formData.implOrg.trim(), creditCode: formData.creditCode.trim(), legalHandler: formData.legalHandler.trim(), legalHandlerPhone: formData.legalHandlerPhone.trim(), minutesFile: formData.minutesFile.trim(), qualFile: formData.qualFile.trim(), attachment: formData.attachment.trim(), remark: formData.remark.trim() || undefined }
      : r)));
    closeFormModals();
    setCurrentRecord(null);
    alert('编辑保存成功');
  };

  /* 证明材料上传卡片 */
  const renderUploadCard = (field: keyof ImplOrgFormData, label: string, required: boolean, tip?: string) => (
    <label
      className={
        'upload-card' +
        (formData[field] ? ' has-file' : '') +
        (formErrors[field] ? ' has-error' : '')
      }
    >
      <span className="upload-card-title">
        {required && <span className="required">*</span>}
        {label}
        {tip && (
          <span className="field-tip">
            <HelpCircle size={13} className="field-tip-icon" />
            <span className="field-tip-text">{tip}</span>
          </span>
        )}
      </span>
      <span className="upload-card-btn">{formData[field] ? '重新上传' : '点击上传'}</span>
      {formData[field] && <span className="upload-card-file" title={formData[field]}>{formData[field]}</span>}
      {formErrors[field] && <span className="upload-card-error">{formErrors[field]}</span>}
      <input
        type="file"
        accept="application/pdf"
        onChange={(e) => {
          const file = e.target.files && e.target.files[0];
          handleFormChange(field, file ? file.name : '');
        }}
      />
    </label>
  );

  const renderFormModal = (title: string, onSubmit: () => void) => (
    <div className="modal-overlay" onClick={closeFormModals}>
      <div className="modal-medium filing-form-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={closeFormModals}>×</button>
        </div>
        <div className="modal-body filing-form-body">
          <div className="form-group-title">备案信息</div>
          <div className="form-grid">
            <div className="form-item form-item-full">
              <label><span className="required">*</span> 授权运营类型</label>
              <select
                value={formData.authType}
                onChange={(e) => handleFormChange('authType', e.target.value)}
                className={formErrors.authType ? 'has-error' : ''}
              >
                {AUTH_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              {formErrors.authType && <span className="error-text">{formErrors.authType}</span>}
            </div>
            <div className="form-item form-item-full">
              <label><span className="required">*</span> 领域名称</label>
              <select
                value={formData.domain}
                onChange={(e) => handleFormChange('domain', e.target.value)}
                className={formErrors.domain ? 'has-error' : ''}
              >
                <option value="">请选择领域名称</option>
                {DOMAIN_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              {formErrors.domain && <span className="error-text">{formErrors.domain}</span>}
            </div>
            <div className="form-item form-item-full">
              <label><span className="required">*</span> 实施机构名称</label>
              <input
                type="text"
                placeholder="请输入实施机构名称"
                value={formData.implOrg}
                onChange={(e) => handleFormChange('implOrg', e.target.value)}
                className={formErrors.implOrg ? 'has-error' : ''}
              />
              {formErrors.implOrg && <span className="error-text">{formErrors.implOrg}</span>}
            </div>
            <div className="form-item form-item-full">
              <label><span className="required">*</span> 统一社会信用代码</label>
              <input
                type="text"
                placeholder="请输入统一社会信用代码"
                value={formData.creditCode}
                onChange={(e) => handleFormChange('creditCode', e.target.value)}
                className={formErrors.creditCode ? 'has-error' : ''}
              />
              {formErrors.creditCode && <span className="error-text">{formErrors.creditCode}</span>}
            </div>
            <div className="form-item form-item-full">
              <label><span className="required">*</span> 法人经办人姓名</label>
              <input
                type="text"
                placeholder="请输入法人经办人姓名"
                value={formData.legalHandler}
                onChange={(e) => handleFormChange('legalHandler', e.target.value)}
                className={formErrors.legalHandler ? 'has-error' : ''}
              />
              {formErrors.legalHandler && <span className="error-text">{formErrors.legalHandler}</span>}
            </div>
            <div className="form-item form-item-full">
              <label><span className="required">*</span> 法人经办人电话</label>
              <input
                type="text"
                placeholder="请输入法人经办人电话"
                maxLength={11}
                value={formData.legalHandlerPhone}
                onChange={(e) => handleFormChange('legalHandlerPhone', e.target.value)}
                className={formErrors.legalHandlerPhone ? 'has-error' : ''}
              />
              {formErrors.legalHandlerPhone && <span className="error-text">{formErrors.legalHandlerPhone}</span>}
            </div>
          </div>
          <div className="form-group-title">
            证明材料
            <span className="form-group-note">支持格式: .pdf 单个文件不能超过15MB</span>
          </div>
          <div className="upload-cards">
            {renderUploadCard('minutesFile', '会议纪要', true, '请上传 “三重一大” 会议纪要。若会议纪要涉密，请提供其他证明材料并说明情况')}
            {renderUploadCard('qualFile', '机构资格证明', true, '上传实施机构的资格证明。企业：上传营业执照；事业单位：上传事业单位法人证书；党政机关：上传统一社会信用代码证书')}
            {renderUploadCard('attachment', '其他证明材料', false)}
          </div>
          <div className="form-group-title">
            情况说明
            <span className="form-group-note form-group-note-warn">
              <AlertCircle size={14} strokeWidth={2} className="form-group-note-icon" />
              若会议纪要涉密，请填写情况说明
            </span>
          </div>
          <div className="form-grid remark-grid">
            <div className="form-item form-item-full remark-item">
              <label>情况说明</label>
              <textarea
                placeholder="选填，请输入"
                value={formData.remark}
                onChange={(e) => handleFormChange('remark', e.target.value)}
                rows={4}
              />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-default" onClick={closeFormModals}>取消</button>
          <button className="btn btn-primary" onClick={onSubmit}>确定</button>
        </div>
      </div>
    </div>
  );

  /* ---------------- 查看详情弹窗 ---------------- */
  const handleView = (record: ImplOrgFiling) => {
    setCurrentRecord(record);
    setViewTab('apply');
    setShowViewModal(true);
  };

  const handleViewEvidence = (record: ImplOrgFiling) => {
    setCurrentRecord(record);
    setShowEvidenceModal(true);
  };

  const handleConfirm = (record: ImplOrgFiling) => {
    setConfirmRecord(record);
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = () => {
    if (!confirmRecord) return;
    setRecords(prev => prev.map(r => (r.id === confirmRecord.id
      ? { ...r, status: '已备案', filingTime: nowText() }
      : r)));
    setShowConfirmModal(false);
    setConfirmRecord(null);
    alert('确认成功，备案状态：已备案');
  };

  const renderViewModal = () => currentRecord && (
    <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
      <div className="modal-large view-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header view-modal-header">
          <h3>查看</h3>
          <div className="view-modal-actions">
            <button className="btn btn-primary btn-sm" onClick={() => { setShowViewModal(false); handleViewEvidence(currentRecord); }}>查看存证</button>
            <button className="modal-close" onClick={() => setShowViewModal(false)}>×</button>
          </div>
        </div>
        <div className="modal-body view-modal-body">
          <div className="tabs-row">
            <div className={'tab-item ' + (viewTab === 'apply' ? 'active' : '')} onClick={() => setViewTab('apply')}>申请信息</div>
            <div className={'tab-item ' + (viewTab === 'audit' ? 'active' : '')} onClick={() => setViewTab('audit')}>审核信息</div>
          </div>
          {viewTab === 'apply' && (
            <div className="view-detail">
              {/* 备案信息 */}
              <div className="view-group">
                <div className="view-group-title">备案信息</div>
                <div className="view-info-table">
                  <div className="info-cell"><span className="info-label">所属地域</span><span className="info-value">{currentRecord.region}</span></div>
                  <div className="info-cell"><span className="info-label">授权运营类型</span><span className="info-value">{currentRecord.authType}</span></div>
                  <div className="info-cell"><span className="info-label">领域名称</span><span className="info-value">{currentRecord.domain}</span></div>
                  <div className="info-cell"><span className="info-label">实施机构</span><span className="info-value">{currentRecord.implOrg}</span></div>
                  <div className="info-cell"><span className="info-label">统一社会信用代码</span><span className="info-value">{currentRecord.creditCode}</span></div>
                  <div className="info-cell"><span className="info-label">法人经办人姓名</span><span className="info-value">{currentRecord.legalHandler}</span></div>
                  <div className="info-cell"><span className="info-label">法人经办人电话</span><span className="info-value">{currentRecord.legalHandlerPhone || '-'}</span></div>
                  <div className="info-cell"><span className="info-label">创建时间</span><span className="info-value">{currentRecord.createTime}</span></div>
                  <div className="info-cell"><span className="info-label">备案状态</span><span className="info-value"><span className={'status-tag ' + getStatusClass(currentRecord.status)}>{currentRecord.status}</span></span></div>
                  <div className="info-cell"><span className="info-label">备案时间</span><span className="info-value">{currentRecord.status === '已备案' ? currentRecord.filingTime : '-'}</span></div>
                  {currentRecord.rejectReason && (
                    <div className="info-cell full-width">
                      <span className="info-label">退回意见</span>
                      <span className="info-value reject-reason">{currentRecord.rejectReason}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 证明材料 */}
              <div className="view-group">
                <div className="view-group-title">证明材料</div>
                <div className="view-info-table">
                  <div className="info-cell"><span className="info-label">会议纪要</span><span className="info-value"><span className="file-line"><span className="file-chip"><Paperclip size={12} />{currentRecord.minutesFile || '-'}</span><ShieldCheck size={14} className="file-shield" /></span></span></div>
                  <div className="info-cell"><span className="info-label">机构资格证明</span><span className="info-value"><span className="file-line"><span className="file-chip"><Paperclip size={12} />{currentRecord.qualFile || '-'}</span><ShieldCheck size={14} className="file-shield" /></span></span></div>
                  <div className="info-cell full-width"><span className="info-label">其他证明材料</span><span className="info-value"><span className="file-line"><span className="file-chip"><Paperclip size={12} />{currentRecord.attachment || '-'}</span><ShieldCheck size={14} className="file-shield" /></span></span></div>
                </div>
              </div>

              {/* 情况说明 */}
              <div className="view-group">
                <div className="view-group-title">情况说明</div>
                <div className="view-info-table">
                  <div className="info-cell full-width">
                    <span className="info-label">情况说明</span>
                    <span className="info-value">{currentRecord.remark || '-'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
          {viewTab === 'audit' && (
            <div className="audit-table-wrapper">
              <table className="audit-table filing-audit-table">
                <thead>
                  <tr>
                    <th className="col-index">序号</th>
                    <th>流程节点</th>
                    <th>节点状态</th>
                    <th>单位名称</th>
                    <th>法人经办人姓名</th>
                    <th>操作时间</th>
                    <th>确认结果</th>
                    <th>处理意见</th>
                  </tr>
                </thead>
                <tbody>
                  {buildAuditHistory(currentRecord).map(item => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.node}</td>
                      <td><span className={'node-status ' + (item.status === '已完成' ? 'completed' : '')}>{item.status}</span></td>
                      <td className="org-cell" title={item.org}>{item.org}</td>
                      <td>{maskName(item.handler)}</td>
                      <td>{item.time}</td>
                      <td>
                        {item.result === '备案通过'
                          ? <span className="result-tag result-pass">备案通过</span>
                          : item.result === '退回'
                            ? <span className="result-tag result-reject">退回</span>
                            : <span className="result-tag result-none">-</span>}
                      </td>
                      <td className="audit-opinion">{item.opinion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  /* ---------------- 区块链存证弹窗 ---------------- */
  const renderEvidenceModal = () => currentRecord && (
    <div className="modal-overlay" onClick={() => setShowEvidenceModal(false)}>
      <div className="modal-medium" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h3>区块链存证凭证</h3>
          <button className="modal-close" onClick={() => setShowEvidenceModal(false)}>×</button>
        </div>
        <div className="modal-body">
          <div className="evidence-card">
            <div className="evidence-header">
              <div className="evidence-icon">证</div>
              <div className="evidence-title">实施机构备案电子凭证</div>
            </div>
            <div className="evidence-content">
              <div className="evidence-row"><span className="evidence-label">凭证编号：</span><span className="evidence-value">BLOCK-IMPL-{currentRecord.id.toString().padStart(8, '0')}</span></div>
              <div className="evidence-row"><span className="evidence-label">实施机构：</span><span className="evidence-value">{currentRecord.implOrg}</span></div>
              <div className="evidence-row"><span className="evidence-label">统一社会信用代码：</span><span className="evidence-value">{currentRecord.creditCode}</span></div>
              <div className="evidence-row"><span className="evidence-label">授权运营类型：</span><span className="evidence-value">{currentRecord.authType}</span></div>
              <div className="evidence-row"><span className="evidence-label">领域名称：</span><span className="evidence-value">{currentRecord.domain}</span></div>
              <div className="evidence-row"><span className="evidence-label">所属地域：</span><span className="evidence-value">{currentRecord.region}</span></div>
              {currentRecord.status === '已备案' && (
                <div className="evidence-row"><span className="evidence-label">备案时间：</span><span className="evidence-value">{currentRecord.filingTime}</span></div>
              )}
              <div className="evidence-row"><span className="evidence-label">存证时间：</span><span className="evidence-value">{currentRecord.evidenceTime}</span></div>
              <div className="evidence-row"><span className="evidence-label">电子证据：</span><span className="evidence-value hash">{currentRecord.evidenceHash}</span></div>
              <div className="evidence-row"><span className="evidence-label">区块链ID：</span><span className="evidence-value hash">{currentRecord.blockchainId}</span></div>
              <div className="evidence-row"><span className="evidence-label">存证状态：</span><span className="evidence-value success">已确认</span></div>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-default" onClick={() => setShowEvidenceModal(false)}>关闭</button>
          <button className="btn btn-primary" onClick={() => alert('凭证下载功能（导出 PDF / 图片）')}>下载凭证</button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Layout
        activeMenu="implementation-org-filing"
        breadcrumb="实施机构备案"
        role={role}
        onRoleChange={setRole}
        roleOptions={['行业主管部门', '数据管理部门']}
        title="实施机构备案"
        specContent={specContent}
        changeLogContent={changeLogContent}
      >
        {isDM ? (
          <div className="filter-section">
            <div className="filter-item filter-item-select">
              <label>所属地域</label>
              <select value={filters.region} onChange={(e) => handleFilterChange('region', e.target.value)}>
                <option value="">全部</option>
                {REGION_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="filter-item filter-item-select">
              <label>授权运营类型</label>
              <select value={filters.authType} onChange={(e) => handleFilterChange('authType', e.target.value)}>
                <option value="">全部</option>
                {AUTH_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="filter-item filter-item-select">
              <label>领域名称</label>
              <select value={filters.domain} onChange={(e) => handleFilterChange('domain', e.target.value)}>
                <option value="">全部</option>
                {DOMAIN_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="filter-item">
              <label>实施机构</label>
              <input type="text" placeholder="请输入" value={filters.implOrg} onChange={(e) => handleFilterChange('implOrg', e.target.value)} />
            </div>
            <div className="filter-item">
              <label>统一社会信用代码</label>
              <input type="text" placeholder="请输入" value={filters.creditCode} onChange={(e) => handleFilterChange('creditCode', e.target.value)} />
            </div>
            <div className="filter-item">
              <label>创建时间</label>
              <input type="date" value={filters.createTime} onChange={(e) => handleFilterChange('createTime', e.target.value)} />
            </div>
            <div className="filter-item filter-item-select">
              <label>备案状态</label>
              <select value={filters.status} onChange={(e) => handleFilterChange('status', e.target.value)}>
                <option value="">全部</option>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-actions">
              <div className="filter-actions-left" />
              <div className="filter-actions-right">
                <button className="btn btn-default" onClick={handleResetFilter}>清空</button>
                <button className="btn btn-primary" onClick={handleSearchFilter}>搜索</button>
              </div>
            </div>
          </div>
        ) : (
          <div className="filter-section">
            <div className="filter-actions">
              <div className="filter-actions-right">
                <div className="page-actions">
                  <button className="btn btn-primary" onClick={handleAdd}>+ 实施机构备案</button>
                </div>
              </div>
            </div>
          </div>
        )}
        <div className="table-section">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="col-index">序号</th>
                  {isDM && <th>所属地域</th>}
                  <th>授权运营类型</th>
                  <th>领域名称</th>
                  <th>实施机构</th>
                  <th>统一社会信用代码</th>
                  <th className="col-time">创建时间</th>
                  <th className="col-status">备案状态</th>
                  <th className="col-time">备案时间</th>
                  <th className="col-action">操作</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRecords.map((record, index) => (
                  <tr key={record.id}>
                    <td>{(safePage - 1) * pageSize + index + 1}</td>
                    {isDM && <td>{record.region}</td>}
                    <td>{record.authType}</td>
                    <td>{record.domain}</td>
                    <td className="impl-org-cell" title={record.implOrg}>{record.implOrg}</td>
                    <td className="credit-cell">{record.creditCode}</td>
                    <td className="time-cell">{record.createTime}</td>
                    <td><span className={'status-tag ' + getStatusClass(record.status)}>{record.status}</span></td>
                    <td className="time-cell">{record.status === '已备案' ? record.filingTime : '-'}</td>
                    <td className="action-cell">
                      <div className="action-buttons">
                        <button className="action-btn" onClick={() => handleView(record)}>查看</button>
                        {record.status === '已备案' && (
                          <button className="action-btn" onClick={() => handleViewEvidence(record)}>查看存证</button>
                        )}
                        {isDM && record.status === '待省级确认' && (
                          <button className="action-btn" onClick={() => handleConfirm(record)}>确认</button>
                        )}
                        {!isDM && record.status === '省级退回' && (
                          <button className="action-btn" onClick={() => handleEdit(record)}>编辑</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {paginatedRecords.length === 0 && (
                  <tr>
                    <td colSpan={isDM ? 10 : 9} className="empty-row">暂无数据</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <span className="pagination-info">共{totalRecords.length}条记录</span>
            <div className="pagination-controls">
              <button className="page-btn" disabled={safePage === 1} onClick={() => setCurrentPage(safePage - 1)}>上一页</button>
              <span className="page-number">{safePage}</span>
              <button className="page-btn" disabled={safePage >= totalPages} onClick={() => setCurrentPage(safePage + 1)}>下一页</button>
              <select className="page-size-select" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}>
                <option value={10}>10条/页</option>
                <option value={20}>20条/页</option>
                <option value={50}>50条/页</option>
              </select>
              <span className="jump-to">跳至</span>
              <input type="number" className="page-input" min={1} max={totalPages} value={safePage} onChange={(e) => { const v = Number(e.target.value); if (v >= 1 && v <= totalPages) setCurrentPage(v); }} />
              <span className="jump-to">页</span>
            </div>
          </div>
        </div>
      </Layout>

      {showAddModal && renderFormModal('实施机构备案', handleSubmitAdd)}
      {showEditModal && renderFormModal('实施机构备案编辑', handleSubmitEdit)}
      {showViewModal && renderViewModal()}
      {showEvidenceModal && renderEvidenceModal()}
      {showConfirmModal && (
        <div className="modal-overlay" onClick={() => setShowConfirmModal(false)}>
          <div className="modal-medium" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h3>备案确认</h3>
              <button className="modal-close" onClick={() => setShowConfirmModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p className="confirm-text">
                请确认对实施机构「{confirmRecord?.implOrg}」的备案申请进行确认？确认后备案状态将更新为「已备案」。
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-default" onClick={() => setShowConfirmModal(false)}>取消</button>
              <button className="btn btn-primary" onClick={handleConfirmSubmit}>确认</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const Component = () => (
  <PasswordGuard>
    <OriginalComponent />
  </PasswordGuard>
);

export default Component;

if (typeof window !== 'undefined' && (window as any).__AXHUB_DEFINE_COMPONENT__) {
  (window as any).__AXHUB_DEFINE_COMPONENT__(Component);
}
