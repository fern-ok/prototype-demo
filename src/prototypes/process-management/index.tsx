/**
 * @name 流程设计
 * @mode axure
 *
 * 「未确定需求」分组下，一级菜单「流程管理」的二级页面。
 * 使用角色：数据基础设施运营方；核心任务：检索、新增、设计、部署流程模型，管理版本。
 * 左侧为流程分类树（最多三级，仅用于筛选）；
 * 右侧为流程名称、状态、更新时间检索区；列表展示流程名称、分类、版本、描述、状态、
 * 更新时间，行操作提供设计、编辑、删除、发布/取消发布、历史、复制，并带分页组件。
 * 行内「历史」将右侧列表区域替换为流程历史版本列表页（不再弹窗）：
 * 流程名称 / 更新时间检索 + 版本列表（序号、流程名称、所属分类、描述、更新时间、版本、
 * 操作：预览 / 设为主版本），可返回主列表。
 */

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Plus, Search, Trash2, X } from 'lucide-react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import specContent from './spec.md?raw';
import changeLogContent from './change.md?raw';
import '../../common/backend-list.css';
import './style.css';

const MAX_CATEGORY_DEPTH = 3;

type FlowStatus = '已发布' | '待发布';

type HistoryItem = {
  version: number;
  action: string;
  operator: string;
  time: string;
};

/** 历史版本快照：每个版本一行，用于历史版本视图 */
type ModelVersion = {
  version: number;
  key: string;
  name: string;
  category: string;
  description: string;
  action: string;
  updatedAt: string;
};

type FlowModel = {
  id: number;
  key: string;
  name: string;
  category: string;
  version: number;
  description: string;
  status: FlowStatus;
  updatedAt: string;
  history: HistoryItem[];
  versions: ModelVersion[];
};

type FlowCategory = { id: number; name: string; parentId: number | null };

type QueryState = { keyword: string; status: string; start: string; end: string };

type ModalState =
  | { kind: 'model'; id?: number }
  | { kind: 'delete-model'; id: number }
  | null;

const STATUS_OPTIONS: FlowStatus[] = ['已发布', '待发布'];
const EMPTY_QUERY: QueryState = { keyword: '', status: '', start: '', end: '' };

const formatNow = () => {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

/* ------------------------- 分类树工具（最多三级） ------------------------- */

/** 分类层级：第一级为 1，第二级为 2，第三级为 3 */
const getCategoryDepth = (id: number, list: FlowCategory[]): number => {
  let depth = 1;
  let cursor: FlowCategory | undefined = list.find((item) => item.id === id);
  const visited = new Set<number>();
  while (cursor && cursor.parentId !== null && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    const parentId = cursor.parentId;
    depth += 1;
    cursor = list.find((item) => item.id === parentId);
  }
  return depth;
};

/** 所有后代分类 id（不含自身） */
const getDescendantIds = (id: number, list: FlowCategory[]): number[] => {
  const result: number[] = [];
  const queue: number[] = [id];
  const visited = new Set<number>();
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined || visited.has(current)) continue;
    visited.add(current);
    list.forEach((item) => {
      if (item.parentId === current && !visited.has(item.id)) {
        result.push(item.id);
        queue.push(item.id);
      }
    });
  }
  return result;
};

/** 从第一级到当前分类的完整路径，用于下拉与悬浮提示 */
const getCategoryPath = (id: number, list: FlowCategory[]): string => {
  const names: string[] = [];
  let cursor: FlowCategory | undefined = list.find((item) => item.id === id);
  const visited = new Set<number>();
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    names.unshift(cursor.name);
    const parentId = cursor.parentId;
    cursor = parentId === null ? undefined : list.find((item) => item.id === parentId);
  }
  return names.join(' / ');
};

const getCategoryNames = (ids: number[], list: FlowCategory[]): string[] => {
  const names: string[] = [];
  ids.forEach((id) => {
    const found = list.find((item) => item.id === id);
    if (found) names.push(found.name);
  });
  return names;
};

type CategoryRow = {
  category: FlowCategory;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
};

/** 深度优先展开为带层级的扁平行，搜索时只保留命中项及其祖先 */
const buildCategoryRows = (
  list: FlowCategory[],
  visibleIds: Set<number> | null,
  collapsedIds: Set<number>,
  forceExpand: boolean
): CategoryRow[] => {
  const rows: CategoryRow[] = [];
  const walk = (parentId: number | null, depth: number) => {
    if (depth > MAX_CATEGORY_DEPTH) return;
    list.filter((item) => item.parentId === parentId).forEach((category) => {
      const hasChildren = list.some((item) => item.parentId === category.id);
      const expanded = forceExpand || !collapsedIds.has(category.id);
      if (!visibleIds || visibleIds.has(category.id)) {
        rows.push({ category, depth, hasChildren, expanded });
      }
      if (hasChildren && expanded) walk(category.id, depth + 1);
    });
  };
  walk(null, 1);
  return rows;
};

// 初始分类：包含两条三级链路，便于直观看到层级
const initialCategories: FlowCategory[] = [
  { id: 1, name: '请假流程', parentId: null },
  { id: 2, name: '备案', parentId: null },
  { id: 3, name: '产品审查', parentId: null },
  { id: 4, name: '分类测试1', parentId: null },
  { id: 5, name: '分类测试2', parentId: null },
  { id: 6, name: '分类测试3', parentId: null },
  { id: 7, name: '分类测试4', parentId: null },
  { id: 8, name: '请假审批', parentId: 1 },
  { id: 9, name: '外委人员请假', parentId: 8 },
  { id: 10, name: '机构备案', parentId: 2 },
  { id: 11, name: '实施方案备案', parentId: 10 }
];

const makeHistory = (time: string, action = '创建流程模型'): HistoryItem[] => [
  { version: 1, action, operator: '系统管理员', time }
];

const makeModelKey = () => `process_${Math.random().toString(36).slice(2, 12)}`;

/** 保存时间戳：yyyy-MM-dd HH:mm:ss */
const formatSaveNow = () => {
  const now = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
};

const seedModel = (
  id: number,
  key: string,
  name: string,
  category: string,
  description: string,
  status: FlowStatus,
  updatedAt: string
): FlowModel => ({
  id, key, name, category, version: 1, description, status, updatedAt,
  history: makeHistory(updatedAt),
  versions: [{ version: 1, key, name, category, description, action: '创建流程模型', updatedAt }]
});

// 演示数据：id 1 / 2 为多版本模型（版本 > 1 时「历史」进入历史版本视图），其余版本为 1
const initialModels: FlowModel[] = [
  {
    id: 1,
    key: 'process_AgaTwcm85fPptnM8DPGj',
    name: '一级产品安全审查',
    category: '产品审查',
    version: 2,
    description: '一级产品（基础产品）安全审查流程，覆盖材料初审、专家评审与结论备案',
    status: '已发布',
    updatedAt: '2026-09-18 09:32:16',
    history: [
      { version: 2, action: '编辑流程信息', operator: '系统管理员', time: '2026-09-18 09:32:16' },
      { version: 1, action: '创建流程模型', operator: '系统管理员', time: '2026-09-10 10:21:05' }
    ],
    versions: [
      { version: 2, key: 'process_AgaTwcm85fPptnM8DPGj', name: '一级产品安全审查', category: '产品审查', description: '一级产品（基础产品）安全审查流程，覆盖材料初审、专家评审与结论备案', action: '编辑流程信息', updatedAt: '2026-09-18 09:32:16' },
      { version: 1, key: 'process_AgaTwcm85fPptnM8DPGj', name: '一级产品安全审查', category: '产品审查', description: '一级产品（基础产品）安全审查流程，覆盖材料初审与专家评审', action: '创建流程模型', updatedAt: '2026-09-10 10:21:05' }
    ]
  },
  {
    id: 2,
    key: 'process_BhxCydn92gQrsuC7QXkw',
    name: '运营机构备案',
    category: '机构备案',
    version: 3,
    description: '运营机构发起备案并由数据管理部门完成确认',
    status: '已发布',
    updatedAt: '2026-09-17 15:20:41',
    history: [
      { version: 3, action: '编辑流程信息', operator: '系统管理员', time: '2026-09-17 15:20:41' },
      { version: 2, action: '编辑流程信息', operator: '系统管理员', time: '2026-09-08 14:05:22' },
      { version: 1, action: '创建流程模型', operator: '系统管理员', time: '2026-09-01 09:12:40' }
    ],
    versions: [
      { version: 3, key: 'process_BhxCydn92gQrsuC7QXkw', name: '运营机构备案', category: '机构备案', description: '运营机构发起备案并由数据管理部门完成确认', action: '编辑流程信息', updatedAt: '2026-09-17 15:20:41' },
      { version: 2, key: 'process_BhxCydn92gQrsuC7QXkw', name: '运营机构备案（草稿扩展）', category: '机构备案', description: '运营机构发起备案流程，补充联审环节说明', action: '编辑流程信息', updatedAt: '2026-09-08 14:05:22' },
      { version: 1, key: 'process_BhxCydn92gQrsuC7QXkw', name: '运营机构备案', category: '机构备案', description: '运营机构发起备案流程初稿', action: '创建流程模型', updatedAt: '2026-09-01 09:12:40' }
    ]
  },
  seedModel(3, 'process_CkzDzeo03hSstvD8RYlx', '实施机构发起运营机构备案', '实施方案备案', '实施机构发起运营机构备案，数据局与财政厅联审后归档', '待发布', '2026-09-16 11:08:33'),
  seedModel(4, 'process_DlaEafp14iTtuwE9SZmy', '数据资源编目审核', '备案', '数据资源目录编目提交后的初审与复审流转', '已发布', '2026-09-15 14:46:02'),
  seedModel(5, 'process_EmbFbgq25jUuvxF0TAiz', '产品登记审批', '产品审查', '数据产品登记申请的受理、审查与登记归档', '待发布', '2026-09-12 10:05:27'),
  seedModel(6, 'process_FncGchr36kVvwyG1UBja', '授权协议签署', '备案', '运营协议备案与授权期限确认流程', '已发布', '2026-09-10 16:41:58'),
  seedModel(7, 'process_GodHdis47lWwxzH2VCkb', '请假流程-外委表单', '外委人员请假', '外委人员请假申请与表单联动示例', '待发布', '2026-09-08 09:12:44'),
  seedModel(8, 'process_HpeIejt58mXxyI3WDlc', '字段联动审批', '分类测试1', '表单字段联动驱动审批分支', '已发布', '2026-09-05 13:28:19'),
  seedModel(9, 'process_IqfJfku69nYyzJ4XEmd', '测试默认值', '分类测试2', '节点表单默认值校验示例', '待发布', '2026-09-03 17:55:06'),
  seedModel(10, 'process_JrgKglv70oZzK5YFne', '多实例审批示例', '分类测试3', '会签多实例节点配置示例', '已发布', '2026-08-29 08:47:31'),
  seedModel(11, 'process_KshLhmw81pAaL6ZGof', '人员流转自定义方法示例', '请假审批', '人员/流转调用自定义方法示例', '待发布', '2026-08-27 10:33:12'),
  seedModel(12, 'process_LtiMinx92qBbM7AHpg', '节点独立表单示例', '分类测试4', '节点独立表单配置示例', '已发布', '2026-08-25 14:19:50'),
  seedModel(13, 'process_MujJnoy03rCcN8BIqh', '产品和服务清单备案', '备案', '产品和服务清单备案材料的提交与审核流转', '待发布', '2026-08-22 09:06:38')
];

type ModalShellProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
};

const ModalShell = ({ title, onClose, children, footer }: ModalShellProps) => (
  <div className="pm-modal-mask" role="presentation" onMouseDown={onClose}>
    <section
      className="pm-modal"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <header>
        <h2>{title}</h2>
        <button className="pm-icon-button" type="button" onClick={onClose} title="关闭"><X size={18} /></button>
      </header>
      <div className="pm-modal-body">{children}</div>
      {footer && <footer className="pm-modal-footer">{footer}</footer>}
    </section>
  </div>
);

/* ------------------------- 历史版本：流程结构图预览 ------------------------- */
/** 结构图固定渲染尺寸（px），供拖动边界计算 */
const FLOW_SVG_WIDTH = 860;
const FLOW_SVG_HEIGHT = 269;

/** 历史列表空数据缺省图：打开的浅灰空纸箱（内联 SVG，无外部资源） */
const EmptyDataIllustration = () => (
  <svg className="pm-empty-illustration" viewBox="0 0 160 132" role="img" aria-label="暂无数据">
    {/* 地面淡影 */}
    <ellipse cx="80" cy="118" rx="50" ry="5" fill="#f1f5fa" />
    {/* 顶部两片斜向张开的大盖（绘于盒身之后，下部被盒身遮住） */}
    <polygon points="44,64 82,58 56,14 14,32" fill="#fafbfd" />
    <polygon points="82,58 120,56 142,28 100,16" fill="#eff3fa" />
    <polygon points="120,56 142,28 133,37" fill="#dfe7f2" />
    {/* 盒身：右侧面 + 正面 + 盒口内壁 */}
    <polygon points="102,64 120,56 120,110 102,118" fill="#e2e9f3" />
    <polygon points="44,64 102,64 102,118 44,118" fill="#f7f9fd" />
    <polygon points="44,64 102,64 120,56 62,56" fill="#eef2f9" />
    {/* 两侧向外翻开的小耳盖 */}
    <polygon points="44,64 22,72 22,86 44,80" fill="#e8edf6" />
    <polygon points="120,56 144,64 144,78 120,70" fill="#f1f5fb" />
  </svg>
);

/** 版本结构图（bpmn-js 风格）：开始 → 提交备案 → 审核 → 审核结论网关 → 结束，含退回回环 */
const FlowPreviewDiagram = () => (
  <svg className="pm-flow-diagram" viewBox="0 0 860 269" role="img" aria-label="流程结构图">
    <defs>
      <marker id="pm-flow-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M0,0 L10,5 L0,10 Z" fill="#1a2943" />
      </marker>
    </defs>
    <g fill="none" stroke="#1a2943" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      {/* 主干连线 */}
      <line x1="185" y1="150" x2="236" y2="150" markerEnd="url(#pm-flow-arrow)" />
      <line x1="406" y1="150" x2="428" y2="150" markerEnd="url(#pm-flow-arrow)" />
      <line x1="598" y1="150" x2="634" y2="150" markerEnd="url(#pm-flow-arrow)" />
      <line x1="670" y1="150" x2="716" y2="150" markerEnd="url(#pm-flow-arrow)" />
      {/* 审核不通过：网关退回「实施机构提交备案」 */}
      <path d="M636,150 V72 H322 V130" markerEnd="url(#pm-flow-arrow)" />
      {/* 开始 / 结束事件 */}
      <circle cx="172" cy="150" r="11" />
      <circle cx="730" cy="150" r="11" strokeWidth="2" />
      {/* 用户任务节点 */}
      <rect x="240" y="131" width="164" height="38" rx="8" fill="#fff" />
      <rect x="432" y="131" width="164" height="38" rx="8" fill="#fff" />
      {/* 互斥网关（菱形 + 内部叉号） */}
      <path d="M652,134 L668,150 L652,166 L636,150 Z" fill="#fff" />
      <path d="M647,145 L657,155 M657,145 L647,155" strokeWidth="1.4" />
    </g>
    {/* 任务节点内的小人图标 */}
    <g fill="none" stroke="#1a2943" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(254,141) scale(0.62)">
        <circle cx="12" cy="7" r="4" />
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      </g>
      <g transform="translate(446,141) scale(0.62)">
        <circle cx="12" cy="7" r="4" />
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      </g>
    </g>
    <g fill="#1f2937" fontSize="13" fontFamily="Microsoft YaHei, PingFang SC, Arial, sans-serif">
      <text x="280" y="155">实施机构提交备案</text>
      <text x="472" y="155">数据管理部门审核</text>
    </g>
    <g fill="#4b5563" fontSize="12" textAnchor="middle" fontFamily="Microsoft YaHei, PingFang SC, Arial, sans-serif">
      <text x="172" y="188">发起备案</text>
      <text x="652" y="188">审核结论</text>
      <text x="730" y="188">备案通过</text>
    </g>
  </svg>
);

type FlowPreviewModalProps = { version: ModelVersion; onClose: () => void };

type PanDragState = {
  startX: number;
  startY: number;
  baseX: number;
  baseY: number;
  cw: number;
  ch: number;
};

/** 模型预览弹窗：网格画布 + 版本结构图，无底部操作栏；
 * 结构图在画布内支持鼠标整体拖动（非滚动条）：画布中心点始终落在结构图内，
 * 大图可自由平移查看各部分，小图也不会被拖出视口。 */
const FlowPreviewModal = ({ version, onClose }: FlowPreviewModalProps) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<PanDragState | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);

  const clampPan = (x: number, y: number, cw: number, ch: number) => ({
    x: Math.min(Math.max(x, cw / 2 - FLOW_SVG_WIDTH), cw / 2),
    y: Math.min(Math.max(y, ch / 2 - FLOW_SVG_HEIGHT), ch / 2),
  });

  // 初始将结构图在画布中居中（图大于画布时偏移为负）
  useEffect(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPan({ x: (rect.width - FLOW_SVG_WIDTH) / 2, y: (rect.height - FLOW_SVG_HEIGHT) / 2 });
  }, []);

  // 视口尺寸变化时重新约束拖动边界，避免结构图被完全拖出画布
  useEffect(() => {
    const reclamp = () => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPan((prev) => clampPan(prev.x, prev.y, rect.width, rect.height));
    };
    window.addEventListener('resize', reclamp);
    return () => window.removeEventListener('resize', reclamp);
  }, []);

  const handlePanDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    // 阻止拖动时选中结构图文字 / 触发原生拖拽
    event.preventDefault();
    window.getSelection()?.removeAllRanges();
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      baseX: pan.x,
      baseY: pan.y,
      cw: rect.width,
      ch: rect.height,
    };
    setPanning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handlePanMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const next = clampPan(
      drag.baseX + event.clientX - drag.startX,
      drag.baseY + event.clientY - drag.startY,
      drag.cw,
      drag.ch,
    );
    setPan(next);
  };
  const handlePanUp = () => {
    dragRef.current = null;
    setPanning(false);
  };

  return (
    <div className="pm-modal-mask" role="presentation" onMouseDown={onClose}>
      <section
        className="pm-modal pm-modal-flow-preview"
        role="dialog"
        aria-modal="true"
        aria-label="模型预览"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <h2>模型预览</h2>
          <button className="pm-icon-button" type="button" onClick={onClose} title="关闭"><X size={18} /></button>
        </header>
        <div className="pm-modal-body pm-preview-body">
          <div
            ref={canvasRef}
            className={'pm-flow-preview-canvas' + (panning ? ' pm-flow-panning' : '')}
            onPointerDown={handlePanDown}
            onPointerMove={handlePanMove}
            onPointerUp={handlePanUp}
            onPointerCancel={handlePanUp}
          >
            <div className="pm-flow-world" style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}>
              <FlowPreviewDiagram />
            </div>
          </div>
          {/* 原版本文字信息按需求隐藏处理：代码保留，便于后续恢复 */}
          <div className="pm-hist-preview" style={{ display: 'none' }}>
            <p style={{ display: 'none' }}><span>模型 key</span>{version.key}</p>
            <p><span>流程名称</span>{version.name}</p>
            <p><span>所属分类</span>{version.category}</p>
            <p><span>版本</span>V{version.version}</p>
            <p><span>操作</span>{version.action}</p>
            <p><span>更新时间</span>{version.updatedAt}</p>
            <p className="pm-hist-preview-desc"><span>描述</span>{version.description || '-'}</p>
          </div>
        </div>
      </section>
    </div>
  );
};

const OriginalComponent = () => {
  const [role, setRole] = useState('数据基础设施运营方');
  const [categories, setCategories] = useState<FlowCategory[]>(initialCategories);
  const [models, setModels] = useState<FlowModel[]>(initialModels);

  // 左侧分类
  const [categoryKeyword, setCategoryKeyword] = useState('');
  const [activeCategory, setActiveCategory] = useState<number | 'all'>('all');
  const [collapsedCategoryIds, setCollapsedCategoryIds] = useState<number[]>([]);

  // 右侧筛选（输入态 + 已提交态）
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [query, setQuery] = useState<QueryState>(EMPTY_QUERY);

  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpPage, setJumpPage] = useState('');

  // 历史版本视图（版本 > 1 的模型，右侧列表区域整体替换）
  const [historyModelId, setHistoryModelId] = useState<number | null>(null);
  const [histKeyWord, setHistKeyWord] = useState('');
  const [histNameWord, setHistNameWord] = useState('');
  const [histStartDate, setHistStartDate] = useState('');
  const [histEndDate, setHistEndDate] = useState('');
  const [histQuery, setHistQuery] = useState({ key: '', name: '', start: '', end: '' });
  const [histPage, setHistPage] = useState(1);
  const [histPageSize, setHistPageSize] = useState(10);
  const [histJumpPage, setHistJumpPage] = useState('');
  const [histChecked, setHistChecked] = useState<number[]>([]);
  const [previewVersion, setPreviewVersion] = useState<ModelVersion | null>(null);

  // 弹窗与表单
  const [modal, setModal] = useState<ModalState>(null);
  const [modelForm, setModelForm] = useState({ name: '', category: '', description: '' });
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // 读取流程设计器保存结果：保存为新版本则新增版本，替换当前版本则直接覆盖当前版本
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('process-designer-save');
      if (!raw) return;
      sessionStorage.removeItem('process-designer-save');
      const pending = JSON.parse(raw) as { modelId?: string; modelName?: string; mode?: 'new' | 'replace'; time?: string };
      if (!pending?.mode) return;
      const time = pending.time || formatSaveNow();
      const target = models.find(item => String(item.id) === String(pending.modelId ?? '') || (pending.modelName && item.name === pending.modelName));
      if (!target) return;
      if (pending.mode === 'new') {
        const nextVersion = Math.max(target.version, ...target.versions.map(v => v.version)) + 1;
        setModels(items => items.map(item => item.id !== target.id ? item : {
          ...item,
          version: nextVersion,
          updatedAt: time,
          versions: [...item.versions, { version: nextVersion, key: item.key, name: item.name, category: item.category, description: item.description, action: '流程设计保存', updatedAt: time }],
          history: [{ version: nextVersion, action: '流程设计保存', operator: '系统管理员', time }, ...item.history],
        }));
        setToast(`已保存为新版本 V${nextVersion}`);
      } else {
        setModels(items => items.map(item => item.id !== target.id ? item : {
          ...item,
          updatedAt: time,
          versions: item.versions.map(v => v.version === item.version ? { ...v, key: item.key, name: item.name, category: item.category, description: item.description, action: '替换当前版本', updatedAt: time } : v),
          history: [{ version: item.version, action: '替换当前版本', operator: '系统管理员', time }, ...item.history],
        }));
        setToast('已替换当前版本');
      }
    } catch {
      // 忽略读取保存结果失败
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 分类搜索：命中项 + 其所有祖先，保证层级路径完整
  const visibleCategoryIds = useMemo<Set<number> | null>(() => {
    const kw = categoryKeyword.trim();
    if (!kw) return null;
    const matched = categories.filter((item) => item.name.includes(kw));
    const ids = new Set<number>();
    matched.forEach((item) => {
      ids.add(item.id);
      let parentId: number | null = item.parentId;
      const visited = new Set<number>();
      while (parentId !== null && !visited.has(parentId)) {
        visited.add(parentId);
        ids.add(parentId);
        const parent = categories.find((entry) => entry.id === parentId);
        parentId = parent ? parent.parentId : null;
      }
    });
    return ids;
  }, [categories, categoryKeyword]);

  const categoryRows = useMemo(
    () => buildCategoryRows(categories, visibleCategoryIds, new Set(collapsedCategoryIds), visibleCategoryIds !== null),
    [categories, visibleCategoryIds, collapsedCategoryIds]
  );

  // 分类关联的流程数量（含所有后代分类）
  const countByCategory = (id: number): number => {
    const names = new Set(getCategoryNames([id, ...getDescendantIds(id, categories)], categories));
    return models.filter((item) => names.has(item.category)).length;
  };

  const filteredModels = useMemo(() => models.filter((item) => {
    if (activeCategory !== 'all') {
      // 选中父级分类时，一并展示其下所有子级分类的流程模型
      const names = new Set(getCategoryNames([activeCategory, ...getDescendantIds(activeCategory, categories)], categories));
      if (names.size === 0 || !names.has(item.category)) return false;
    }
    const kw = query.keyword.trim().toLowerCase();
    if (kw && !item.name.toLowerCase().includes(kw)) return false;
    if (query.status && item.status !== query.status) return false;
    const day = item.updatedAt.slice(0, 10);
    if (query.start && day < query.start) return false;
    if (query.end && day > query.end) return false;
    return true;
  }), [models, categories, activeCategory, query]);

  const totalPages = Math.max(1, Math.ceil(filteredModels.length / pageSize));
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  const pageModels = filteredModels.slice((safePage - 1) * pageSize, safePage * pageSize);

  // 历史版本视图数据（版本从高到低）
  const historyModel = historyModelId !== null ? models.find((item) => item.id === historyModelId) : undefined;
  const histVersions = useMemo(() => {
    if (!historyModel) return [];
    const kwKey = histQuery.key.trim().toLowerCase();
    const kwName = histQuery.name.trim().toLowerCase();
    // 防御：同一版本号只保留一条快照，避免重复版本进入历史列表、也避免 tr key 冲突
    const uniqueVersions = historyModel.versions.filter(
      (v, index, arr) => arr.findIndex((item) => item.version === v.version) === index
    );
    return uniqueVersions
      // 互斥：主版本不出现在历史列表中（只有一个版本时打开历史列表为空）
      .filter((v) => v.version !== historyModel.version)
      .filter((v) => {
        if (kwKey && !v.key.toLowerCase().includes(kwKey)) return false;
        if (kwName && !v.name.toLowerCase().includes(kwName)) return false;
        const day = v.updatedAt.slice(0, 10);
        if (histQuery.start && day < histQuery.start) return false;
        if (histQuery.end && day > histQuery.end) return false;
        return true;
      })
      .sort((a, b) => b.version - a.version);
  }, [historyModel, histQuery]);
  const histTotalPages = Math.max(1, Math.ceil(histVersions.length / histPageSize));
  const histSafePage = Math.min(Math.max(histPage, 1), histTotalPages);
  const histPageVersions = histVersions.slice((histSafePage - 1) * histPageSize, histSafePage * histPageSize);
  // 可勾选（可删除）的版本：当前主版本不可删除
  const histPageSelectable = histPageVersions
    .filter((v) => v.version !== historyModel?.version)
    .map((v) => v.version);

  const closeModal = () => { setModal(null); setFormError(''); };

  const runQuery = () => {
    if (startDate && endDate && startDate > endDate) {
      setToast('更新时间起始日期不能晚于结束日期');
      return;
    }
    setQuery({ keyword, status: statusFilter, start: startDate, end: endDate });
    setCurrentPage(1);
    setJumpPage('');
  };

  const resetQuery = () => {
    setKeyword('');
    setStatusFilter('');
    setStartDate('');
    setEndDate('');
    setQuery(EMPTY_QUERY);
    setActiveCategory('all');
    setCategoryKeyword('');
    setCurrentPage(1);
    setJumpPage('');
  };

  const selectCategory = (id: number | 'all') => {
    setActiveCategory(id);
    setCurrentPage(1);
    // 历史版本视图下点击分类，回到主列表并应用该分类筛选
    if (historyModelId !== null) {
      setHistoryModelId(null);
      setHistChecked([]);
    }
  };

  const toggleCategoryExpand = (id: number) => {
    setCollapsedCategoryIds((prev) => prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]);
  };

  /* ------------------------- 流程模型 ------------------------- */
  const openModelCreate = () => {
    setModelForm({ name: '', category: categories[0]?.name ?? '', description: '' });
    setFormError('');
    setModal({ kind: 'model' });
  };

  const openModelEdit = (item: FlowModel) => {
    const categoryExists = categories.some((entry) => entry.name === item.category);
    setModelForm({
      name: item.name,
      category: categoryExists ? item.category : (categories[0]?.name ?? ''),
      description: item.description
    });
    setFormError('');
    setModal({ kind: 'model', id: item.id });
  };

  const saveModel = () => {
    if (modal?.kind !== 'model') return;
    const editId = modal.id;
    const name = modelForm.name.trim();
    const category = modelForm.category.trim();
    const description = modelForm.description.trim();
    if (!name) { setFormError('请输入流程名称'); return; }
    if (!category) { setFormError('请选择所属分类'); return; }
    if (models.some((item) => item.name === name && item.id !== editId)) {
      setFormError('流程名称已存在');
      return;
    }
    const time = formatNow();
    if (editId === undefined) {
      const nextId = Math.max(0, ...models.map((item) => item.id)) + 1;
      const key = makeModelKey();
      setModels((items) => [{
        id: nextId, key, name, category, version: 1, description,
        status: '待发布' as FlowStatus, updatedAt: time,
        history: makeHistory(time),
        versions: [{ version: 1, key, name, category, description, action: '创建流程模型', updatedAt: time }]
      }, ...items]);
      setToast('新增流程模型成功');
      setActiveCategory('all');
      setCurrentPage(1);
    } else {
      // 编辑保存生成新版本快照：版本号取「当前主版本 + 所有历史版本」的最大值 +1，
      // 避免设为主版本后再编辑时与既有历史版本号冲突（产生重复版本脏数据）
      setModels((items) => items.map((item) => {
        if (item.id !== editId) return item;
        const nextVersion = Math.max(item.version, ...item.versions.map((v) => v.version)) + 1;
        return {
          ...item, name, category, description, updatedAt: time,
          version: nextVersion,
          versions: [...item.versions, { version: nextVersion, key: item.key, name, category, description, action: '编辑流程信息', updatedAt: time }],
          history: [{ version: nextVersion, action: '编辑流程信息', operator: '系统管理员', time }, ...item.history]
        };
      }));
      setToast('保存成功，已生成新版本');
    }
    setModal(null);
  };

  const removeModel = () => {
    if (modal?.kind !== 'delete-model') return;
    const id = modal.id;
    setModels((items) => items.filter((item) => item.id !== id));
    setModal(null);
    setToast('删除成功');
  };

  const togglePublish = (item: FlowModel) => {
    const time = formatNow();
    const nextStatus: FlowStatus = item.status === '已发布' ? '待发布' : '已发布';
    setModels((items) => items.map((entry) => entry.id === item.id ? {
      ...entry,
      status: nextStatus,
      updatedAt: time,
      history: [{ version: entry.version, action: nextStatus === '已发布' ? '发布流程' : '取消发布', operator: '系统管理员', time }, ...entry.history]
    } : entry));
    setToast(nextStatus === '已发布' ? '发布成功' : '已取消发布');
  };

  const copyModel = (item: FlowModel) => {
    const time = formatNow();
    const nextId = Math.max(0, ...models.map((entry) => entry.id)) + 1;
    let name = `${item.name}（副本）`;
    let suffix = 2;
    while (models.some((entry) => entry.name === name)) {
      name = `${item.name}（副本${suffix}）`;
      suffix += 1;
    }
    const copyKey = makeModelKey();
    setModels((items) => [{
      ...item, id: nextId, key: copyKey, name, version: 1,
      status: '待发布' as FlowStatus, updatedAt: time,
      history: makeHistory(time, '复制流程模型'),
      versions: [{ version: 1, key: copyKey, name, category: item.category, description: item.description, action: '复制流程模型', updatedAt: time }]
    }, ...items]);
    setToast('复制成功，已生成待发布副本');
    setActiveCategory('all');
    setCurrentPage(1);
  };

  /* ------------------------- 历史版本视图 ------------------------- */
  // 点击「历史」统一进入流程历史版本列表页（替换右侧列表区域）
  const openHistory = (item: FlowModel) => {
    setHistoryModelId(item.id);
    setHistKeyWord('');
    setHistNameWord('');
    setHistStartDate('');
    setHistEndDate('');
    setHistQuery({ key: '', name: '', start: '', end: '' });
    setHistPage(1);
    setHistChecked([]);
    setHistJumpPage('');
  };

  const exitHistory = () => {
    setHistoryModelId(null);
    setHistChecked([]);
  };

  const runHistQuery = () => {
    if (histStartDate && histEndDate && histStartDate > histEndDate) {
      setToast('更新时间起始日期不能晚于结束日期');
      return;
    }
    setHistQuery({ key: histKeyWord, name: histNameWord, start: histStartDate, end: histEndDate });
    setHistPage(1);
  };

  const resetHistQuery = () => {
    setHistKeyWord('');
    setHistNameWord('');
    setHistStartDate('');
    setHistEndDate('');
    setHistQuery({ key: '', name: '', start: '', end: '' });
    setHistPage(1);
  };

  const toggleHistChecked = (version: number) => {
    setHistChecked((prev) => prev.includes(version) ? prev.filter((v) => v !== version) : [...prev, version]);
  };

  // 全选仅针对本页可删除的行（当前主版本不可删除）
  const toggleHistAll = () => {
    if (histPageSelectable.length === 0) { setHistChecked([]); return; }
    const allChecked = histPageSelectable.every((v) => histChecked.includes(v));
    setHistChecked(allChecked
      ? histChecked.filter((v) => !histPageSelectable.includes(v))
      : [...new Set([...histChecked, ...histPageSelectable])]);
  };

  const removeHistVersions = () => {
    if (!historyModel || histChecked.length === 0) return;
    if (histChecked.includes(historyModel.version)) {
      setToast('当前主版本不可删除');
      return;
    }
    const removed = histChecked.length;
    setModels((items) => items.map((item) => item.id === historyModel.id
      ? { ...item, versions: item.versions.filter((v) => !histChecked.includes(v.version)) }
      : item));
    setHistChecked([]);
    setToast(`已删除 ${removed} 个历史版本`);
  };

  const setMainVersion = (target: ModelVersion) => {
    if (!historyModel || target.version === historyModel.version) return;
    // 互斥切换：只把「主版本指针」指向所选历史版本，版本快照集合保持不变。
    // 原实现会额外插入一条与原主版本同号的 oldMain 快照，导致历史列表出现重复版本号
    // （两个 3）、缺失中间版本，并因 tr key 重复造成 DOM 复用错乱串到主列表；
    // 同时不再改写模型的名称/描述/更新时间，避免历史草稿名与当前时间戳污染主列表。
    setModels((items) => items.map((item) => {
      if (item.id !== historyModel.id) return item;
      if (!item.versions.some((v) => v.version === target.version)) return item;
      return { ...item, version: target.version };
    }));
    exitHistory();
    setToast(`已将版本 ${target.version} 设为主版本`);
  };

  const jumpToHistPage = () => {
    const value = Number(histJumpPage);
    if (Number.isInteger(value) && value >= 1 && value <= histTotalPages) {
      setHistPage(value);
      setHistJumpPage('');
    } else {
      setToast(`请输入 1 ~ ${histTotalPages} 之间的页码`);
    }
  };

  /* ------------------------- 分页 ------------------------- */
  const jumpToPage = () => {
    const value = Number(jumpPage);
    if (Number.isInteger(value) && value >= 1 && value <= totalPages) {
      setCurrentPage(value);
      setJumpPage('');
    } else {
      setToast(`请输入 1 ~ ${totalPages} 之间的页码`);
    }
  };

  const isEditModel = modal?.kind === 'model' && modal.id !== undefined;
  const deleteModelTarget = modal?.kind === 'delete-model' ? models.find((item) => item.id === modal.id) : undefined;

  return <>
    <Layout
      activeMenu="process-management"
      breadcrumb={historyModel ? '流程历史' : '流程设计'}
      title={historyModel ? '流程历史' : '流程设计'}
      titleExtra={historyModel ? (
        <button className="pm-header-back" type="button" onClick={exitHistory} title="返回流程设计" aria-label="返回流程设计">
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
      ) : undefined}
      role={role}
      onRoleChange={setRole}
      roleOptions={['数据基础设施运营方']}
      specContent={specContent}
      changeLogContent={changeLogContent}
    >
      <div className="pm-page">
        {/* 左侧：流程分类管理（最多三级） */}
        <aside className="pm-category-panel">
          <div className="pm-category-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="text"
              value={categoryKeyword}
              placeholder="请输入搜索关键字"
              aria-label="搜索分类"
              onChange={(event) => setCategoryKeyword(event.target.value)}
            />
          </div>
          <div className="pm-category-list">
            <div
              className={'pm-category-item' + (activeCategory === 'all' ? ' active' : '')}
              role="button"
              tabIndex={0}
              onClick={() => selectCategory('all')}
              onKeyDown={(event) => { if (event.key === 'Enter') selectCategory('all'); }}
            >
              <span className="pm-cat-name">全部</span>
              <span className="pm-cat-count">{models.length}</span>
            </div>
            {categoryRows.map(({ category, depth, hasChildren, expanded }) => (
              <div
                key={category.id}
                className={'pm-category-item pm-category-node' + (activeCategory === category.id ? ' active' : '')}
                style={{ paddingLeft: 8 + (depth - 1) * 15 }}
                role="button"
                tabIndex={0}
                title={getCategoryPath(category.id, categories)}
                onClick={() => selectCategory(category.id)}
                onKeyDown={(event) => { if (event.key === 'Enter') selectCategory(category.id); }}
              >
                {hasChildren ? (
                  <button
                    className={'pm-cat-toggle' + (expanded ? ' expanded' : '')}
                    type="button"
                    title={expanded ? '收起子分类' : '展开子分类'}
                    aria-label={expanded ? '收起子分类' : '展开子分类'}
                    onClick={(event) => { event.stopPropagation(); toggleCategoryExpand(category.id); }}
                  >
                    <ChevronRight size={12} />
                  </button>
                ) : <span className="pm-cat-toggle pm-cat-toggle-empty" />}
                <span className="pm-cat-name">{category.name}</span>
                <span className="pm-cat-count">{countByCategory(category.id)}</span>
              </div>
            ))}
            {categoryRows.length === 0 && <div className="pm-category-empty">暂无匹配分类</div>}
          </div>
        </aside>

        {/* 右侧：主列表 或 历史版本视图（版本 > 1 点「历史」时替换列表区域） */}
        <div className="pm-main">
          {historyModel ? <>
            <section className="filter-section pm-hist-filter">
              {/* 模型 key 筛选项按需求隐藏：代码保留，便于后续恢复 */}
              <div className="filter-item pm-filter-item" style={{ display: 'none' }} aria-hidden="true">
                <label htmlFor="pm-hist-key">模型 key</label>
                <input
                  id="pm-hist-key"
                  type="text"
                  value={histKeyWord}
                  placeholder="请输入"
                  onChange={(event) => setHistKeyWord(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter') runHistQuery(); }}
                />
              </div>
              <div className="filter-item pm-filter-item">
                <label htmlFor="pm-hist-name">流程名称</label>
                <input
                  id="pm-hist-name"
                  type="text"
                  value={histNameWord}
                  placeholder="请输入"
                  onChange={(event) => setHistNameWord(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter') runHistQuery(); }}
                />
              </div>
              <div className="filter-item pm-filter-item pm-filter-date">
                <label>更新时间</label>
                <div className="pm-date-range">
                  <input type="date" aria-label="更新时间起" value={histStartDate} onChange={(event) => setHistStartDate(event.target.value)} />
                  <span>至</span>
                  <input type="date" aria-label="更新时间止" value={histEndDate} onChange={(event) => setHistEndDate(event.target.value)} />
                </div>
              </div>
              <div className="filter-actions pm-filter-actions">
                <div className="filter-actions-left">
                  <button className="btn btn-primary btn-sm" type="button" onClick={runHistQuery}>搜索</button>
                  <button className="btn btn-default btn-sm" type="button" onClick={resetHistQuery}>重置</button>
                </div>
              </div>
            </section>

            <section className="table-section pm-table-section">
              <div className="table-wrapper">
                <table className="data-table pm-hist-table">
                  <colgroup>
                    <col style={{ width: 44 }} />
                    <col style={{ width: '22%' }} />
                    <col style={{ width: '12%' }} />
                    <col style={{ width: '22%' }} />
                    <col style={{ width: 148 }} />
                    <col style={{ width: 100 }} />
                    <col style={{ width: 162 }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th className="pm-index">序号</th>
                      <th>流程名称</th>
                      <th>所属分类</th>
                      <th>描述</th>
                      <th>更新时间</th>
                      <th>版本</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {histPageVersions.length ? histPageVersions.map((v, index) => (
                      <tr key={`${v.version}-${v.updatedAt}`}>
                        <td className="pm-index">{(histSafePage - 1) * histPageSize + index + 1}</td>
                        <td className="pm-name" title={v.name}>{v.name}</td>
                        <td>{v.category}</td>
                        <td className="pm-desc" title={v.description}>{v.description || '-'}</td>
                        <td className="pm-hist-time" title={v.updatedAt}>{v.updatedAt}</td>
                        <td className="pm-hist-version">{v.version}</td>
                        <td className="action-cell">
                          <div className="pm-hist-actions">
                            <button className="pm-hist-action-btn" type="button" onClick={() => setPreviewVersion(v)}>
                              预览
                            </button>
                            <button className="pm-hist-action-btn" type="button" onClick={() => setMainVersion(v)}>
                              设为主版本
                            </button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={7} className="pm-hist-empty">
                          <EmptyDataIllustration />
                          <div className="pm-hist-empty-text">暂无数据</div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <footer className="pagination pm-pagination">
                <div className="pagination-info">共 {histVersions.length} 条记录</div>
                <div className="pagination-controls">
                  <button className="pm-page-btn" type="button" disabled={histSafePage === 1} aria-label="上一页" onClick={() => setHistPage(histSafePage - 1)}><ChevronLeft size={14} /></button>
                  {Array.from({ length: histTotalPages }, (_, index) => index + 1).map((page) => (
                    <button key={page} className={'pm-page-btn' + (page === histSafePage ? ' active' : '')} type="button" onClick={() => setHistPage(page)}>{page}</button>
                  ))}
                  <button className="pm-page-btn" type="button" disabled={histSafePage === histTotalPages} aria-label="下一页" onClick={() => setHistPage(histSafePage + 1)}><ChevronRight size={14} /></button>
                  <select className="page-size-select" aria-label="每页条数" value={histPageSize} onChange={(event) => { setHistPageSize(Number(event.target.value)); setHistPage(1); }}>
                    <option value={10}>10 条/页</option>
                    <option value={20}>20 条/页</option>
                    <option value={50}>50 条/页</option>
                  </select>
                  <span className="pm-page-jump">
                    跳至
                    <input
                      className="page-input"
                      type="text"
                      value={histJumpPage}
                      placeholder={String(histSafePage)}
                      title="输入页码后按回车跳转"
                      onChange={(event) => setHistJumpPage(event.target.value)}
                      onKeyDown={(event) => { if (event.key === 'Enter') jumpToHistPage(); }}
                    />
                    页
                  </span>
                </div>
              </footer>
            </section>
          </> : <>
          <section className="filter-section pm-filter-section">
            <div className="filter-item pm-filter-item">
              <label htmlFor="pm-name">流程名称</label>
              <input
                id="pm-name"
                type="text"
                value={keyword}
                placeholder="请输入"
                onChange={(event) => setKeyword(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') runQuery(); }}
              />
            </div>
            <div className="filter-item filter-item-select pm-filter-item">
              <label htmlFor="pm-status">状态</label>
              <select id="pm-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="">全部</option>
                {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
            <div className="filter-item pm-filter-item pm-filter-date">
              <label>更新时间</label>
              <div className="pm-date-range">
                <input type="date" aria-label="更新时间起" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
                <span>至</span>
                <input type="date" aria-label="更新时间止" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
              </div>
            </div>
            <div className="filter-actions pm-filter-actions">
              <div className="filter-actions-left">
                <button className="btn btn-primary btn-sm" type="button" onClick={runQuery}>查询</button>
                <button className="btn btn-default btn-sm" type="button" onClick={resetQuery}>重置</button>
              </div>
              <div className="filter-actions-right">
                <button className="btn btn-primary" type="button" onClick={openModelCreate}><Plus size={16} />新增</button>
              </div>
            </div>
          </section>

          <section className="table-section pm-table-section">
            <div className="table-wrapper">
              <table className="data-table pm-table">
                <colgroup>
                  <col style={{ width: 60 }} />
                  <col style={{ width: '18%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: 64 }} />
                  <col style={{ width: '20%' }} />
                  <col style={{ width: 88 }} />
                  <col style={{ width: 154 }} />
                  <col style={{ width: 262 }} />
                </colgroup>
                <thead>
                  <tr>
                    <th className="pm-index">序号</th>
                    <th>流程名称</th>
                    <th>所属分类</th>
                    <th>版本</th>
                    <th>描述</th>
                    <th>状态</th>
                    <th>更新时间</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {pageModels.length ? pageModels.map((item, index) => (
                    <tr key={item.id}>
                      <td className="pm-index">{(safePage - 1) * pageSize + index + 1}</td>
                      <td className="pm-name" title={item.name}>{item.name}</td>
                      <td>{item.category}</td>
                      <td>{item.version}</td>
                      <td className="pm-desc" title={item.description}>{item.description}</td>
                      <td>
                        <span className={'status-tag ' + (item.status === '已发布' ? 'status-approved' : 'status-pending')}>
                          {item.status}
                        </span>
                      </td>
                      <td className="pm-time">{item.updatedAt}</td>
                      <td className="action-cell">
                        <div className="pm-actions">
                          <button className="action-btn" type="button" onClick={() => { window.location.href = `/prototypes/process-design.html?id=${encodeURIComponent(item.id)}&name=${encodeURIComponent(item.name)}`; }}>设计</button>
                          <button className="action-btn" type="button" onClick={() => openModelEdit(item)}>编辑</button>
                          <button className="action-btn" type="button" onClick={() => setModal({ kind: 'delete-model', id: item.id })}>删除</button>
                          <button className="action-btn" type="button" onClick={() => togglePublish(item)}>{item.status === '已发布' ? '取消发布' : '发布'}</button>
                          <button className="action-btn" type="button" onClick={() => openHistory(item)}>历史</button>
                          <button className="action-btn" type="button" onClick={() => copyModel(item)}>复制</button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={8} className="pm-empty">暂无匹配的流程</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <footer className="pagination pm-pagination">
              <div className="pagination-info">共 {filteredModels.length} 条记录</div>
              <div className="pagination-controls">
                <button className="pm-page-btn" type="button" disabled={safePage === 1} aria-label="上一页" onClick={() => setCurrentPage(safePage - 1)}><ChevronLeft size={14} /></button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                  <button key={page} className={'pm-page-btn' + (page === safePage ? ' active' : '')} type="button" onClick={() => setCurrentPage(page)}>{page}</button>
                ))}
                <button className="pm-page-btn" type="button" disabled={safePage === totalPages} aria-label="下一页" onClick={() => setCurrentPage(safePage + 1)}><ChevronRight size={14} /></button>
                <select className="page-size-select" aria-label="每页条数" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setCurrentPage(1); }}>
                  <option value={10}>10 条/页</option>
                  <option value={20}>20 条/页</option>
                  <option value={50}>50 条/页</option>
                </select>
                <span className="pm-page-jump">
                  跳至
                  <input
                    className="page-input"
                    type="text"
                    value={jumpPage}
                    placeholder={String(safePage)}
                    title="输入页码后按回车跳转"
                    onChange={(event) => setJumpPage(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter') jumpToPage(); }}
                  />
                  页
                </span>
              </div>
            </footer>
          </section>
          </>}
        </div>
      </div>
    </Layout>

    {/* 新增 / 编辑流程模型 */}
    {modal?.kind === 'model' && (
      <ModalShell
        title={isEditModel ? '编辑流程模型' : '新增流程模型'}
        onClose={closeModal}
        footer={<>
          <button className="btn btn-default" type="button" onClick={closeModal}>取消</button>
          <button className="btn btn-primary" type="button" onClick={saveModel}>保存</button>
        </>}
      >
        <div className="pm-form">
          <label className="pm-form-row">
            <span className="pm-form-label"><em>*</em>流程名称</span>
            <input
              autoFocus
              type="text"
              maxLength={60}
              placeholder="请输入流程名称"
              value={modelForm.name}
              onChange={(event) => { setModelForm({ ...modelForm, name: event.target.value }); setFormError(''); }}
            />
          </label>
          <label className="pm-form-row">
            <span className="pm-form-label"><em>*</em>所属分类</span>
            <select
              value={modelForm.category}
              onChange={(event) => { setModelForm({ ...modelForm, category: event.target.value }); setFormError(''); }}
            >
              <option value="">请选择</option>
              {categories.map((category) => <option key={category.id} value={category.name}>{getCategoryPath(category.id, categories)}</option>)}
            </select>
          </label>
          <label className="pm-form-row pm-form-row-top">
            <span className="pm-form-label">描述</span>
            <textarea
              maxLength={200}
              placeholder="请输入描述"
              value={modelForm.description}
              onChange={(event) => setModelForm({ ...modelForm, description: event.target.value })}
            />
          </label>
          {formError && <p className="pm-form-error">{formError}</p>}
        </div>
      </ModalShell>
    )}

    {/* 删除流程模型确认 */}
    {modal?.kind === 'delete-model' && (
      <ModalShell
        title="提示"
        onClose={closeModal}
        footer={<>
          <button className="btn btn-default" type="button" onClick={closeModal}>取消</button>
          <button className="btn btn-primary" type="button" onClick={removeModel}>确定</button>
        </>}
      >
        <div className="pm-delete-text">
          确定要删除流程「<b>{deleteModelTarget?.name}</b>」吗？
        </div>
      </ModalShell>
    )}

    {/* 历史版本预览：展示所选版本的流程结构图 */}
    {previewVersion && (
      <FlowPreviewModal version={previewVersion} onClose={() => setPreviewVersion(null)} />
    )}

    {toast && <div className="pm-toast" role="status">{toast}</div>}
  </>;
};

const Component = () => <PasswordGuard><OriginalComponent /></PasswordGuard>;

export default Component;

if (typeof window !== 'undefined' && (window as any).__AXHUB_DEFINE_COMPONENT__) (window as any).__AXHUB_DEFINE_COMPONENT__(Component);
