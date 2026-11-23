/**
 * @name 流程分类
 * @mode axure
 *
 * 「未确定需求」分组下，一级菜单「流程管理」的二级页面。
 * 使用角色：数据基础设施运营方；页面结构参考流程分类列表截图。
 * 上部为分类名称检索区（查询 / 重置 / 新增），下部为分类列表
 * （序号、分类名称、上级分类、排序、操作：编辑 / 删除）与分页组件。
 * 分类沿用「最多三级」规则：新增 / 编辑时可选上级分类，不填默认为第一级分类。
 */

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import Layout from '../../common/Layout';
import PasswordGuard from '../../common/PasswordGuard';
import specContent from './spec.md?raw';
import changeLogContent from './change.md?raw';
import '../../common/backend-list.css';
import './style.css';

const MAX_CATEGORY_DEPTH = 3;

type CategoryStatus = '可用' | '停用';

type FlowCategory = {
  id: number;
  name: string;
  parentId: number | null;
  sort: number;
  status: CategoryStatus;
};

type QueryState = { name: string };

type ModalState =
  | { kind: 'category'; id?: number }
  | { kind: 'delete'; id: number }
  | null;

const EMPTY_QUERY: QueryState = { name: '' };

/* ------------------------- 分类层级工具（最多三级） ------------------------- */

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

/** 从第一级到当前分类的完整路径 */
const getCategoryPath = (id: number, list: FlowCategory[]): string => {
  const names: string[] = [];
  let cursor: FlowCategory | undefined = list.find((item) => item.id === id);
  const visited = new Set<number>();
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    names.unshift(cursor.name);
    const parentId: number | null = cursor.parentId;
    cursor = parentId === null ? undefined : list.find((item) => item.id === parentId);
  }
  return names.join(' / ');
};

/** 以该分类为根的子树高度（自身为 1） */
const getSubtreeHeight = (id: number, list: FlowCategory[], visited: Set<number> = new Set<number>()): number => {
  if (visited.has(id)) return 1;
  visited.add(id);
  const children = list.filter((item) => item.parentId === id);
  if (children.length === 0) return 1;
  return 1 + Math.max(...children.map((child) => getSubtreeHeight(child.id, list, new Set(visited))));
};

// 与「流程设计」「流程表单」一致的分类体系，含两条三级链路
const initialCategories: FlowCategory[] = [
  { id: 1, name: '请假流程', parentId: null, sort: 1, status: '可用' },
  { id: 2, name: '备案', parentId: null, sort: 10, status: '可用' },
  { id: 3, name: '产品审查', parentId: null, sort: 20, status: '可用' },
  { id: 4, name: '分类测试1', parentId: null, sort: 90, status: '可用' },
  { id: 5, name: '分类测试2', parentId: null, sort: 91, status: '可用' },
  { id: 6, name: '分类测试3', parentId: null, sort: 92, status: '可用' },
  { id: 7, name: '分类测试4', parentId: null, sort: 93, status: '停用' },
  { id: 8, name: '请假审批', parentId: 1, sort: 1, status: '可用' },
  { id: 9, name: '外委人员请假', parentId: 8, sort: 1, status: '可用' },
  { id: 10, name: '机构备案', parentId: 2, sort: 1, status: '可用' },
  { id: 11, name: '实施方案备案', parentId: 10, sort: 1, status: '可用' }
];

type ModalShellProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
};

const ModalShell = ({ title, onClose, children, footer }: ModalShellProps) => (
  <div className="pc-modal-mask" role="presentation" onMouseDown={onClose}>
    <section
      className="pc-modal"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <header>
        <h2>{title}</h2>
        <button className="pc-icon-button" type="button" onClick={onClose} title="关闭"><X size={18} /></button>
      </header>
      <div className="pc-modal-body">{children}</div>
      {footer && <footer className="pc-modal-footer">{footer}</footer>}
    </section>
  </div>
);

const OriginalComponent = () => {
  const [role, setRole] = useState('数据基础设施运营方');
  const [categories, setCategories] = useState<FlowCategory[]>(initialCategories);

  // 筛选（输入态 + 已提交态）
  const [nameKeyword, setNameKeyword] = useState('');
  const [query, setQuery] = useState<QueryState>(EMPTY_QUERY);

  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpPage, setJumpPage] = useState('');

  // 弹窗与表单
  const [modal, setModal] = useState<ModalState>(null);
  const [form, setForm] = useState({ name: '', parentId: '', sort: '1' });
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const parentName = (parentId: number | null): string => {
    if (parentId === null) return '';
    return categories.find((item) => item.id === parentId)?.name ?? '';
  };

  // 上级分类候选：排除自身及后代，且只列出第一、二级分类
  const categoryEditId = modal?.kind === 'category' ? modal.id : undefined;
  const candidateParents = useMemo(() => {
    const excluded = new Set<number>();
    if (categoryEditId !== undefined) {
      excluded.add(categoryEditId);
      getDescendantIds(categoryEditId, categories).forEach((id) => excluded.add(id));
    }
    return categories
      .filter((item) => !excluded.has(item.id) && getCategoryDepth(item.id, categories) < MAX_CATEGORY_DEPTH)
      .map((item) => ({ id: item.id, label: getCategoryPath(item.id, categories) }));
  }, [categories, categoryEditId]);

  const filteredCategories = useMemo(() => {
    const name = query.name.trim().toLowerCase();
    return categories
      .filter((item) => {
        if (name && !item.name.toLowerCase().includes(name)) return false;
        return true;
      })
      .sort((a, b) => a.sort - b.sort || a.id - b.id);
  }, [categories, query]);

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / pageSize));
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  const pageCategories = filteredCategories.slice((safePage - 1) * pageSize, safePage * pageSize);

  const runQuery = () => {
    setQuery({ name: nameKeyword });
    setCurrentPage(1);
    setJumpPage('');
  };

  const resetQuery = () => {
    setNameKeyword('');
    setQuery(EMPTY_QUERY);
    setCurrentPage(1);
    setJumpPage('');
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

  const closeModal = () => { setModal(null); setFormError(''); };

  const openCreate = () => {
    setForm({ name: '', parentId: '', sort: '1' });
    setFormError('');
    setModal({ kind: 'category' });
  };

  const openEdit = (item: FlowCategory) => {
    setForm({
      name: item.name,
      parentId: item.parentId === null ? '' : String(item.parentId),
      sort: String(item.sort)
    });
    setFormError('');
    setModal({ kind: 'category', id: item.id });
  };

  const saveCategory = () => {
    if (modal?.kind !== 'category') return;
    const editId = modal.id;
    const name = form.name.trim();
    const parentId = form.parentId === '' ? null : Number(form.parentId);
    const sortValue = Number(form.sort);
    if (!name) { setFormError('请输入分类名称'); return; }
    if (categories.some((item) => item.name === name && item.id !== editId)) {
      setFormError('分类名称已存在');
      return;
    }
    if (!Number.isInteger(sortValue) || sortValue < 1 || sortValue > 999) {
      setFormError('排序请输入 1 ~ 999 之间的整数');
      return;
    }
    if (parentId !== null) {
      const parent = categories.find((item) => item.id === parentId);
      if (!parent) { setFormError('上级分类不存在'); return; }
      if (editId !== undefined && (parentId === editId || getDescendantIds(editId, categories).includes(parentId))) {
        setFormError('不能选择当前分类或其子分类作为上级');
        return;
      }
      if (getCategoryDepth(parentId, categories) >= MAX_CATEGORY_DEPTH) {
        setFormError('上级分类已是第三级，无法再添加子分类');
        return;
      }
    }
    const newDepth = parentId === null ? 1 : getCategoryDepth(parentId, categories) + 1;
    if (editId !== undefined) {
      const height = getSubtreeHeight(editId, categories);
      if (newDepth + height - 1 > MAX_CATEGORY_DEPTH) {
        setFormError('调整后分类层级将超过三级，请先调整其子分类');
        return;
      }
    }
    if (editId === undefined) {
      const nextId = Math.max(0, ...categories.map((item) => item.id)) + 1;
      setCategories((items) => [...items, { id: nextId, name, parentId, sort: sortValue, status: '可用' as CategoryStatus }]);
      setToast('新增分类成功');
    } else {
      setCategories((items) => items.map((item) => item.id === editId
        ? { ...item, name, parentId, sort: sortValue }
        : item));
      setToast('保存成功');
    }
    setModal(null);
  };

  const removeCategory = () => {
    if (modal?.kind !== 'delete') return;
    const id = modal.id;
    if (categories.some((item) => item.parentId === id)) {
      setToast('该分类下存在子分类，请先删除子分类');
      setModal(null);
      return;
    }
    setCategories((items) => items.filter((item) => item.id !== id));
    setModal(null);
    setToast('删除成功');
  };

  const isEdit = modal?.kind === 'category' && modal.id !== undefined;
  const deleteTarget = modal?.kind === 'delete' ? categories.find((item) => item.id === modal.id) : undefined;

  return <>
    <Layout
      activeMenu="process-category"
      breadcrumb="流程分类"
      title="流程分类"
      role={role}
      onRoleChange={setRole}
      roleOptions={['数据基础设施运营方']}
      specContent={specContent}
      changeLogContent={changeLogContent}
    >
      <div className="pc-page">
        {/* 上部：筛选条件 */}
        <section className="filter-section pc-filter-section">
          <div className="filter-item pc-filter-item">
            <label htmlFor="pc-name">分类名称</label>
            <input
              id="pc-name"
              type="text"
              value={nameKeyword}
              placeholder="请输入"
              onChange={(event) => setNameKeyword(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') runQuery(); }}
            />
          </div>
          <div className="filter-actions pc-filter-actions">
            <div className="filter-actions-left">
              <button className="btn btn-primary btn-sm" type="button" onClick={runQuery}>查询</button>
              <button className="btn btn-default btn-sm" type="button" onClick={resetQuery}>重置</button>
            </div>
            <div className="filter-actions-right">
              <button className="btn btn-primary" type="button" onClick={openCreate}><Plus size={16} />新增</button>
            </div>
          </div>
        </section>

        {/* 下部：列表 + 分页 */}
        <section className="table-section pc-table-section">
          <div className="table-wrapper">
            <table className="data-table pc-table">
              <colgroup>
                <col style={{ width: 70 }} />
                <col style={{ width: '30%' }} />
                <col style={{ width: '26%' }} />
                <col style={{ width: '20%' }} />
                <col style={{ width: 140 }} />
              </colgroup>
              <thead>
                <tr>
                  <th className="pc-index">序号</th>
                  <th>分类名称</th>
                  <th>上级分类</th>
                  <th>排序</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {pageCategories.length ? pageCategories.map((item, index) => (
                  <tr key={item.id}>
                    <td className="pc-index">{(safePage - 1) * pageSize + index + 1}</td>
                    <td className="pc-name" title={item.name}>{item.name}</td>
                    <td className="pc-parent" title={parentName(item.parentId)}>{parentName(item.parentId)}</td>
                    <td className="pc-sort">{item.sort}</td>
                    <td className="action-cell">
                      <div className="pc-actions">
                        <button className="action-btn" type="button" onClick={() => openEdit(item)}>编辑</button>
                        <button className="action-btn" type="button" onClick={() => setModal({ kind: 'delete', id: item.id })}>删除</button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={5} className="pc-empty">暂无匹配的分类</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <footer className="pagination pc-pagination">
            <div className="pagination-info">共 {filteredCategories.length} 条记录</div>
            <div className="pagination-controls">
              <button className="pc-page-btn" type="button" disabled={safePage === 1} aria-label="上一页" onClick={() => setCurrentPage(safePage - 1)}><ChevronLeft size={14} /></button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                <button key={page} className={'pc-page-btn' + (page === safePage ? ' active' : '')} type="button" onClick={() => setCurrentPage(page)}>{page}</button>
              ))}
              <button className="pc-page-btn" type="button" disabled={safePage === totalPages} aria-label="下一页" onClick={() => setCurrentPage(safePage + 1)}><ChevronRight size={14} /></button>
              <select className="page-size-select" aria-label="每页条数" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setCurrentPage(1); }}>
                <option value={10}>10 条/页</option>
                <option value={20}>20 条/页</option>
                <option value={50}>50 条/页</option>
              </select>
              <span className="pc-page-jump">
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
    </Layout>

    {/* 新增 / 编辑分类 */}
    {modal?.kind === 'category' && (
      <ModalShell
        title={isEdit ? '编辑分类' : '新增分类'}
        onClose={closeModal}
        footer={<>
          <button className="btn btn-default" type="button" onClick={closeModal}>取消</button>
          <button className="btn btn-primary" type="button" onClick={saveCategory}>保存</button>
        </>}
      >
        <div className="pc-form">
          <label className="pc-form-row">
            <span className="pc-form-label"><em>*</em>分类名称</span>
            <input
              autoFocus
              type="text"
              maxLength={30}
              placeholder="请输入分类名称"
              value={form.name}
              onChange={(event) => { setForm({ ...form, name: event.target.value }); setFormError(''); }}
              onKeyDown={(event) => { if (event.key === 'Enter') saveCategory(); }}
            />
          </label>
          <label className="pc-form-row">
            <span className="pc-form-label">上级分类</span>
            <select
              value={form.parentId}
              onChange={(event) => { setForm({ ...form, parentId: event.target.value }); setFormError(''); }}
            >
              <option value="">无（第一级分类）</option>
              {candidateParents.map((parent) => <option key={parent.id} value={parent.id}>{parent.label}</option>)}
            </select>
          </label>
          <p className="pc-form-hint">不选择上级分类时，默认作为第一级分类；分类最多支持三级。</p>
          <label className="pc-form-row">
            <span className="pc-form-label">排序</span>
            <input
              type="number"
              min={1}
              max={999}
              placeholder="请输入排序值"
              value={form.sort}
              onChange={(event) => { setForm({ ...form, sort: event.target.value }); setFormError(''); }}
            />
          </label>
          {formError && <p className="pc-form-error">{formError}</p>}
        </div>
      </ModalShell>
    )}

    {/* 删除确认 */}
    {modal?.kind === 'delete' && (
      <ModalShell
        title="提示"
        onClose={closeModal}
        footer={<>
          <button className="btn btn-default" type="button" onClick={closeModal}>取消</button>
          <button className="btn pc-btn-danger" type="button" onClick={removeCategory}>确定</button>
        </>}
      >
        <div className="pc-delete-text">
          确定要删除分类「<b>{deleteTarget?.name}</b>」吗？
          <small>存在子分类时不可删除</small>
        </div>
      </ModalShell>
    )}

    {toast && <div className="pc-toast" role="status">{toast}</div>}
  </>;
};

const Component = () => <PasswordGuard><OriginalComponent /></PasswordGuard>;

export default Component;

if (typeof window !== 'undefined' && (window as any).__AXHUB_DEFINE_COMPONENT__) (window as any).__AXHUB_DEFINE_COMPONENT__(Component);
