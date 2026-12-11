import type { ReactNode } from 'react';
import { Select } from 'tdesign-react';
import type { CurrentUser, Role } from '../api/types';
import { ROLE_LABELS } from '../lib/permissions';

interface Props {
  role: Role;
  user: CurrentUser | null;
  onRoleChange: (role: Role) => void;
  children: ReactNode;
}

const ROLE_OPTIONS = [
  { label: '空间管理员（全权限）', value: 'admin' },
  { label: '导入专员（上传 / 提交）', value: 'operator' },
  { label: '只读访客（仅查看）', value: 'viewer' },
];

export default function AppShell({ role, user, onRoleChange, children }: Props) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">会</span>
          <div>
            <div className="brand-name">会员空间平台</div>
            <div className="brand-sub">数据中台 · 会员数据导入</div>
          </div>
        </div>
        <nav className="app-nav" aria-label="主导航">
          <button type="button" className="nav-link active" aria-current="page">导入中心</button>
          <button type="button" className="nav-link" disabled>会员档案</button>
          <button type="button" className="nav-link" disabled>资源对接</button>
          <button type="button" className="nav-link" disabled>工作台</button>
        </nav>
        <div className="header-user">
          <Select
            className="header-role"
            aria-label="切换演示角色"
            value={role}
            options={ROLE_OPTIONS}
            onChange={(value) => onRoleChange(value as Role)}
          />
          <div className="user-chip">
            <span className="avatar" aria-hidden="true">{ROLE_LABELS[role].slice(0, 1)}</span>
            <span>{user ? `${user.name} · ${user.roleLabel}` : '正在读取身份…'}</span>
          </div>
        </div>
      </header>
      <main className="app-main">{children}</main>
      <footer className="app-footer">
        演示环境：全部会员、企业与批次数据均为虚构；接口由浏览器内 MSW 按导入任务 REST 约定模拟，不访问外部网络。
      </footer>
    </div>
  );
}
