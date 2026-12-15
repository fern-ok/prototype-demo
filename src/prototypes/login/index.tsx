/**
 * @name 登录
 * @mode axure
 *
 * 后台「登录」模块：账号登录 → 确认身份。
 * 「确认您的身份」页按参考截图还原：机构角色以浅蓝面板 + 4 列网格呈现，
 * 身份为单选，选择组件使用单选按钮（radio），默认选中「数据基础设施运营方」。
 * 该页面为全屏登录页，不套用后台侧边栏布局。
 */

import { useEffect, useRef, useState } from 'react';
import './style.css';

/* 机构角色候选身份：与参考截图一致，长名称在卡片内以省略号截断，hover 显示全称 */
const IDENTITY_OPTIONS = [
  '数据基础设施运营方',
  '省本级整体运营机构',
  '省本级卫生健康运营机构',
  '省本级金融服务运营机构',
  '常德市整体运营机构',
  '常德市整体其他经营主体',
  '常德市气象服务运营机构',
  '常德市气象服务其他经营主体',
  '衡阳市祁东县整体运营机构',
  '衡阳市祁东县农业农村运营机构',
  '衡阳市祁东县住建运营机构',
  '湘西土家族苗族自治州吉首市科技创新运营机构',
  '湘西土家族苗族自治州保靖县整体其他经营主体',
  '湘西土家族苗族自治州保靖县电子通信运营机构'
];

type LoginView = 'identity' | 'login';

const OriginalComponent = () => {
  const [view, setView] = useState<LoginView>('identity');
  const [selectedIdentity, setSelectedIdentity] = useState(IDENTITY_OPTIONS[0]);
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = (text: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  };

  const handleEnterSystem = () => {
    if (!selectedIdentity) {
      showToast('请先选择本次操作的身份');
      return;
    }
    showToast(`已进入系统，当前身份：${selectedIdentity}`);
  };

  return (
    <div className="login-page">
      <span className="login-decor login-decor-top" aria-hidden="true" />
      <span className="login-decor login-decor-bottom" aria-hidden="true" />

      <div className="login-container">
        {view === 'identity' ? (
          <>
            <h1 className="login-title">确认您的身份</h1>
            <p className="login-subtitle">请选择本次操作的身份。若未找到目标身份，请联系管理员调整您的身份。</p>

            <section className="login-section">
              <h2 className="login-group-title">机构角色</h2>
              <div className="login-panel">
                <div className="login-role-grid" role="radiogroup" aria-label="机构角色">
                  {IDENTITY_OPTIONS.map(name => (
                    <label
                      key={name}
                      className={'login-role-option' + (selectedIdentity === name ? ' is-selected' : '')}
                      title={name}
                    >
                      <input
                        type="radio"
                        name="login-identity"
                        className="login-role-input"
                        value={name}
                        checked={selectedIdentity === name}
                        onChange={() => setSelectedIdentity(name)}
                      />
                      <span className="login-radio" aria-hidden="true" />
                      <span className="login-role-text">{name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </section>

            <div className="login-actions">
              <button type="button" className="login-btn login-btn-primary" onClick={handleEnterSystem}>
                进入系统
              </button>
              <button type="button" className="login-btn login-btn-secondary" onClick={() => setView('login')}>
                返回登录
              </button>
            </div>
          </>
        ) : (
          <div className="login-form-wrap">
            <div className="login-form-card">
              <h1 className="login-form-title">账号登录</h1>
              <p className="login-form-subtitle">请输入账号与密码，登录后选择本次操作的身份。</p>
              <label className="login-form-item">
                <span>账号</span>
                <input
                  type="text"
                  value={account}
                  onChange={e => setAccount(e.target.value)}
                  placeholder="请输入账号"
                />
              </label>
              <label className="login-form-item">
                <span>密码</span>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="请输入密码"
                />
              </label>
              <button type="button" className="login-btn login-btn-primary login-form-submit" onClick={() => setView('identity')}>
                登录
              </button>
            </div>
          </div>
        )}
      </div>

      {toast && <div className="login-toast" role="status">{toast}</div>}
    </div>
  );
};

const Component = () => <OriginalComponent />;

export default Component;

if (typeof window !== 'undefined' && (window as any).__AXHUB_DEFINE_COMPONENT__) {
  (window as any).__AXHUB_DEFINE_COMPONENT__(Component);
}
