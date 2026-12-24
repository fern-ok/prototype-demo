/**
 * @name 流程设计器
 * @mode axure
 *
 * 「未确定需求」分组下，一级菜单「流程管理」的子页面。
 * 由流程设计列表的「设计」按钮进入，用于对单个流程模型进行流程编排与模拟运行。
 * 页面分为两步：① 流程设计（节点拖拽画布 + 节点/流程属性配置）；② 流程模拟（画布高亮运行路径、逐步/自动模拟执行）。
 * 顶部为三步步骤条：设计表单 → 设计流程 → 完成；底部提供上一步 / 下一步 / 保存操作。
 */

import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical,
  AlignLeft, AlignStartHorizontal, AlignStartVertical, AlertTriangle, ArrowLeft,
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Cloud, Crosshair, Dices, FolderOpen, Gauge, Hand, Info,
  Lasso, Maximize, MinusCircle,
  MoveUpRight, Pause, Pin, Play, Plus, Redo2, RotateCcw, Save, ScrollText, SkipForward, SquareStop, Trash2, Undo2, User, X,
  ZoomIn, ZoomOut
} from 'lucide-react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import specContent from './spec.md?raw';
import changeLogContent from './change.md?raw';
import './style.css';

type Step = 'design' | 'simulate';

type NodeItem = {
  id: string;
  type: 'start' | 'task' | 'gateway' | 'end';
  name: string;
  x: number;
  y: number;
  desc?: string;
  priority?: string;
  timeout?: string;
  /** 节点左上角的黄色警示角标 */
  warn?: boolean;
  /** 是否为从左侧工具栏拖入画布的自定义节点（支持删除与新增连接线） */
  custom?: boolean;
};

type PersonnelType = '部门' | '地域' | '角色' | '领域';
type PersonnelRow = { type: PersonnelType; value: string };

/* 顶部步骤条：仅「设计流程 → 完成」两步（参考样式：实心云朵图标 + 灰色圆圈勾 + 连线中央箭头） */
const STEPS: { key: Step; label: string }[] = [
  { key: 'design', label: '设计流程' },
  { key: 'simulate', label: '完成' },
];

/** 保存时间戳：yyyy-MM-dd HH:mm:ss */
const formatSaveTime = () => {
  const now = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
};

/** 流转圆点经过节点时是否高亮该节点：按需求关闭，经过节点保持原样（改为 true 可恢复 sim-done 高亮） */
const HIGHLIGHT_PASSED_NODE = false;

/* 画布左侧工具栏：抓手 / 套索 / 开始 / 结束 / 互斥网关 / 用户任务（悬浮展示名称） */
type PaletteIcon = 'hand' | 'lasso' | 'start' | 'end' | 'gateway' | 'usertask';

/** 可拖入画布的节点图标与画布节点类型的映射 */
const PALETTE_NODE_TYPES: Record<string, { type: NodeItem['type']; name: string }> = {
  start: { type: 'start', name: '开始节点' },
  end: { type: 'end', name: '结束节点' },
  gateway: { type: 'gateway', name: '互斥网关' },
  usertask: { type: 'task', name: '用户任务节点' },
};

const PALETTE_ITEMS: { key: PaletteIcon; title: string }[] = [
  { key: 'hand', title: '抓手工具' },
  { key: 'lasso', title: '套索工具' },
  { key: 'start', title: '开始节点' },
  { key: 'end', title: '结束节点' },
  { key: 'gateway', title: '互斥网关' },
  { key: 'usertask', title: '用户任务节点' },
];

function renderPaletteIcon(icon: PaletteIcon) {
  switch (icon) {
    case 'hand':
      return <Hand size={19} />;
    case 'lasso':
      return <Lasso size={19} />;
    case 'start':
      return <span className="pd-circle pd-pal-circle" />;
    case 'end':
      return <span className="pd-circle pd-circle-end pd-pal-circle" />;
    case 'gateway':
      return (
        <svg width="24" height="24" viewBox="0 0 22 22" aria-hidden="true">
          <path d="M11 2 L20 11 L11 20 L2 11 Z" fill="#fff" stroke="#1a2943" strokeWidth="1.5" />
          <path d="M8 8 L14 14 M14 8 L8 14" stroke="#1a2943" strokeWidth="1.5" />
        </svg>
      );
    default:
      return <span className="pd-pal-task"><User size={13} /></span>;
  }
}

// 人员配置：类型与候选值（各项条件需同时满足，最终生效人员为各项值的交集）
const PERSONNEL_TYPE_OPTIONS: PersonnelType[] = ['部门', '地域', '角色', '领域'];
const PERSONNEL_VALUE_OPTIONS: Record<PersonnelType, string[]> = {
  部门: ['湖南省数据产业集团有限公司', '长沙市数字城市科技有限公司', '湖南湘江智联数据有限公司', '株洲市大数据运营有限公司', '湘潭数字城市运营有限公司'],
  地域: ['省本级', '地市', '区县'],
  角色: ['数据管理部门', '行业主管部门', '数据基础设施运营方', '实施机构', '运营机构', '其他经营主体', '数源机构', '数据需求方'],
  领域: ['整体', '分领域'],
};

function getQueryParam(key: string): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get(key) || '';
}

/** 开始节点「表单配置」的字段权限列表（可读/可写/必值） */
const START_FORM_FIELDS = ['运营机构名称', '统一社会信用代码', '申请描述', '审核结果', '审核描述'];

/** 开始节点「表单key」候选表单 */
const START_FORM_KEY_OPTIONS = ['运营机构备案-审核', '实施机构备案-审核', '实施方案备案-审核', '运营协议备案-审核'];

/** 点击连接线后，右侧「节点配置」页签展示的配置内容 */
type EdgeConfig = { id: string; name: string; condition: string };
const EDGE_CONFIGS: Record<string, EdgeConfig> = {
  de1: { id: 'Flow_start', name: '发起', condition: '${start}' },
  de2: { id: 'Flow_submit', name: '提交', condition: '${submit}' },
  de3: { id: 'Flow_review', name: '审核', condition: '${review}' },
  de4: { id: 'Flow_pass', name: '通过', condition: '${pass}' },
  de_loop: { id: 'Flow_reject', name: '不通过', condition: '${!pass}' },
};
/** 用户新增连接线的默认配置（未命中预设时按线 id 生成） */
const edgeConfigOf = (edgeId: string): EdgeConfig => EDGE_CONFIGS[edgeId] ?? {
  id: `Flow_${edgeId}`, name: '', condition: '${pass}',
};

/** 「查看xml」抽屉的示例 BPMN 内容（与画布流程对应） */
const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" xmlns:exflow="http://flowable.org/exflow" xmlns:omgdc="http://flowable.org/bpmn" xmlns:omgdi="http://flowable.org/bpmn" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" exporter="Flowable Open Source Modeler" exporterVersion="6.8.0">
  <process id="Process_fihW4Af2Q5U25dBH3C3WARHETDckDj" name="name_fsmDh1sTSf9rx2QjYfNFeFQesltjPIQ" isExecutable="true">
    <extensionElements>
      <exflow:exeRouteKey value="main" />
    </extensionElements>
    <startEvent id="startEvent_1">
      <extensionElements />
    </startEvent>
    <userTask id="Activity_00tse98" name="发起人" exflow:exfKey="111111">
      <extensionElements>
        <flowable:assignee type="userID" filterKey="" applyUser="text">流程发起人</flowable:assignee>
        <flowable:button label="通过" prop="wf_pass" display="true" />
        <flowable:button label="驳回" prop="wf_reject" display="true" />
        <flowable:button label="打印" prop="wf_print" display="true" />
        <flowable:button label="转发" prop="wf_transfor" display="true" />
        <flowable:button label="退回" prop="wf_return" display="true" />
        <flowable:button label="终止" prop="wf_terminate" display="true" />
        <flowable:button label="加签" prop="wf_add_instance" display="true" />
        <flowable:button label="减签" prop="wf_del_instance" display="true" />
        <flowable:button label="流程图" prop="wf_image" display="true" />
        <exflow:outText>提交审批</exflow:outText>
      </extensionElements>
    </userTask>
    <sequenceFlow id="Flow_0hql9db" sourceRef="startEvent_1" targetRef="Activity_00tse98" />
    <endEvent id="Event_8niln7">
      <incoming>Flow_0hql9db</incoming>
      <extensionElements />
    </endEvent>
    <sequenceFlow id="Flow_0hql9db" sourceRef="Activity_00tse98" targetRef="Event_8niln7" />
  </process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_flow">
    <bpmndi:BPMNPlane id="BPMNPlane_flow" bpmnElement="Process_fihW4Af2Q5U25dBH3C3WARHETDckDj">
      <bpmndi:BPMNShape id="BPMNShape_startEvent_1" bpmnElement="startEvent_1">
        <dc:Bounds x="240" y="280" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNLabel id="BPMNLabel_2eabj">
        <dc:Bounds x="248" y="243" width="22" height="14" />
      </bpmndi:BPMNLabel>
      <bpmndi:BPMNShape id="Activity_00tse98_di" bpmnElement="Activity_00tse98">
        <dc:Bounds x="390" y="178" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Event_8niln7_di" bpmnElement="Event_8niln7">
        <dc:Bounds x="552" y="298" width="36" height="36" />
      </bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</definitions>`;

/** XML 行简单语法高亮（转义后按属性/字符串/标签名着色；先处理属性再处理标签，避免命中高亮 span 自身的属性） */
const escapeXmlLine = (line: string) => line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const highlightXmlLine = (line: string) => escapeXmlLine(line)
  .replace(/([\w:-]+)=("[^"]*")/g, '<span class="tok-attr">$1</span>=<span class="tok-str">$2</span>')
  .replace(/(&lt;\/?)([\w:-]+)/g, '$1<span class="tok-tag">$2</span>');

/** 日志的图标类型：与画布节点图形保持一致；flow 表示流程启动/结束 */
type FlowLogKind = 'flow' | 'start' | 'end' | 'task' | 'gateway';

/** 多轮模拟时，每轮日志时间随机取一个颜色，并避开上一轮已用的颜色 */
const FLOW_LOG_COLORS = ['#e5484d', '#f76808', '#d97706', '#12a594', '#3e63dd', '#8e4ec6', '#e93d82', '#0e9f6e'];

const OriginalComponent = () => {
  const [role, setRole] = useState('数据基础设施运营方');
  const [step, setStep] = useState<Step>('design');
  const [activeNodeId, setActiveNodeId] = useState('n2');
  /** 当前选中的连接线：非空时右侧「节点配置」页签显示连接线配置（基本配置 + 流转条件） */
  const [activeEdgeId, setActiveEdgeId] = useState<string | null>(null);
  const [hoverEdgeId, setHoverEdgeId] = useState<string | null>(null);
  const [propTab, setPropTab] = useState<'node' | 'flow'>('node');
  const [simulating, setSimulating] = useState(false);
  /** 流程模拟开关：关闭时画布无绿边、无模拟控制按钮 */
  const [simMode, setSimMode] = useState(false);
  /** 流转圆点位置（画布世界坐标）；null 表示不显示 */
  const [flowDot, setFlowDot] = useState<{ x: number; y: number } | null>(null);
  /** 流程是否已运行完毕：结束后在结束节点上显示「结束」标识 */
  const [flowEnded, setFlowEnded] = useState(false);
  /** 左下角日志：保留全部经过记录（含多轮模拟），时间颜色按轮次区分 */
  const [flowLog, setFlowLog] = useState<{ id: number; text: string; time: string; kind: FlowLogKind; color: string }[]>([]);
  /** 左下角日志显隐：开始模拟时自动展示，之后不自动隐藏，仅由用户或重置控制 */
  const [flowLogVisible, setFlowLogVisible] = useState(false);
  const [simIndex, setSimIndex] = useState(-1);
  /** 模拟速度档位：1 慢速 / 2 常速 / 3 快速 */
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 3>(2);
  const [toast, setToast] = useState<string>('');
  const [personnelRows, setPersonnelRows] = useState<PersonnelRow[]>([{ type: '部门', value: '湖南省数据产业集团有限公司' }]);
  const [personnelModal, setPersonnelModal] = useState(false);
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);
  const [draftRows, setDraftRows] = useState<PersonnelRow[]>([]);
  // XML 抽屉：导入（可编辑 + 确定/取消）/ 查看（只读高亮 + 缩略图）
  const [xmlDrawer, setXmlDrawer] = useState<'import' | 'view' | null>(null);
  const [importXmlText, setImportXmlText] = useState('');

  const modelId = getQueryParam('id') || 'demo-flow';
  const modelName = getQueryParam('name') || '示例审批流程';

  const [nodes, setNodes] = useState<NodeItem[]>([
    { id: 'n1', type: 'start', name: '发起备案', x: 40, y: 180, desc: '实施机构发起备案流程起点' },
    { id: 'n2', type: 'task', name: '实施机构提交备案', x: 130, y: 170, desc: '实施机构填写并提交备案材料', priority: '高', timeout: '24小时' },
    { id: 'n3', type: 'task', name: '数据管理部门审核', x: 320, y: 170, desc: '数据管理部门对备案材料进行审核', priority: '高', timeout: '48小时' },
    { id: 'n4', type: 'gateway', name: '审核结论', x: 520, y: 178 },
    { id: 'n5', type: 'end', name: '备案通过', x: 600, y: 180, desc: '备案审核通过，流程结束' },
  ]);

  const activeNode = nodes.find((n) => n.id === activeNodeId);

  /** 节点图形：开始/结束为圆，网关为带 X 的方框，任务为带图标的长条 */
  const renderNodeBody = (n: NodeItem) => {
    if (n.type === 'start') return <span className="pd-circle" />;
    if (n.type === 'end') return <span className="pd-circle pd-circle-end" />;
    if (n.type === 'gateway') return (
      <svg className="pd-gateway" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <path d="M13 1.5 L24.5 13 L13 24.5 L1.5 13 Z" fill="#fff" stroke="#1a2943" strokeWidth="1.5" />
        <path d="M9.2 9.2 L16.8 16.8 M16.8 9.2 L9.2 16.8" stroke="#1a2943" strokeWidth="1.5" />
      </svg>
    );
    return (
      <span className="pd-task" style={{ width: 140 }}>
        <User size={14} className="pd-task-ico" aria-hidden="true" />
        {n.name}
      </span>
    );
  };

  /* ------------------------- 节点拖动 / 套索框选 / 对齐 ------------------------- */
  const canvasRef = useRef<HTMLDivElement | null>(null);

  // 抓手工具：按住画布空白处，整体拖动所有节点（连线随节点实时重算）
  const [activeTool, setActiveTool] = useState<PaletteIcon>('hand');
  const [groupDragging, setGroupDragging] = useState(false);
  // 套索工具：框选结果与框选中的矩形（画布内容坐标）
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [lassoRect, setLassoRect] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  // 拖入节点的新增连接线（源节点 → 目标节点），随节点位置实时重算
  const [userEdges, setUserEdges] = useState<{ id: string; from: string; to: string }[]>([]);
  // 连线模式：正在从某个节点拉出连接线，等待点击目标节点
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const newIdCounter = useRef(1);
  const dragRef = useRef<{
    startMouseX: number;
    startMouseY: number;
    origins: { id: string; x: number; y: number }[];
  } | null>(null);

  /** 节点图形尺寸（不含下方文字标签），用于框选命中与对齐计算 */
  const nodeSize = (n: NodeItem) => {
    if (n.type === 'task') return { w: 140, h: 40 };
    if (n.type === 'gateway') return { w: 26, h: 26 };
    return { w: 22, h: 22 };
  };

  /* ------------------------- 画布视图：缩放 / 自适应屏幕 / 居中 ------------------------- */
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  /* 模拟画布：视口平移 + 鸟瞰图拖动 */
  const simCanvasRef = useRef<HTMLDivElement | null>(null);
  const [simPan, setSimPan] = useState({ x: 0, y: 0 });
  const [simSize, setSimSize] = useState({ w: 0, h: 0 });
  const simMiniDragRef = useRef<{ worldX: number; worldY: number; panX: number; panY: number } | null>(null);
  /** 模拟画布整体拖动：起点与起始平移量 */
  const simPanDragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  const [simPanning, setSimPanning] = useState(false);

  /** 视口坐标 → 画布世界坐标（考虑缩放与平移） */
  const toWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  /** 以视口中心为锚点缩放 */
  const zoomBy = (delta: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const newZoom = Math.min(3, Math.max(0.2, zoom + delta));
    if (newZoom === zoom) return;
    const wx = (rect.width / 2 - pan.x) / zoom;
    const wy = (rect.height / 2 - pan.y) / zoom;
    setZoom(newZoom);
    setPan({ x: rect.width / 2 - wx * newZoom, y: rect.height / 2 - wy * newZoom });
  };

  /** 全图包围盒（节点 + 下方标签预留） */
  const diagramBounds = () => {
    const boxes = nodes.map((n) => ({ n, ...nodeSize(n) }));
    const left = Math.min(...boxes.map((b) => b.n.x));
    const top = Math.min(...boxes.map((b) => b.n.y));
    const right = Math.max(...boxes.map((b) => b.n.x + b.w));
    const bottom = Math.max(...boxes.map((b) => b.n.y + b.h + 24));
    return { left, top, right, bottom };
  };

  /** 自适应屏幕：整图缩放至画布可视范围并居中 */
  const fitToScreen = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { left, top, right, bottom } = diagramBounds();
    const bw = Math.max(1, right - left);
    const bh = Math.max(1, bottom - top);
    const pad = 48;
    const newZoom = Math.max(0.2, Math.min((rect.width - pad * 2) / bw, (rect.height - pad * 2) / bh, 2));
    setZoom(newZoom);
    setPan({
      x: pad + (rect.width - pad * 2 - bw * newZoom) / 2 - left * newZoom,
      y: pad + (rect.height - pad * 2 - bh * newZoom) / 2 - top * newZoom,
    });
    setToast('已自适应屏幕');
  };

  /** 居中：保持缩放比例，将整图移到画布中央 */
  const centerDiagram = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { left, top, right, bottom } = diagramBounds();
    setPan({
      x: (rect.width - (right - left) * zoom) / 2 - left * zoom,
      y: (rect.height - (bottom - top) * zoom) / 2 - top * zoom,
    });
    setToast('已居中');
  };

  /* ------------------------- 模拟画布：平移与鸟瞰图 ------------------------- */
  /** 整图居中时的平移量 */
  const simCenterPan = (size = simSize) => {
    const b = diagramBounds();
    return {
      x: size.w / 2 - (b.left + b.right) / 2,
      y: size.h / 2 - (b.top + b.bottom) / 2,
    };
  };

  /** 限制平移范围：小图必须完整留在视口内，大图允许滑动查看但图中心不离开视口 */
  const clampSimPan = (x: number, y: number, size = simSize) => {
    const b = diagramBounds();
    const bw = b.right - b.left;
    const bh = b.bottom - b.top;
    const pad = 40;
    const fitsX = bw <= size.w - pad * 2;
    const fitsY = bh <= size.h - pad * 2;
    const minX = fitsX ? pad - b.left : size.w / 2 - b.right;
    const maxX = fitsX ? size.w - pad - b.right : size.w / 2 - b.left;
    const minY = fitsY ? pad - b.top : size.h / 2 - b.bottom;
    const maxY = fitsY ? size.h - pad - b.bottom : size.h / 2 - b.top;
    return {
      x: Math.min(maxX, Math.max(minX, x)),
      y: Math.min(maxY, Math.max(minY, y)),
    };
  };

  /** 进入模拟步骤时测量画布尺寸并居中；尺寸变化（如模拟面板显隐）时重新同步 */
  useEffect(() => {
    if (step !== 'simulate') return;
    const canvas = simCanvasRef.current;
    if (!canvas) return;
    let lastW = 0;
    let lastH = 0;
    const measure = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      setSimSize({ w, h });
      const b = diagramBounds();
      setSimPan({
        x: w / 2 - (b.left + b.right) / 2,
        y: h / 2 - (b.top + b.bottom) / 2,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, simMode]);

  /** 鸟瞰图：客户端坐标 → 世界坐标 */
  const miniWorldPoint = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    return point.matrixTransform(ctm.inverse());
  };

  const handleMiniPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    const world = miniWorldPoint(event.currentTarget, event.clientX, event.clientY);
    if (!world) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    simMiniDragRef.current = { worldX: world.x, worldY: world.y, panX: simPan.x, panY: simPan.y };
  };

  const handleMiniPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = simMiniDragRef.current;
    if (!drag) return;
    const world = miniWorldPoint(event.currentTarget, event.clientX, event.clientY);
    if (!world) return;
    const canvas = simCanvasRef.current;
    setSimPan(clampSimPan(
      drag.panX - (world.x - drag.worldX),
      drag.panY - (world.y - drag.worldY),
      canvas ? { w: canvas.clientWidth, h: canvas.clientHeight } : simSize,
    ));
  };

  const handleMiniPointerUp = () => { simMiniDragRef.current = null; };

  /** 模拟画布：按住画布任意处拖动，整体平移流程图 */
  const handleSimPanDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('.pd-minimap') || target.closest('.pd-sim-corner')) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    simPanDragRef.current = { startX: event.clientX, startY: event.clientY, panX: simPan.x, panY: simPan.y };
    setSimPanning(true);
  };

  const handleSimPanMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = simPanDragRef.current;
    if (!drag) return;
    const el = event.currentTarget;
    setSimPan(clampSimPan(
      drag.panX + event.clientX - drag.startX,
      drag.panY + event.clientY - drag.startY,
      { w: el.clientWidth, h: el.clientHeight },
    ));
  };

  const handleSimPanUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!simPanDragRef.current) return;
    simPanDragRef.current = null;
    setSimPanning(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  /** 开始拖动：抓手工具=单个节点；套索工具=拖动整个多选集合 */
  const beginDrag = (event: React.MouseEvent, node: NodeItem) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveNodeId(node.id);
    setActiveEdgeId(null);
    const dragIds = activeTool === 'lasso'
      ? (selectedIds.includes(node.id) ? selectedIds : [node.id])
      : [node.id];
    if (activeTool === 'lasso') setSelectedIds(dragIds);
    dragRef.current = {
      startMouseX: event.clientX,
      startMouseY: event.clientY,
      origins: nodes.filter((item) => dragIds.includes(item.id))
        .map((item) => ({ id: item.id, x: item.x, y: item.y })),
    };
    const z = zoom;
    const onMove = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = (e.clientX - drag.startMouseX) / z;
      const dy = (e.clientY - drag.startMouseY) / z;
      setNodes((items) => items.map((item) => {
        const origin = drag.origins.find((o) => o.id === item.id);
        if (!origin) return item;
        return { ...item, x: origin.x + dx, y: origin.y + dy };
      }));
    };
    const onUp = () => {
      dragRef.current = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const beginGroupDrag = (event: React.MouseEvent) => {
    if (activeTool === 'lasso') {
      beginLasso(event);
      return;
    }
    if (activeTool !== 'hand') return;
    if ((event.target as HTMLElement).closest('.pd-node')) return;
    setSelectedIds([]);
    setConnectingFrom(null);
    event.preventDefault();
    dragRef.current = {
      startMouseX: event.clientX,
      startMouseY: event.clientY,
      origins: nodes.map((item) => ({ id: item.id, x: item.x, y: item.y })),
    };
    setGroupDragging(true);
    const z = zoom;
    const onMove = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = (e.clientX - drag.startMouseX) / z;
      const dy = (e.clientY - drag.startMouseY) / z;
      setNodes((items) => items.map((item) => {
        const origin = drag.origins.find((o) => o.id === item.id);
        if (!origin) return item;
        return { ...item, x: origin.x + dx, y: origin.y + dy };
      }));
    };
    const onUp = () => {
      dragRef.current = null;
      setGroupDragging(false);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  /** 套索：空白处按下拖出选框，松开时框选命中的节点（坐标已换算到世界坐标系） */
  const beginLasso = (event: React.MouseEvent) => {
    if (activeTool !== 'lasso') return;
    if ((event.target as HTMLElement).closest('.pd-node')) return;
    event.preventDefault();
    setSelectedIds([]);
    setConnectingFrom(null);
    const startWorld = toWorld(event.clientX, event.clientY);
    setLassoRect({ x1: startWorld.x, y1: startWorld.y, x2: startWorld.x, y2: startWorld.y });
    const onMove = (e: MouseEvent) => {
      const world = toWorld(e.clientX, e.clientY);
      setLassoRect({ x1: startWorld.x, y1: startWorld.y, x2: world.x, y2: world.y });
    };
    const onUp = (e: MouseEvent) => {
      const world = toWorld(e.clientX, e.clientY);
      const left = Math.min(startWorld.x, world.x);
      const right = Math.max(startWorld.x, world.x);
      const top = Math.min(startWorld.y, world.y);
      const bottom = Math.max(startWorld.y, world.y);
      const hits = nodes.filter((item) => {
        const { w, h } = nodeSize(item);
        return item.x < right && item.x + w > left && item.y < bottom && item.y + h > top;
      }).map((item) => item.id);
      setSelectedIds(hits);
      setLassoRect(null);
      if (hits.length) setToast(`已选中 ${hits.length} 个节点`);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  /* ------------------------- 拖入节点 / 连接线 / 删除节点 ------------------------- */

  /** 左侧工具栏节点图标拖入画布（仅 4 种节点类型可拖，抓手/套索不可拖） */
  const handlePaletteDragStart = (event: React.DragEvent, key: PaletteIcon) => {
    if (!PALETTE_NODE_TYPES[key]) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData('text/plain', key);
    event.dataTransfer.effectAllowed = 'copy';
  };

  const handleCanvasDragOver = (event: React.DragEvent) => {
    if (!event.dataTransfer.types.includes('text/plain')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  /** 松手落位：以鼠标位置为中心放置新节点（世界坐标），选中该节点 */
  const handleCanvasDrop = (event: React.DragEvent) => {
    const key = event.dataTransfer.getData('text/plain');
    const preset = PALETTE_NODE_TYPES[key];
    if (!preset) return;
    event.preventDefault();
    event.stopPropagation();
    const world = toWorld(event.clientX, event.clientY);
    const probe: NodeItem = { id: '', type: preset.type, name: '', x: 0, y: 0 };
    const { w, h } = nodeSize(probe);
    const x = Math.max(0, world.x - w / 2);
    const y = Math.max(0, world.y - h / 2);
    const id = `u${newIdCounter.current++}`;
    setNodes((items) => [...items, { id, type: preset.type, name: preset.name, x, y, custom: true }]);
    setActiveNodeId(id);
    setActiveEdgeId(null);
    setSelectedIds([]);
  };

  /** 节点点击：连线模式下点击目标节点完成连线，否则常规选中 */
  const handleNodeClick = (node: NodeItem) => {
    if (connectingFrom) {
      if (connectingFrom !== node.id) {
        setUserEdges((edges) => [...edges, { id: `ue${newIdCounter.current++}`, from: connectingFrom, to: node.id }]);
      }
      setConnectingFrom(null);
      return;
    }
    setActiveNodeId(node.id);
    setActiveEdgeId(null);
  };

  /** 点击连接线：右侧「节点配置」页签切换为连接线配置（基本配置 + 流转条件） */
  const selectEdge = (edgeId: string) => {
    setActiveNodeId('');
    setSelectedIds([]);
    setActiveEdgeId(edgeId);
    setPropTab('node');
  };

  /** 进入连线模式：从选中节点拉出连接线，点击其他节点完成连接 */
  const startConnect = (id: string) => {
    setConnectingFrom(id);
    setToast('连线模式：请点击目标节点完成连接');
  };

  /** 删除拖入节点，同时清理与其相连的连接线 */
  const removeNode = (id: string) => {
    setNodes((items) => items.filter((item) => item.id !== id));
    setUserEdges((edges) => edges.filter((edge) => edge.from !== id && edge.to !== id));
    setSelectedIds((ids) => ids.filter((item) => item !== id));
    if (activeNodeId === id) setActiveNodeId('');
    setConnectingFrom(null);
  };

  /** 追加节点：优先与源节点排在同一行（源节点右侧），该行已被占位时才顺延到下一行 */
  const appendNode = (type: NodeItem['type']) => {
    const src = nodes.find((item) => item.id === activeNodeId);
    if (!src) return;
    const names: Record<NodeItem['type'], string> = {
      start: '开始节点', task: '用户任务节点', gateway: '互斥网关', end: '结束节点',
    };
    const srcSize = nodeSize(src);
    const probe: NodeItem = { id: '', type, name: '', x: 0, y: 0 };
    const size = nodeSize(probe);
    const GAP_X = 60;
    const GAP_Y = 46;
    const MARGIN = 12;
    const x = src.x + srcSize.w + GAP_X;
    // 该位置（含间距）是否已有节点占位
    const occupied = (py: number) => nodes.some((item) => {
      const s = nodeSize(item);
      return x < item.x + s.w + MARGIN && x + size.w + MARGIN > item.x
        && py < item.y + s.h + MARGIN && py + size.h + MARGIN > item.y;
    });
    // 同一行：与源节点垂直居中对齐；若已被占位则逐行下移，直到找到空位
    let y = src.y + (srcSize.h - size.h) / 2;
    const rowStep = Math.max(size.h, srcSize.h) + GAP_Y;
    let guard = 0;
    while (occupied(y) && guard < 30) {
      y += rowStep;
      guard += 1;
    }
    const id = `u${newIdCounter.current++}`;
    setNodes((items) => [...items, { id, type, name: names[type], x, y, custom: true }]);
    setUserEdges((edges) => [...edges, { id: `ue${newIdCounter.current++}`, from: src.id, to: id }]);
    // 追加完成后选中新节点：操作条与新配置直接落在追加出来的节点上
    setActiveNodeId(id);
    setActiveEdgeId(null);
    setSelectedIds([]);
  };

  /* 多选对齐：左 / 左右居中 / 右 / 顶 / 上下居中 / 底 */
  type AlignMode = 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom';
  const ALIGN_ACTIONS: { mode: AlignMode; title: string; icon: typeof AlignStartVertical }[] = [
    { mode: 'left', title: '左对齐', icon: AlignStartVertical },
    { mode: 'hcenter', title: '左右居中', icon: AlignCenterVertical },
    { mode: 'right', title: '右对齐', icon: AlignEndVertical },
    { mode: 'top', title: '顶对齐', icon: AlignStartHorizontal },
    { mode: 'vcenter', title: '上下居中', icon: AlignCenterHorizontal },
    { mode: 'bottom', title: '底对齐', icon: AlignEndHorizontal },
  ];

  const alignNodes = (mode: AlignMode) => {
    const sel = nodes.filter((item) => selectedIds.includes(item.id));
    if (sel.length < 2) return;
    const boxes = sel.map((item) => ({ item, ...nodeSize(item) }));
    const centerX = (b: typeof boxes[number]) => b.item.x + b.w / 2;
    const centerY = (b: typeof boxes[number]) => b.item.y + b.h / 2;
    setNodes((items) => items.map((item) => {
      const box = boxes.find((b) => b.item.id === item.id);
      if (!box) return item;
      if (mode === 'left') return { ...item, x: Math.min(...boxes.map((b) => b.item.x)) };
      if (mode === 'right') return { ...item, x: Math.max(...boxes.map((b) => b.item.x + b.w)) - box.w };
      if (mode === 'hcenter') {
        const cx = boxes.reduce((sum, b) => sum + centerX(b), 0) / boxes.length;
        return { ...item, x: cx - box.w / 2 };
      }
      if (mode === 'top') return { ...item, y: Math.min(...boxes.map((b) => b.item.y)) };
      if (mode === 'bottom') return { ...item, y: Math.max(...boxes.map((b) => b.item.y + b.h)) - box.h };
      const cy = boxes.reduce((sum, b) => sum + centerY(b), 0) / boxes.length;
      return { ...item, y: cy - box.h / 2 };
    }));
    setToast('对齐完成');
  };

  // 多选节点的包围盒（用于定位对齐工具条）
  const selectionBox = (() => {
    const sel = nodes.filter((item) => selectedIds.includes(item.id));
    if (sel.length < 2) return null;
    const boxes = sel.map((item) => ({ item, ...nodeSize(item) }));
    const left = Math.min(...boxes.map((b) => b.item.x));
    const top = Math.min(...boxes.map((b) => b.item.y));
    const right = Math.max(...boxes.map((b) => b.item.x + b.w));
    return { left, top, right };
  })();

  // 任意节点被选中时，展示「追加节点 / 新增连接线 / 删除节点」浮动操作条
  const actionNode = nodes.find((item) => item.id === activeNodeId && selectedIds.length < 2) || null;

  /** 拖入节点是否已建立连接线（无任何连线时提示「元素缺少连接」） */
  const hasConnection = (id: string) => userEdges.some((edge) => edge.from === id || edge.to === id);

  const nodeCenter = (n: NodeItem) => {
    if (n.type === 'task') return { x: n.x + 70, y: n.y + 20 };
    if (n.type === 'gateway') return { x: n.x + 13, y: n.y + 13 };
    return { x: n.x + 11, y: n.y + 11 };
  };
  const nodeHalfWidth = (n: NodeItem) => (n.type === 'task' ? 70 : n.type === 'gateway' ? 13 : 11);
  /**
   * 固定节点查找：节点被删除时返回只读占位（不进入 nodes 数组）。
   * 这样既不会让连线/模拟计算崩溃，校验又能正常报出「流程缺少开始/结束节点」。
   */
  const nodeById = (id: string): NodeItem =>
    nodes.find((item) => item.id === id) ?? { id, type: 'start', name: '', x: 0, y: 0 };

  /** 水平流向连线：源右边缘 → 目标左边缘；同高走直线，不同高走中位折线，目标在源左侧时退化为对角直线 */
  const horizontalEdge = (a: NodeItem, b: NodeItem) => {
    const ca = nodeCenter(a);
    const cb = nodeCenter(b);
    const x1 = ca.x + nodeHalfWidth(a);
    const x2 = cb.x - nodeHalfWidth(b) - 4;
    if (x2 <= x1 + 8) {
      return { x1, x2, points: `${x1},${ca.y} ${x2},${cb.y}` };
    }
    const sameLevel = Math.abs(ca.y - cb.y) <= 2;
    const y1 = sameLevel ? (ca.y + cb.y) / 2 : ca.y;
    const y2 = sameLevel ? y1 : cb.y;
    const midX = (x1 + x2) / 2;
    return {
      x1,
      x2,
      points: `${x1},${y1} ${midX},${y1} ${midX},${y2} ${x2},${y2}`,
    };
  };

  const startNode = nodeById('n1');
  const submitNode = nodeById('n2');
  const reviewNode = nodeById('n3');
  const gatewayNode = nodeById('n4');
  const endNode = nodeById('n5');

  const seqEdges = [
    horizontalEdge(startNode, submitNode),
    horizontalEdge(submitNode, reviewNode),
    horizontalEdge(reviewNode, gatewayNode),
    horizontalEdge(gatewayNode, endNode),
  ];

  /** 固定节点是否仍在画布上：被删除的节点对应的固定连线与标签不再绘制 */
  const hasFixedNode = (n: NodeItem) => nodes.some((item) => item.id === n.id);
  const hasLoop = hasFixedNode(gatewayNode) && hasFixedNode(submitNode);
  const hasPassLabel = hasFixedNode(gatewayNode) && hasFixedNode(endNode);

  // 审核不通过：网关顶部 → 上方回退通道 → 回到「实施机构提交备案」顶部
  const gatewayTopX = nodeCenter(gatewayNode).x;
  const submitTopX = nodeCenter(submitNode).x;
  const loopLaneY = Math.min(submitNode.y, gatewayNode.y) - 60;
  const loopPoints = hasLoop
    ? `${gatewayTopX},${gatewayNode.y - 2} ${gatewayTopX},${loopLaneY} ${submitTopX},${loopLaneY} ${submitTopX},${submitNode.y - 6}`
    : '';

  const passLabelX = (seqEdges[3].x1 + seqEdges[3].x2) / 2;
  const passLabelY = nodeCenter(gatewayNode).y - 9;
  const rejectLabelX = (gatewayTopX + submitTopX) / 2;
  const rejectLabelY = loopLaneY - 8;

  /** 是否存在 from → … → to 的用户连线通路（追加节点后，原固定连线由用户连线链路承接） */
  const hasUserPath = (from: string, to: string) => {
    const visited = new Set<string>([from]);
    const queue = [from];
    while (queue.length) {
      const current = queue.shift()!;
      for (const edge of userEdges) {
        if (edge.from !== current) continue;
        if (edge.to === to) return true;
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          queue.push(edge.to);
        }
      }
    }
    return false;
  };

  /** 设计态展示的固定流程连线：若两个固定节点之间已有用户连线通路，则隐藏原来那条线 */
  const designEdges = ([
    ['de1', startNode, submitNode], ['de2', submitNode, reviewNode],
    ['de3', reviewNode, gatewayNode], ['de4', gatewayNode, endNode],
  ] as [string, NodeItem, NodeItem][])
    .filter(([, a, b]) => hasFixedNode(a) && hasFixedNode(b) && !hasUserPath(a.id, b.id))
    .map(([id, a, b]) => ({ id, ...horizontalEdge(a, b) }));

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  /* ------------------------- 流程流转模拟（圆点动画 + 左下角日志） ------------------------- */
  /** 每两个相邻节点之间的流转耗时（毫秒），与速度档位联动 */
  const SIM_SEGMENT_MS: Record<1 | 2 | 3, number> = { 1: 1600, 2: 900, 3: 450 };
  /** 流转路径：只沿画布上已绘制的连接线（seqEdges），不穿过节点本体 */
  const flowEdges = seqEdges;
  const flowNodes = [startNode, submitNode, reviewNode, gatewayNode, endNode];
  /** 把连线的 points 字符串解析为坐标数组 */
  const edgePoints = (edge: { points: string }) => edge.points.split(/\s+/).map((pair) => {
    const [x, y] = pair.split(',').map(Number);
    return { x, y };
  });
  /** 按累积长度在折线上取点：圆点严格贴合连接线（含肘形拐点），不进入节点图形 */
  const pointOnPolyline = (points: { x: number; y: number }[], t: number) => {
    if (!points.length) return { x: 0, y: 0 };
    if (points.length === 1) return points[0];
    const lengths: number[] = [];
    let total = 0;
    for (let i = 1; i < points.length; i += 1) {
      const len = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      lengths.push(len);
      total += len;
    }
    if (total === 0) return points[0];
    let d = Math.max(0, Math.min(1, t)) * total;
    for (let i = 0; i < lengths.length; i += 1) {
      if (d <= lengths[i]) {
        const f = lengths[i] ? d / lengths[i] : 0;
        return {
          x: points[i].x + (points[i + 1].x - points[i].x) * f,
          y: points[i].y + (points[i + 1].y - points[i].y) * f,
        };
      }
      d -= lengths[i];
    }
    return points[points.length - 1];
  };
  /** 连线几何信息：起止点、中点（悬浮方块位置）与包围盒（选中虚线框） */
  const edgeGeometry = (pointsStr: string) => {
    const pts = edgePoints({ points: pointsStr });
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    return {
      start: pts[0],
      end: pts[pts.length - 1],
      mid: pointOnPolyline(pts, 0.5),
      left,
      top,
      width: Math.max(...xs) - left,
      height: Math.max(...ys) - top,
    };
  };
  /** 连线视觉状态：悬浮显示中点蓝色方块，选中显示蓝色虚线框与端点圆点 */
  const renderEdgeStates = (edgeId: string, pointsStr: string) => {
    const geo = edgeGeometry(pointsStr);
    const selected = activeEdgeId === edgeId;
    const hovered = hoverEdgeId === edgeId && !selected;
    if (!selected && !hovered) return null;
    return (
      <g className="pd-edge-state" pointerEvents="none">
        {selected && (
          <>
            <rect x={geo.left - 10} y={geo.top - 10} width={geo.width + 20} height={geo.height + 20} rx={8} fill="none" stroke="#1a8cff" strokeWidth={1.5} strokeDasharray="5 4" />
            <circle cx={geo.start.x} cy={geo.start.y} r={5} fill="#1a8cff" stroke="#fff" strokeWidth={1.5} />
            <circle cx={geo.end.x} cy={geo.end.y} r={5} fill="#1a8cff" stroke="#fff" strokeWidth={1.5} />
          </>
        )}
        {hovered && (
          <rect x={geo.mid.x - 10} y={geo.mid.y - 4} width={20} height={8} rx={1.5} fill="#1a8cff" />
        )}
      </g>
    );
  };

  const flowElapsedRef = useRef(0);
  const flowPassedRef = useRef(-1);
  const flowLogIdRef = useRef(0);
  /** 当前这一轮模拟的日志时间颜色：每轮随机取色，且不与上一轮重复 */
  const flowRoundColorRef = useRef('#8a97a8');
  /** 日志滚动容器：新记录追加后自动滚到底部，历史记录向上滚动查看 */
  const simLogBodyRef = useRef<HTMLDivElement>(null);

  /** 追加一条日志：保留全部记录（含多轮），开始模拟时自动展示面板 */
  const pushFlowLog = (text: string, kind: FlowLogKind) => {
    const now = new Date();
    const pad = (v: number) => String(v).padStart(2, '0');
    const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    setFlowLog((prev) => [...prev, {
      id: flowLogIdRef.current++, text, time, kind, color: flowRoundColorRef.current,
    }]);
    setFlowLogVisible(true);
  };

  /** 日志更新后自动滚动到最新一条 */
  useEffect(() => {
    const el = simLogBodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [flowLog, flowLogVisible]);

  /** 重置流转：圆点消失、进度归零、记录清空 */
  const resetFlow = () => {
    flowElapsedRef.current = 0;
    flowPassedRef.current = -1;
    flowRoundColorRef.current = '#8a97a8';
    setSimulating(false);
    setSimIndex(-1);
    setFlowDot(null);
    setFlowLog([]);
    setFlowLogVisible(false);
    setFlowEnded(false);
  };

  /** 开始流转：保留历史轮次日志，为本轮取一个新的时间颜色，从第一条连线起点出发 */
  const startFlow = () => {
    flowElapsedRef.current = 0;
    flowPassedRef.current = 0;
    const candidates = FLOW_LOG_COLORS.filter((c) => c !== flowRoundColorRef.current);
    flowRoundColorRef.current = candidates[Math.floor(Math.random() * candidates.length)];
    setFlowEnded(false);
    setSimIndex(0);
    setFlowDot(edgePoints(flowEdges[0])[0]);
    pushFlowLog('流程 启动', 'flow');
    setSimulating(true);
  };

  /** 圆点沿连接线匀速推进：段与段之间跳过节点本体，每到达一个节点同步更新记录 */
  useEffect(() => {
    if (!simulating) return;
    if (!flowEdges.length) return;
    const segMs = SIM_SEGMENT_MS[simSpeed];
    const total = segMs * flowEdges.length;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      // 首帧 rAF 时间戳可能早于 performance.now()，dt 需保证非负，否则进度会倒退
      const dt = Math.max(0, now - last);
      last = now;
      flowElapsedRef.current = Math.min(total, flowElapsedRef.current + dt);

      const segIndex = Math.min(
        flowEdges.length - 1,
        Math.max(0, Math.floor(flowElapsedRef.current / segMs)),
      );
      const segElapsed = flowElapsedRef.current - segIndex * segMs;
      const frac = Math.min(1, segElapsed / segMs);
      // 防御：进度与连线数量出现瞬时不一致时不取越界索引，直接收尾
      const currentEdge = flowEdges[segIndex];
      if (!currentEdge) {
        setSimulating(false);
        return;
      }
      setFlowDot(pointOnPolyline(edgePoints(currentEdge), frac));

      // 到达的节点序号：连线走完即视为经过该节点，圆点与左下角列表同步
      const reached = Math.min(flowNodes.length - 1, Math.floor(flowElapsedRef.current / segMs));
      if (reached > flowPassedRef.current) {
        for (let i = flowPassedRef.current + 1; i <= reached; i += 1) {
          pushFlowLog(flowNodes[i].name, flowNodes[i].type);
        }
        flowPassedRef.current = reached;
        setSimIndex(reached);
      }

      if (flowElapsedRef.current >= total) {
        setSimulating(false);
        // 流程结束：结束节点显示结束标识，记录追加「流程 结束」
        setFlowEnded(true);
        pushFlowLog('流程 结束', 'flow');
        // 日志不再自动隐藏，保留全部记录供用户回看
        setFlowDot(null);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulating, simSpeed, nodes.length]);

  const handleNext = () => {
    if (step === 'design') setStep('simulate');
  };
  const handlePrev = () => {
    if (step === 'simulate') setStep('design');
  };
  const handleSave = () => setSaveConfirmOpen(true);
  const handleConfirmSave = (mode: 'new' | 'replace') => {
    try {
      sessionStorage.setItem('process-designer-save', JSON.stringify({
        modelId,
        modelName,
        mode,
        time: formatSaveTime(),
      }));
    } catch {
      // sessionStorage 不可用时仅做页面跳转
    }
    setSaveConfirmOpen(false);
    window.location.href = '/prototypes/process-management.html';
  };
  const handleRunSim = () => startFlow();
  const handleStopSim = () => { setSimulating(false); setToast('模拟已暂停'); };
  /** 开始/暂停：运行中点击暂停（保留进度）；暂停后继续，已跑完则从头重新运行 */
  const handleToggleRun = () => {
    if (simulating) {
      setSimulating(false);
      setToast('模拟已暂停');
      return;
    }
    const total = SIM_SEGMENT_MS[simSpeed] * flowEdges.length;
    // 从未启动（或已重置）：与第一个节点左上角的启动按钮一致，完整初始化圆点与日志
    if (flowPassedRef.current < 0 || flowElapsedRef.current >= total) {
      startFlow();
      return;
    }
    // 暂停后继续：保留已有进度
    setSimulating(true);
  };
  /** 重置：停止模拟、圆点回到起点、记录清空 */
  const handleResetSim = () => {
    resetFlow();
    setToast('模拟已重置');
  };
  /** 逐步执行：圆点跳到下一个节点前的连线终点，并同步记录 */
  const handleStepSim = () => {
    if (!flowEdges.length) return;
    const segMs = SIM_SEGMENT_MS[simSpeed];
    const next = Math.min(flowNodes.length - 1, flowPassedRef.current + 1);
    flowElapsedRef.current = next * segMs;
    const pts = edgePoints(flowEdges[Math.max(0, Math.min(flowEdges.length - 1, next - 1))]);
    setFlowDot(next === 0 ? pts[0] : pts[pts.length - 1]);
    if (next > flowPassedRef.current) {
      for (let i = flowPassedRef.current + 1; i <= next; i += 1) pushFlowLog(flowNodes[i].name, flowNodes[i].type);
      flowPassedRef.current = next;
      setSimIndex(next);
    }
    if (next >= flowNodes.length - 1) setSimulating(false);
  };
  /** 显示日志：切换左下角日志的显隐 */
  const handleToggleSimLog = () => {
    const next = !flowLogVisible;
    setFlowLogVisible(next);
    setToast(next ? '已显示日志' : '已隐藏日志');
  };
  /** 开关流程模拟：打开后才显示模拟控制与画布绿边 */
  const toggleSimMode = () => {
    const next = !simMode;
    setSimMode(next);
    resetFlow();
    setToast(next ? '已开启流程模拟' : '已关闭流程模拟');
  };

  /* ------------------------- XML 抽屉 ------------------------- */
  const openImportXml = () => {
    setImportXmlText('');
    setXmlDrawer('import');
  };
  const openViewXml = () => setXmlDrawer('view');
  const closeXmlDrawer = () => setXmlDrawer(null);
  const confirmImportXml = () => {
    setXmlDrawer(null);
    setToast('XML 导入成功');
  };

  /* ------------------------- 人员配置 ------------------------- */
  const openPersonnel = () => {
    setDraftRows(personnelRows.map((row) => ({ ...row })));
    setPersonnelModal(true);
  };
  const closePersonnel = () => setPersonnelModal(false);
  const addDraftRow = () => setDraftRows((rows) => [...rows, { type: '部门', value: '湖南省数据产业集团有限公司' }]);
  const removeDraftRow = (index: number) => setDraftRows((rows) => rows.filter((_, i) => i !== index));
  const changeDraftType = (index: number, type: PersonnelType) => {
    setDraftRows((rows) => rows.map((row, i) => i === index ? { type, value: PERSONNEL_VALUE_OPTIONS[type][0] } : row));
  };
  const changeDraftValue = (index: number, value: string) => {
    setDraftRows((rows) => rows.map((row, i) => i === index ? { ...row, value } : row));
  };
  const confirmPersonnel = () => {
    setPersonnelRows(draftRows.map((row) => ({ ...row })));
    setPersonnelModal(false);
    setToast('人员配置已保存');
  };

  const stepIndex = step === 'design' ? 0 : 1;
  /**
   * 画布校验汇总：
   * 错误 = 流程缺少结束节点 / 流程缺少开始节点 / 元素缺少连接（拖入节点未连线）。
   * 前两类流程级错误在徽章悬浮浮层中列出，元素级错误在对应节点的红色角标上方提示。
   * 当前演示数据没有 warn 节点，暂时没有警告的情况；黄色态代码保留以备后续启用。
   */
  const flowErrors: string[] = [];
  if (!nodes.some((n) => n.type === 'end')) flowErrors.push('流程缺少结束节点');
  if (!nodes.some((n) => n.type === 'start')) flowErrors.push('流程缺少开始节点');
  const unconnectedCount = nodes.filter((n) => n.custom && !hasConnection(n.id)).length;
  const errorCount = flowErrors.length + unconnectedCount;
  const warningCount = nodes.filter((n) => n.warn).length;
  const validateLevel = errorCount > 0 ? 'error' : warningCount > 0 ? 'warning' : 'ok';
  /** 当前选中连接线的演示配置；为 null 表示当前选中的是节点 */
  const edgeCfg = activeEdgeId ? edgeConfigOf(activeEdgeId) : null;

  /* 属性面板公共分段：基本配置（label 左置、输入框右置）；titleExtra 仅连接线配置使用 */
  const renderBasicConfig = (idValue: string, nameValue?: string, titleExtra?: ReactNode) => (
    <>
      <div className="pd-prop-group-head">
        <span className="pd-prop-group-title">基本配置{titleExtra}</span>
        <ChevronDown size={14} className="pd-prop-caret" />
      </div>
      <div className="pd-prop-row-inline">
        <label><span className="req">*</span>节点id：</label>
        <input defaultValue={idValue} />
      </div>
      <div className="pd-prop-row-inline">
        <label><span className="req">*</span>节点名称：</label>
        <input defaultValue={nameValue} placeholder="节点名称" />
      </div>
      <div className="pd-prop-row-inline">
        <label>节点描述：</label>
        <input placeholder="节点描述" />
      </div>
    </>
  );

  /* 属性面板公共分段：表单配置（表单名称下拉 + 字段权限表） */
  const renderFormConfig = () => (
    <>
      <div className="pd-prop-group-head">
        <span className="pd-prop-group-title">表单配置</span>
        <ChevronDown size={14} className="pd-prop-caret" />
      </div>
      <div className="pd-prop-row-inline">
        <label>表单名称：</label>
        <select defaultValue={START_FORM_KEY_OPTIONS[0]}>
          {START_FORM_KEY_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </div>
      <table className="pd-field-perm-table">
        <thead>
          <tr><th>字段</th><th>可读</th><th>可写</th><th>必填</th></tr>
        </thead>
        <tbody>
          {START_FORM_FIELDS.map((field) => (
            <tr key={field}>
              <td>{field}</td>
              <td><input type="checkbox" defaultChecked /></td>
              <td><input type="checkbox" defaultChecked /></td>
              <td><input type="checkbox" defaultChecked /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );

  /* 连接线配置分段：流转条件（单个输入框） */
  const renderFlowCondition = (condition: string) => (
    <>
      <div className="pd-prop-group-head pd-prop-group-head-separated">
        <span className="pd-prop-group-title">
          流转条件<Pin size={13} className="pd-prop-title-icon" />
        </span>
        <ChevronDown size={14} className="pd-prop-caret" />
      </div>
      <div className="pd-prop-row-inline">
        <label>流转条件：</label>
        <input defaultValue={condition} placeholder="流转条件" />
      </div>
    </>
  );

  return (
    <Layout
      activeMenu="process-management"
      breadcrumb="流程管理 / 流程设计"
      title={`流程设计 - ${modelName}`}
      titleExtra={
        <button
          className="pd-header-back"
          type="button"
          onClick={() => { window.location.href = '/prototypes/process-management.html'; }}
          title="返回流程设计列表"
          aria-label="返回流程设计列表"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
      }
      role={role}
      onRoleChange={setRole}
      roleOptions={['数据基础设施运营方']}
      specContent={specContent}
      changeLogContent={changeLogContent}
    >
      <div className="pd-page">
        {/* 步骤条：设计流程 → 完成 */}
        <div className="pd-stepper">
          {STEPS.map((s, i) => {
            const isDone = i < stepIndex;
            const isActive = i === stepIndex;
            return (
              <Fragment key={s.key}>
                <div className={'pd-step' + (isActive ? ' active' : '') + (isDone ? ' done' : '')}>
                  <span className="pd-step-icon">
                    {isActive ? <Cloud size={18} fill="currentColor" /> : <CircleCheck size={18} />}
                  </span>
                  <span className="pd-step-label">{s.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <span className="pd-step-line">
                    <span className="pd-step-line-seg" />
                    <ChevronRight size={18} className="pd-step-line-arrow" />
                    <span className="pd-step-line-seg" />
                  </span>
                )}
              </Fragment>
            );
          })}
        </div>

        {/* 步骤内容 */}
        <div className="pd-step-body">
          {step === 'design' ? (
            <div className="pd-designer">
              {/* 中间画布 */}
              <div className="pd-canvas-wrap pd-canvas-wrap-design">
                <div className="pd-canvas-toolbar">
                  <div className="pd-canvas-tools">
                    <button type="button" title="打开"><FolderOpen size={16} /></button>
                    <button type="button" title="新建"><Plus size={16} /></button>
                    <button type="button" title="自适应屏幕" onClick={fitToScreen}><Maximize size={16} /></button>
                    <button type="button" title="居中" onClick={centerDiagram}><Crosshair size={16} /></button>
                    <button type="button" title="放大" onClick={() => zoomBy(0.1)}><ZoomIn size={16} /></button>
                    <button type="button" title="缩小" onClick={() => zoomBy(-0.1)}><ZoomOut size={16} /></button>
                    <button type="button" title="后退"><Undo2 size={16} /></button>
                    <button type="button" title="前进"><Redo2 size={16} /></button>
                  </div>
                  <div className="pd-canvas-view">
                    <button type="button" className="pd-btn-link" onClick={openImportXml}>导入XML</button>
                    <button type="button" className="pd-btn-link" onClick={openViewXml}>查看XML</button>
                  </div>
                </div>
                <div
                  className={'pd-canvas'
                    + (activeTool === 'hand' ? ' tool-hand' : '')
                    + (activeTool === 'lasso' ? ' tool-lasso' : '')
                    + (groupDragging ? ' group-panning' : '')
                    + (connectingFrom ? ' connecting' : '')}
                  ref={canvasRef}
                  onMouseDown={beginGroupDrag}
                  onDragOver={handleCanvasDragOver}
                  onDrop={handleCanvasDrop}
                >
                  {/* 左上角浮动工具面板（悬浮于画布） */}
                  <div className="pd-palette-float" onMouseDown={(event) => event.stopPropagation()}>
                    <div className="pd-palette-grid">
                      {PALETTE_ITEMS.map((item) => (
                        <button
                          key={item.key}
                          className={'pd-pal-btn' + (activeTool === item.key ? ' active' : '')}
                          title={item.title}
                          type="button"
                          draggable={!!PALETTE_NODE_TYPES[item.key]}
                          onDragStart={(event) => handlePaletteDragStart(event, item.key)}
                          onClick={() => { setActiveTool(item.key); setSelectedIds([]); }}
                        >
                          {renderPaletteIcon(item.key)}
                        </button>
                      ))}
                    </div>
                    {/* 「更多工具」入口按需求隐藏（代码保留） */}
                    <button className="pd-pal-more" title="更多工具" type="button" style={{ display: 'none' }}>…</button>
                  </div>
                  {/* 世界层：节点/连线整体应用缩放与平移 */}
                  <div
                    className="pd-canvas-world"
                    style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
                  >
                  {/* SVG 连线（随节点位置动态计算） */}
                  <svg className="pd-edges" width="100%" height="100%">
                    <defs>
                      <marker id="pd-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                        <path d="M0,0 L8,4 L0,8 Z" fill="#1a2943" />
                      </marker>
                    </defs>
                    {designEdges.map((edge) => (
                      <Fragment key={edge.id}>
                        <polyline
                          points={edge.points}
                          fill="none"
                          stroke="#1a2943"
                          strokeWidth={1.5}
                          markerEnd="url(#pd-arrow)"
                        />
                        <polyline
                          className="pd-edge-hit"
                          points={edge.points}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={14}
                          style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                          onMouseEnter={() => setHoverEdgeId(edge.id)}
                          onMouseLeave={() => setHoverEdgeId((cur) => (cur === edge.id ? null : cur))}
                          onMouseDown={(event) => event.stopPropagation()}
                          onClick={(event) => { event.stopPropagation(); selectEdge(edge.id); }}
                        />
                        {renderEdgeStates(edge.id, edge.points)}
                      </Fragment>
                    ))}
                    {/* 审核不通过：网关回到「实施机构提交备案」（两端节点仍在时才绘制） */}
                    {hasLoop && (
                      <Fragment>
                        <polyline
                          points={loopPoints}
                          fill="none"
                          stroke="#1a2943"
                          strokeWidth={1.5}
                          markerEnd="url(#pd-arrow)"
                        />
                        <polyline
                          className="pd-edge-hit"
                          points={loopPoints}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={14}
                          style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                          onMouseEnter={() => setHoverEdgeId('de_loop')}
                          onMouseLeave={() => setHoverEdgeId((cur) => (cur === 'de_loop' ? null : cur))}
                          onMouseDown={(event) => event.stopPropagation()}
                          onClick={(event) => { event.stopPropagation(); selectEdge('de_loop'); }}
                        />
                        {renderEdgeStates('de_loop', loopPoints)}
                      </Fragment>
                    )}
                    {/* 用户新增连接线：拖入节点之间手动建立的连线 */}
                    {userEdges.map((edge) => {
                      const from = nodes.find((item) => item.id === edge.from);
                      const to = nodes.find((item) => item.id === edge.to);
                      if (!from || !to) return null;
                      const points = horizontalEdge(from, to).points;
                      return (
                        <Fragment key={edge.id}>
                          <polyline
                            points={points}
                            fill="none"
                            stroke="#1a2943"
                            strokeWidth={1.5}
                            markerEnd="url(#pd-arrow)"
                          />
                          <polyline
                            className="pd-edge-hit"
                            points={points}
                            fill="none"
                            stroke="transparent"
                            strokeWidth={14}
                            style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                            onMouseEnter={() => setHoverEdgeId(edge.id)}
                            onMouseLeave={() => setHoverEdgeId((cur) => (cur === edge.id ? null : cur))}
                            onMouseDown={(event) => event.stopPropagation()}
                            onClick={(event) => { event.stopPropagation(); selectEdge(edge.id); }}
                          />
                          {renderEdgeStates(edge.id, points)}
                        </Fragment>
                      );
                    })}
                    {hasPassLabel && (
                      <text
                        className="pd-edge-label pd-edge-label-hit"
                        x={passLabelX} y={passLabelY} textAnchor="middle"
                        style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                        onMouseDown={(event) => event.stopPropagation()}
                        onClick={(event) => { event.stopPropagation(); selectEdge('de4'); }}
                      >通过</text>
                    )}
                    {hasLoop && (
                      <text
                        className="pd-edge-label pd-edge-label-hit"
                        x={rejectLabelX} y={rejectLabelY} textAnchor="middle"
                        style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                        onMouseDown={(event) => event.stopPropagation()}
                        onClick={(event) => { event.stopPropagation(); selectEdge('de_loop'); }}
                      >不通过</text>
                    )}
                  </svg>
                  {/* 套索框选矩形 */}
                  {lassoRect && (
                    <div
                      className="pd-lasso-rect"
                      style={{
                        left: Math.min(lassoRect.x1, lassoRect.x2),
                        top: Math.min(lassoRect.y1, lassoRect.y2),
                        width: Math.abs(lassoRect.x2 - lassoRect.x1),
                        height: Math.abs(lassoRect.y2 - lassoRect.y1),
                      }}
                    />
                  )}
                  {/* 多选对齐工具条 */}
                  {selectionBox && (
                    <div
                      className="pd-align-bar"
                      style={{ left: selectionBox.right + 12, top: selectionBox.top - 4 }}
                      onMouseDown={(event) => event.stopPropagation()}
                    >
                      {ALIGN_ACTIONS.map((action) => (
                        <button key={action.mode} title={action.title} type="button" onClick={() => alignNodes(action.mode)}>
                          <action.icon size={16} />
                        </button>
                      ))}
                    </div>
                  )}
                  {/* 拖入节点操作条：追加节点 / 新增连接线 / 删除节点 */}
                  {actionNode && (
                    <div
                      className="pd-node-actions"
                      style={{ left: actionNode.x + nodeSize(actionNode).w + 14, top: actionNode.y - 6 }}
                      onMouseDown={(event) => event.stopPropagation()}
                    >
                      <button type="button" title="追加用户任务节点（自动连接）" onClick={() => appendNode('task')}>
                        <span className="pd-append-ico pd-append-ico-task" />
                      </button>
                      <button type="button" title="追加互斥网关（自动连接）" onClick={() => appendNode('gateway')}>
                        <span className="pd-append-ico pd-append-ico-gateway" />
                      </button>
                      <button type="button" title="追加结束节点（自动连接）" onClick={() => appendNode('end')}>
                        <span className="pd-append-ico pd-append-ico-end" />
                      </button>
                      <span className="pd-node-actions-sep" aria-hidden="true" />
                      <button
                        type="button"
                        title="新增连接线"
                        className={connectingFrom === actionNode.id ? ' active' : ''}
                        onClick={() => startConnect(actionNode.id)}
                      >
                        <MoveUpRight size={14} />
                      </button>
                      <button type="button" title="删除节点" onClick={() => removeNode(actionNode.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                  {nodes.map((n) => (
                    <div
                      key={n.id}
                      data-id={n.id}
                      className={'pd-node pd-node-' + n.type
                        + (activeNodeId === n.id || selectedIds.includes(n.id) ? ' selected' : '')
                        + (connectingFrom === n.id ? ' connect-from' : '')}
                      style={{ left: n.x, top: n.y }}
                      onMouseDown={(event) => beginDrag(event, n)}
                      onClick={() => handleNodeClick(n)}
                    >
                      {renderNodeBody(n)}
                      {(activeNodeId === n.id || selectedIds.includes(n.id)) && (
                        <span
                          className={'pd-node-select-box' + (n.type === 'task' ? ' pd-node-select-box-task' : '')}
                          style={{ width: nodeSize(n).w + 16, height: nodeSize(n).h + 16 }}
                          aria-hidden="true"
                        />
                      )}
                      {n.warn && <span className="pd-node-badge">!</span>}
                      {n.custom && !hasConnection(n.id) && (
                        <span className="pd-node-x" tabIndex={0} aria-label="元素缺少连接">
                          <X size={11} strokeWidth={3} />
                          {/* 元素缺少连接：悬浮在该节点的红色角标上方显示 */}
                          <span className="pd-error-pop pd-error-pop-node" role="tooltip">
                            <X size={12} strokeWidth={3} className="pd-error-pop-x" aria-hidden="true" />
                            元素缺少连接
                          </span>
                        </span>
                      )}
                      {/* 任务节点名称已显示在节点内部，其余节点（开始/网关/结束）在下方补充名称 */}
                      {n.type !== 'task' && <span className="pd-node-label">{n.name}</span>}
                    </div>
                  ))}
                  </div>
                </div>
                <div className="pd-canvas-footer" />
                {/* 画布中间下方的校验状态徽章：无错误无警告=绿 / 仅警告=黄 / 有错误=红 */}
                <div
                  className={'pd-validate-badge pd-validate-' + validateLevel}
                  role="status"
                  aria-label={`${errorCount} 错误，${warningCount} 警告`}
                  tabIndex={flowErrors.length > 0 ? 0 : -1}
                >
                  {validateLevel === 'ok' ? <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                    : validateLevel === 'error' ? <X size={16} strokeWidth={2.5} aria-hidden="true" />
                      : <span className="pd-validate-mark" aria-hidden="true">!</span>}
                  <span>{errorCount} 错误，{warningCount} 警告</span>
                  {/* 流程级错误（缺少开始/结束节点）：鼠标悬浮在徽章上方时显示 */}
                  {flowErrors.length > 0 && (
                    <div className="pd-error-pop pd-error-pop-flow" role="tooltip">
                      {flowErrors.map((message) => (
                        <div className="pd-error-pop-row" key={message}>
                          <X size={12} strokeWidth={3} className="pd-error-pop-x" aria-hidden="true" />
                          <span>{message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 右侧属性面板 */}
              <aside className="pd-right">
                <div className="pd-prop-tabs">
                  <button className={'pd-prop-tab' + (propTab === 'node' ? ' active' : '')} onClick={() => setPropTab('node')}>节点配置</button>
                  <button className={'pd-prop-tab' + (propTab === 'flow' ? ' active' : '')} onClick={() => setPropTab('flow')}>流程配置</button>
                </div>
                <div className="pd-prop-body">
                  {propTab === 'node' ? (
                    edgeCfg ? (
                      /* 连接线配置：基本配置 + 流转条件（key 强制重挂载，切换连线时输入框不残留旧值） */
                      <Fragment key={activeEdgeId}>
                        {renderBasicConfig(edgeCfg.id, edgeCfg.name, <Info size={13} className="pd-prop-title-icon" />)}
                        {renderFlowCondition(edgeCfg.condition)}
                      </Fragment>
                    ) : activeNode ? (
                      activeNode.type === 'start' ? (
                        /* 开始节点：基本配置 + 表单配置（key 强制重挂载，避免非受控输入残留上个节点的值） */
                        <Fragment key={activeNode.id}>
                          {renderBasicConfig('Event_0bbbcug')}
                          {renderFormConfig()}
                        </Fragment>
                      ) : activeNode.type === 'end' ? (
                        /* 结束节点：仅基本配置 */
                        <Fragment key={activeNode.id}>
                          {renderBasicConfig('Event_pass', activeNode.name)}
                        </Fragment>
                      ) : (
                      /* 用户任务 / 网关节点：基本配置 + 人员配置 + 表单配置 */
                      <Fragment key={activeNode.id}>
                        {renderBasicConfig(activeNode.id === 'n2' ? 'Activity_submit' : `Activity_${activeNode.id}`, activeNode.name)}
                        <div className="pd-prop-group-head">
                          <span className="pd-prop-group-title">人员配置</span>
                          <ChevronDown size={14} className="pd-prop-caret" />
                        </div>
                        <button className="pd-personnel-btn" type="button" onClick={openPersonnel}>人员配置</button>
                        <table className="pd-personnel-table">
                          <thead>
                            <tr><th>类型</th><th>值</th></tr>
                          </thead>
                          <tbody>
                            {personnelRows.length ? personnelRows.map((row, index) => (
                              <tr key={`${row.type}-${index}`}>
                                <td>{row.type}</td>
                                <td>{row.value}</td>
                              </tr>
                            )) : (
                              <tr><td colSpan={2} className="pd-personnel-empty">暂未配置</td></tr>
                            )}
                          </tbody>
                        </table>
                        {renderFormConfig()}
                      </Fragment>
                      )
                    ) : (
                      <div className="pd-empty">请选择节点</div>
                    )
                  ) : (
                    <div className="pd-prop-group">流程配置</div>
                  )}
                </div>
              </aside>
            </div>
          ) : (
            <div className={'pd-simulator' + (simMode ? '' : ' sim-off')}>
              {/* 左侧模拟日志面板：按需求隐藏（代码保留），显隐仍由「显示日志」按钮控制 */}
              {simMode && (
                <aside className="pd-sim-panel" style={{ display: 'none' }}>
                  <div className="pd-sim-title"><Dices size={14} /> 流程模拟</div>
                  <div className="pd-sim-btns">
                    <button type="button" className={'pd-sim-btn' + (simulating ? ' active' : '')} onClick={handleRunSim}><Play size={14} /></button>
                    <button type="button" className="pd-sim-btn" onClick={handleStopSim}><SquareStop size={14} /></button>
                  </div>
                  <div className="pd-sim-list">
                    {nodes.map((n, i) => (
                      <div key={n.id} className={'pd-sim-line' + (simulating && i === simIndex ? ' active' : '')}>{n.name}</div>
                    ))}
                  </div>
                </aside>
              )}

              {/* 中间模拟画布 */}
              <div className="pd-canvas-wrap pd-sim-canvas">
                <div
                  className={'pd-canvas sim-canvas-drag' + (simMode ? ' simulating' : '') + (simPanning ? ' sim-panning' : '')}
                  ref={simCanvasRef}
                  onPointerDown={handleSimPanDown}
                  onPointerMove={handleSimPanMove}
                  onPointerUp={handleSimPanUp}
                  onPointerCancel={handleSimPanUp}
                  onLostPointerCapture={handleSimPanUp}
                >
                  {/* 左上角：流程模拟开关；开关打开后下方出现 开始/暂停、重置、显示日志 */}
                  <div className="pd-sim-corner">
                    <button
                      type="button"
                      className={'pd-sim-toggle' + (simMode ? ' active' : '')}
                      aria-pressed={simMode}
                      onClick={toggleSimMode}
                    >
                      流程模拟
                      <span className={'pd-sim-switch' + (simMode ? ' on' : '')}><i /></span>
                    </button>
                    {simMode && (
                      <div className="pd-sim-corner-btns">
                        {/* 开始/暂停：与第一个节点左上角的启动按钮共用 simulating 状态，可独立控制开始/暂停 */}
                        <button
                          type="button"
                          className="pd-sim-corner-btn primary"
                          title={simulating ? '暂停' : '开始'}
                          onClick={handleToggleRun}
                        >
                          {simulating ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                        <button type="button" className="pd-sim-corner-btn" title="重置" onClick={handleResetSim}>
                          <RotateCcw size={14} />
                        </button>
                        <button
                          type="button"
                          className={'pd-sim-corner-btn' + (flowLogVisible ? ' active' : '')}
                          title="显示日志"
                          onClick={handleToggleSimLog}
                        >
                          <ScrollText size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="pd-canvas-world" style={{ transform: `translate(${simPan.x}px, ${simPan.y}px)` }}>
                    <svg className="pd-edges" width="100%" height="100%">
                      <defs>
                        <marker id="pd-arrow-green" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                          <path d="M0,0 L8,4 L0,8 Z" fill="#1a2943" />
                        </marker>
                        <marker id="pd-arrow-dark" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                          <path d="M0,0 L8,4 L0,8 Z" fill="#1a2943" />
                        </marker>
                      </defs>
                      {seqEdges.map((edge, index) => (
                        <polyline key={index} points={edge.points} fill="none" stroke="#1a2943" strokeWidth="2" markerEnd="url(#pd-arrow-dark)" />
                      ))}
                      {hasLoop && <polyline points={loopPoints} fill="none" stroke="#1a2943" strokeWidth="2" markerEnd="url(#pd-arrow-dark)" />}
                      {userEdges.map((edge) => {
                        const from = nodes.find((item) => item.id === edge.from);
                        const to = nodes.find((item) => item.id === edge.to);
                        if (!from || !to) return null;
                        return (
                          <polyline
                            key={`u${edge.id}`}
                            points={horizontalEdge(from, to).points}
                            fill="none"
                            stroke="#1a2943"
                            strokeWidth="2"
                            markerEnd="url(#pd-arrow-dark)"
                          />
                        );
                      })}
                    </svg>
                    {/* 模拟启动按钮：置于第一个节点左上角，随流程图一起平移 */}
                    {simMode && nodes.length > 0 && (
                      <button
                        type="button"
                        className={'pd-sim-start' + (simulating ? ' running' : '')}
                        style={{ left: nodes[0].x - 12, top: nodes[0].y - 12 }}
                        title={simulating ? '暂停模拟' : '模拟开始'}
                        aria-label={simulating ? '暂停模拟' : '模拟开始'}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={simulating ? handleStopSim : handleRunSim}
                      >
                        {simulating ? <SquareStop size={12} /> : <Play size={12} />}
                      </button>
                    )}
                    {nodes.map((n, i) => (
                      <div
                        key={n.id}
                        className={'pd-node pd-node-' + n.type + (HIGHLIGHT_PASSED_NODE && simMode && i <= simIndex ? ' sim-done' : '')}
                        style={{ left: n.x, top: n.y }}
                      >
                        {renderNodeBody(n)}
                        {n.type !== 'task' && <span className="pd-node-label">{n.name}</span>}
                        {/* 模拟运行完毕后，结束节点上方显示结束标识 */}
                        {flowEnded && n.type === 'end' && (
                          <span className="pd-node-end-badge">
                            <Check size={10} strokeWidth={3} />
                            结束
                          </span>
                        )}
                      </div>
                    ))}
                    {/* 流转圆点：沿节点与连线平滑移动，位置由模拟进度实时驱动 */}
                    {flowDot && (
                      <span className="pd-flow-dot" style={{ left: flowDot.x, top: flowDot.y }} aria-hidden="true" />
                    )}
                  </div>

                  {/* 右上角鸟瞰图：拖动可视区域平移画布 */}
                  {(() => {
                    const b = diagramBounds();
                    const pad = 24;
                    // 固定视野：横向覆盖平移极限（流程图左右各留 80px + 边距），纵向取流程图与初始可视区域的并集
                    const outer = 80 + pad;
                    const visTop = -simCenterPan().y;
                    const vx = b.left - outer;
                    const vy = Math.min(b.top, visTop) - pad;
                    const vr = b.right + outer;
                    const vb = Math.max(b.bottom, visTop + simSize.h) + pad;
                    const view = { x: vx, y: vy, w: Math.max(1, vr - vx), h: Math.max(1, vb - vy) };
                    return (
                      <div className="pd-minimap" aria-label="流程图鸟瞰图">
                        <svg
                          className="pd-minimap-svg"
                          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
                          preserveAspectRatio="xMidYMid meet"
                          onPointerDown={handleMiniPointerDown}
                          onPointerMove={handleMiniPointerMove}
                          onPointerUp={handleMiniPointerUp}
                          onPointerCancel={handleMiniPointerUp}
                        >
                          {seqEdges.map((edge, index) => (
                            <polyline key={`e${index}`} points={edge.points} fill="none" stroke="#1a2943" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                          ))}
                          {hasLoop && <polyline points={loopPoints} fill="none" stroke="#1a2943" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
                          {userEdges.map((edge) => {
                            const from = nodes.find((item) => item.id === edge.from);
                            const to = nodes.find((item) => item.id === edge.to);
                            if (!from || !to) return null;
                            return (
                              <polyline
                                key={`mu${edge.id}`}
                                points={horizontalEdge(from, to).points}
                                fill="none"
                                stroke="#1a2943"
                                strokeWidth={2}
                                vectorEffect="non-scaling-stroke"
                              />
                            );
                          })}
                          {nodes.map((n) => {
                            const size = nodeSize(n);
                            return n.type === 'start' || n.type === 'end' ? (
                              <circle key={n.id} cx={n.x + size.w / 2} cy={n.y + size.h / 2} r={size.w / 2} fill="#fff" stroke="#1a2943" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                            ) : (
                              <rect key={n.id} x={n.x} y={n.y} width={size.w} height={size.h} rx={4} fill="#fff" stroke="#1a2943" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                            );
                          })}
                          <rect
                            className="pd-minimap-viewport"
                            x={-simPan.x}
                            y={-simPan.y}
                            width={simSize.w}
                            height={simSize.h}
                            fill="rgba(255,168,0,0.08)"
                            stroke="#ffa800"
                            strokeWidth={2}
                            vectorEffect="non-scaling-stroke"
                          />
                        </svg>
                      </div>
                    );
                  })()}

                  {/* 左下角日志：开始模拟时自动展示，保留全部记录，可滚动回看历史 */}
                  {simMode && flowLogVisible && (
                    <div
                      className="pd-sim-log"
                      aria-label="日志"
                      onPointerDown={(event) => event.stopPropagation()}
                    >
                      <div className="pd-sim-log-head">
                        <span className="pd-sim-log-icon" aria-hidden="true"><AlignLeft size={14} strokeWidth={3} /></span>
                        <span className="pd-sim-log-title">日志</span>
                        <button
                          type="button"
                          className="pd-sim-log-close"
                          title="隐藏记录"
                          aria-label="隐藏记录"
                          onClick={handleToggleSimLog}
                        >
                          <X size={13} strokeWidth={3} />
                        </button>
                      </div>
                      <div className="pd-sim-log-body" ref={simLogBodyRef}>
                        {flowLog.length ? flowLog.map((item) => (
                          <div key={item.id} className={'pd-flow-log-row' + (item.kind === 'flow' ? ' flow' : '')}>
                            {/* 图标与画布节点一致：细圆=开始、粗圆=结束、矩形=任务、菱形=网关、圆圈对钩=流程启动/结束 */}
                            <span className={'pd-flow-log-icon pd-flow-log-icon-' + item.kind} aria-hidden="true">
                              {item.kind === 'flow' && <CircleCheck size={14} strokeWidth={2.4} />}
                            </span>
                            <span className="pd-flow-log-text">{item.text}</span>
                            <span className="pd-flow-log-time" style={{ backgroundColor: item.color }}>{item.time}</span>
                          </div>
                        )) : (
                          <div className="pd-sim-log-row">暂无记录</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 底部模拟控制：置于画布内部底边居中，仅在模拟开关打开后显示 */}
                  {simMode && (
                    <div className="pd-sim-controls" onPointerDown={(event) => event.stopPropagation()}>
                      {/* 保存 / 启动 / 跳过：启动已移至第一个节点左上角，其余按需求隐藏（保留代码） */}
                      <button type="button" className="pd-sim-ctrl pd-sim-ctrl-extra"><Save size={14} /></button>
                      <button type="button" className={'pd-sim-ctrl pd-sim-ctrl-extra' + (simulating ? ' active' : '')} onClick={simulating ? handleStopSim : handleRunSim}>{simulating ? <SquareStop size={14} /> : <Play size={14} />}</button>
                      <button type="button" className="pd-sim-ctrl pd-sim-ctrl-extra" onClick={handleStepSim}><SkipForward size={14} /></button>
                      <span className="pd-sim-ctrl-sep pd-sim-ctrl-extra" />
                      <div className="pd-sim-speed" role="group" aria-label="模拟速度">
                        <span className="pd-sim-speed-icon" aria-hidden="true"><Gauge size={15} /></span>
                        {([1, 2, 3] as const).map((level) => (
                          <button
                            key={level}
                            type="button"
                            className={'pd-sim-speed-btn' + (simSpeed === level ? ' active' : '')}
                            title={`模拟速度：${['慢速', '常速', '快速'][level - 1]}`}
                            aria-label={`${['慢速', '常速', '快速'][level - 1]}（${level} 档）`}
                            aria-pressed={simSpeed === level}
                            onClick={() => setSimSpeed(level)}
                          >
                            {Array.from({ length: level }, (_, index) => (
                              <ChevronRight key={index} size={12} strokeWidth={3.2} className="pd-speed-arrow" />
                            ))}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 底部操作 */}
        <div className="pd-footer">
          <button className="pd-btn-plain" type="button" onClick={handlePrev} disabled={step === 'design'}>
            <ChevronLeft size={14} /> 上一步
          </button>
          {step === 'design' ? (
            <button className="pd-btn-primary" type="button" onClick={handleNext}>
              下一步 <ChevronRight size={14} />
            </button>
          ) : (
            <button className="pd-btn-primary" type="button" onClick={handleSave}>
              <Save size={14} /> 保存
            </button>
          )}
        </div>
      </div>

      {saveConfirmOpen && (
        <div className="pd-modal-mask" onClick={() => setSaveConfirmOpen(false)}>
          <div className="pd-confirm-modal" role="dialog" aria-modal="true" aria-label="保存提示" onClick={(event) => event.stopPropagation()}>
            <div className="pd-confirm-head">
              <span>保存提示</span>
              <button type="button" className="pd-modal-close" onClick={() => setSaveConfirmOpen(false)} aria-label="关闭"><X size={16} /></button>
            </div>
            <div className="pd-confirm-body">
              <AlertTriangle size={20} className="pd-confirm-icon" aria-hidden="true" />
              <span>是否将本次修改保存为新版本？选择“替换当前版本”后将直接覆盖且不可恢复。</span>
            </div>
            <div className="pd-confirm-foot">
              <button type="button" className="pd-btn-plain" onClick={() => setSaveConfirmOpen(false)}>取消</button>
              <button type="button" className="pd-btn-plain" onClick={() => handleConfirmSave('replace')}>替换当前版本</button>
              <button type="button" className="pd-btn-primary" onClick={() => handleConfirmSave('new')}>保存为新版本</button>
            </div>
          </div>
        </div>
      )}

      {personnelModal && (
        <div className="pd-modal-mask" onClick={closePersonnel}>
          <div className="pd-personnel-modal" onClick={(event) => event.stopPropagation()}>
            <div className="pd-modal-head">
              <span>人员配置</span>
              <button type="button" className="pd-modal-close" onClick={closePersonnel} aria-label="关闭"><X size={16} /></button>
            </div>
            <div className="pd-modal-body">
              <table className="pd-personnel-edit-table">
                <thead>
                  <tr>
                    <th className="pd-col-op">
                      <button type="button" className="pd-add-row-btn" title="新增一项" onClick={addDraftRow}><Plus size={13} /></button>
                    </th>
                    <th>类型</th>
                    <th>值</th>
                  </tr>
                </thead>
                <tbody>
                  {draftRows.map((row, index) => (
                    <tr key={`${row.type}-${index}`}>
                      <td className="pd-col-op">
                        <button type="button" className="pd-del-row-btn" title="删除该项" onClick={() => removeDraftRow(index)}>
                          <MinusCircle size={16} />
                        </button>
                      </td>
                      <td>
                        <select value={row.type} onChange={(event) => changeDraftType(index, event.target.value as PersonnelType)}>
                          {PERSONNEL_TYPE_OPTIONS.map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                      </td>
                      <td>
                        <select value={row.value} onChange={(event) => changeDraftValue(index, event.target.value)}>
                          {PERSONNEL_VALUE_OPTIONS[row.type].map((value) => <option key={value} value={value}>{value}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="pd-personnel-tip">最终处理人员需同时满足以上各项配置，取各项值的交集。</p>
            </div>
            <div className="pd-modal-foot">
              <button type="button" className="pd-btn-plain" onClick={closePersonnel}>取消</button>
              <button type="button" className="pd-btn-primary" onClick={confirmPersonnel}>确定</button>
            </div>
          </div>
        </div>
      )}

      {/* 导入xml 抽屉 */}
      {xmlDrawer === 'import' && (
        <div className="pd-drawer-mask" onClick={closeXmlDrawer}>
          <div className="pd-drawer" onClick={(event) => event.stopPropagation()}>
            <div className="pd-drawer-head">
              <span>导入xml</span>
              <button type="button" className="pd-drawer-close" aria-label="关闭" onClick={closeXmlDrawer}><X size={16} /></button>
            </div>
            <div className="pd-drawer-body pd-xml-import">
              <div className="pd-xml-gutter">
                {Array.from({ length: Math.max(1, importXmlText.split('\n').length) }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                className="pd-xml-textarea"
                value={importXmlText}
                onChange={(event) => setImportXmlText(event.target.value)}
                placeholder="粘贴流程 XML 内容"
              />
            </div>
            <div className="pd-drawer-foot">
              <button type="button" className="pd-btn-confirm" onClick={confirmImportXml}>确定</button>
              <button type="button" className="pd-btn-cancel" onClick={closeXmlDrawer}>取消</button>
            </div>
          </div>
        </div>
      )}

      {/* 查看xml 抽屉 */}
      {xmlDrawer === 'view' && (
        <div className="pd-drawer-mask" onClick={closeXmlDrawer}>
          <div className="pd-drawer" onClick={(event) => event.stopPropagation()}>
            <div className="pd-drawer-head">
              <span>xml</span>
              <button type="button" className="pd-drawer-close" aria-label="关闭" onClick={closeXmlDrawer}><X size={16} /></button>
            </div>
            <div className="pd-drawer-body pd-xml-view">
              <div className="pd-xml-code">
                <div className="pd-xml-gutter">
                  {SAMPLE_XML.split('\n').map((_, i) => <div key={i}>{i + 1}</div>)}
                </div>
                <pre className="pd-xml-pre">
                  {SAMPLE_XML.split('\n').map((line, i) => (
                    <div key={i} dangerouslySetInnerHTML={{ __html: highlightXmlLine(line) || '&nbsp;' }} />
                  ))}
                </pre>
              </div>
              <div className="pd-xml-minimap">
                {SAMPLE_XML.split('\n').map((line, i) => (
                  <i key={i} style={{ width: `${Math.min(100, Math.max(8, line.length / 3))}%` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="pd-toast">{toast}</div>}
    </Layout>
  );
};

const Component = () => <PasswordGuard><OriginalComponent /></PasswordGuard>;

export default Component;
