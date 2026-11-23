/**
 * @name 流程表单
 * @mode axure
 *
 * 「未确定需求」分组下，一级菜单「流程管理」的二级页面。
 * 使用角色：数据基础设施运营方；页面结构：左侧分类、右侧上部筛选条件、右侧下部列表。
 * 左侧为只读的表单分类树（最多三级，用于筛选）；筛选区为表单名称、表单编码两个输入框，
 * 含【查询】【重置】；列表展示序号、表单名称、表单编码、分类、操作（查看），并带分页组件。
 */

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import specContent from './spec.md?raw';
import changeLogContent from './change.md?raw';
import '../../common/backend-list.css';
import './style.css';

const MAX_CATEGORY_DEPTH = 3;

type FormFieldType = 'text' | 'select' | 'date' | 'textarea' | 'number';

type FormField = {
  label: string;
  type: FormFieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  full?: boolean;
};

type ProcessForm = {
  id: number;
  name: string;
  code: string;
  category: string;
  fields: FormField[];
};

type FormCategory = { id: number; name: string; parentId: number | null };

type QueryState = { name: string; code: string };

type CategoryRow = {
  category: FormCategory;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
};

const EMPTY_QUERY: QueryState = { name: '', code: '' };

/* ------------------------- 分类树工具（最多三级，只读） ------------------------- */

const getDescendantIds = (id: number, list: FormCategory[]): number[] => {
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

const getCategoryPath = (id: number, list: FormCategory[]): string => {
  const names: string[] = [];
  let cursor: FormCategory | undefined = list.find((item) => item.id === id);
  const visited = new Set<number>();
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    names.unshift(cursor.name);
    const parentId: number | null = cursor.parentId;
    cursor = parentId === null ? undefined : list.find((item) => item.id === parentId);
  }
  return names.join(' / ');
};

const getCategoryNames = (ids: number[], list: FormCategory[]): string[] => {
  const names: string[] = [];
  ids.forEach((id) => {
    const found = list.find((item) => item.id === id);
    if (found) names.push(found.name);
  });
  return names;
};

/** 深度优先展开为带层级的扁平行，搜索时只保留命中项及其祖先 */
const buildCategoryRows = (
  list: FormCategory[],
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

// 与「流程设计」一致的分类体系，含两条三级链路
const initialCategories: FormCategory[] = [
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

/* ------------------------- 预览用演示字段 ------------------------- */

const text = (label: string, required = false): FormField => ({ label, type: 'text', required, placeholder: '请输入' });
const select = (label: string, options: string[], required = false): FormField => ({ label, type: 'select', required, options });
const date = (label: string, required = false): FormField => ({ label, type: 'date', required, placeholder: '请选择日期' });
const textarea = (label: string): FormField => ({ label, type: 'textarea', placeholder: '请输入', full: true });

const leaveFields: FormField[] = [
  text('申请人', true), select('请假类型', ['事假', '病假', '年假', '其他'], true),
  text('所属部门'), date('开始时间', true), date('结束时间', true),
  text('联系电话'), textarea('请假事由')
];
const filingFields: FormField[] = [
  text('机构名称', true), text('统一社会信用代码', true),
  select('备案类型', ['实施机构备案', '运营机构备案', '实施方案备案'], true),
  select('所属地区', ['省本级', '长沙市', '株洲市', '常德市']),
  text('联系人'), text('联系电话'), textarea('情况说明')
];
const reviewFields: FormField[] = [
  text('产品名称', true), select('产品类型', ['API产品', '数据集'], true),
  select('安全等级', ['一级', '二级', '三级']), text('应用场景'),
  text('申请人'), textarea('审查意见')
];
const genericFields: FormField[] = [
  text('名称', true), text('编码', true),
  select('类型', ['类型一', '类型二', '类型三']), date('生效日期'),
  text('创建人'), textarea('备注')
];

const seedForm = (id: number, name: string, code: string, category: string, fields: FormField[]): ProcessForm => ({
  id, name, code, category, fields
});

// 演示数据：15 条，覆盖全部一级分类与三级链路，便于验证分页与分类筛选
const initialForms: ProcessForm[] = [
  seedForm(1, '请假申请表', 'FORM_0001', '请假流程', leaveFields),
  seedForm(2, '外委人员请假申请表', 'FORM_0002', '外委人员请假', leaveFields),
  seedForm(3, '请假审批表', 'FORM_0003', '请假审批', leaveFields),
  seedForm(4, '运营机构备案申请表', 'FORM_0004', '机构备案', filingFields),
  seedForm(5, '实施机构备案申请表', 'FORM_0005', '机构备案', filingFields),
  seedForm(6, '实施方案备案表', 'FORM_0006', '实施方案备案', filingFields),
  seedForm(7, '产品和服务清单备案表', 'FORM_0007', '备案', filingFields),
  seedForm(8, '数据资源编目登记表', 'FORM_0008', '备案', genericFields),
  seedForm(9, '一级产品安全审查表', 'FORM_0009', '产品审查', reviewFields),
  seedForm(10, '产品登记申请表', 'FORM_0010', '产品审查', reviewFields),
  seedForm(11, '授权协议签署表', 'FORM_0011', '备案', genericFields),
  seedForm(12, '字段联动示例表单', 'FORM_0012', '分类测试1', genericFields),
  seedForm(13, '默认值校验示例表单', 'FORM_0013', '分类测试2', genericFields),
  seedForm(14, '多实例审批表单', 'FORM_0014', '分类测试3', genericFields),
  seedForm(15, '节点独立表单', 'FORM_0015', '分类测试4', genericFields)
];

type ModalShellProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
};

const ModalShell = ({ title, onClose, children, footer, wide }: ModalShellProps) => (
  <div className="pf-modal-mask" role="presentation" onMouseDown={onClose}>
    <section
      className={'pf-modal' + (wide ? ' pf-modal-wide' : '')}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <header>
        <h2>{title}</h2>
        <button className="pf-icon-button" type="button" onClick={onClose} title="关闭"><X size={18} /></button>
      </header>
      <div className="pf-modal-body">{children}</div>
      {footer && <footer className="pf-modal-footer">{footer}</footer>}
    </section>
  </div>
);

const OriginalComponent = () => {
  const [role, setRole] = useState('数据基础设施运营方');
  const categories = initialCategories;
  const forms = initialForms;

  // 左侧分类
  const [categoryKeyword, setCategoryKeyword] = useState('');
  const [activeCategory, setActiveCategory] = useState<number | 'all'>('all');
  const [collapsedCategoryIds, setCollapsedCategoryIds] = useState<number[]>([]);

  // 右侧筛选（输入态 + 已提交态）
  const [nameKeyword, setNameKeyword] = useState('');
  const [codeKeyword, setCodeKeyword] = useState('');
  const [query, setQuery] = useState<QueryState>(EMPTY_QUERY);

  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpPage, setJumpPage] = useState('');

  // 预览弹窗与提示
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  /** 分类关联的表单数量（含所有后代分类） */
  const countByCategory = (id: number): number => {
    const names = new Set(getCategoryNames([id, ...getDescendantIds(id, categories)], categories));
    return forms.filter((item) => names.has(item.category)).length;
  };

  const filteredForms = useMemo(() => forms.filter((item) => {
    if (activeCategory !== 'all') {
      // 选中父级分类时，一并展示其下所有子级分类的表单
      const names = new Set(getCategoryNames([activeCategory, ...getDescendantIds(activeCategory, categories)], categories));
      if (names.size === 0 || !names.has(item.category)) return false;
    }
    const name = query.name.trim().toLowerCase();
    if (name && !item.name.toLowerCase().includes(name)) return false;
    const code = query.code.trim().toLowerCase();
    if (code && !item.code.toLowerCase().includes(code)) return false;
    return true;
  }), [forms, categories, activeCategory, query]);

  const totalPages = Math.max(1, Math.ceil(filteredForms.length / pageSize));
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  const pageForms = filteredForms.slice((safePage - 1) * pageSize, safePage * pageSize);

  const runQuery = () => {
    setQuery({ name: nameKeyword, code: codeKeyword });
    setCurrentPage(1);
    setJumpPage('');
  };

  const resetQuery = () => {
    setNameKeyword('');
    setCodeKeyword('');
    setQuery(EMPTY_QUERY);
    setActiveCategory('all');
    setCategoryKeyword('');
    setCurrentPage(1);
    setJumpPage('');
  };

  const selectCategory = (id: number | 'all') => { setActiveCategory(id); setCurrentPage(1); };

  const toggleCategoryExpand = (id: number) => {
    setCollapsedCategoryIds((prev) => prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]);
  };

  const jumpToPage = () => {
    const value = Number(jumpPage);
    if (Number.isInteger(value) && value >= 1 && value <= totalPages) {
      setCurrentPage(value);
      setJumpPage('');
    } else {
      setToast(`请输入 1 ~ ${totalPages} 之间的页码`);
    }
  };

  const previewForm = previewId === null ? undefined : forms.find((item) => item.id === previewId);

  return <>
    <Layout
      activeMenu="process-form"
      breadcrumb="流程表单"
      title="流程表单"
      role={role}
      onRoleChange={setRole}
      roleOptions={['数据基础设施运营方']}
      specContent={specContent}
      changeLogContent={changeLogContent}
    >
      <div className="pf-page">
        {/* 左侧：表单分类（只读，用于筛选） */}
        <aside className="pf-category-panel">
          <div className="pf-category-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="text"
              value={categoryKeyword}
              placeholder="请输入搜索关键字"
              aria-label="搜索分类"
              onChange={(event) => setCategoryKeyword(event.target.value)}
            />
          </div>
          <div className="pf-category-list">
            <div
              className={'pf-category-item' + (activeCategory === 'all' ? ' active' : '')}
              role="button"
              tabIndex={0}
              onClick={() => selectCategory('all')}
              onKeyDown={(event) => { if (event.key === 'Enter') selectCategory('all'); }}
            >
              <span className="pf-cat-name">全部</span>
              <span className="pf-cat-count">{forms.length}</span>
            </div>
            {categoryRows.map(({ category, depth, hasChildren, expanded }) => (
              <div
                key={category.id}
                className={'pf-category-item pf-category-node' + (activeCategory === category.id ? ' active' : '')}
                style={{ paddingLeft: 8 + (depth - 1) * 15 }}
                role="button"
                tabIndex={0}
                title={getCategoryPath(category.id, categories)}
                onClick={() => selectCategory(category.id)}
                onKeyDown={(event) => { if (event.key === 'Enter') selectCategory(category.id); }}
              >
                {hasChildren ? (
                  <button
                    className={'pf-cat-toggle' + (expanded ? ' expanded' : '')}
                    type="button"
                    title={expanded ? '收起子分类' : '展开子分类'}
                    aria-label={expanded ? '收起子分类' : '展开子分类'}
                    onClick={(event) => { event.stopPropagation(); toggleCategoryExpand(category.id); }}
                  >
                    <ChevronRight size={12} />
                  </button>
                ) : <span className="pf-cat-toggle pf-cat-toggle-empty" />}
                <span className="pf-cat-name">{category.name}</span>
                <span className="pf-cat-count">{countByCategory(category.id)}</span>
              </div>
            ))}
            {categoryRows.length === 0 && <div className="pf-category-empty">暂无匹配分类</div>}
          </div>
        </aside>

        {/* 右侧：筛选 + 列表 + 分页 */}
        <div className="pf-main">
          <section className="filter-section pf-filter-section">
            <div className="filter-item pf-filter-item">
              <label htmlFor="pf-name">表单名称</label>
              <input
                id="pf-name"
                type="text"
                value={nameKeyword}
                placeholder="请输入"
                onChange={(event) => setNameKeyword(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') runQuery(); }}
              />
            </div>
            <div className="filter-item pf-filter-item">
              <label htmlFor="pf-code">表单编码</label>
              <input
                id="pf-code"
                type="text"
                value={codeKeyword}
                placeholder="请输入"
                onChange={(event) => setCodeKeyword(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') runQuery(); }}
              />
            </div>
            <div className="filter-actions pf-filter-actions">
              <div className="filter-actions-left">
                <button className="btn btn-primary btn-sm" type="button" onClick={runQuery}>查询</button>
                <button className="btn btn-default btn-sm" type="button" onClick={resetQuery}>重置</button>
              </div>
            </div>
          </section>

          <section className="table-section pf-table-section">
            <div className="table-wrapper">
              <table className="data-table pf-table">
                <colgroup>
                  <col style={{ width: 70 }} />
                  <col style={{ width: '30%' }} />
                  <col style={{ width: '24%' }} />
                  <col style={{ width: '26%' }} />
                  <col style={{ width: 110 }} />
                </colgroup>
                <thead>
                  <tr>
                    <th className="pf-index">序号</th>
                    <th>表单名称</th>
                    <th>表单编码</th>
                    <th>所属分类</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {pageForms.length ? pageForms.map((item, index) => (
                    <tr key={item.id}>
                      <td className="pf-index">{(safePage - 1) * pageSize + index + 1}</td>
                      <td className="pf-name" title={item.name}>{item.name}</td>
                      <td className="pf-code" title={item.code}>{item.code}</td>
                      <td className="pf-category">{item.category}</td>
                      <td className="action-cell">
                        <button className="action-btn pf-preview-btn" type="button" onClick={() => setPreviewId(item.id)}>查看</button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5} className="pf-empty">暂无匹配的表单</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <footer className="pagination pf-pagination">
              <div className="pagination-info">共 {filteredForms.length} 条记录</div>
              <div className="pagination-controls">
                <button className="pf-page-btn" type="button" disabled={safePage === 1} aria-label="上一页" onClick={() => setCurrentPage(safePage - 1)}><ChevronLeft size={14} /></button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                  <button key={page} className={'pf-page-btn' + (page === safePage ? ' active' : '')} type="button" onClick={() => setCurrentPage(page)}>{page}</button>
                ))}
                <button className="pf-page-btn" type="button" disabled={safePage === totalPages} aria-label="下一页" onClick={() => setCurrentPage(safePage + 1)}><ChevronRight size={14} /></button>
                <select className="page-size-select" aria-label="每页条数" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setCurrentPage(1); }}>
                  <option value={10}>10 条/页</option>
                  <option value={20}>20 条/页</option>
                  <option value={50}>50 条/页</option>
                </select>
                <span className="pf-page-jump">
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
        </div>
      </div>
    </Layout>

    {/* 表单预览 */}
    {previewForm && (
      <ModalShell
        title="表单预览"
        wide
        onClose={() => setPreviewId(null)}
        footer={<button className="btn btn-primary" type="button" onClick={() => setPreviewId(null)}>关闭</button>}
      >
        <div className="pf-preview-meta">
          <div><span>表单名称</span><b>{previewForm.name}</b></div>
          <div><span>表单编码</span><b>{previewForm.code}</b></div>
          <div><span>所属分类</span><b>{previewForm.category}</b></div>
        </div>
        <div className="pf-preview-title">表单字段</div>
        <div className="pf-preview-form">
          {previewForm.fields.map((field, index) => (
            <div className={'pf-preview-field' + (field.full ? ' full' : '') + (field.type === 'select' ? ' has-select' : '')} key={`${field.label}-${index}`}>
              <label>{field.required && <em>*</em>}{field.label}</label>
              {field.type === 'textarea' ? (
                <textarea disabled placeholder={field.placeholder} />
              ) : field.type === 'select' ? (
                <select disabled defaultValue="">
                  <option value="">请选择</option>
                  {(field.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              ) : (
                <input type="text" disabled placeholder={field.placeholder ?? '请输入'} />
              )}
            </div>
          ))}
        </div>
        <p className="pf-preview-note">预览模式：仅展示表单布局与字段，内容不可编辑。</p>
      </ModalShell>
    )}

    {toast && <div className="pf-toast" role="status">{toast}</div>}
  </>;
};

const Component = () => <PasswordGuard><OriginalComponent /></PasswordGuard>;

export default Component;

if (typeof window !== 'undefined' && (window as any).__AXHUB_DEFINE_COMPONENT__) (window as any).__AXHUB_DEFINE_COMPONENT__(Component);
