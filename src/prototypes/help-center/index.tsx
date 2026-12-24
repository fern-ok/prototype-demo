/**
 * @name 授权运营平台门户帮助中心
 * @mode axure
 *
 * 对应后台「帮助中心管理」模块，门户端仅展示「是否展示 = 是」的文章，并按「排序」字段升序展示
 */

import { useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Database,
  Download,
  FileText,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  Search,
  Users,
} from 'lucide-react';
import PortalLayout from '../../common/PortalLayout';
import PasswordGuard from '../../common/PasswordGuard';
import './style.css';

type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'tip'; text: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

interface HelpArticle {
  id: number;
  title: string;
  attachment?: string;
  createdAt: string;
  sort: number;
  visible: boolean;
  icon: LucideIcon;
  blocks: Block[];
}

/** 业务概念与定义（后台存在两条同名记录，其中带附件的旧记录为不展示状态） */
const conceptBlocks: Block[] = [
  { type: 'p', text: '本文档对平台授权运营过程中涉及的核心业务概念进行统一说明，便于数据提供方、数据需求方及开发利用方理解平台规则与操作流程。' },
  { type: 'table', headers: ['业务概念', '定义说明'], rows: [
    ['公共数据授权运营', '指在保障数据安全的前提下，由运营机构依法依规对公共数据进行加工处理，形成数据产品和服务并向社会提供的行为。'],
    ['运营机构', '经授权负责公共数据资源授权运营平台整体运营的主体，负责协议签订、场景审核、产品上架审核等平台运营工作。'],
    ['实施机构', '负责数据资源授权及再开发协议备案、初审、复审等业务审核工作的机构。'],
    ['数据提供方', '依法持有公共数据资源并通过平台提供数据资源的政府部门、企事业单位等主体，负责数据资源目录的登记与维护。'],
    ['开发利用方', '基于授权运营的数据资源进行再开发，形成数据产品并向社会提供服务的经营主体。'],
    ['数据需求方', '因业务需要使用数据资源或数据产品的主体，可申请数据资源授权或订阅数据产品。'],
    ['数据资源目录', '对公共数据资源进行分类、描述和登记形成的目录清单，包含资源名称、资源持有方、行业分类、领域名称等元数据。'],
    ['数据产品', '开发利用方基于数据资源加工形成的 API 产品、数据集等产品形态，经审核通过后上架供数据需求方订阅使用。'],
    ['场景申请', '开发利用方就特定业务场景提交的数据资源使用申请，需经初审、复审通过后，方可开展数据开发工作。'],
    ['运营协议', '运营机构与授权运营相关主体签订的授权运营协议，明确授权范围、期限及双方权利义务。'],
    ['再开发协议', '开发利用方与实施机构签订的协议，明确数据再开发的范围、期限及安全责任；协议到期前需及时办理续期。'],
  ] },
  { type: 'tip', text: '以上概念为平台业务办理的基础，如与具体业务规则不一致，请以最新发布的业务规则及协议约定为准。' },
];

/** 帮助中心文章数据：与后台「帮助中心管理」列表保持对应 */
const articles: HelpArticle[] = [
  {
    id: 1,
    title: '如何找回密码',
    createdAt: '2025-05-19 15:57:08',
    sort: 1,
    visible: true,
    icon: KeyRound,
    blocks: [
      { type: 'p', text: '若您忘记登录密码，可通过登录页的「忘记密码」入口，使用注册时绑定的手机号完成密码重置。' },
      { type: 'h', text: '操作步骤' },
      { type: 'list', ordered: true, items: [
        '打开门户登录页，点击登录框右下角的「忘记密码」；',
        '选择「通过手机号找回」，输入注册时绑定的手机号并获取短信验证码；',
        '验证通过后设置新密码（8-20 位，需同时包含字母和数字）；',
        '使用新密码重新登录平台。',
      ] },
      { type: 'tip', text: '为保障账号安全，密码重置后原登录会话将自动失效，请使用新密码重新登录。如手机号已停用，请联系平台运营方 0731-89692062 进行人工处理。' },
    ],
  },
  {
    id: 2,
    title: '帮助手册——业务概念与定义',
    createdAt: '2026-08-06 15:12:09',
    sort: 2,
    visible: true,
    icon: BookOpen,
    blocks: conceptBlocks,
  },
  {
    id: 3,
    title: '帮助手册——业务概念与定义',
    attachment: '业务概念与定义.docx',
    createdAt: '2025-04-14 09:58:21',
    sort: 3,
    visible: true,
    icon: BookOpen,
    blocks: conceptBlocks,
  },
  {
    id: 4,
    title: '后台操作指南',
    createdAt: '2025-07-28 14:39:57',
    sort: 4,
    visible: false,
    icon: LayoutDashboard,
    blocks: [
      { type: 'p', text: '本文档介绍后台管理系统的登录、菜单导航及常规操作流程。' },
    ],
  },
  {
    id: 5,
    title: '门户概览',
    createdAt: '2025-03-08 10:11:55',
    sort: 5,
    visible: true,
    icon: LayoutDashboard,
    blocks: [
      { type: 'p', text: '公共数据资源授权运营管理平台门户是授权运营服务的统一入口，面向数据提供方、数据需求方及开发利用方提供数据资源展示、数据产品浏览、需求发布、新闻公告等一站式服务。' },
      { type: 'h', text: '门户主要功能' },
      { type: 'list', items: [
        '首页：展示数据领域分类、数据资源、数据产品、一站式服务流程与新闻公告；',
        '数据资源：查看并筛选授权运营的数据资源目录，了解资源持有方、行业分类、数据格式等信息；',
        '数据产品：浏览、筛选数据产品，查看产品详情并申请订阅；',
        '发布需求：提交数据需求，查看需求受理与响应情况；',
        '新闻公告：了解政策法规、平台运营动态及重要通知；',
        '帮助中心：查看业务概念、角色说明与平台操作指引。',
      ] },
      { type: 'h', text: '平台使用流程' },
      { type: 'list', ordered: true, items: [
        '注册并登录平台，完成主体备案；',
        '根据主体身份签订运营协议或再开发协议；',
        '数据提供方登记数据资源目录；开发利用方提交场景申请；',
        '审核通过后，在数据开发平台开展数据开发；',
        '完成产品登记与上架，数据需求方订阅并使用数据产品。',
      ] },
      { type: 'tip', text: '不同角色可使用的功能不同，请根据您的主体身份选择对应的帮助文档进行查看。' },
    ],
  },
  {
    id: 6,
    title: '数据提供方',
    createdAt: '2025-03-08 10:17:13',
    sort: 6,
    visible: true,
    icon: Database,
    blocks: [
      { type: 'p', text: '数据提供方是指依法持有公共数据资源，并通过授权运营平台提供数据资源的政府部门、企事业单位等主体。' },
      { type: 'h', text: '主要职责' },
      { type: 'list', items: [
        '梳理并登记本单位持有的数据资源，形成数据资源目录；',
        '维护数据资源目录信息，按要求补充字段说明、更新频率、数据格式等元数据；',
        '响应数据资源授权申请，配合完成资源授权与数据交付；',
        '对提供的数据质量负责，及时处理数据质量问题反馈。',
      ] },
      { type: 'h', text: '操作指引' },
      { type: 'list', ordered: true, items: [
        '登录门户并完成主体备案；',
        '进入数据资源目录，新增或维护数据资源目录；',
        '在数据资源授权页面查看并处理资源授权申请；',
        '在数据资源授权初审、复审环节配合完成审核工作；',
        '关注运营协议备案及到期续期提醒，及时办理续期。',
      ] },
      { type: 'tip', text: '数据资源目录仅展示状态为「已发布」的资源，未发布的资源不会在门户展示。' },
    ],
  },
  {
    id: 7,
    title: '数据需求方',
    createdAt: '2025-03-08 10:24:20',
    sort: 7,
    visible: true,
    icon: Users,
    blocks: [
      { type: 'p', text: '数据需求方是指因业务需要使用数据资源或数据产品的主体，可通过门户检索数据资源、订阅数据产品并提交数据需求。' },
      { type: 'h', text: '主要功能' },
      { type: 'list', items: [
        '浏览并检索数据资源、数据产品，查看资源与产品详情；',
        '发布数据需求，查看需求受理与响应进度；',
        '申请数据资源授权，订阅已上架的数据产品；',
        '在个人中心查看申请记录、订阅记录及审核进度。',
      ] },
      { type: 'h', text: '操作指引' },
      { type: 'list', ordered: true, items: [
        '完成注册登录与主体备案；',
        '在「数据资源」或「数据产品」中查找所需资源与产品；',
        '提交数据资源授权申请或数据产品订阅申请；',
        '在个人中心跟踪申请与订阅的审核进度；',
        '审核通过后，按协议约定的方式获取并使用数据。',
      ] },
      { type: 'tip', text: '提交申请前请确认主体备案已完成，未完成备案的账号无法提交数据资源授权申请。' },
    ],
  },
  {
    id: 8,
    title: '开发利用方',
    createdAt: '2025-03-08 10:29:57',
    sort: 8,
    visible: true,
    icon: Code2,
    blocks: [
      { type: 'p', text: '开发利用方是指基于授权运营的数据资源进行再开发，形成数据产品并向社会提供服务的经营主体。' },
      { type: 'h', text: '主要功能' },
      { type: 'list', items: [
        '提交场景申请，申请特定业务场景所需的数据资源；',
        '签订并上传再开发协议，协议到期前办理续期；',
        '在数据开发平台完成数据加工与数据产品开发；',
        '进行产品登记与产品上下架管理；',
        '对已复审通过的场景再次发起申请，追加新的数据产品。',
      ] },
      { type: 'h', text: '操作指引' },
      { type: 'list', ordered: true, items: [
        '提交场景申请，选择所需的数据资源或数据产品；',
        '等待实施机构完成初审、复审；',
        '审核通过后按要求上传再开发协议；',
        '进入数据开发平台开展数据开发；',
        '完成产品登记并提交产品上架申请，审核通过后面向数据需求方提供订阅。',
      ] },
      { type: 'tip', text: '复审通过的场景如需新增数据产品，可在原场景上再次发起申请，已通过的产品无需重复提交，审核通过后自动纳入原场景范围。' },
    ],
  },
];

/** 拼接文章可搜索文本（标题 + 正文） */
const getSearchText = (article: HelpArticle) => {
  const parts: string[] = [article.title];
  article.blocks.forEach(block => {
    if (block.type === 'p' || block.type === 'h' || block.type === 'tip') {
      parts.push(block.text);
    } else if (block.type === 'list') {
      parts.push(...block.items);
    } else if (block.type === 'table') {
      parts.push(...block.headers);
      block.rows.forEach(row => parts.push(...row));
    }
  });
  return parts.join(' ').toLowerCase();
};

const renderBlock = (block: Block, index: number) => {
  switch (block.type) {
    case 'h':
      return <h3 className="hc-block-h" key={index}>{block.text}</h3>;
    case 'p':
      return <p className="hc-block-p" key={index}>{block.text}</p>;
    case 'list': {
      const ListTag = block.ordered ? 'ol' : 'ul';
      return (
        <ListTag className={block.ordered ? 'hc-block-ol' : 'hc-block-ul'} key={index}>
          {block.items.map(item => <li key={item}>{item}</li>)}
        </ListTag>
      );
    }
    case 'tip':
      return (
        <div className="hc-block-tip" key={index}>
          <Lightbulb size={16} />
          <span>{block.text}</span>
        </div>
      );
    case 'table':
      return (
        <div className="hc-table-wrap" key={index}>
          <table className="hc-table">
            <thead>
              <tr>{block.headers.map(header => <th key={header}>{header}</th>)}</tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return null;
  }
};

const OriginalComponent = () => {
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [toast, setToast] = useState('');

  /** 门户端仅展示「是否展示 = 是」的文章，按排序升序排列 */
  const visibleArticles = useMemo(
    () => articles.filter(article => article.visible).sort((a, b) => a.sort - b.sort),
    [],
  );

  const filteredArticles = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return visibleArticles;
    return visibleArticles.filter(article => getSearchText(article).includes(kw));
  }, [keyword, visibleArticles]);

  const activeArticle = filteredArticles.find(article => article.id === selectedId) ?? filteredArticles[0] ?? null;
  const activeIndex = activeArticle ? filteredArticles.findIndex(article => article.id === activeArticle.id) : -1;
  const prevArticle = activeIndex > 0 ? filteredArticles[activeIndex - 1] : null;
  const nextArticle = activeIndex >= 0 && activeIndex < filteredArticles.length - 1 ? filteredArticles[activeIndex + 1] : null;

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  };

  const handleDownload = (article: HelpArticle) => {
    if (!article.attachment) return;
    showToast(`已开始下载附件：${article.attachment}（原型演示）`);
  };

  const scrollToContentTop = () => {
    document.querySelector('.hc-main')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePagerSelect = (id: number) => {
    setSelectedId(id);
    scrollToContentTop();
  };

  const handleBackTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <PortalLayout className="help-portal-page" activeNav="help">
      <section className="hc-hero">
        <div className="hc-hero-inner">
          <h1>帮助中心</h1>
          <p>汇聚平台业务概念、角色说明与操作指引，为您解答使用过程中的常见问题</p>
          <form className="hc-hero-search" onSubmit={event => event.preventDefault()}>
            <Search size={20} />
            <input
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
              placeholder="请输入关键词搜索帮助文档"
            />
            {keyword && (
              <button type="button" className="hc-clear" onClick={() => setKeyword('')}>清空</button>
            )}
            <button type="submit" className="hc-search-btn">搜 索</button>
          </form>
        </div>
      </section>

      <main className="hc-main">
        <aside className="hc-side">
          <div className="hc-side-card">
            <div className="hc-side-title">
              <BookOpen size={17} />
              <span>帮助文档</span>
              <em>{filteredArticles.length} 篇</em>
            </div>
            {filteredArticles.length === 0 ? (
              <div className="hc-side-empty">未找到相关文档</div>
            ) : (
              <ul className="hc-doc-list">
                {filteredArticles.map(article => {
                  const Icon = article.icon;
                  return (
                    <li key={article.id}>
                      <button
                        type="button"
                        className={activeArticle?.id === article.id ? 'active' : ''}
                        onClick={() => setSelectedId(article.id)}
                      >
                        <Icon size={16} />
                        <div className="hc-doc-info">
                          <span className="hc-doc-name" title={article.title}>{article.title}</span>
                          <span className="hc-doc-date">{article.createdAt}</span>
                        </div>
                        <ChevronRight size={15} className="hc-doc-arrow" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        <section className="hc-content">
          {activeArticle ? (
            <article className="hc-article">
              <div className="hc-breadcrumb">
                <a href="/prototypes/authorized-operation-portal.html">首页</a>
                <ChevronRight size={13} />
                <span>帮助中心</span>
                <ChevronRight size={13} />
                <span className="current">{activeArticle.title}</span>
              </div>
              <h1 className="hc-article-title">{activeArticle.title}</h1>
              <div className="hc-article-meta">
                <span><Clock size={14} />发布时间：{activeArticle.createdAt}</span>
                <span><FileText size={14} />文档编号：HELP-{String(activeArticle.id).padStart(4, '0')}</span>
              </div>
              <div className="hc-article-body">
                {activeArticle.blocks.map(renderBlock)}
              </div>
              {activeArticle.attachment && (
                <div className="hc-attachment">
                  <div className="hc-attachment-icon"><FileText size={22} /></div>
                  <div className="hc-attachment-info">
                    <strong>{activeArticle.attachment}</strong>
                    <span>文档附件，点击右侧按钮下载查看</span>
                  </div>
                  <button type="button" className="hc-download-btn" onClick={() => handleDownload(activeArticle)}>
                    <Download size={15} />下载附件
                  </button>
                </div>
              )}
              <div className="hc-article-pager">
                <button
                  type="button"
                  className="hc-pager-link"
                  disabled={!prevArticle}
                  onClick={() => prevArticle && handlePagerSelect(prevArticle.id)}
                >
                  <ChevronLeft size={15} />
                  <span>{prevArticle ? prevArticle.title : '已是第一篇'}</span>
                </button>
                <button type="button" className="hc-back-top" onClick={handleBackTop}>
                  <ArrowUp size={14} />回到顶部
                </button>
                <button
                  type="button"
                  className="hc-pager-link next"
                  disabled={!nextArticle}
                  onClick={() => nextArticle && handlePagerSelect(nextArticle.id)}
                >
                  <span>{nextArticle ? nextArticle.title : '已是最后一篇'}</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </article>
          ) : (
            <div className="hc-empty">
              <Inbox size={52} />
              <p>没有找到与「{keyword.trim()}」相关的帮助文档</p>
              <button type="button" onClick={() => setKeyword('')}>清空搜索</button>
            </div>
          )}
        </section>
      </main>

      {toast && <div className="hc-toast">{toast}</div>}
    </PortalLayout>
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
