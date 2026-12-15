/**
 * 授权期限演示开关
 *
 * 用于演示「运营协议授权期限已过期」时的业务限制：
 * - 未过期：保持现有业务逻辑；
 * - 已过期：新增按钮置灰并提示、编辑与新增弹窗被拦截、初审/复审仅可「不通过」并自动填充原因。
 *
 * 仅作原型演示，正式环境由后端按运营协议的实际期限判定。
 */
import { AlertCircle } from 'lucide-react';
import './auth-period.css';

/** 演示用的未过期协议期限 */
export const AUTH_PERIOD_VALID = '2026-01-01~2030-12-31';
/** 演示用的已过期协议期限 */
export const AUTH_PERIOD_EXPIRED = '2025-05-01~2026-04-30';

/** 运营协议已到期时，新增与变更类动作的统一提示 */
export const OP_EXPIRED_PAUSED_TIP = '运营协议已到期，该业务已暂停办理。请联系实施机构续签';

/** 已过期时的新增拦截提示（悬浮与点击提示一致） */
export const expiredCreateTip = () => OP_EXPIRED_PAUSED_TIP;
/** 已过期时的编辑拦截提示（与新增提示保持一致） */
export const expiredEditTip = () => OP_EXPIRED_PAUSED_TIP;
/** 已过期时的审核不通过原因（自动填充，可在原因基础上删除、修改） */
export const expiredReviewReason = () => OP_EXPIRED_PAUSED_TIP;

type Props = {
  expired: boolean;
  onChange: (expired: boolean) => void;
};

const AuthPeriodSwitch = ({ expired, onChange }: Props) => (
  <div className="auth-period-switch">
    <span className="auth-period-switch-label">演示条件：运营协议授权期限</span>
    <div className="auth-period-switch-group">
      <button
        type="button"
        className={'auth-period-option' + (expired ? '' : ' is-active')}
        onClick={() => onChange(false)}
      >
        未过期
      </button>
      <button
        type="button"
        className={'auth-period-option' + (expired ? ' is-active' : '')}
        onClick={() => onChange(true)}
      >
        已过期
      </button>
    </div>
    <span className={'auth-period-switch-value' + (expired ? ' is-expired' : '')}>
      [{expired ? AUTH_PERIOD_EXPIRED : AUTH_PERIOD_VALID}]
    </span>
  </div>
);

/** 轻提示：顶部居中消息条（对齐 Element Message），由调用方控制文案与自动消失 */
export const PeriodToast = ({ text }: { text: string }) => (
  text ? (
    <div className="auth-period-toast" role="alert">
      <AlertCircle size={15} />
      <span className="auth-period-toast-text">{text}</span>
    </div>
  ) : null
);

export default AuthPeriodSwitch;
