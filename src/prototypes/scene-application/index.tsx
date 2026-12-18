/**
 * @name 场景申请
 * @mode axure
 *
 * 场景申请页面，归属「产品再开发管理」一级菜单下的二级子菜单，分配给其他经营主体角色。
 * 「未申请场景」浏览运营机构发布的再开发场景并提交申请；「已申请场景」跟踪申请单审核与授权状态。
 */

import { useMemo, useRef, useState, type ChangeEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Download, Paperclip, Plus, ShieldCheck, Upload, X } from 'lucide-react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import specContent from './spec.md?raw';
import changeLogContent from './change.md?raw';
import './style.css';
import '../../common/backend-list.css';

type TabKey = 'unapplied' | 'applied';
type ViewTabKey = 'apply' | 'audit';

/** 「选择产品」弹窗与申请表单共用的数据产品项 */
interface ProductItem {
  id: number;
  name: string;
  type: string;
  code: string;
  provider: string;
}

/** 未申请场景（运营机构已发布、当前主体尚未提交申请的场景） */
interface SceneRecord {
  id: number;
  name: string;
  operator: string;
  createTime: string;
  region: string;
  domain: string;
  catalog: string;
  description: string;
}

/** 已申请场景（当前主体已提交的场景申请单） */
interface ApplicationRecord {
  id: number;
  appNo: string;
  sceneName: string;
  authStart: string;
  authEnd: string;
  operator: string;
  createTime: string;
  applyTime: string;
  auditStatus: string;
  authStatus: string;
  applyFile: string;
  applyRemark: string;
  /** 详情弹窗可选字段：未提供的记录回退到演示常量 */
  sceneDesc?: string;
  devPlatform?: string;
  productName?: string;
  agreementFile?: string;
  handler?: string;
  orgName?: string;
  phone?: string;
  dept?: string;
  /** 本申请单的数据产品目录（可多选） */
  products?: ProductItem[];
  /** 原申请单已复审通过的数据产品 id；再次申请追加后用于区分「已审核通过」与「待审核」 */
  approvedProductIds?: number[];
}

const OPERATOR_MAIN = '湖南数据产业集团有限公司';
const OPERATOR_SECOND = '湖南省数据产业有限公司2';
const APPLY_ORG = '湖南天河国云科技有限公司';

/** 演示常量（查看弹窗 / 存证证书） */
const DEMO_HANDLER = '试试';
const DEMO_PHONE = '13333333333';
const DEMO_APPLY_FILE = '备案实施方案.pdf';
const DEMO_AGREEMENT_FILE = '产品开发方案.pdf';
const EVIDENCE_TIME = '2026-11-12 11:27:07';
const PRODUCT_CATALOG = {
  name: '湖南省医疗就诊基础产品1112',
  code: '69143105750602924H4300OR6K95Y8O',
  provider: OPERATOR_MAIN,
  type: '数据集'
};
/** 默认「上一批审核通过」的数据产品：与查看弹窗 / 存证证书中的演示产品保持一致 */
const DEFAULT_APPROVED_PRODUCT: ProductItem = {
  id: 0,
  name: PRODUCT_CATALOG.name,
  type: PRODUCT_CATALOG.type,
  code: PRODUCT_CATALOG.code,
  provider: PRODUCT_CATALOG.provider
};
/** 数据开发平台下拉：按参考界面固定为两项 */
const DEV_PLATFORM_OPTIONS = ['可信数据空间', '数据开发中心'];
const PRODUCT_TYPE_OPTIONS = ['数据集', 'API产品'];

/** 「选择产品」弹窗：第 1 页前 5 条按参考界面还原，其余 38 条用于演示 43 条记录 / 5 页分页 */
const PRODUCT_PICKER_HEAD: ProductItem[] = [
  { id: 1, name: '医疗行业健康普查数据产品', type: '数据集', code: '69143105750602924H4300OR6K95001', provider: OPERATOR_MAIN },
  { id: 2, name: '中投国信核保基础产品', type: 'API产品', code: '69143105750602924H4300OR6K95002', provider: OPERATOR_SECOND },
  { id: 3, name: '卫生健康地域全国普查', type: '数据集', code: '69143105750602924H4300OR6K95003', provider: OPERATOR_MAIN },
  { id: 4, name: '东软核保基础产品', type: 'API产品', code: '69143105750602924H4300OR6K95004', provider: OPERATOR_SECOND },
  { id: 5, name: '芯超核保二级产品_0724', type: 'API产品', code: '69143105750602924H4300OR6K95005', provider: OPERATOR_SECOND }
];
const PRODUCT_PICKER_NAMES = [
  '医保基金风控基础产品', '企业信用核验数据产品', '文旅客流监测数据集',
  '土地利用图斑核查产品', '人口健康基础库产品', '交通流量分析基础产品',
  '药品流通洞察数据产品', '供应链库存测算产品', '城市治理事件分析产品',
  '卫生健康地域普查产品', '金融服务核保基础产品', '科技创新联合建模产品'
];
const PRODUCT_PICKER_ALL: ProductItem[] = [
  ...PRODUCT_PICKER_HEAD,
  ...Array.from({ length: 38 }, (_, i) => ({
    id: 6 + i,
    name: `${PRODUCT_PICKER_NAMES[i % PRODUCT_PICKER_NAMES.length]}${i >= PRODUCT_PICKER_NAMES.length ? String(Math.floor(i / PRODUCT_PICKER_NAMES.length) + 1).padStart(2, '0') : ''}`,
    type: i % 2 === 0 ? 'API产品' : '数据集',
    code: `69143105750602924H4300OR6K9${String(500 + i).slice(-4)}`,
    provider: i % 3 === 0 ? OPERATOR_SECOND : OPERATOR_MAIN
  }))
];

/** 查看弹窗「审核信息」页签的演示流程记录 */
const AUDIT_FLOW = [
  { no: 1, node: '提交申请', org: '湖南天河国云科技有限公司', handler: '试试', time: '2026-11-12 11:26:48', result: '', status: '已完成' },
  { no: 2, node: '初审', org: '湖南数据产业集团有限公司', handler: '湖南数据产业集团', time: '2026-11-12 11:26:52', result: '初审通过', status: '已完成' },
  { no: 3, node: '复审', org: '湖南省卫生健康委信息中心', handler: '湖南省卫生健康委', time: '2026-11-12 11:27:03', result: '复审通过', status: '已完成' },
  { no: 4, node: '上传授权协议', org: '湖南数据产业集团有限公司', handler: '湖南数据产业集团', time: '2026-11-12 11:27:12', result: '', status: '已完成' }
];

/** 按申请单组装审核流程记录：复审通过后再次申请追加产品的申请单，在原流程后仅追加本次的提交申请、初审、复审节点（不再走再开发协议上传） */
const getAuditFlow = (r: ApplicationRecord) => {
  if (!r.approvedProductIds || r.approvedProductIds.length === 0) return AUDIT_FLOW;
  return [
    ...AUDIT_FLOW,
    { no: 5, node: '提交申请', org: APPLY_ORG, handler: r.handler ?? DEMO_HANDLER, time: r.applyTime, result: '', status: '已完成' },
    { no: 6, node: '初审', org: r.operator, handler: '湖南数据产业集团', time: '-', result: '-', status: '待审核' },
    { no: 7, node: '复审', org: '湖南省卫生健康委信息中心', handler: '湖南省卫生健康委', time: '-', result: '-', status: '待审核' }
  ];
};

/** 未申请场景：8 条示例数据（按参考界面还原，单页即可展示） */
const UNAPPLIED_SEED_ALL: SceneRecord[] = [
  { id: 1, name: '博强产品再开发场景', operator: OPERATOR_MAIN, createTime: '2026-07-31 10:59:28', region: '省本级', domain: '卫生健康', catalog: '湖南省医疗就诊基础产品811', description: '测试' },
  { id: 2, name: '中投国信核保场景再开发', operator: OPERATOR_SECOND, createTime: '2026-07-28 20:26:59', region: '省本级', domain: '金融服务', catalog: '湖南省金融服务基础产品088', description: '保险核保风控数据再开发场景' },
  { id: 3, name: '东软核保场景再开发', operator: OPERATOR_SECOND, createTime: '2026-07-28 13:49:50', region: '省本级', domain: '金融服务', catalog: '湖南省金融服务基础产品088', description: '保险核保辅助决策数据再开发场景' },
  { id: 4, name: '芯超核保二级产品开发场景0724', operator: OPERATOR_SECOND, createTime: '2026-07-24 18:54:28', region: '省本级', domain: '金融服务', catalog: '湖南省金融服务基础产品088', description: '二级数据产品核保模型开发场景' },
  { id: 5, name: '芯超核保再开发场景', operator: OPERATOR_SECOND, createTime: '2026-07-24 17:45:49', region: '省本级', domain: '金融服务', catalog: '湖南省金融服务基础产品088', description: '核保数据再开发场景' },
  { id: 6, name: '芯超核保二级产品开发场景', operator: OPERATOR_SECOND, createTime: '2026-07-24 17:18:10', region: '省本级', domain: '金融服务', catalog: '湖南省金融服务基础产品088', description: '二级数据产品核保模型开发场景' },
  { id: 7, name: '核保再开发场景', operator: OPERATOR_SECOND, createTime: '2026-07-23 18:46:37', region: '省本级', domain: '金融服务', catalog: '湖南省金融服务基础产品088', description: '通用核保数据再开发场景' },
  { id: 8, name: '药品洞察', operator: OPERATOR_SECOND, createTime: '2026-07-23 11:23:04', region: '省本级', domain: '卫生健康', catalog: '湖南省医疗就诊基础产品811', description: '药品流通与使用洞察分析场景' }
];

/** 已申请场景：8 条示例数据，覆盖全部审核状态、授权状态与操作按钮组合
 *  审核状态：待初审 / 初审不通过 / 待复审 / 复审通过 / 复审不通过
 *  授权状态：空 / 未开始 / 已授权
 *  操作：查看 / 查看+查看存证（复审通过）/ 查看+申请（不通过或复审通过）
 *  复审通过的记录带 products，即「上一批审核通过的数据产品」，追加申请时锁定不可删除 */
const APPLIED_SEED: ApplicationRecord[] = [
  /** 示例：复审通过后再次申请追加产品——原已通过的 2 个产品为「审核通过」，本次新增的 1 个产品为「待审核」 */
  { id: 9, appNo: 'CJSQ202612170000009', sceneName: '复审通过再次申请场景', authStart: '', authEnd: '', operator: OPERATOR_MAIN, createTime: '2026-07-15 10:20:00', applyTime: '2026-12-17 10:30:00', auditStatus: '待初审', authStatus: '', applyFile: DEMO_APPLY_FILE, applyRemark: '在复审通过的场景申请上继续添加基础产品', products: [PRODUCT_PICKER_ALL[0], PRODUCT_PICKER_ALL[2], PRODUCT_PICKER_ALL[1]], approvedProductIds: [PRODUCT_PICKER_ALL[0].id, PRODUCT_PICKER_ALL[2].id] },
  { id: 1, appNo: 'CJSQ202203100000001', sceneName: '湖南省医疗就诊场景再开发', authStart: '', authEnd: '', operator: OPERATOR_MAIN, createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', auditStatus: '待初审', authStatus: '', applyFile: '再开发申请书.pdf', applyRemark: '就诊数据再开发申请' },
  { id: 2, appNo: 'CJSQ202203100000002', sceneName: '中投国信核保场景再开发', authStart: '', authEnd: '', operator: OPERATOR_SECOND, createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', auditStatus: '初审不通过', authStatus: '', applyFile: '再开发申请书.pdf', applyRemark: '保险核保风控数据再开发申请' },
  { id: 3, appNo: 'CJSQ202203100000003', sceneName: '东软核保场景再开发', authStart: '', authEnd: '', operator: OPERATOR_SECOND, createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', auditStatus: '待复审', authStatus: '', applyFile: '再开发申请书.pdf', applyRemark: '保险核保辅助决策再开发申请' },
  { id: 4, appNo: 'CJSQ202203100000004', sceneName: '芯超核保二级产品开发场景', authStart: '', authEnd: '', operator: OPERATOR_SECOND, createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', auditStatus: '复审通过', authStatus: '', applyFile: '再开发申请书.pdf', applyRemark: '二级数据产品核保模型开发申请', products: [PRODUCT_PICKER_ALL[0], PRODUCT_PICKER_ALL[2]] },
  { id: 5, appNo: 'CJSQ202203100000005', sceneName: '药品洞察再开发场景', authStart: '', authEnd: '', operator: OPERATOR_SECOND, createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', auditStatus: '复审通过', authStatus: '未开始', applyFile: '再开发申请书.pdf', applyRemark: '药品流通与使用洞察分析申请', products: [PRODUCT_PICKER_ALL[1]] },
  { id: 6, appNo: 'CJSQ202611120000002', sceneName: '湖南省医疗就诊场景1112', authStart: '2026-11-12', authEnd: '2027-11-30', operator: OPERATOR_MAIN, createTime: '2026-11-12 11:24:52', applyTime: '2026-11-12 11:26:48', auditStatus: '复审通过', authStatus: '已授权', applyFile: DEMO_APPLY_FILE, applyRemark: '13', sceneDesc: '湖南省医疗就诊基础产品1112', products: [DEFAULT_APPROVED_PRODUCT] },
  { id: 7, appNo: 'CJSQ202203100000007', sceneName: '库存测算领域再开发场景', authStart: '', authEnd: '', operator: OPERATOR_MAIN, createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', auditStatus: '复审不通过', authStatus: '', applyFile: '再开发申请书.pdf', applyRemark: '重点物资库存测算与调度分析申请' },
  { id: 8, appNo: 'CJSQ202203100000008', sceneName: '土地利用地图斑核查场景', authStart: '2026-10-21', authEnd: '2027-10-31', operator: OPERATOR_MAIN, createTime: '2022-03-10 20:21:11', applyTime: '2022-03-10 20:21:11', auditStatus: '复审通过', authStatus: '已授权', applyFile: '再开发申请书.pdf', applyRemark: '国土空间核查申请', products: [PRODUCT_PICKER_ALL[3], PRODUCT_PICKER_ALL[4]] }
];

const AUDIT_STATUS_OPTIONS = ['待初审', '初审不通过', '待复审', '复审通过', '复审不通过'];
const AUTH_STATUS_OPTIONS = ['未开始', '已授权'];

/** 区块链存证演示值 */
const EVIDENCE_HASH = '0xe754c8828d9f84b6f6a6e83d63c1397e8e5ff9bccc444778902e569a70fe17f5a';
const BLOCKCHAIN_ID = '0x01c509eb4f10e45a25124160474ac267e5cc9bb2f31d167a1703ba222d4cdd69';

/** 生成演示用当前时间文本，格式 yyyy-MM-dd HH:mm:ss */
const formatNow = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const buildAppNo = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `CJSQ${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}0001`;
};

/** 取原申请单已审核通过的数据产品：复审通过后再次申请时回显为锁定标签，不可删除 */
const getApprovedProducts = (r: ApplicationRecord): ProductItem[] => r.products ?? [DEFAULT_APPROVED_PRODUCT];

/** 按当前申请单组装「查看 - 申请信息」展示数据 */
const getAppDetail = (r: ApplicationRecord) => ({
  appNo: r.appNo,
  auditStatus: r.auditStatus,
  sceneName: r.sceneName,
  region: '省本级',
  domain: '卫生健康',
  authStart: r.authStart || '-',
  authEnd: r.authEnd || '-',
  operator: r.operator,
  createTime: r.createTime,
  sceneDesc: r.sceneDesc ?? r.sceneName,
  devPlatform: r.devPlatform ?? '数据开发中心',
  productName: r.productName ?? PRODUCT_CATALOG.name,
  productCode: PRODUCT_CATALOG.code,
  productProvider: PRODUCT_CATALOG.provider,
  productType: PRODUCT_CATALOG.type,
  products: r.products ?? [DEFAULT_APPROVED_PRODUCT],
  approvedProductIds: r.approvedProductIds ?? [],
  applyFile: r.applyFile || DEMO_APPLY_FILE,
  agreementFile: r.agreementFile ?? DEMO_AGREEMENT_FILE,
  handler: r.handler ?? DEMO_HANDLER,
  orgName: r.orgName ?? APPLY_ORG,
  phone: r.phone ?? DEMO_PHONE,
  dept: r.dept ?? APPLY_ORG,
  applyTime: r.applyTime,
  applyRemark: r.applyRemark
});

/** 存证证书字段 */
const getEvidenceRows = (r: ApplicationRecord): Array<[string, string]> => [
  ['电子证据', EVIDENCE_HASH],
  ['区块链ID', BLOCKCHAIN_ID],
  ['存证时间', EVIDENCE_TIME],
  ['存证描述', '场景授权存证'],
  ['申请单号', r.appNo],
  ['场景名称', r.sceneName],
  ['领域名称', '卫生健康'],
  ['法人经办人姓名', r.handler ?? DEMO_HANDLER],
  ['单位名称', r.orgName ?? APPLY_ORG],
  ['申请时间', r.applyTime],
  ['运营机构', r.operator],
  ['审核通过时间', EVIDENCE_TIME]
];

const OriginalComponent = () => {
  const [role, setRole] = useState('其他经营主体');
  const [activeTab, setActiveTab] = useState<TabKey>('unapplied');
  const [notice, setNotice] = useState('');
  const [unappliedRecords, setUnappliedRecords] = useState<SceneRecord[]>(UNAPPLIED_SEED_ALL);
  const [appliedRecords, setAppliedRecords] = useState<ApplicationRecord[]>(APPLIED_SEED);

  // 筛选条件
  const [searchScene, setSearchScene] = useState('');
  const [searchAppNo, setSearchAppNo] = useState('');
  const [searchAudit, setSearchAudit] = useState('');
  const [searchAuth, setSearchAuth] = useState('');

  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 弹窗与表单
  const [sceneViewTarget, setSceneViewTarget] = useState<SceneRecord | null>(null);
  const [applyTarget, setApplyTarget] = useState<SceneRecord | null>(null);
  const [appViewTarget, setAppViewTarget] = useState<ApplicationRecord | null>(null);
  const [evidenceTarget, setEvidenceTarget] = useState<ApplicationRecord | null>(null);
  const [viewTab, setViewTab] = useState<ViewTabKey>('apply');
  const [certDownloaded, setCertDownloaded] = useState(false);
  const [applyDevPlatform, setApplyDevPlatform] = useState('');
  const [platformOpen, setPlatformOpen] = useState(false);
  const [applyProducts, setApplyProducts] = useState<ProductItem[]>([]);
  /** 复审通过后再次申请：原申请单已通过的数据产品（锁定，不可删除）与来源申请单 */
  const [applyLockedProducts, setApplyLockedProducts] = useState<ProductItem[]>([]);
  const [appendBase, setAppendBase] = useState<ApplicationRecord | null>(null);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [pickerName, setPickerName] = useState('');
  const [pickerType, setPickerType] = useState('');
  const [pickerQueryName, setPickerQueryName] = useState('');
  const [pickerQueryType, setPickerQueryType] = useState('');
  const [pickerPage, setPickerPage] = useState(1);
  const [pickerPageSize, setPickerPageSize] = useState(10);
  const [pickerSelected, setPickerSelected] = useState<number[]>([]);
  const [applyFile, setApplyFile] = useState('');
  const [applyHandler, setApplyHandler] = useState('');
  const [applyPhone, setApplyPhone] = useState('');
  const [applyRemark, setApplyRemark] = useState('');
  const [applyError, setApplyError] = useState('');
  const [templateHint, setTemplateHint] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredUnapplied = useMemo(() => unappliedRecords.filter(r =>
    !searchScene.trim() || r.name.includes(searchScene.trim())
  ), [unappliedRecords, searchScene]);

  const filteredApplied = useMemo(() => appliedRecords.filter(r => {
    if (searchAppNo.trim() && !r.appNo.toLowerCase().includes(searchAppNo.trim().toLowerCase())) return false;
    if (searchScene.trim() && !r.sceneName.includes(searchScene.trim())) return false;
    if (searchAudit && r.auditStatus !== searchAudit) return false;
    if (searchAuth && r.authStatus !== searchAuth) return false;
    return true;
  }), [appliedRecords, searchAppNo, searchScene, searchAudit, searchAuth]);

  const filteredList = activeTab === 'unapplied' ? filteredUnapplied : filteredApplied;
  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedUnapplied = filteredUnapplied.slice((safePage - 1) * pageSize, safePage * pageSize);
  const paginatedApplied = filteredApplied.slice((safePage - 1) * pageSize, safePage * pageSize);

  /* ---- 选择产品弹窗：筛选、分页、勾选 ---- */
  /** 复审通过后追加申请时，原已通过产品锁定不可删除 */
  const lockedProductIds = useMemo(() => applyLockedProducts.map(p => p.id), [applyLockedProducts]);
  const pickerFiltered = useMemo(() => PRODUCT_PICKER_ALL.filter(p =>
    (!pickerQueryName || p.name.includes(pickerQueryName)) &&
    (!pickerQueryType || p.type === pickerQueryType)
  ), [pickerQueryName, pickerQueryType]);
  const pickerTotalPages = Math.max(1, Math.ceil(pickerFiltered.length / pickerPageSize));
  const pickerSafePage = Math.min(pickerPage, pickerTotalPages);
  const pickerRows = pickerFiltered.slice((pickerSafePage - 1) * pickerPageSize, pickerSafePage * pickerPageSize);

  const openProductPicker = () => {
    setPickerName('');
    setPickerType('');
    setPickerQueryName('');
    setPickerQueryType('');
    setPickerPage(1);
    setPickerSelected(applyProducts.map(p => p.id));
    setPlatformOpen(false);
    setShowProductPicker(true);
  };

  const closeProductPicker = () => setShowProductPicker(false);

  const handlePickerQuery = () => {
    setPickerQueryName(pickerName.trim());
    setPickerQueryType(pickerType);
    setPickerPage(1);
  };

  const handlePickerReset = () => {
    setPickerName('');
    setPickerType('');
    setPickerQueryName('');
    setPickerQueryType('');
    setPickerPage(1);
  };

  const togglePickerRow = (id: number) => {
    if (lockedProductIds.includes(id)) return;
    setPickerSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const togglePickerAll = () => {
    const ids = pickerRows.filter(p => !lockedProductIds.includes(p.id)).map(p => p.id);
    const allChecked = ids.length > 0 && ids.every(id => pickerSelected.includes(id));
    setPickerSelected(prev => allChecked
      ? prev.filter(id => !ids.includes(id))
      : Array.from(new Set([...prev, ...ids])));
  };

  const confirmProductPicker = () => {
    setApplyProducts(PRODUCT_PICKER_ALL.filter(p => pickerSelected.includes(p.id) && !lockedProductIds.includes(p.id)));
    setShowProductPicker(false);
    setApplyError('');
  };

  const removeProduct = (id: number) => {
    if (lockedProductIds.includes(id)) return;
    setApplyProducts(prev => prev.filter(p => p.id !== id));
  };

  const handleTabSwitch = (tab: TabKey) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setNotice('');
  };

  const handleQuery = () => setCurrentPage(1);

  const handleReset = () => {
    setSearchScene('');
    setSearchAppNo('');
    setSearchAudit('');
    setSearchAuth('');
    setCurrentPage(1);
  };

  const openAppView = (record: ApplicationRecord) => {
    setViewTab('apply');
    setAppViewTarget(record);
  };

  const openEvidence = (record: ApplicationRecord) => {
    setCertDownloaded(false);
    setEvidenceTarget(record);
  };

  const openApply = (record: SceneRecord) => {
    setApplyTarget(record);
    setApplyDevPlatform('');
    setPlatformOpen(false);
    setApplyProducts([]);
    setApplyLockedProducts([]);
    setAppendBase(null);
    setShowProductPicker(false);
    setPickerName('');
    setPickerType('');
    setPickerQueryName('');
    setPickerQueryType('');
    setPickerPage(1);
    setPickerSelected([]);
    setApplyFile('');
    setApplyHandler('');
    setApplyPhone('');
    setApplyRemark('');
    setApplyError('');
    setTemplateHint('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  /** 已申请场景点「申请」：审核不通过时以该场景重新发起申请；
   *  复审通过时在原申请单上继续添加——回显原已通过的数据产品（锁定不可删除），只允许追加新产品，
   *  提交后更新原申请单，不生成新记录 */
  const openReapply = (record: ApplicationRecord) => {
    openApply({
      id: 100000 + record.id,
      name: record.sceneName,
      operator: record.operator,
      createTime: record.createTime,
      region: '省本级',
      domain: '卫生健康',
      catalog: PRODUCT_CATALOG.name,
      description: record.sceneDesc ?? record.sceneName
    });
    if (record.auditStatus !== '复审通过') return;
    setApplyLockedProducts(getApprovedProducts(record));
    setAppendBase(record);
    setApplyDevPlatform(record.devPlatform ?? '数据开发中心');
    setApplyFile(record.applyFile || DEMO_APPLY_FILE);
    setApplyHandler(record.handler ?? DEMO_HANDLER);
    setApplyPhone(record.phone ?? DEMO_PHONE);
    setApplyRemark(record.applyRemark ?? '');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setApplyFile('');
      setApplyError('仅支持 .pdf 格式文件');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setApplyFile('');
      setApplyError('单个文件不能超过 15MB');
      return;
    }
    setApplyError('');
    setApplyFile(file.name);
  };

  const handleSubmitApply = () => {
    if (!applyTarget) return;
    let error = '';
    if (!applyDevPlatform) error = '请选择数据开发平台';
    else if (!applyLockedProducts.length && !applyProducts.length) error = '请选择数据产品目录';
    else if (appendBase && !applyProducts.length) error = '请在原有基础上新增数据产品';
    else if (!applyFile) error = '请上传再开发申请书';
    else if (!applyHandler.trim()) error = '请输入法人经办人姓名';
    else if (!applyPhone.trim()) error = '请输入联系电话';
    else if (!applyRemark.trim()) error = '请输入申请说明';
    if (error) {
      setApplyError(error);
      return;
    }
    const now = formatNow();
    /** 追加申请：数据产品目录 = 原已通过（锁定） + 本次新增 */
    const allProducts = [...applyLockedProducts, ...applyProducts];

    // 复审通过后再次申请：直接在原申请单上继续添加，不生成新记录
    if (appendBase) {
      const targetId = appendBase.id;
      setAppliedRecords(prev => prev.map(r => r.id === targetId ? {
        ...r,
        auditStatus: '待初审',
        authStatus: '',
        applyTime: now,
        applyFile,
        applyRemark: applyRemark.trim(),
        devPlatform: applyDevPlatform,
        productName: allProducts[0]?.name ?? '',
        products: allProducts,
        approvedProductIds: applyLockedProducts.map(p => p.id),
        handler: applyHandler.trim(),
        orgName: APPLY_ORG,
        phone: applyPhone.trim(),
        dept: APPLY_ORG
      } : r));
      setApplyTarget(null);
      setAppendBase(null);
      setApplyLockedProducts([]);
      setActiveTab('applied');
      setCurrentPage(1);
      return;
    }

    const newRecord: ApplicationRecord = {
      id: Date.now(),
      appNo: buildAppNo(),
      sceneName: applyTarget.name,
      authStart: '',
      authEnd: '',
      operator: applyTarget.operator,
      createTime: applyTarget.createTime,
      applyTime: now,
      auditStatus: '待初审',
      authStatus: '',
      applyFile,
      applyRemark: applyRemark.trim(),
      sceneDesc: applyTarget.description,
      devPlatform: applyDevPlatform,
      productName: allProducts[0]?.name ?? '',
      products: allProducts,
      handler: applyHandler.trim(),
      orgName: APPLY_ORG,
      phone: applyPhone.trim(),
      dept: APPLY_ORG
    };
    setUnappliedRecords(prev => prev.filter(r => r.id !== applyTarget.id));
    setAppliedRecords(prev => [newRecord, ...prev]);
    setApplyTarget(null);
    setActiveTab('applied');
    setCurrentPage(1);
  };

  const stopPropagation = (e: ReactMouseEvent<HTMLDivElement>) => e.stopPropagation();

  const renderTabs = () => (
    <div className="tabs-section sa-tabs-section">
      <div className="tabs-header sa-tabs-header">
        <div className="tabs-nav sa-tabs-nav">
          <div
            className={'tab-item sa-tab-item' + (activeTab === 'unapplied' ? ' is-active' : '')}
            onClick={() => handleTabSwitch('unapplied')}
            role="tab"
            aria-selected={activeTab === 'unapplied'}
          >未申请场景</div>
          <div
            className={'tab-item sa-tab-item' + (activeTab === 'applied' ? ' is-active' : '')}
            onClick={() => handleTabSwitch('applied')}
            role="tab"
            aria-selected={activeTab === 'applied'}
          >已申请场景</div>
        </div>
      </div>
    </div>
  );

  const renderFilter = () => (
    <div className="filter-section sa-filter-section">
      <div className="filter-row">
        {activeTab === 'unapplied' ? (
          <div className="filter-item">
            <label>场景名称</label>
            <input type="text" placeholder="请输入" value={searchScene} onChange={(e) => setSearchScene(e.target.value)} />
          </div>
        ) : (
          <>
            <div className="filter-item">
              <label>申请单号</label>
              <input type="text" placeholder="请输入" value={searchAppNo} onChange={(e) => setSearchAppNo(e.target.value)} />
            </div>
            <div className="filter-item">
              <label>场景名称</label>
              <input type="text" placeholder="请输入" value={searchScene} onChange={(e) => setSearchScene(e.target.value)} />
            </div>
            <div className="filter-item filter-item-select">
              <label>审核状态</label>
              <select value={searchAudit} onChange={(e) => setSearchAudit(e.target.value)}>
                <option value="">请选择</option>
                {AUDIT_STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>
            <div className="filter-item filter-item-select">
              <label>授权状态</label>
              <select value={searchAuth} onChange={(e) => setSearchAuth(e.target.value)}>
                <option value="">请选择</option>
                {AUTH_STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>
          </>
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

  const renderPagination = () => (
    <div className="pagination sa-pagination">
      <div className="pagination-info">共 {filteredList.length} 条记录</div>
      <div className="pagination-controls sa-pagination-controls">
        <button className="sa-page-arrow" disabled={safePage <= 1} aria-label="上一页" onClick={() => setCurrentPage(Math.max(1, safePage - 1))}>
          <ChevronLeft size={14} />
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
          <button key={page} className={'page-number sa-page-number' + (page === safePage ? ' active' : '')} onClick={() => setCurrentPage(page)}>{page}</button>
        ))}
        <button className="sa-page-arrow" disabled={safePage >= totalPages} aria-label="下一页" onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}>
          <ChevronRight size={14} />
        </button>
        <select className="page-size-select sa-page-size-select" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}>
          <option value={10}>10条/页</option>
          <option value={20}>20条/页</option>
          <option value={50}>50条/页</option>
        </select>
        <span className="sa-jump-text">跳至</span>
        <input className="page-input sa-page-input" type="number" min={1} max={totalPages} value={safePage} onChange={(e) => { const v = Number(e.target.value); if (v >= 1 && v <= totalPages) setCurrentPage(v); }} />
        <span className="sa-jump-text">页</span>
      </div>
    </div>
  );

  const renderUnappliedTable = () => (
    <div className="table-section sa-table-section">
      <div className="table-wrapper">
        <table className="data-table sa-table-unapplied">
          <thead>
            <tr>
              <th className="sa-col-index">序号</th>
              <th className="sa-col-scene">场景名称</th>
              <th className="sa-col-operator">运营机构</th>
              <th className="sa-col-time">创建时间</th>
              <th className="sa-col-action">操作</th>
            </tr>
          </thead>
          <tbody>
            {paginatedUnapplied.length === 0 ? (
              <tr><td colSpan={5} className="empty-state sa-empty-state">暂无数据</td></tr>
            ) : paginatedUnapplied.map((record, index) => (
              <tr key={record.id}>
                <td className="sa-col-index">{(safePage - 1) * pageSize + index + 1}</td>
                <td className="sa-col-scene" title={record.name}>{record.name}</td>
                <td className="sa-col-operator" title={record.operator}>{record.operator}</td>
                <td className="sa-col-time">{record.createTime}</td>
                <td className="sa-col-action action-cell">
                  <div className="action-buttons">
                    <button className="action-btn" onClick={() => setSceneViewTarget(record)}>查看</button>
                    <button className="action-btn" onClick={() => openApply(record)}>申请</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {renderPagination()}
    </div>
  );

  const renderAuditTag = (status: string) => {
    if (status === '复审通过') return <span className="sa-tag sa-tag-green">{status}</span>;
    if (status === '初审不通过' || status === '复审不通过') return <span className="sa-tag sa-tag-red">{status}</span>;
    return <span className="sa-tag sa-tag-blue">{status}</span>;
  };

  const renderAppliedTable = () => (
    <div className="table-section sa-table-section">
      <div className="table-wrapper">
        <table className="data-table sa-table-applied">
          <thead>
            <tr>
              <th className="sa-a-index">序号</th>
              <th className="sa-a-appno">申请单号</th>
              <th className="sa-a-scene">场景名称</th>
              <th className="sa-a-date">授权开始时间</th>
              <th className="sa-a-date">授权结束时间</th>
              <th className="sa-a-operator">运营机构</th>
              <th className="sa-a-time">创建时间</th>
              <th className="sa-a-time">申请时间</th>
              <th className="sa-a-status">审核状态</th>
              <th className="sa-a-status">授权状态</th>
              <th className="sa-a-action">操作</th>
            </tr>
          </thead>
          <tbody>
            {paginatedApplied.length === 0 ? (
              <tr><td colSpan={11} className="empty-state sa-empty-state">暂无数据</td></tr>
            ) : paginatedApplied.map((record, index) => (
              <tr key={record.id}>
                <td className="sa-a-index">{(safePage - 1) * pageSize + index + 1}</td>
                <td className="sa-a-appno" title={record.appNo}>{record.appNo}</td>
                <td className="sa-a-scene" title={record.sceneName}>{record.sceneName}</td>
                <td className="sa-a-date">{record.authStart || ''}</td>
                <td className="sa-a-date">{record.authEnd || ''}</td>
                <td className="sa-a-operator" title={record.operator}>{record.operator}</td>
                <td className="sa-a-time" title={record.createTime}>{record.createTime}</td>
                <td className="sa-a-time" title={record.applyTime}>{record.applyTime}</td>
                <td className="sa-a-status">{renderAuditTag(record.auditStatus)}</td>
                <td className="sa-a-status">{record.authStatus === '已授权' ? <span className="sa-tag sa-tag-outline-green">{record.authStatus}</span> : (record.authStatus ? <span className="sa-tag sa-tag-gray">{record.authStatus}</span> : '')}</td>
                <td className="sa-a-action action-cell">
                  <div className="action-buttons">
                    <button className="action-btn" onClick={() => openAppView(record)}>查看</button>
                    {record.auditStatus === '复审通过' && (
                      <button className="action-btn" onClick={() => openEvidence(record)}>查看存证</button>
                    )}
                    {(record.auditStatus === '初审不通过' || record.auditStatus === '复审不通过' || record.auditStatus === '复审通过') && (
                      <button className="action-btn" onClick={() => openReapply(record)}>申请</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {renderPagination()}
    </div>
  );

  /* ==================== 弹窗 ==================== */

  const renderModal = (title: string, onClose: () => void, body: ReactNode, footer?: ReactNode, bodyClass = '') => (
    <div className="sa-overlay" onClick={onClose}>
      <div className="sa-modal sa-modal-wide" onClick={stopPropagation}>
        <div className="sa-modal-header">
          <h3>{title}</h3>
          <button className="sa-modal-close" onClick={onClose} aria-label="关闭"><X size={18} /></button>
        </div>
        <div className={'sa-modal-body' + (bodyClass ? ' ' + bodyClass : '')}>{body}</div>
        {footer && <div className="sa-modal-footer">{footer}</div>}
      </div>
    </div>
  );

  const renderSectionTitle = (text: string) => <div className="sa-section-title">{text}</div>;

  const renderFilePill = (name: string) => (
    <span className="sa-file-pill" title={name}>
      <Paperclip size={12} />
      <span className="sa-file-pill-name">{name}</span>
      <ShieldCheck size={14} className="sa-shield" />
    </span>
  );

  /** 未申请场景 - 查看：基本信息（四列网格） */
  const renderSceneViewModal = () => {
    const r = sceneViewTarget;
    if (!r) return null;
    return renderModal('查看', () => setSceneViewTarget(null), (
      <>
        {renderSectionTitle('基本信息')}
        <div className="sa-detail-grid">
          <div className="sa-d-label">场景名称</div><div className="sa-d-value">{r.name}</div>
          <div className="sa-d-label">所属地域</div><div className="sa-d-value">{r.region}</div>
          <div className="sa-d-label">领域名称</div><div className="sa-d-value">{r.domain}</div>
          <div className="sa-d-label">运营机构</div><div className="sa-d-value">{r.operator}</div>
          <div className="sa-d-label">创建时间</div><div className="sa-d-value sa-d-span3">{r.createTime}</div>
          <div className="sa-d-label">场景描述</div><div className="sa-d-value sa-d-span3">{r.description}</div>
        </div>
      </>
    ));
  };

  /** 已申请场景 - 查看：申请信息 / 审核信息 双页签 + 查看存证按钮 */
  /** 数据产品目录表格（4 列，不带审核状态列） */
  const renderProductTable = (products: ProductItem[]) => (
    <table className="sa-inner-table">
      <thead>
        <tr><th>产品名称</th><th>数据产品标识编码</th><th>产品提供方</th><th>产品类型</th></tr>
      </thead>
      <tbody>
        {products.map(p => (
          <tr key={p.id}>
            <td>{p.name}</td>
            <td>{p.code}</td>
            <td>{p.provider}</td>
            <td>{p.type}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderAppViewModal = () => {
    const r = appViewTarget;
    if (!r) return null;
    const d = getAppDetail(r);
    /** 再次申请追加过产品的申请单：产品目录中既有原已审核通过的产品，也有本次待审核的产品 */
    const hasPendingProducts = d.approvedProductIds.length > 0 && d.products.some(p => !d.approvedProductIds.includes(p.id));
    const toolbar = (
      <div className="sa-view-toolbar">
        <div className="sa-view-tabs">
          <button className={'sa-view-tab' + (viewTab === 'apply' ? ' is-active' : '')} onClick={() => setViewTab('apply')}>申请信息</button>
          <button className={'sa-view-tab' + (viewTab === 'audit' ? ' is-active' : '')} onClick={() => setViewTab('audit')}>审核信息</button>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => { setAppViewTarget(null); openEvidence(r); }}>查看存证</button>
      </div>
    );
    const applyBody = (
      <>
        <div className="sa-detail-grid sa-detail-head">
          <div className="sa-d-label">申请单号</div><div className="sa-d-value">{d.appNo}</div>
          <div className="sa-d-label">审核状态</div><div className="sa-d-value">{renderAuditTag(d.auditStatus)}</div>
        </div>

        {renderSectionTitle('基本信息')}
        <div className="sa-detail-grid">
          <div className="sa-d-label">场景名称</div><div className="sa-d-value">{d.sceneName}</div>
          <div className="sa-d-label">所属地域</div><div className="sa-d-value">{d.region}</div>
          <div className="sa-d-label">领域名称</div><div className="sa-d-value">{d.domain}</div>
          <div className="sa-d-label">授权开始时间</div><div className="sa-d-value">{d.authStart}</div>
          <div className="sa-d-label">授权结束时间</div><div className="sa-d-value">{d.authEnd}</div>
          <div className="sa-d-label">运营机构</div><div className="sa-d-value">{d.operator}</div>
          <div className="sa-d-label">创建时间</div><div className="sa-d-value sa-d-span3">{d.createTime}</div>
          <div className="sa-d-label">场景描述</div><div className="sa-d-value sa-d-span3">{d.sceneDesc}</div>
        </div>

        {renderSectionTitle('产品信息')}
        <div className="sa-detail-grid">
          <div className="sa-d-label">数据开发平台</div><div className="sa-d-value sa-d-span3">{d.devPlatform}</div>
          {hasPendingProducts ? (
            <>
              <div className="sa-d-label sa-d-label-top">复审通过的数据产品目录</div>
              <div className="sa-d-value sa-d-span3 sa-d-nested">
                {renderProductTable(d.products.filter(p => d.approvedProductIds.includes(p.id)))}
              </div>
              <div className="sa-d-label sa-d-label-top">待初审/待复审的数据产品目录</div>
              <div className="sa-d-value sa-d-span3 sa-d-nested">
                {renderProductTable(d.products.filter(p => !d.approvedProductIds.includes(p.id)))}
              </div>
            </>
          ) : (
            <>
              <div className="sa-d-label">数据产品目录</div>
              <div className="sa-d-value sa-d-span3 sa-d-nested">
                {renderProductTable(d.products)}
              </div>
            </>
          )}
        </div>

        {renderSectionTitle('再开发申请信息')}
        <div className="sa-detail-grid">
          <div className="sa-d-label">再开发申请书</div><div className="sa-d-value">{renderFilePill(d.applyFile)}</div>
          <div className="sa-d-label">再开发协议</div><div className="sa-d-value">{renderFilePill(d.agreementFile)}</div>
        </div>

        {renderSectionTitle('法人经办人信息')}
        <div className="sa-detail-grid">
          <div className="sa-d-label">法人经办人姓名</div><div className="sa-d-value">{d.handler}</div>
          <div className="sa-d-label">单位名称</div><div className="sa-d-value">{d.orgName}</div>
          <div className="sa-d-label">联系电话</div><div className="sa-d-value">{d.phone}</div>
          <div className="sa-d-label">归属部门</div><div className="sa-d-value">{d.dept}</div>
          <div className="sa-d-label">申请时间</div><div className="sa-d-value">{d.applyTime}</div>
          <div className="sa-d-label">申请说明</div><div className="sa-d-value">{d.applyRemark}</div>
        </div>
      </>
    );
    const auditBody = (
      <div className="sa-audit-wrap">
        <table className="sa-audit-table">
          <thead>
            <tr>
              <th>序号</th><th>流程节点</th><th>节点状态</th><th>单位名称</th>
              <th>法人经办人姓名</th><th>操作时间</th><th>审核结果</th><th>审核意见</th>
            </tr>
          </thead>
          <tbody>
            {getAuditFlow(r).map(row => (
              <tr key={row.no}>
                <td>{row.no}</td>
                <td>{row.node}</td>
                <td>{row.status === '待审核' ? <span className="sa-tag sa-tag-blue">{row.status}</span> : <span className="sa-detail-green">{row.status}</span>}</td>
                <td title={row.org}>{row.org}</td>
                <td title={row.handler}>{row.handler}</td>
                <td title={row.time}>{row.time}</td>
                <td>{row.result && <span className="sa-detail-green">{row.result}</span>}</td>
                <td />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    return renderModal('查看', () => setAppViewTarget(null), (
      <>
        {toolbar}
        {viewTab === 'apply' ? applyBody : auditBody}
      </>
    ), undefined, 'sa-modal-body-scroll');
  };

  /** 场景申请 - 申请表单 */
  const renderApplyModal = () => {
    const r = applyTarget;
    if (!r) return null;
    return renderModal('场景申请-申请', () => setApplyTarget(null), (
      <div className="sa-apply-body" onClick={() => setPlatformOpen(false)}>
        {renderSectionTitle('基本信息')}
        <div className="sa-apply-row">
          <div className="sa-apply-label"><span className="sa-required">*</span> 场景名称</div>
          <div className="sa-apply-control"><input className="sa-readonly-input" readOnly value={r.name} /></div>
        </div>
        <div className="sa-apply-row">
          <div className="sa-apply-label"><span className="sa-required">*</span> 领域名称</div>
          <div className="sa-apply-control"><input className="sa-readonly-input" readOnly value={r.domain} /></div>
        </div>
        <div className="sa-apply-row">
          <div className="sa-apply-label"><span className="sa-required">*</span> 场景描述</div>
          <div className="sa-apply-control"><span className="sa-apply-plain">{r.description}</span></div>
        </div>

        {renderSectionTitle('产品信息')}
        <div className="sa-apply-row">
          <div className="sa-apply-label"><span className="sa-required">*</span> 数据开发平台</div>
          <div className="sa-apply-control">
            {appendBase ? (
              /* 复审通过后再次申请：数据开发平台带出原值，不允许修改 */
              <input className="sa-readonly-input" readOnly value={applyDevPlatform} />
            ) : (
              <div className="sa-dropdown">
                <button
                  type="button"
                  className={'sa-dropdown-trigger' + (platformOpen ? ' is-focus' : '')}
                  onClick={(e) => { e.stopPropagation(); setPlatformOpen(!platformOpen); }}
                >
                  <span className={applyDevPlatform ? '' : 'sa-dropdown-placeholder'}>{applyDevPlatform || '请选择'}</span>
                  <ChevronDown size={14} />
                </button>
                {platformOpen && (
                  <div className="sa-dropdown-menu">
                    {DEV_PLATFORM_OPTIONS.map(opt => (
                      <div
                        key={opt}
                        className={'sa-dropdown-option' + (applyDevPlatform === opt ? ' is-active' : '')}
                        onClick={(e) => { e.stopPropagation(); setApplyDevPlatform(opt); setPlatformOpen(false); setApplyError(''); }}
                      >{opt}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="sa-apply-row">
          <div className="sa-apply-label"><span className="sa-required">*</span> 数据产品目录</div>
          <div className="sa-apply-control">
            <button className="sa-add-product" onClick={(e) => { e.stopPropagation(); openProductPicker(); }}>
              <Plus size={14} />选择产品
            </button>
            {(applyLockedProducts.length > 0 || applyProducts.length > 0) && (
              <div className="sa-catalog-tags">
                {applyLockedProducts.map(p => (
                  <span className="sa-catalog-tag is-locked" key={`locked-${p.id}`} title={`${p.name}（原申请单已通过，不可删除）`}>
                    <span className="sa-catalog-tag-name">{p.name}</span>
                  </span>
                ))}
                {applyProducts.map(p => (
                  <span className="sa-catalog-tag" key={p.id} title={p.name}>
                    <span className="sa-catalog-tag-name">{p.name}</span>
                    <button className="sa-catalog-tag-remove" aria-label="移除产品" onClick={(e) => { e.stopPropagation(); removeProduct(p.id); }}>
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {renderSectionTitle('再开发申请信息')}
        <div className="sa-apply-row">
          <div className="sa-apply-label"><span className="sa-required">*</span> 再开发申请书</div>
          <div className="sa-apply-control">
            {appendBase ? (
              /* 复审通过后再次申请：再开发申请书带出原文件名，不允许变更 */
              <input className="sa-readonly-input" readOnly value={applyFile || '-'} />
            ) : (
              <>
                <input ref={fileInputRef} className="sa-file-input" type="file" accept=".pdf" onChange={handleFileChange} />
                <div className="sa-upload-actions">
                  <button className="btn btn-primary btn-sm" onClick={() => fileInputRef.current?.click()}><Upload size={14} />文件上传</button>
                  <button className="btn btn-sm sa-btn-template" onClick={() => setTemplateHint('模板已开始下载')}><Download size={14} />下载模板</button>
                  {applyFile && <span className="sa-file-name" title={applyFile}>{applyFile}</span>}
                </div>
                <div className="sa-apply-hint">支持格式: .pdf 单个文件不能超过15MB</div>
                {templateHint && <div className="sa-template-hint">{templateHint}</div>}
              </>
            )}
          </div>
        </div>

        {renderSectionTitle('法人经办人信息')}
        <div className="sa-apply-two">
          <div className="sa-apply-row">
            <div className="sa-apply-label"><span className="sa-required">*</span> 法人经办人姓名</div>
            <div className="sa-apply-control"><input className="sa-input" placeholder="请输入" value={applyHandler} onChange={(e) => { setApplyHandler(e.target.value); setApplyError(''); }} /></div>
          </div>
          <div className="sa-apply-row">
            <div className="sa-apply-label"><span className="sa-required">*</span> 单位名称</div>
            <div className="sa-apply-control"><input className="sa-readonly-input" readOnly value={APPLY_ORG} /></div>
          </div>
          <div className="sa-apply-row">
            <div className="sa-apply-label"><span className="sa-required">*</span> 联系电话</div>
            <div className="sa-apply-control"><input className="sa-input" placeholder="请输入" value={applyPhone} onChange={(e) => { setApplyPhone(e.target.value); setApplyError(''); }} /></div>
          </div>
          <div className="sa-apply-row">
            <div className="sa-apply-label"><span className="sa-required">*</span> 归属部门</div>
            <div className="sa-apply-control"><input className="sa-readonly-input" readOnly value={APPLY_ORG} /></div>
          </div>
        </div>
        <div className="sa-apply-row sa-apply-row-full">
          <div className="sa-apply-label"><span className="sa-required">*</span> 申请说明</div>
          <div className="sa-apply-control">
            <textarea className="sa-textarea" rows={3} placeholder="请输入" value={applyRemark} onChange={(e) => { setApplyRemark(e.target.value); setApplyError(''); }} />
          </div>
        </div>
        {applyError && <div className="sa-apply-error">{applyError}</div>}
      </div>
    ), (
      <>
        <button className="btn btn-default" onClick={() => setApplyTarget(null)}>取消</button>
        <button className="btn btn-primary" onClick={handleSubmitApply}>确定</button>
      </>
    ), 'sa-modal-body-apply');
  };

  /** 选择产品：叠在申请弹窗之上的独立弹窗（筛选 + 表格 + 分页 + 底部确定） */
  const renderProductPickerModal = () => {
    if (!showProductPicker) return null;
    const selectableIds = pickerRows.filter(p => !lockedProductIds.includes(p.id)).map(p => p.id);
    const allChecked = selectableIds.length > 0 && selectableIds.every(id => pickerSelected.includes(id));
    return (
      <div className="sa-overlay sa-overlay-picker" onClick={closeProductPicker}>
        <div className="sa-modal sa-modal-picker" onClick={stopPropagation}>
          <div className="sa-modal-header">
            <h3>选择产品</h3>
            <button className="sa-modal-close" onClick={closeProductPicker} aria-label="关闭"><X size={18} /></button>
          </div>
          <div className="sa-modal-body sa-modal-body-picker">
            <div className="sa-picker-filter">
              <div className="sa-picker-filter-item">
                <label>产品名称：</label>
                <input className="sa-picker-input" placeholder="请输入" value={pickerName} onChange={(e) => setPickerName(e.target.value)} />
              </div>
              <div className="sa-picker-filter-item">
                <label>产品类型：</label>
                <select className={'sa-picker-select' + (pickerType ? ' has-value' : '')} value={pickerType} onChange={(e) => setPickerType(e.target.value)}>
                  <option value="">请选择</option>
                  {PRODUCT_TYPE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
            </div>
            <div className="sa-picker-actions">
              <button className="btn btn-primary btn-sm" onClick={handlePickerQuery}>查询</button>
              <button className="btn btn-default btn-sm" onClick={handlePickerReset}>重置</button>
            </div>
            <div className="sa-picker-table-wrap">
              <table className="sa-picker-table">
                <thead>
                  <tr>
                    <th className="sa-pk-check"><input type="checkbox" checked={allChecked} disabled={selectableIds.length === 0} onChange={togglePickerAll} aria-label="全选" /></th>
                    <th className="sa-pk-index">序号</th>
                    <th className="sa-pk-name">产品名称</th>
                    <th className="sa-pk-type">产品类型</th>
                  </tr>
                </thead>
                <tbody>
                  {pickerRows.length === 0 ? (
                    <tr><td colSpan={4} className="empty-state sa-empty-state">暂无数据</td></tr>
                  ) : pickerRows.map((p, index) => (
                    <tr key={p.id} className={lockedProductIds.includes(p.id) ? 'is-locked' : ''}>
                      <td className="sa-pk-check">
                        <input
                          type="checkbox"
                          checked={lockedProductIds.includes(p.id) || pickerSelected.includes(p.id)}
                          disabled={lockedProductIds.includes(p.id)}
                          onChange={() => togglePickerRow(p.id)}
                          aria-label={`选择 ${p.name}`}
                        />
                      </td>
                      <td className="sa-pk-index">{(pickerSafePage - 1) * pickerPageSize + index + 1}</td>
                      <td className="sa-pk-name" title={p.name}>
                        {p.name}
                      </td>
                      <td className="sa-pk-type">{p.type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination sa-pagination sa-picker-pagination">
              <div className="pagination-info">共 {pickerFiltered.length} 条记录</div>
              <div className="pagination-controls sa-pagination-controls">
                <button className="sa-page-arrow" disabled={pickerSafePage <= 1} aria-label="上一页" onClick={() => setPickerPage(Math.max(1, pickerSafePage - 1))}>
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: pickerTotalPages }, (_, i) => i + 1).map(page => (
                  <button key={page} className={'page-number sa-page-number' + (page === pickerSafePage ? ' active' : '')} onClick={() => setPickerPage(page)}>{page}</button>
                ))}
                <button className="sa-page-arrow" disabled={pickerSafePage >= pickerTotalPages} aria-label="下一页" onClick={() => setPickerPage(Math.min(pickerTotalPages, pickerSafePage + 1))}>
                  <ChevronRight size={14} />
                </button>
                <select className="page-size-select sa-page-size-select" value={pickerPageSize} onChange={(e) => { setPickerPageSize(Number(e.target.value)); setPickerPage(1); }}>
                  <option value={10}>10条/页</option>
                  <option value={20}>20条/页</option>
                  <option value={50}>50条/页</option>
                </select>
                <span className="sa-jump-text">跳至</span>
                <input className="page-input sa-page-input" type="number" min={1} max={pickerTotalPages} value={pickerSafePage} onChange={(e) => { const v = Number(e.target.value); if (v >= 1 && v <= pickerTotalPages) setPickerPage(v); }} />
                <span className="sa-jump-text">页</span>
              </div>
            </div>
          </div>
          <div className="sa-modal-footer sa-picker-footer">
            <button className="btn btn-default" onClick={closeProductPicker}>取消</button>
            <button className="btn btn-primary" onClick={confirmProductPicker}>确定</button>
          </div>
        </div>
      </div>
    );
  };

  /** 查看存证 - 区块链存证证书（波浪防伪花纹边框） */
  const renderEvidenceModal = () => {
    const r = evidenceTarget;
    if (!r) return null;
    return (
      <div className="sa-overlay sa-overlay-cert" onClick={() => setEvidenceTarget(null)}>
        <div className="sa-cert-wrap" onClick={stopPropagation}>
          <button className="sa-cert-close" onClick={() => setEvidenceTarget(null)} aria-label="关闭"><X size={20} /></button>
          <div className="sa-cert-card">
            <svg className="sa-cert-frame" viewBox="0 0 640 620" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <pattern id="saWaveH" width="24" height="22" patternUnits="userSpaceOnUse">
                  <path d="M0 11 Q6 2 12 11 T24 11" fill="none" stroke="#8fb4f0" strokeWidth="1.2" />
                  <path d="M0 17 Q6 8 12 17 T24 17" fill="none" stroke="#c3d9fa" strokeWidth="1" />
                </pattern>
                <pattern id="saWaveV" width="24" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(90)">
                  <path d="M0 11 Q6 2 12 11 T24 11" fill="none" stroke="#8fb4f0" strokeWidth="1.2" />
                  <path d="M0 17 Q6 8 12 17 T24 17" fill="none" stroke="#c3d9fa" strokeWidth="1" />
                </pattern>
              </defs>
              <rect x="0" y="0" width="640" height="22" fill="url(#saWaveH)" />
              <rect x="0" y="598" width="640" height="22" fill="url(#saWaveH)" />
              <rect x="0" y="0" width="22" height="620" fill="url(#saWaveV)" />
              <rect x="618" y="0" width="22" height="620" fill="url(#saWaveV)" />
              <rect x="26" y="26" width="588" height="568" fill="none" stroke="#7fa8ea" strokeWidth="1.5" />
              <rect x="31" y="31" width="578" height="558" fill="none" stroke="#c9dcf8" strokeWidth="1" />
            </svg>
            <div className="sa-cert-inner">
              <div className="sa-cert-title-row">
                <h2>区块链存证证书</h2>
                <button className="sa-cert-download" onClick={() => setCertDownloaded(true)} aria-label="下载证书"><Download size={18} /></button>
              </div>
              {certDownloaded && <div className="sa-cert-toast">证书已开始下载</div>}
              <div className="sa-cert-rows">
                {getEvidenceRows(r).map(([label, value]) => (
                  <div className="sa-cert-row" key={label}>
                    <div className="sa-cert-label">{label}：</div>
                    <div className="sa-cert-value">{value}</div>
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
      activeMenu="scene-application"
      breadcrumb="场景申请"
      role={role}
      onRoleChange={setRole}
      roleOptions={['其他经营主体']}
      title="场景申请"
      specContent={specContent}
      changeLogContent={changeLogContent}
    >
      <div className="sa-page">
        {notice && <div className="sa-notice">{notice}</div>}
        {renderTabs()}
        {renderFilter()}
        {activeTab === 'unapplied' ? renderUnappliedTable() : renderAppliedTable()}

        {sceneViewTarget && renderSceneViewModal()}
        {applyTarget && renderApplyModal()}
        {showProductPicker && renderProductPickerModal()}
        {appViewTarget && renderAppViewModal()}
        {evidenceTarget && renderEvidenceModal()}
      </div>
    </Layout>
  );
};

const Component = () => (
  <PasswordGuard>
    <OriginalComponent />
  </PasswordGuard>
);

export default Component;
