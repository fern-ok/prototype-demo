/**
 * @name 再开发协议上传
 * @mode axure
 *
 * 再开发协议上传页面，归属「产品再开发管理」一级菜单下的二级子菜单，分配给运营机构角色
 */

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Download, Paperclip, ShieldCheck, Upload, X } from 'lucide-react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import specContent from './spec.md?raw';
import changeLogContent from './change.md?raw';
import './style.css';
import '../../common/backend-list.css';

type TabKey = 'pending' | 'processed';

interface AgreementRecord {
  id: number;
  appNo: string;
  sceneName: string;
  legalHandler: string;
  orgName: string;
  applyTime: string;
  catalog: string;
  status: TabKey;
  startDate?: string;
  endDate?: string;
  agreementFile?: string;
  uploadTime?: string;
  evidenceNo?: string;
  evidenceTime?: string;
  /** 当前协议版本号，初始为 1，每次续期 +1 */
  version?: number;
  /** 历史版本记录（续期时把当前期限推入），仅供查看展示 */
  history?: AuthHistoryEntry[];
}

/** 再开发协议历史版本条目（续期后生成，原记录保留可追溯） */
interface AuthHistoryEntry {
  version: number;
  startDate: string;
  endDate: string;
  agreementFile: string;
  uploadTime: string;
}

/** 待处理 6 条按关联运营协议状态命名（正常 / 已到期），便于演示点击上传时的到期拦截；已处理 3 条分别演示续期三种状态：生效中（预置 v1 历史）、即将到期、已到期 */
const seedData: AgreementRecord[] = [
  { id: 1, appNo: 'CJSQ202609300000003', sceneName: '运营协议正常场景01', legalHandler: '试试', orgName: '湖南天河国云科技有限公司', applyTime: '2026-09-03 18:43:47', catalog: '湖南省医疗就诊基础产品811', status: 'pending', evidenceTime: '2026-09-03 18:45:12', startDate: '2027-01-01', endDate: '2028-12-31', agreementFile: '湖南省医疗就诊再开发协议.pdf' },
  { id: 2, appNo: 'CJSQ202607130000002', sceneName: '运营协议已到期场景02', legalHandler: '张三', orgName: '湖南天河国云科技有限公司', applyTime: '2026-07-13 09:08:34', catalog: '湖南省交通出行基础产品204', status: 'pending', evidenceTime: '2026-07-13 09:10:05' },
  { id: 3, appNo: 'CJSQ202606040000009', sceneName: '运营协议正常场景02', legalHandler: '实测', orgName: '湖南天河国云科技有限公司', applyTime: '2026-06-04 18:21:49', catalog: '湖南省医疗就诊基础产品811', status: 'pending', evidenceTime: '2026-06-04 18:23:16' },
  { id: 4, appNo: 'CJSQ202607100000003', sceneName: '运营协议已到期场景01', legalHandler: '张三', orgName: '湖南天河国云科技有限公司', applyTime: '2026-07-10 17:18:57', catalog: '湖南省科技创新基础产品107', status: 'pending', evidenceTime: '2026-07-10 17:20:31' },
  { id: 5, appNo: 'CJSQ202607070000003', sceneName: '运营协议正常场景03', legalHandler: '测试', orgName: '杭州数创科技股份有限公司', applyTime: '2026-07-07 16:16:28', catalog: '浙江省城市治理基础产品036', status: 'pending', evidenceTime: '2026-07-07 16:18:02' },
  { id: 6, appNo: 'CJSQ202606080000009', sceneName: '运营协议正常场景04', legalHandler: '张三', orgName: '湖南天河国云科技有限公司', applyTime: '2026-06-08 19:58:50', catalog: '湖南省医疗就诊基础产品811', status: 'pending', evidenceTime: '2026-06-08 20:00:24' },
  { id: 7, appNo: 'CJSQ202605280000006', sceneName: '智慧文旅客流再开发场景', legalHandler: '李四', orgName: '湖南天河国云科技有限公司', applyTime: '2026-05-28 10:12:31', catalog: '湖南省文化旅游基础产品052', status: 'processed', startDate: '2027-06-01', endDate: '2029-05-31', agreementFile: '智慧文旅客流再开发协议V2.pdf', uploadTime: '2027-05-30 10:20:33', evidenceNo: 'CZCJSQ202605280000006', evidenceTime: '2026-05-28 10:14:26', version: 2, history: [{ version: 1, startDate: '2026-06-01', endDate: '2027-05-31', agreementFile: '智慧文旅客流再开发协议V1.pdf', uploadTime: '2026-05-29 09:18:42' }] },
  { id: 8, appNo: 'CJSQ202605160000004', sceneName: '企业信用核验场景', legalHandler: '王五', orgName: '长沙数字科技有限公司', applyTime: '2026-05-16 15:44:02', catalog: '湖南省金融服务基础产品088', status: 'processed', startDate: '2026-05-20', endDate: '2026-12-25', agreementFile: '企业信用核验再开发协议.pdf', uploadTime: '2026-05-18 11:03:27', evidenceNo: 'CZCJSQ202605160000004', evidenceTime: '2026-05-16 15:46:19', version: 1 },
  { id: 9, appNo: 'CJSQ202604300000002', sceneName: '医保基金风控场景', legalHandler: '赵六', orgName: '湖南天河国云科技有限公司', applyTime: '2026-04-30 08:36:19', catalog: '湖南省医疗就诊基础产品811', status: 'processed', startDate: '2026-05-06', endDate: '2026-11-30', agreementFile: '医保基金风控再开发协议.pdf', uploadTime: '2026-05-07 16:45:09', evidenceNo: 'CZCJSQ202604300000002', evidenceTime: '2026-04-30 08:38:42', version: 1 }
];

/** 数据产品目录关联的运营协议信息（模拟按目录查询运营协议有效期返回的数据） */
interface OperationAgreement {
  agreementNo: string;
  agreementName: string;
  opStart: string;
  opEnd: string;
}

const OPERATION_AGREEMENTS: Record<string, OperationAgreement> = {
  '湖南省医疗就诊基础产品811': { agreementNo: 'YYXN202609290000011', agreementName: '湖南省医疗就诊基础产品运营协议', opStart: '2026-09-29', opEnd: '2036-10-31' },
  '湖南省交通出行基础产品204': { agreementNo: 'YYXN202507010000038', agreementName: '湖南省交通出行基础产品运营协议', opStart: '2025-07-01', opEnd: '2026-11-30' },
  '湖南省科技创新基础产品107': { agreementNo: 'YYXN202403150000026', agreementName: '湖南省科技创新基础产品运营协议', opStart: '2024-03-15', opEnd: '2026-11-15' },
  '浙江省城市治理基础产品036': { agreementNo: 'YYXN202510100000045', agreementName: '浙江省城市治理基础产品运营协议', opStart: '2025-10-10', opEnd: '2028-06-30' },
  '湖南省文化旅游基础产品052': { agreementNo: 'YYXN202601010000052', agreementName: '湖南省文化旅游基础产品运营协议', opStart: '2026-01-01', opEnd: '2030-12-31' },
  '湖南省金融服务基础产品088': { agreementNo: 'YYXN202601010000088', agreementName: '湖南省金融服务基础产品运营协议', opStart: '2026-01-01', opEnd: '2031-12-31' }
};

/** 运营协议剩余天数 ≤ 0 时，点击「上传协议」「续期」的统一提示（#2018） */
const OP_AGREEMENT_PAUSED_TIP = '运营协议已到期，该业务已暂停办理。请联系实施机构续签';

/** 今日日期（yyyy-MM-dd），用于限制授权开始时间不得早于今日 */
const todayStr = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** 取两个日期字符串中较晚的一个 */
const laterDate = (a: string, b: string) => (a > b ? a : b);

/** 运营协议距到期剩余天数（不足 1 天按 0 计，≤ 0 表示已到期） */
const daysUntil = (dateStr: string) => {
  const target = new Date(dateStr + 'T23:59:59');
  return Math.ceil((target.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
};

/** 已处理记录的授权状态（按运行时日期对比当前 endDate 实时计算） */
const getAuthStatus = (r: AgreementRecord): { label: string; cls: string; title?: string } => {
  if (!r.endDate) return { label: '-', cls: '' };
  const days = daysUntil(r.endDate);
  if (days <= 0) return { label: '已到期', cls: 'ua-tag-red', title: `授权已于 ${r.endDate} 到期` };
  if (days <= 30) return { label: '即将到期', cls: 'ua-tag-orange', title: `剩余 ${days} 天（${r.endDate} 到期）` };
  return { label: '生效中', cls: 'ua-tag-green', title: `${r.endDate} 到期` };
};

/** 查看弹窗「审核信息」页签的演示流程记录 */
const AUDIT_FLOW = [
  { no: 1, node: '提交申请', org: '湖南天河国云科技有限公司', handler: '试试', time: '2026-10-21 17:26:41', result: '' },
  { no: 2, node: '初审', org: '湖南数据产业集团有限公司', handler: '湖南数据产业集团', time: '2026-10-21 17:26:52', result: '初审通过' },
  { no: 3, node: '复审', org: '湖南省卫生健康委信息中心', handler: '湖南省卫生健康委', time: '2026-10-21 17:27:03', result: '复审通过' },
  { no: 4, node: '上传授权协议', org: '湖南数据产业集团有限公司', handler: '湖南数据产业集团', time: '2026-10-21 17:27:12', result: '' }
];

/** 区块链存证证书演示值（电子证据哈希与区块链ID为固定演示串） */
const EVIDENCE_HASH = '0xe754c8828d9f84b6f6a6e83d63c1397e8e5ff9bccc444778902e569a70fe17f5a';
const BLOCKCHAIN_ID = '0x01c509eb4f10e45a25124160474ac267e5cc9bb2f31d167a1703ba222d4cdd69';

/** 按当前申请单组装「查看 - 申请信息」展示数据 */
const getViewDetail = (r: AgreementRecord) => ({
  appNo: r.appNo,
  auditStatus: r.status === 'processed' ? '复审通过' : '待审核',
  sceneName: r.sceneName,
  region: '省本级',
  domain: '卫生健康',
  authStart: r.startDate || '',
  authEnd: r.endDate || '',
  operator: '湖南数据产业集团有限公司',
  createTime: r.applyTime,
  sceneDesc: r.sceneName,
  devPlatform: '数据开发中心',
  productName: r.catalog,
  productCode: '69143105750602924H43004665K943S',
  productProvider: '湖南数据产业集团有限公司',
  productType: '数据集',
  applyFile: '安全分级分类.pdf',
  agreementFile: r.agreementFile || '',
  handler: r.legalHandler,
  orgName: r.orgName,
  phone: '13333333333',
  dept: r.orgName,
  applyTime: r.applyTime,
  applyRemark: '3313'
});

/** 生成演示用的当前时间文本，格式 yyyy-MM-dd HH:mm:ss */
const formatNow = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const OriginalComponent = () => {
  const [role, setRole] = useState('运营机构');
  const [activeTab, setActiveTab] = useState<TabKey>('pending');
  const [records, setRecords] = useState<AgreementRecord[]>(seedData);
  /** 顶部消息提示（Element Message 风格）：success 成功 / warning 业务校验提示，3 秒自动消失 */
  const [message, setMessage] = useState<{ type: 'success' | 'warning'; text: string } | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  // 筛选条件
  const [searchAppNo, setSearchAppNo] = useState('');
  const [searchScene, setSearchScene] = useState('');
  const [searchHandler, setSearchHandler] = useState('');
  const [searchOrg, setSearchOrg] = useState('');
  /** 授权状态筛选：仅已处理列表展示（生效中 / 即将到期 / 已到期） */
  const [searchAuthStatus, setSearchAuthStatus] = useState('');

  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 弹窗与表单
  const [uploadTarget, setUploadTarget] = useState<AgreementRecord | null>(null);
  const [renewTarget, setRenewTarget] = useState<AgreementRecord | null>(null);
  const [viewTarget, setViewTarget] = useState<AgreementRecord | null>(null);
  const [evidenceTarget, setEvidenceTarget] = useState<AgreementRecord | null>(null);
  const [viewTab, setViewTab] = useState<'apply' | 'audit'>('apply');
  const [certDownloaded, setCertDownloaded] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [fileName, setFileName] = useState('');
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 协议续期弹窗表单
  const [renewStart, setRenewStart] = useState('');
  const [renewEnd, setRenewEnd] = useState('');
  const [renewFile, setRenewFile] = useState('');
  const [renewError, setRenewError] = useState('');
  const renewFileInputRef = useRef<HTMLInputElement>(null);

  // 当前上传弹窗关联的运营协议信息及到期状态（#2018：剩余天数 ≤ 0 即视为已到期，业务暂停办理）
  const opAgreement = uploadTarget ? OPERATION_AGREEMENTS[uploadTarget.catalog] : undefined;
  const opDaysLeft = opAgreement ? daysUntil(opAgreement.opEnd) : 0;
  const opExpired = !opAgreement || opDaysLeft <= 0;
  /** 授权开始时间下限：今日与运营协议开始日中较晚的一个 */
  const uploadStartMin = opAgreement ? laterDate(todayStr(), opAgreement.opStart) : todayStr();

  // 协议续期弹窗关联的运营协议与衔接约束
  const renewOp = renewTarget ? OPERATION_AGREEMENTS[renewTarget.catalog] : undefined;
  const renewOpDaysLeft = renewOp ? daysUntil(renewOp.opEnd) : 0;
  const renewOpExpired = !renewOp || renewOpDaysLeft <= 0;
  /** 运营协议到期日早于原授权结束日：无可选区间，禁止续期 */
  const renewRangeInvalid = !!renewOp && !!renewTarget?.endDate && renewOp.opEnd < renewTarget.endDate;
  /** 新授权开始日期下限：原授权结束日、运营协议开始日、今日三者中较晚者 */
  const renewStartBase = renewTarget?.endDate && renewOp && renewTarget.endDate > renewOp.opStart
    ? renewTarget.endDate
    : renewOp?.opStart;
  const renewStartMin = renewStartBase ? laterDate(renewStartBase, todayStr()) : todayStr();
  const renewDisabled = renewOpExpired || renewRangeInvalid;

  const filteredList = useMemo(() => {
    return records.filter(r => {
      if (r.status !== activeTab) return false;
      if (searchAppNo && !r.appNo.toLowerCase().includes(searchAppNo.trim().toLowerCase())) return false;
      if (searchScene && !r.sceneName.includes(searchScene.trim())) return false;
      if (searchHandler && !r.legalHandler.includes(searchHandler.trim())) return false;
      if (searchOrg && !r.orgName.includes(searchOrg.trim())) return false;
      if (searchAuthStatus && getAuthStatus(r).label !== searchAuthStatus) return false;
      return true;
    });
  }, [records, activeTab, searchAppNo, searchScene, searchHandler, searchOrg, searchAuthStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = filteredList.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleTabSwitch = (tab: TabKey) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setSearchAuthStatus('');
    setMessage(null);
  };

  const handleQuery = () => setCurrentPage(1);

  const handleReset = () => {
    setSearchAppNo('');
    setSearchScene('');
    setSearchHandler('');
    setSearchOrg('');
    setSearchAuthStatus('');
    setCurrentPage(1);
  };

  const openView = (record: AgreementRecord) => {
    setViewTab('apply');
    setViewTarget(record);
  };

  const openEvidence = (record: AgreementRecord) => {
    setCertDownloaded(false);
    setEvidenceTarget(record);
  };

  const openUpload = (record: AgreementRecord) => {
    // #2018：运营协议剩余天数 ≤ 0 时，点击上传协议按钮即提示业务暂停，不打开弹窗
    const op = OPERATION_AGREEMENTS[record.catalog];
    if (!op) {
      setMessage({ type: 'warning', text: '未查询到该数据产品目录关联的运营协议，无法上传再开发协议' });
      return;
    }
    if (daysUntil(op.opEnd) <= 0) {
      setMessage({ type: 'warning', text: OP_AGREEMENT_PAUSED_TIP });
      return;
    }
    setMessage(null);
    setUploadTarget(record);
    // 复审通过后再次申请的场景申请：带出原协议授权时间与协议文件，允许修改或重新上传
    setStartDate(record.startDate || '');
    setEndDate(record.endDate || '');
    setFileName(record.agreementFile || '');
    setFormError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const closeUpload = () => setUploadTarget(null);

  const openRenew = (record: AgreementRecord) => {
    // #2018：运营协议已到期时，续期同样暂停办理
    const op = OPERATION_AGREEMENTS[record.catalog];
    if (!op) {
      setMessage({ type: 'warning', text: '未查询到该数据产品目录关联的运营协议，无法续期' });
      return;
    }
    if (daysUntil(op.opEnd) <= 0) {
      setMessage({ type: 'warning', text: OP_AGREEMENT_PAUSED_TIP });
      return;
    }
    setMessage(null);
    setRenewTarget(record);
    setRenewStart('');
    setRenewEnd('');
    setRenewFile('');
    setRenewError('');
    if (renewFileInputRef.current) renewFileInputRef.current.value = '';
  };

  const closeRenew = () => setRenewTarget(null);

  const handleRenewFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setRenewFile('');
      setRenewError('仅支持 .pdf 格式文件');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setRenewFile('');
      setRenewError('单个文件不能超过 15MB');
      return;
    }
    setRenewError('');
    setRenewFile(file.name);
  };

  const handleRenewStartChange = (value: string) => {
    setRenewStart(value);
    setRenewError('');
    if (!value || !renewOp || !renewTarget) return;
    if (renewTarget.endDate && value < renewTarget.endDate) {
      setRenewError(`新授权开始时间不得早于原授权结束时间 ${renewTarget.endDate}`);
    } else if (value < todayStr()) {
      setRenewError('新授权开始时间不得早于今日');
    } else if (value < renewOp.opStart) {
      setRenewError(`新授权开始时间不得早于运营协议授权开始时间 ${renewOp.opStart}`);
    } else if (value > renewOp.opEnd) {
      setRenewError(`新授权开始时间不得晚于运营协议到期时间 ${renewOp.opEnd}`);
    } else if (renewEnd && value > renewEnd) {
      setRenewError('新授权开始时间不得晚于新授权结束时间');
    }
  };

  const handleRenewEndChange = (value: string) => {
    setRenewEnd(value);
    setRenewError('');
    if (!value || !renewOp) return;
    if (value > renewOp.opEnd) {
      setRenewError(`新授权结束时间不得晚于运营协议到期时间 ${renewOp.opEnd}`);
    } else if (renewStart && value < renewStart) {
      setRenewError('新授权结束时间不得早于新授权开始时间');
    }
  };

  const handleRenewSubmit = () => {
    if (!renewTarget) return;
    if (!renewOp || renewOpExpired) {
      setRenewError(OP_AGREEMENT_PAUSED_TIP);
      return;
    }
    if (renewRangeInvalid) {
      setRenewError('运营协议到期日早于原授权结束时间，无法续期，请先续签运营协议');
      return;
    }
    if (!renewStart || !renewEnd) {
      setRenewError('请选择新授权时间');
      return;
    }
    if (renewTarget.endDate && renewStart < renewTarget.endDate) {
      setRenewError(`新授权开始时间不得早于原授权结束时间 ${renewTarget.endDate}`);
      return;
    }
    if (renewStart < todayStr()) {
      setRenewError('新授权开始时间不得早于今日');
      return;
    }
    if (renewStart < renewOp.opStart) {
      setRenewError(`新授权开始时间不得早于运营协议授权开始时间 ${renewOp.opStart}`);
      return;
    }
    if (renewEnd > renewOp.opEnd) {
      setRenewError(`新授权结束时间不得晚于运营协议到期时间 ${renewOp.opEnd}`);
      return;
    }
    if (renewStart > renewEnd) {
      setRenewError('新授权开始时间不得晚于新授权结束时间');
      return;
    }
    const targetId = renewTarget.id;
    const newVersion = (renewTarget.version || 1) + 1;
    const newStart = renewStart;
    const newEnd = renewEnd;
    const newFile = renewFile || renewTarget.agreementFile || '';
    const submittedAt = formatNow();
    setRecords(prev => prev.map(r => r.id === targetId ? {
      ...r,
      version: newVersion,
      history: [...(r.history || []), {
        version: r.version || 1,
        startDate: r.startDate || '',
        endDate: r.endDate || '',
        agreementFile: r.agreementFile || '',
        uploadTime: r.uploadTime || ''
      }],
      startDate: newStart,
      endDate: newEnd,
      agreementFile: newFile,
      uploadTime: submittedAt
    } : r));
    setRenewTarget(null);
    setMessage({ type: 'success', text: `再开发协议续期成功，已生成 v${newVersion} 版本` });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setFileName('');
      setFormError('仅支持 .pdf 格式文件');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setFileName('');
      setFormError('单个文件不能超过 15MB');
      return;
    }
    setFormError('');
    setFileName(file.name);
  };

  const handleStartDateChange = (value: string) => {
    setStartDate(value);
    setFormError('');
    if (!value || !opAgreement) return;
    if (value < todayStr()) {
      setFormError('授权开始时间不得早于今日');
    } else if (value < opAgreement.opStart) {
      setFormError(`授权开始时间不得早于运营协议授权开始时间 ${opAgreement.opStart}`);
    } else if (value > opAgreement.opEnd) {
      setFormError(`授权开始时间不得晚于运营协议到期时间 ${opAgreement.opEnd}`);
    } else if (endDate && value > endDate) {
      setFormError('授权开始时间不得晚于授权结束时间');
    }
  };

  const handleEndDateChange = (value: string) => {
    setEndDate(value);
    setFormError('');
    if (!value || !opAgreement) return;
    if (value > opAgreement.opEnd) {
      setFormError(`授权结束时间不得晚于运营协议到期时间 ${opAgreement.opEnd}`);
    } else if (startDate && value < startDate) {
      setFormError('授权结束时间不得早于授权开始时间');
    }
  };

  const handleSubmit = () => {
    if (!uploadTarget) return;
    if (!opAgreement || opExpired) {
      setFormError(OP_AGREEMENT_PAUSED_TIP);
      return;
    }
    if (!startDate || !endDate) {
      setFormError('请选择授权时间');
      return;
    }
    if (startDate < todayStr()) {
      setFormError('授权开始时间不得早于今日');
      return;
    }
    if (startDate < opAgreement.opStart) {
      setFormError(`授权开始时间不得早于运营协议授权开始时间 ${opAgreement.opStart}`);
      return;
    }
    if (endDate > opAgreement.opEnd) {
      setFormError(`授权结束时间不得晚于运营协议到期时间 ${opAgreement.opEnd}`);
      return;
    }
    if (startDate > endDate) {
      setFormError('授权开始时间不得晚于授权结束时间');
      return;
    }
    if (!fileName) {
      setFormError('请上传再开发协议文件');
      return;
    }
    const targetId = uploadTarget.id;
    const uploadedFile = fileName;
    const submittedAt = formatNow();
    setRecords(prev => prev.map(r => r.id === targetId ? {
      ...r,
      status: 'processed' as TabKey,
      startDate,
      endDate,
      agreementFile: uploadedFile,
      uploadTime: submittedAt,
      evidenceNo: 'CZ' + r.appNo,
      evidenceTime: submittedAt
    } : r));
    setUploadTarget(null);
    setActiveTab('processed');
    setCurrentPage(1);
    setMessage({ type: 'success', text: '再开发协议上传成功，该申请单已转入「已处理」列表' });
  };

  const stopPropagation = (e: MouseEvent<HTMLDivElement>) => e.stopPropagation();

  const renderTabs = () => (
    <div className="tabs-section">
      <div className="tabs-header">
        <div className="tabs-nav">
          <div
            className={'tab-item' + (activeTab === 'pending' ? ' is-active' : '')}
            onClick={() => handleTabSwitch('pending')}
            role="tab"
            aria-selected={activeTab === 'pending'}
          >待处理</div>
          <div
            className={'tab-item' + (activeTab === 'processed' ? ' is-active' : '')}
            onClick={() => handleTabSwitch('processed')}
            role="tab"
            aria-selected={activeTab === 'processed'}
          >已处理</div>
        </div>
      </div>
    </div>
  );

  const renderFilter = () => (
    <div className="filter-section">
      <div className="filter-row">
        <div className="filter-item">
          <label>申请单号</label>
          <input type="text" placeholder="请输入" value={searchAppNo} onChange={(e) => setSearchAppNo(e.target.value)} />
        </div>
        <div className="filter-item">
          <label>场景名称</label>
          <input type="text" placeholder="请输入" value={searchScene} onChange={(e) => setSearchScene(e.target.value)} />
        </div>
        <div className="filter-item">
          <label>法人经办人姓名</label>
          <input type="text" placeholder="请输入" value={searchHandler} onChange={(e) => setSearchHandler(e.target.value)} />
        </div>
        <div className="filter-item">
          <label>单位名称</label>
          <input type="text" placeholder="请输入" value={searchOrg} onChange={(e) => setSearchOrg(e.target.value)} />
        </div>
        {activeTab === 'processed' && (
          <div className="filter-item filter-item-select">
            <label>授权状态</label>
            <select value={searchAuthStatus} onChange={(e) => setSearchAuthStatus(e.target.value)}>
              <option value="">请选择</option>
              <option value="生效中">生效中</option>
              <option value="即将到期">即将到期</option>
              <option value="已到期">已到期</option>
            </select>
          </div>
        )}
      </div>
      <div className="filter-actions">
        <div className="filter-actions-left">
          <button className="btn btn-primary btn-sm" onClick={handleQuery}>查询</button>
          <button className="btn btn-default btn-sm" onClick={handleReset}>重置</button>
        </div>
      </div>
    </div>
  );

  const renderTable = () => (
    <div className="table-section">
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th className="col-index">序号</th>
              <th className="col-app-no">申请单号</th>
              <th className="col-scene">场景名称</th>
              <th className="col-handler">法人经办人姓名</th>
              <th className="col-org">单位名称</th>
              <th className="col-time">申请时间</th>
              {activeTab === 'processed' && <th className="col-upload-time">协议上传时间</th>}
              {activeTab === 'processed' && <th className="col-auth-status">授权状态</th>}
              <th className="col-action">操作</th>
            </tr>
          </thead>
          <tbody>
            {paginatedList.length === 0 ? (
              <tr>
                <td colSpan={activeTab === 'processed' ? 9 : 7} className="empty-state">暂无数据</td>
              </tr>
            ) : (
              paginatedList.map((record, index) => (
                <tr key={record.id}>
                  <td className="col-index">{(safePage - 1) * pageSize + index + 1}</td>
                  <td className="col-app-no" title={record.appNo}>{record.appNo}</td>
                  <td className="col-scene" title={record.sceneName}>{record.sceneName}</td>
                  <td className="col-handler">{record.legalHandler}</td>
                  <td className="col-org" title={record.orgName}>{record.orgName}</td>
                  <td className="col-time">{record.applyTime}</td>
                  {activeTab === 'processed' && <td className="col-upload-time">{record.uploadTime || '-'}</td>}
                  {activeTab === 'processed' && (
                    <td className="col-auth-status">
                      {(() => {
                        const s = getAuthStatus(record);
                        return s.cls ? <span className={s.cls} title={s.title}>{s.label}</span> : s.label;
                      })()}
                    </td>
                  )}
                  <td className="col-action">
                    <div className="action-buttons">
                      <button className="action-btn" onClick={() => openView(record)}>查看</button>
                      {record.status === 'pending' && (
                        <button className="action-btn" onClick={() => openUpload(record)}>上传协议</button>
                      )}
                      {record.status === 'processed' && (
                        <button className="action-btn" onClick={() => openRenew(record)}>续期</button>
                      )}
                      <button className="action-btn" onClick={() => openEvidence(record)}>查看存证</button>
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
          <button className="page-btn" disabled={safePage <= 1} onClick={() => setCurrentPage(Math.max(1, safePage - 1))}>上一页</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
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

  const renderInfoRows = (rows: Array<[string, string]>) => (
    <>
      {rows.map(([label, value]) => (
        <div className="ua-row" key={label}>
          <div className="ua-label">{label}</div>
          <div className="ua-control"><div className="ua-readonly" title={value}>{value || '-'}</div></div>
        </div>
      ))}
    </>
  );

  const renderUploadModal = () => (
    <div className="ua-overlay" onClick={closeUpload}>
      <div className="ua-modal" onClick={stopPropagation}>
        <div className="ua-header">
          <h3>上传协议</h3>
          <button className="ua-close" onClick={closeUpload} aria-label="关闭"><X size={18} /></button>
        </div>
        <div className="ua-body">
          {renderInfoRows([
            ['场景名称', uploadTarget?.sceneName ?? ''],
            ['申请单位名称', uploadTarget?.orgName ?? '']
          ])}
          <div className="ua-row">
            <div className="ua-label"><span className="ua-required">*</span> 数据产品目录</div>
            <div className="ua-control"><span className="ua-catalog-tag">{uploadTarget?.catalog}</span></div>
          </div>
          <div className="ua-row">
            <div className="ua-label"><span className="ua-required">*</span> 授权时间</div>
            <div className="ua-control">
              <div className="ua-date-range">
                <div className="ua-date-field">
                  <Calendar size={14} />
                  <input
                    type="date"
                    value={startDate}
                    min={uploadStartMin}
                    max={opAgreement?.opEnd}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    aria-label="授权开始时间"
                  />
                </div>
                <span className="ua-date-sep">-</span>
                <div className="ua-date-field">
                  <Calendar size={14} />
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || uploadStartMin}
                    max={opAgreement?.opEnd}
                    onChange={(e) => handleEndDateChange(e.target.value)}
                    aria-label="授权结束时间"
                  />
                </div>
              </div>
              <div className={'ua-date-hint' + (opExpired ? ' is-blocked' : '')}>
                {!opAgreement
                  ? '未查询到该数据产品目录关联的运营协议，无法上传再开发协议'
                  : opExpired
                    ? OP_AGREEMENT_PAUSED_TIP
                    : `授权时间需在运营协议有效期【${opAgreement.opStart}～${opAgreement.opEnd}】内`}
              </div>
            </div>
          </div>
          <div className="ua-row">
            <div className="ua-label"><span className="ua-required">*</span> 上传再开发协议</div>
            <div className="ua-control">
              <input ref={fileInputRef} className="ua-file-input" type="file" accept=".pdf" onChange={handleFileChange} />
              <button className="btn btn-primary btn-sm" onClick={() => fileInputRef.current?.click()}>
                <Upload size={14} />选择文件
              </button>
              {fileName && <span className="ua-file-name">{fileName}</span>}
              <div className="ua-hint">支持格式: .pdf 单个文件不能超过15MB</div>
            </div>
          </div>
          {formError && <div className="ua-error">{formError}</div>}
        </div>
        <div className="ua-footer">
          <button className="btn btn-default" onClick={closeUpload}>取消</button>
          <button className="btn btn-primary" disabled={opExpired} onClick={handleSubmit}>确定</button>
        </div>
      </div>
    </div>
  );

  const renderFilePill = (name: string) => (
    <span className="ua-file-pill" title={name}>
      <Paperclip size={12} /><span className="ua-file-pill-name">{name}</span>
      <ShieldCheck size={14} className="ua-shield" />
    </span>
  );

  /** 协议续期弹窗：原授权信息只读回显，新授权时间必填且受双层约束，新续期协议非必填 */
  const renderRenewModal = () => (
    <div className="ua-overlay" onClick={closeRenew}>
      <div className="ua-modal" onClick={stopPropagation}>
        <div className="ua-header">
          <h3>协议续期</h3>
          <button className="ua-close" onClick={closeRenew} aria-label="关闭"><X size={18} /></button>
        </div>
        <div className="ua-body">
          {renderInfoRows([
            ['场景名称', renewTarget?.sceneName ?? ''],
            ['申请单位名称', renewTarget?.orgName ?? ''],
            ['原授权时间', renewTarget ? `${renewTarget.startDate || '-'} ~ ${renewTarget.endDate || '-'}（v${renewTarget.version || 1}）` : '']
          ])}
          <div className="ua-row">
            <div className="ua-label">数据产品目录</div>
            <div className="ua-control"><span className="ua-catalog-tag">{renewTarget?.catalog}</span></div>
          </div>
          <div className="ua-row">
            <div className="ua-label">原再开发协议</div>
            <div className="ua-control">
              {renewTarget?.agreementFile ? renderFilePill(renewTarget.agreementFile) : <div className="ua-readonly">-</div>}
            </div>
          </div>
          <div className="ua-row">
            <div className="ua-label"><span className="ua-required">*</span> 新授权时间</div>
            <div className="ua-control">
              <div className="ua-date-range">
                <div className="ua-date-field">
                  <Calendar size={14} />
                  <input
                    type="date"
                    value={renewStart}
                    min={renewStartMin}
                    max={renewOp?.opEnd}
                    onChange={(e) => handleRenewStartChange(e.target.value)}
                    aria-label="新授权开始时间"
                  />
                </div>
                <span className="ua-date-sep">-</span>
                <div className="ua-date-field">
                  <Calendar size={14} />
                  <input
                    type="date"
                    value={renewEnd}
                    min={renewStart || renewStartMin}
                    max={renewOp?.opEnd}
                    onChange={(e) => handleRenewEndChange(e.target.value)}
                    aria-label="新授权结束时间"
                  />
                </div>
              </div>
              <div className={'ua-date-hint' + (renewDisabled ? ' is-blocked' : '')}>
                {!renewOp
                  ? '未查询到该数据产品目录关联的运营协议，无法续期'
                  : renewRangeInvalid
                    ? `运营协议到期日（${renewOp.opEnd}）早于原授权结束时间，无法续期，请先续签运营协议`
                    : renewOpExpired
                      ? OP_AGREEMENT_PAUSED_TIP
                      : `新授权开始时间不得早于原授权结束时间 ${renewTarget?.endDate ?? ''}，结束时间不得晚于运营协议到期日 ${renewOp.opEnd}`}
              </div>
            </div>
          </div>
          <div className="ua-row">
            <div className="ua-label">新续期协议</div>
            <div className="ua-control">
              <input ref={renewFileInputRef} className="ua-file-input" type="file" accept=".pdf" onChange={handleRenewFileChange} />
              <button className="btn btn-primary btn-sm" onClick={() => renewFileInputRef.current?.click()}>
                <Upload size={14} />选择文件
              </button>
              {renewFile && <span className="ua-file-name">{renewFile}</span>}
              <div className="ua-hint">支持格式: .pdf 单个文件不能超过15MB；非必填，未上传时沿用原协议文件</div>
            </div>
          </div>
          {renewError && <div className="ua-error">{renewError}</div>}
        </div>
        <div className="ua-footer">
          <button className="btn btn-default" onClick={closeRenew}>取消</button>
          <button className="btn btn-primary" disabled={renewDisabled} onClick={handleRenewSubmit}>确定</button>
        </div>
      </div>
    </div>
  );

  const renderViewModal = () => {
    const rec = viewTarget;
    if (!rec) return null;
    const d = getViewDetail(rec);
    return (
      <div className="ua-overlay" onClick={() => setViewTarget(null)}>
        <div className="ua-modal ua-modal-wide" onClick={stopPropagation}>
          <div className="ua-header">
            <h3>查看</h3>
            <button className="ua-close" onClick={() => setViewTarget(null)} aria-label="关闭"><X size={18} /></button>
          </div>
          <div className="ua-body ua-body-scroll">
            <div className="ua-view-toolbar">
              <div className="ua-view-tabs">
                <button className={'ua-view-tab' + (viewTab === 'apply' ? ' is-active' : '')} onClick={() => setViewTab('apply')}>申请信息</button>
                <button className={'ua-view-tab' + (viewTab === 'audit' ? ' is-active' : '')} onClick={() => setViewTab('audit')}>审核信息</button>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => { setViewTarget(null); openEvidence(rec); }}>查看存证</button>
            </div>

            {viewTab === 'apply' ? (
              <>
                <div className="ua-detail-grid ua-detail-head">
                  <div className="ua-d-label">申请单号</div>
                  <div className="ua-d-value">{d.appNo}</div>
                  <div className="ua-d-label">审核状态</div>
                  <div className="ua-d-value"><span className="ua-tag-green">{d.auditStatus}</span></div>
                </div>

                <div className="ua-section-title">基本信息</div>
                <div className="ua-detail-grid">
                  <div className="ua-d-label">场景名称</div><div className="ua-d-value">{d.sceneName}</div>
                  <div className="ua-d-label">所属地域</div><div className="ua-d-value">{d.region}</div>
                  <div className="ua-d-label">领域名称</div><div className="ua-d-value">{d.domain}</div>
                  <div className="ua-d-label">授权开始时间</div><div className="ua-d-value">{d.authStart}</div>
                  <div className="ua-d-label">授权结束时间</div><div className="ua-d-value">{d.authEnd}</div>
                  <div className="ua-d-label">运营机构</div><div className="ua-d-value">{d.operator}</div>
                  <div className="ua-d-label">创建时间</div><div className="ua-d-value ua-d-span3">{d.createTime}</div>
                  <div className="ua-d-label">场景描述</div><div className="ua-d-value ua-d-span3">{d.sceneDesc}</div>
                </div>

                <div className="ua-section-title">产品信息</div>
                <div className="ua-detail-grid">
                  <div className="ua-d-label">数据开发平台</div><div className="ua-d-value ua-d-span3">{d.devPlatform}</div>
                  <div className="ua-d-label">数据产品目录</div>
                  <div className="ua-d-value ua-d-span3 ua-d-nested">
                    <table className="ua-inner-table">
                      <thead>
                        <tr><th>产品名称</th><th>数据产品标识编码</th><th>产品提供方</th><th>产品类型</th></tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>{d.productName}</td>
                          <td>{d.productCode}</td>
                          <td>{d.productProvider}</td>
                          <td>{d.productType}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="ua-section-title">再开发申请信息</div>
                <div className="ua-detail-grid">
                  <div className="ua-d-label">再开发申请书</div><div className="ua-d-value">{renderFilePill(d.applyFile)}</div>
                  <div className="ua-d-label">再开发协议</div><div className="ua-d-value">{d.agreementFile ? renderFilePill(d.agreementFile) : ''}</div>
                </div>

                {rec.history && rec.history.length > 0 && (
                  <>
                    <div className="ua-section-title">版本历史</div>
                    <div className="ua-version-wrap">
                      <table className="ua-inner-table">
                        <thead>
                          <tr><th>版本</th><th>授权起止时间</th><th>再开发协议</th><th>协议上传时间</th></tr>
                        </thead>
                        <tbody>
                          {rec.history.map(h => (
                            <tr key={h.version}>
                              <td>v{h.version}</td>
                              <td>{h.startDate} ~ {h.endDate}</td>
                              <td title={h.agreementFile}>{h.agreementFile}</td>
                              <td>{h.uploadTime}</td>
                            </tr>
                          ))}
                          <tr className="ua-version-current">
                            <td>v{rec.version || 1}（当前）</td>
                            <td>{rec.startDate} ~ {rec.endDate}</td>
                            <td title={rec.agreementFile}>{rec.agreementFile}</td>
                            <td>{rec.uploadTime}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                <div className="ua-section-title">法人经办人信息</div>
                <div className="ua-detail-grid">
                  <div className="ua-d-label">法人经办人姓名</div><div className="ua-d-value">{d.handler}</div>
                  <div className="ua-d-label">单位名称</div><div className="ua-d-value">{d.orgName}</div>
                  <div className="ua-d-label">联系电话</div><div className="ua-d-value">{d.phone}</div>
                  <div className="ua-d-label">归属部门</div><div className="ua-d-value">{d.dept}</div>
                  <div className="ua-d-label">申请时间</div><div className="ua-d-value">{d.applyTime}</div>
                  <div className="ua-d-label">申请说明</div><div className="ua-d-value">{d.applyRemark}</div>
                </div>
              </>
            ) : (
              <div className="ua-audit-wrap">
                <table className="ua-audit-table">
                  <thead>
                    <tr>
                      <th>序号</th><th>流程节点</th><th>节点状态</th><th>单位名称</th>
                      <th>法人经办人姓名</th><th>操作时间</th><th>审核结果</th><th>审核意见</th>
                    </tr>
                  </thead>
                  <tbody>
                    {AUDIT_FLOW.map(row => (
                      <tr key={row.no}>
                        <td>{row.no}</td>
                        <td>{row.node}</td>
                        <td><span className="ua-tag-green">已完成</span></td>
                        <td title={row.org}>{row.org}</td>
                        <td title={row.handler}>{row.handler}</td>
                        <td>{row.time}</td>
                        <td>{row.result && <span className="ua-tag-green">{row.result}</span>}</td>
                        <td />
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
  };

  const renderEvidenceModal = () => {
    const rec = evidenceTarget;
    if (!rec) return null;
    const rows: Array<[string, string]> = [
      ['电子证据', EVIDENCE_HASH],
      ['区块链ID', BLOCKCHAIN_ID],
      ['存证时间', rec.evidenceTime || rec.applyTime],
      ['存证描述', '场景授权存证'],
      ['申请单号', rec.appNo],
      ['场景名称', rec.sceneName],
      ['领域名称', '卫生健康'],
      ['法人经办人姓名', rec.legalHandler],
      ['单位名称', rec.orgName],
      ['申请时间', rec.applyTime],
      ['运营机构', '湖南数据产业集团有限公司'],
      ['审核通过时间', rec.evidenceTime || rec.applyTime]
    ];
    return (
      <div className="ua-overlay ua-overlay-cert" onClick={() => setEvidenceTarget(null)}>
        <div className="ua-cert-wrap" onClick={stopPropagation}>
          <button className="ua-cert-close" onClick={() => setEvidenceTarget(null)} aria-label="关闭"><X size={20} /></button>
          <div className="ua-cert-card">
            <svg className="ua-cert-frame" viewBox="0 0 640 620" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <pattern id="uaWaveH" width="24" height="22" patternUnits="userSpaceOnUse">
                  <path d="M0 11 Q6 2 12 11 T24 11" fill="none" stroke="#8fb4f0" strokeWidth="1.2" />
                  <path d="M0 17 Q6 8 12 17 T24 17" fill="none" stroke="#c3d9fa" strokeWidth="1" />
                </pattern>
                <pattern id="uaWaveV" width="24" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(90)">
                  <path d="M0 11 Q6 2 12 11 T24 11" fill="none" stroke="#8fb4f0" strokeWidth="1.2" />
                  <path d="M0 17 Q6 8 12 17 T24 17" fill="none" stroke="#c3d9fa" strokeWidth="1" />
                </pattern>
              </defs>
              <rect x="0" y="0" width="640" height="22" fill="url(#uaWaveH)" />
              <rect x="0" y="598" width="640" height="22" fill="url(#uaWaveH)" />
              <rect x="0" y="0" width="22" height="620" fill="url(#uaWaveV)" />
              <rect x="618" y="0" width="22" height="620" fill="url(#uaWaveV)" />
              <rect x="26" y="26" width="588" height="568" fill="none" stroke="#7fa8ea" strokeWidth="1.5" />
              <rect x="31" y="31" width="578" height="558" fill="none" stroke="#c9dcf8" strokeWidth="1" />
            </svg>
            <div className="ua-cert-inner">
              <div className="ua-cert-title-row">
                <h2>区块链存证证书</h2>
                <button className="ua-cert-download" onClick={() => setCertDownloaded(true)} aria-label="下载证书"><Download size={18} /></button>
              </div>
              {certDownloaded && <div className="ua-cert-toast">证书已开始下载</div>}
              <div className="ua-cert-rows">
                {rows.map(([label, value]) => (
                  <div className="ua-cert-row" key={label}>
                    <div className="ua-cert-label">{label}：</div>
                    <div className="ua-cert-value">{value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Layout
      activeMenu="redev-agreement-upload"
      breadcrumb="再开发协议上传"
      role={role}
      onRoleChange={setRole}
      roleOptions={['运营机构']}
      title="再开发协议上传"
      specContent={specContent}
      changeLogContent={changeLogContent}
    >
      {message && (
        <div className={'ua-message ua-message--' + message.type} role="alert">
          {message.type === 'warning' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
          <span className="ua-message-text">{message.text}</span>
        </div>
      )}
      {renderTabs()}
      {renderFilter()}
      {renderTable()}

      {uploadTarget && renderUploadModal()}
      {renewTarget && renderRenewModal()}
      {viewTarget && renderViewModal()}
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
